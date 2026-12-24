// Copies the onnxruntime-web wasm loader and binary into dist/ort so the
// library can load them from the same place as the page (no CDN needed).
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ortDist = join(root, 'node_modules', 'onnxruntime-web', 'dist');
const outDir = join(root, 'dist', 'ort');
mkdirSync(outDir, { recursive: true });
for (const file of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  copyFileSync(join(ortDist, file), join(outDir, file));
  console.log(`copied ${file} -> dist/ort/`);
}
