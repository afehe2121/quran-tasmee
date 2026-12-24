/// <reference lib="webworker" />
import type { WorkerRequest, WorkerResponse } from './protocol';
import { MODEL_REPO, MODEL_REVISION, MODEL_DTYPE, MODEL_LANGUAGE } from '../model';

type Transcriber = (audio: Float32Array, options: Record<string, unknown>) => Promise<unknown>;

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let modelPromise: Promise<Transcriber> | null = null;
// Serialises recognition so that segments are transcribed in order.
let queue: Promise<void> = Promise.resolve();

function post(message: WorkerResponse): void {
  ctx.postMessage(message);
}

function loadModel(id: number, assetBase: string, threads: number): Promise<Transcriber> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const transformers = await import('@huggingface/transformers');
      const env = transformers.env;
      env.allowLocalModels = false;
      const wasm = env.backends.onnx.wasm;
      if (wasm) {
        wasm.wasmPaths = {
          mjs: new URL('ort-wasm-simd-threaded.mjs', assetBase).href,
          wasm: new URL('ort-wasm-simd-threaded.wasm', assetBase).href,
        };
        wasm.numThreads = threads;
      }
      const pipe = await transformers.pipeline('automatic-speech-recognition', MODEL_REPO, {
        revision: MODEL_REVISION,
        dtype: MODEL_DTYPE,
        device: 'wasm',
        progress_callback: (p: { status: string; file?: string; progress?: number }) => {
          post({
            type: 'progress',
            id,
            status: p.status,
            file: p.file,
            percent: typeof p.progress === 'number' ? Math.round(p.progress) : undefined,
          });
        },
      });
      return pipe as unknown as Transcriber;
    })();
    modelPromise.catch(() => {
      modelPromise = null;
    });
  }
  return modelPromise;
}

function enqueue(task: () => Promise<void>): void {
  queue = queue.then(task, task);
}

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'load') {
    loadModel(msg.id, msg.assetBase, msg.threads)
      .then(() => post({ type: 'ready', id: msg.id }))
      .catch((err: unknown) =>
        post({ type: 'error', id: msg.id, code: 'model-load-failed', message: errorText(err) }),
      );
    return;
  }
  if (msg.type === 'audio') {
    enqueue(async () => {
      try {
        if (!modelPromise) throw new Error('model not loaded');
        const asr = await modelPromise;
        const out = await asr(msg.samples, { language: MODEL_LANGUAGE, task: 'transcribe' });
        const text = Array.isArray(out) ? out.map((o) => (o as { text: string }).text).join(' ') : (out as { text: string }).text;
        post({ type: 'text', id: msg.id, text: text ?? '' });
      } catch (err) {
        post({ type: 'error', id: msg.id, code: 'recognition-failed', message: errorText(err) });
      }
    });
    return;
  }
  if (msg.type === 'finish') {
    enqueue(async () => post({ type: 'flushed', id: msg.id }));
    return;
  }
  if (msg.type === 'reset') {
    queue = Promise.resolve();
    post({ type: 'flushed', id: msg.id });
  }
};

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : 'unknown error';
}
