// Empaquetado de poses PNG ya dibujadas y control de las hojas WebP del visor.
#include <cairo.h>
#include <webp/decode.h>
#include <webp/encode.h>
#include <algorithm>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;
namespace fs = std::filesystem;

struct Rect { int x, y, w, h; };
struct Sheet {
    string id;
    int w, h, cols, rows;
    vector<Rect> cells() const {
        vector<Rect> result;
        if (id == "barrida_estadio") {
            for (int i=0; i<3; ++i) result.push_back({i*576,0,576,576});
            for (int i=0; i<4; ++i) result.push_back({i*432,576,432,420});
            result.push_back({0,996,1728,864});
        } else {
            for (int y=0; y<rows; ++y)
                for (int x=0; x<cols; ++x) result.push_back({x*w,y*h,w,h});
        }
        return result;
    }
    vector<int> inputRows() const {
        if (id == "barrida_estadio") return {3,4,1};
        if (cols == 6) return {3,3};
        return vector<int>(rows,cols);
    }
};
const vector<Sheet> catalog = {
    {"area-pase",464,608,1,1}, {"conduccion",432,608,6,1},
    {"pase_estadio",512,512,6,1}, {"esquina",512,512,6,1},
    {"intercepcion",704,704,2,1}, {"cabezazo",656,632,2,2},
    {"barrida_estadio",1728,1860,1,1}, {"disparo",624,624,4,2},
    {"festejo",512,512,3,2}, {"regate",608,672,4,3},
    {"recepcion",420,672,3,2}, {"penal",624,624,2,2},
    {"barrida",640,672,3,2}, {"pase",576,672,3,2},
    {"correr",420,672,3,2}, {"tiro",420,672,3,2}
};

struct Bounds {
    int left=INT32_MAX, top=INT32_MAX, right=-1, bottom=-1;
    void add(int x, int y) {
        left=min(left,x); top=min(top,y); right=max(right,x); bottom=max(bottom,y);
    }
    int width() const { return right-left+1; }
    int height() const { return bottom-top+1; }
};

// Medir el encuadre de referencia y detectar celdas vacías o con fondo opaco.
vector<Bounds> inspect(const Sheet& s, const fs::path& path) {
    ifstream file(path, ios::binary);
    if (!file) throw runtime_error("archivo ausente o ilegible");
    vector<uint8_t> data(istreambuf_iterator<char>(file), {});
    WebPBitstreamFeatures info{};
    if (WebPGetFeatures(data.data(),data.size(),&info) != VP8_STATUS_OK ||
        info.has_animation || !info.has_alpha) throw runtime_error("se requiere WebP estático con alfa");
    int width=s.w*s.cols, height=s.h*s.rows;
    if (info.width!=width || info.height!=height)
        throw runtime_error("se esperaba "+to_string(width)+"x"+to_string(height));
    unique_ptr<uint8_t,decltype(&WebPFree)> p(WebPDecodeRGBA(data.data(),data.size(),nullptr,nullptr),WebPFree);
    if (!p) throw runtime_error("WebP corrupto");
    vector<Bounds> boxes;
    for (auto r:s.cells()) {
        Bounds b;
        int clear=0, solid=0;
        for (int y=r.y; y<r.y+r.h; ++y) for (int x=r.x; x<r.x+r.w; ++x) {
            auto a=p.get()[4*(y*width+x)+3];
            if (a==0) ++clear;
            if (a>200) ++solid;
            if (a>120) b.add(x,y);
        }
        if (clear<r.w*r.h/10 || solid<r.w*r.h/30)
            throw runtime_error("revisar contenido y alfa del cuadro "+to_string(boxes.size()+1));
        boxes.push_back(b);
    }
    return boxes;
}

struct Pose : Bounds { vector<int> pixels; };
using Surface = unique_ptr<cairo_surface_t,decltype(&cairo_surface_destroy)>;
Surface canvas(int w,int h) {
    Surface dest(cairo_image_surface_create(CAIRO_FORMAT_ARGB32,w,h),cairo_surface_destroy);
    if (cairo_surface_status(dest.get())!=CAIRO_STATUS_SUCCESS) throw runtime_error("falló el lienzo");
    return dest;
}
uint32_t* pixels(const Surface& image) {
    cairo_surface_flush(image.get());
    return reinterpret_cast<uint32_t*>(cairo_image_surface_get_data(image.get()));
}

// El alfa separa figuras sin depender del color de camiseta. Exigir una figura por pose.
vector<Pose> split(const Sheet& s,const uint32_t* src,int w,int h) {
    vector<Pose> poses;
    vector<bool> seen(w*h);
    for (int k=0; k<w*h; ++k) {
        if (seen[k] || (src[k]>>24)<64) continue;
        Pose a;
        a.pixels.push_back(k);
        seen[k]=true;
        for (size_t i=0; i<a.pixels.size(); ++i) {
            int m=a.pixels[i];
            a.add(m%w,m/w);
            for (int n:{m-1,m+1,m-w,m+w}) {
                if (n<0 || n>=w*h || seen[n] || abs(n%w-m%w)>1 || (src[n]>>24)<32) continue;
                a.pixels.push_back(n);
                seen[n]=true;
            }
        }
        if (a.pixels.size()>size_t(w*h/1000)) poses.push_back(move(a));
    }
    if (poses.size()!=s.cells().size())
        throw runtime_error("se detectaron "+to_string(poses.size())+" figuras, se esperaban "+
                            to_string(s.cells().size())+". Revisar poses unidas o fragmentadas");
    sort(poses.begin(),poses.end(),[](auto& a,auto& b){return a.top+a.bottom<b.top+b.bottom;});
    auto row=poses.begin();
    for (int count:s.inputRows()) {
        sort(row,row+count,[](auto& a,auto& b){return a.left+a.right<b.left+b.right;});
        row+=count;
    }
    return poses;
}

void pack(const Sheet& s,const fs::path& png,const fs::path& reference,const fs::path& output) {
    if (fs::exists(output)) throw runtime_error("el destino ya existe, usar otra ruta de trabajo");
    auto targets=inspect(s,reference);
    Surface image(cairo_image_surface_create_from_png(png.c_str()),cairo_surface_destroy);
    if (cairo_surface_status(image.get())!=CAIRO_STATUS_SUCCESS ||
        cairo_image_surface_get_format(image.get())!=CAIRO_FORMAT_ARGB32)
        throw runtime_error("se requiere PNG legible con transparencia");
    int w=cairo_image_surface_get_width(image.get()), h=cairo_image_surface_get_height(image.get());
    auto src=pixels(image);
    auto poses=split(s,src,w,h);
    int width=s.w*s.cols, height=s.h*s.rows;
    auto dest=canvas(width,height);
    unique_ptr<cairo_t,decltype(&cairo_destroy)> ctx(cairo_create(dest.get()),cairo_destroy);
    auto c=ctx.get();
    auto cells=s.cells();
    for (size_t i=0; i<poses.size(); ++i) {
        auto& a=poses[i];
        auto b=targets[i];
        auto r=cells[i];
        auto cut=canvas(a.width(),a.height());
        auto raw=pixels(cut);
        for (int k:a.pixels) raw[(k/w-a.top)*a.width()+k%w-a.left]=src[k];
        cairo_surface_mark_dirty(cut.get());
        // Mantener proporciones, altura y apoyo inferior, sin invadir otra celda.
        double scale=min(double(b.height())/a.height(),double(r.w)/a.width());
        double scaledW=min(double(r.w),scale*a.width());
        double x=clamp((b.left+b.right+1-scaledW)*.5,double(r.x),r.x+r.w-scaledW);
        if (scale*a.height()<b.height()*.90)
            cerr<<s.id<<" cuadro "<<i+1<<": revisar altura por exceso de ancho\n";
        cairo_save(c);
        cairo_rectangle(c,r.x,r.y,r.w,r.h);
        cairo_clip(c);
        cairo_translate(c,x,b.bottom+1-a.height()*scale);
        cairo_scale(c,scale,scale);
        cairo_set_source_surface(c,cut.get(),0,0);
        cairo_pattern_set_filter(cairo_get_source(c),CAIRO_FILTER_BEST);
        cairo_paint(c);
        cairo_restore(c);
    }
    if (cairo_status(c)!=CAIRO_STATUS_SUCCESS) throw runtime_error("falló la composición");
    // Cairo almacena ARGB premultiplicado. WebP recibe RGBA sin premultiplicar.
    auto argb=pixels(dest);
    vector<uint8_t> rgba(width*height*4);
    for (int i=0; i<width*height; ++i) {
        int a=argb[i]>>24;
        if (!a) continue;
        rgba[i*4+3]=a;
        for (int j=0;j<3;++j) {
            int color=(argb[i]>>(16-8*j))&255;
            rgba[i*4+j]=min(255,(255*color+a/2)/a);
        }
    }
    uint8_t* buf=nullptr;
    size_t size=WebPEncodeLosslessRGBA(rgba.data(),width,height,width*4,&buf);
    unique_ptr<uint8_t,decltype(&WebPFree)> encoded(buf,WebPFree);
    if (!size) throw runtime_error("falló la codificación WebP");
    ofstream file(output,ios::binary);
    file.write(reinterpret_cast<const char*>(buf),size);
    file.close();
    if (!file) throw runtime_error("no se pudo escribir "+output.string());
    inspect(s,output);
}

int main(int argc,char** argv) try {
    string cmd=argc>1?argv[1]:"";
    if (cmd=="check" && argc==3) {
        int frames=0, sheets=0;
        for (const auto& s:catalog) {
            try {
                frames+=inspect(s,fs::path(argv[2])/(s.id+".webp")).size();
                ++sheets;
            } catch (const exception& e) { cerr<<s.id<<": "<<e.what()<<"\n"; }
        }
        cout<<sheets<<"/"<<catalog.size()<<" hojas válidas, "<<frames<<" cuadros\n";
        return sheets==int(catalog.size()) ? 0 : 1;
    }
    if (cmd=="pack" && argc==6) {
        for (const auto& s:catalog) if (s.id==argv[2]) {
            pack(s,argv[3],argv[4],argv[5]);
            return 0;
        }
        throw runtime_error("acción desconocida");
    }
    cerr<<"sprites check CARPETA\nsprites pack ACCION ENTRADA.png REFERENCIA.webp SALIDA.webp\n";
    return 2;
} catch (const exception& e) { cerr<<e.what()<<"\n"; return 1; }
