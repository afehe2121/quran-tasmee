import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Library build: dist/quran-tasmee.js (ES module) plus a worker chunk and the
// onnxruntime-web wasm files in dist/ort/.
export default defineConfig({
  worker: { format: 'es' },
  resolve: {
    // Transformers.js imports the WebGPU build of onnxruntime; this project only uses the WASM backend
    // (the external-wasm build keeps the 14 MB wasm file out of the JavaScript bundle).
    alias: [{ find: /^onnxruntime-web\/webgpu$/, replacement: resolve(__dirname, 'node_modules/onnxruntime-web/dist/ort.wasm.min.mjs') }],
  },
  build: {
    target: 'es2022',
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'quran-tasmee.js',
    },
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: { entryFileNames: 'quran-tasmee.js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' },
    },
  },
});
