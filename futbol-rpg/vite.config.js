import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: { rollupOptions: { input: ['index.html', 'sheet.html'] } },
  test: { include: ['tests/**/*.test.js'] },
});
