import type { WordStatus } from './align/align';
import type { StatusCounts } from './align/score';

export type TasmeeState = 'idle' | 'loading' | 'listening' | 'stopping' | 'stopped';

export type TasmeeErrorCode = 'model-load-failed' | 'mic-denied' | 'mic-unavailable' | 'unsupported' | 'recognition-failed' | 'invalid-range';

/** Model download or load progress. percent is 0 to 100 when the browser knows it. */
export interface TasmeeProgressDetail {
  status: string;
  file?: string;
  percent?: number;
}

export interface TasmeeStatusDetail {
  state: TasmeeState;
}

/** A word whose status changed to correct, wrong or missing. Unsure words use tasmee-unsure. */
export interface TasmeeWordDetail {
  surah: number;
  ayah: number;
  /** Position inside the ayah, starting at 0. */
  wordIndex: number;
  /** Position inside the selected range, starting at 0. */
  position: number;
  word: string;
  status: Exclude<WordStatus, 'pending' | 'unsure'>;
  /** What the recogniser heard in place of this word, when it heard something. */
  heard?: string;
  similarity?: number;
}

export interface TasmeeUnsureDetail extends Omit<TasmeeWordDetail, 'status'> {
  status: 'unsure';
  /** Always the Arabic prompt "أعد القراءة" (read it again). Unsure is never counted as wrong. */
  message: string;
}

export interface TasmeeResultWord {
  surah: number;
  ayah: number;
  wordIndex: number;
  status: WordStatus;
}

export interface TasmeeResultDetail {
  surah: number;
  fromAyah: number;
  toAyah: number;
  /** false while listening; true once the reader has stopped. */
  final: boolean;
  /** round(100 * correct / total) over the selected range. */
  percent: number;
  counts: StatusCounts;
  /** Number of wrong plus missing words. */
  errors: number;
  /** Number of unsure words. */
  unsure: number;
  /** Heard words that did not match any word in the range (ignored in the score). */
  extra: number;
  words: TasmeeResultWord[];
}

export interface TasmeeErrorDetail {
  code: TasmeeErrorCode;
  message: string;
}

export interface TasmeeEventMap {
  'tasmee-progress': TasmeeProgressDetail;
  'tasmee-status': TasmeeStatusDetail;
  'tasmee-word': TasmeeWordDetail;
  'tasmee-unsure': TasmeeUnsureDetail;
  'tasmee-result': TasmeeResultDetail;
  'tasmee-error': TasmeeErrorDetail;
}

export const UNSURE_MESSAGE = 'أعد القراءة';

/** Dispatches a bubbling, composed CustomEvent so that it crosses the shadow boundary. */
export function emit<K extends keyof TasmeeEventMap>(target: EventTarget, name: K, detail: TasmeeEventMap[K]): void {
  target.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
}
