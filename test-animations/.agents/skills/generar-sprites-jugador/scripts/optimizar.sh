#!/usr/bin/env bash
set -euo pipefail
origen=${1:?Falta la carpeta con los WebP originales}
destino=${2:?Falta la carpeta de salida nueva}
calidad=${3:-50}
shopt -s nullglob
hojas=("$origen"/*.webp)
(( ${#hojas[@]} )) || { echo "No hay hojas WebP en $origen" >&2; exit 1; }
mkdir -- "$destino"
antes=0
despues=0
for hoja in "${hojas[@]}"; do
    salida="$destino/${hoja##*/}"
    cwebp -quiet -m 6 -sharp_yuv -q "$calidad" -alpha_q 100 -alpha_filter best "$hoja" -o "$salida"
    dwebp -quiet "$hoja" -alpha -o "$destino/original.pgm"
    dwebp -quiet "$salida" -alpha -o "$destino/comprimida.pgm"
    cmp "$destino/original.pgm" "$destino/comprimida.pgm" || {
        echo "Cambió la transparencia de $hoja" >&2
        exit 1
    }
    original=$(wc -c < "$hoja")
    nuevo=$(wc -c < "$salida")
    if (( nuevo >= original )); then
        cp -- "$hoja" "$salida"
        nuevo=$original
    fi
    antes=$((antes + original))
    despues=$((despues + nuevo))
done
rm -- "$destino/original.pgm" "$destino/comprimida.pgm"
printf '%d hojas, %d → %d bytes, ahorro %d%%\n' "${#hojas[@]}" "$antes" "$despues" "$((100*(antes-despues)/antes))"
