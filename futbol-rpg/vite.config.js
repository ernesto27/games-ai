import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs, so the build also works inside a folder such as GitHub Pages' /games-ai/.
  base: './',
  build: { rollupOptions: { input: ['index.html', 'sheet.html'] } },
  test: { include: ['tests/**/*.test.js'] },
});
