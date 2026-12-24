import { Recognizer } from '../asr/client';
import { startCapture, type CaptureHandle } from '../audio/capture';
import { resample } from '../audio/resample';
import { SpeechSegmenter } from '../audio/segmenter';
import { Recitation, type WordChange } from '../align/recitation';
import { getRangeWords, type QuranWord } from '../quran/quran';
import { SAMPLE_RATE } from '../model';
import { emit, UNSURE_MESSAGE, type TasmeeErrorCode, type TasmeeState, type TasmeeResultDetail, type TasmeeWordDetail } from '../events';

export interface ControllerOptions {
  target: EventTarget;
  assetBase: string;
  getRange: () => { surah: number; fromAyah: number; toAyah: number } | null;
  onWords: (changes: WordChange[], recitation: Recitation) => void;
}

/**
 * Runs one recitation: microphone, speech segments, recogniser and aligner.
 * It only reports through events and callbacks; the element draws the words.
 */
export class RecitationController {
  private readonly opts: ControllerOptions;
  private readonly recognizer: Recognizer;
  private capture: CaptureHandle | null = null;
  private segmenter: SpeechSegmenter | null = null;
  private recitation: Recitation | null = null;
  private words: QuranWord[] = [];
  private range: { surah: number; fromAyah: number; toAyah: number } | null = null;
  private state: TasmeeState = 'idle';
  private chain: Promise<void> = Promise.resolve();

  constructor(opts: ControllerOptions) {
    this.opts = opts;
    this.recognizer = new Recognizer({
      onProgress: (p) => emit(opts.target, 'tasmee-progress', p),
      onError: (e) => this.fail(e.code),
    });
  }

  get currentState(): TasmeeState {
    return this.state;
  }

  get currentRecitation(): Recitation | null {
    return this.recitation;
  }

  async start(): Promise<void> {
    if (this.state === 'listening' || this.state === 'loading') return;
    if (typeof AudioWorkletNode === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.fail('unsupported');
      return;
    }
    const range = this.opts.getRange();
    if (!range) {
      this.fail('invalid-range');
      return;
    }
    this.range = range;
    this.words = getRangeWords(range.surah, range.fromAyah, range.toAyah);
    this.recitation = new Recitation(this.words);
    this.setState('loading');
    try {
      await this.recognizer.load(this.opts.assetBase);
    } catch {
      // The recogniser has already reported the error through onError.
      this.setState('stopped');
      return;
    }
    // Words from a previous run are cleared before a new run starts.
    this.emitResult(false);
    try {
      this.capture = await startCapture((samples, rate) => this.onAudio(samples, rate));
    } catch (err) {
      const denied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      this.setState('stopped');
      return void this.fail(denied ? 'mic-denied' : 'mic-unavailable');
    }
    this.segmenter = new SpeechSegmenter({ sampleRate: SAMPLE_RATE });
    this.setState('listening');
  }

  async stop(): Promise<void> {
    if (this.state !== 'listening') return;
    this.setState('stopping');
    const capture = this.capture;
    this.capture = null;
    await capture?.stop();
    const tail = this.segmenter?.flush() ?? [];
    this.segmenter = null;
    for (const seg of tail) this.enqueueSegment(seg);
    this.chain = this.chain.then(() => this.recognizer.flush());
    await this.chain;
    const changes = this.recitation?.finish() ?? [];
    if (this.recitation) this.opts.onWords(changes, this.recitation);
    this.dispatchChanges(changes);
    this.emitResult(true);
    this.setState('stopped');
  }

  dispose(): void {
    void this.capture?.stop();
    this.capture = null;
    this.segmenter = null;
    this.recognizer.dispose();
  }

  private onAudio(samples: Float32Array, rate: number): void {
    if (!this.segmenter) return;
    const mono16 = resample(samples, rate, SAMPLE_RATE);
    for (const seg of this.segmenter.push(mono16)) this.enqueueSegment(seg);
  }

  private enqueueSegment(seg: Float32Array): void {
    this.chain = this.chain.then(async () => {
      try {
        const text = await this.recognizer.transcribe(seg);
        if (!this.recitation) return;
        const changes = this.recitation.addHeard(text);
        this.opts.onWords(changes, this.recitation);
        this.dispatchChanges(changes);
        this.emitResult(false);
      } catch {
        // The recogniser has already reported the error through onError.
      }
    });
  }

  private dispatchChanges(changes: WordChange[]): void {
    const t = this.opts.target;
    for (const c of changes) {
      const base = {
        surah: c.word.surah,
        ayah: c.word.ayah,
        wordIndex: c.word.wordIndex,
        position: c.position,
        word: c.word.text,
      };
      if (c.status === 'pending') continue;
      if (c.status === 'unsure') {
        emit(t, 'tasmee-unsure', { ...base, status: 'unsure', heard: c.heard, similarity: c.similarity, message: UNSURE_MESSAGE });
      } else if (c.status === 'correct') {
        emit(t, 'tasmee-word', { ...base, status: 'correct' } satisfies TasmeeWordDetail);
      } else {
        emit(t, 'tasmee-word', { ...base, status: c.status, heard: c.heard, similarity: c.similarity });
      }
    }
  }

  private emitResult(final: boolean): void {
    const r = this.recitation;
    if (!r) return;
    const snap = r.snapshot();
    const range = this.range;
    if (!range) return;
    const detail: TasmeeResultDetail = {
      surah: range.surah,
      fromAyah: range.fromAyah,
      toAyah: range.toAyah,
      final,
      percent: snap.percent,
      counts: snap.counts,
      errors: snap.counts.wrong + snap.counts.missing,
      unsure: snap.counts.unsure,
      extra: snap.extra,
      words: this.words.map((w, i) => ({ surah: w.surah, ayah: w.ayah, wordIndex: w.wordIndex, status: snap.judgements[i].status })),
    };
    emit(this.opts.target, 'tasmee-result', detail);
  }

  private setState(state: TasmeeState): void {
    this.state = state;
    emit(this.opts.target, 'tasmee-status', { state });
  }

  /** Reports an error with a short Arabic message. Raw browser or library text is never shown. */
  private fail(code: TasmeeErrorCode): void {
    emit(this.opts.target, 'tasmee-error', { code, message: ERROR_MESSAGES[code] });
  }
}

export const ERROR_MESSAGES: Record<TasmeeErrorCode, string> = {
  'model-load-failed': 'تعذر تحميل نموذج التعرف على الكلام. تحقق من الاتصال ثم أعد المحاولة.',
  'mic-denied': 'لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح ثم أعد المحاولة.',
  'mic-unavailable': 'لا يوجد ميكروفون متاح أو تعذر تشغيله.',
  unsupported: 'هذا المتصفح لا يدعم التسجيل من الميكروفون.',
  'recognition-failed': 'تعذر التعرف على هذا المقطع. حاول مرة أخرى.',
  'invalid-range': 'رقم السورة أو نطاق الآيات غير صحيح.',
};
