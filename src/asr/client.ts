import type { WorkerRequest, WorkerResponse } from './protocol';

export interface ModelProgress {
  status: string;
  file?: string;
  percent?: number;
}

export interface RecognizerError {
  code: 'model-load-failed' | 'recognition-failed';
  message: string;
}

export interface RecognizerHandlers {
  onProgress?: (p: ModelProgress) => void;
  onError?: (e: RecognizerError) => void;
}

/**
 * Main-thread side of the speech worker. Turns worker messages into promises
 * and callbacks. Only one recognizer is needed per page.
 */
export class Recognizer {
  private worker: Worker | null = null;
  private nextId = 1;
  private readyPromise: Promise<void> | null = null;
  private pendingText = new Map<number, { resolve: (t: string) => void; reject: (e: Error) => void }>();
  private pendingFlush = new Map<number, () => void>();
  private readonly handlers: RecognizerHandlers;

  constructor(handlers: RecognizerHandlers = {}) {
    this.handlers = handlers;
  }

  /** Starts the worker and loads the model. Resolves when the model is ready. */
  load(assetBase: string): Promise<void> {
    if (this.readyPromise) return this.readyPromise;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      this.worker = worker;
      const id = this.nextId++;
      const threads = typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.type === 'progress') {
          this.handlers.onProgress?.({ status: msg.status, file: msg.file, percent: msg.percent });
        } else if (msg.type === 'ready' && msg.id === id) {
          resolve();
        } else if (msg.type === 'text') {
          const p = this.pendingText.get(msg.id);
          this.pendingText.delete(msg.id);
          p?.resolve(msg.text);
        } else if (msg.type === 'flushed') {
          const done = this.pendingFlush.get(msg.id);
          this.pendingFlush.delete(msg.id);
          done?.();
        } else if (msg.type === 'error') {
          if (msg.id === id) {
            reject(new Error(msg.message));
          }
          const p = this.pendingText.get(msg.id);
          this.pendingText.delete(msg.id);
          p?.reject(new Error(msg.message));
          this.handlers.onError?.({ code: msg.code, message: msg.message });
        }
      };
      worker.onerror = (event) => {
        const message = event.message || 'worker error';
        reject(new Error(message));
        this.handlers.onError?.({ code: 'model-load-failed', message });
      };
      this.send({ type: 'load', id, assetBase, threads });
    });
    this.readyPromise.catch(() => {
      this.readyPromise = null;
    });
    return this.readyPromise;
  }

  /** Transcribes one segment. Segments are processed in the order they are sent. */
  transcribe(samples: Float32Array): Promise<string> {
    const id = this.nextId++;
    return new Promise<string>((resolve, reject) => {
      this.pendingText.set(id, { resolve, reject });
      this.send({ type: 'audio', id, samples }, [samples.buffer]);
    });
  }

  /** Resolves once every segment sent so far has been transcribed. */
  flush(): Promise<void> {
    const id = this.nextId++;
    return new Promise<void>((resolve) => {
      this.pendingFlush.set(id, resolve);
      this.send({ type: 'finish', id });
    });
  }

  reset(): void {
    const id = this.nextId++;
    this.send({ type: 'reset', id });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.readyPromise = null;
  }

  private send(msg: WorkerRequest, transfer: Transferable[] = []): void {
    this.worker?.postMessage(msg, transfer);
  }
}
