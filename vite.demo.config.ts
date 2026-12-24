import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Demo site. BASE_PATH sets the public path, for example /quran-tasmee/ on GitHub Pages.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  root: resolve(__dirname, 'demo'),
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: resolve(__dirname, 'dist-demo'),
    emptyOutDir: true,
  },
  worker: { format: 'es' },
  resolve: {
    // Transformers.js imports the WebGPU build of onnxruntime; this project only uses the WASM backend
    // (the external-wasm build keeps the 14 MB wasm file out of the JavaScript bundle).
    alias: [{ find: /^onnxruntime-web\/webgpu$/, replacement: resolve(__dirname, 'node_modules/onnxruntime-web/dist/ort.wasm.min.mjs') }],
  },
  server: { port: 5173 },
});
