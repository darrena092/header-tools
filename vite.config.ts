import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // The popup is loaded from inside the extension package, so asset paths must be relative.
  base: './',
  plugins: [react()],
  build: {
    outDir: 'build',
  },
  test: {
    include: ['service/**/*.test.js', 'src/**/*.test.{ts,tsx}'],
  },
});
