export type WorkerRequest =
  | { type: 'load'; id: number; assetBase: string; threads: number }
  | { type: 'audio'; id: number; samples: Float32Array }
  | { type: 'finish'; id: number }
  | { type: 'reset'; id: number };

export type WorkerResponse =
  | { type: 'progress'; id: number; status: string; file?: string; percent?: number }
  | { type: 'ready'; id: number }
  | { type: 'text'; id: number; text: string }
  | { type: 'flushed'; id: number }
  | { type: 'error'; id: number; code: 'model-load-failed' | 'recognition-failed'; message: string };
