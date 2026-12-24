import { RecitationController } from './controller';
import { STYLE_TEXT } from './styles';
import { getRangeWords, getSurahInfo, surahCount, type QuranWord } from '../quran/quran';
import type { Recitation } from '../align/recitation';
import type { WordStatus } from '../align/align';
import { memorizationPercent } from '../align/score';
import { UNSURE_MESSAGE, type TasmeeState } from '../events';

export type TasmeeMode = 'hide' | 'show';

const DEFAULT_ASSET_BASE = (() => {
  try {
    return new URL(/* @vite-ignore */ './ort/', import.meta.url).href;
  } catch {
    return './ort/';
  }
})();

const LABELS: Record<TasmeeState, string> = {
  idle: 'جاهز',
  loading: 'جاري تحميل النموذج…',
  listening: 'جاري الاستماع…',
  stopping: 'جاري الإنهاء…',
  stopped: 'تم الإيقاف',
};

/**
 * <quran-tasmee surah="2" from-ayah="1" to-ayah="5" mode="hide">
 * Shows a Quran range and checks the recitation on the device.
 * Attributes are read in the Tanzil text; the display text is never changed.
 */
export class QuranTasmeeElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['surah', 'from-ayah', 'to-ayah', 'mode', 'asset-base'];
  }

  private root: ShadowRoot;
  private textEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private scoreEl!: HTMLElement;
  private button!: HTMLButtonElement;
  private resetButton!: HTMLButtonElement;
  private controller: RecitationController | null = null;
  private words: QuranWord[] = [];
  private recitation: Recitation | null = null;
  private final = false;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
    this.root.innerHTML = `
      <style>${STYLE_TEXT}</style>
      <div class="toolbar">
        <button part="start" type="button">ابدأ القراءة</button>
        <button part="reset" type="button" class="secondary">إعادة</button>
        <span class="status" part="status"></span>
        <span class="score" part="score"></span>
      </div>
      <div class="text" part="text" lang="ar" dir="rtl"></div>
      <p class="scope-note" part="note">يتم التحقق من الكلمات فقط. لا يتم تقييم التجويد أو التشكيل.</p>
    `;
    this.textEl = this.root.querySelector('.text') as HTMLElement;
    this.statusEl = this.root.querySelector('.status') as HTMLElement;
    this.scoreEl = this.root.querySelector('.score') as HTMLElement;
    this.button = this.root.querySelector('[part="start"]') as HTMLButtonElement;
    this.resetButton = this.root.querySelector('[part="reset"]') as HTMLButtonElement;
    this.button.addEventListener('click', () => this.toggle());
    this.resetButton.addEventListener('click', () => this.reset());
    this.addEventListener('tasmee-status', () => this.refreshButton());
  }

  connectedCallback(): void {
    this.rebuild();
  }

  disconnectedCallback(): void {
    void this.stop();
  }

  attributeChangedCallback(): void {
    if (!this.isConnected) return;
    if (this.controller && this.controller.currentState === 'listening') {
      void this.stop().then(() => this.rebuild());
      return;
    }
    this.rebuild();
  }

  get surah(): number { return Number(this.getAttribute('surah') ?? 1); }
  get fromAyah(): number { return Number(this.getAttribute('from-ayah') ?? 1); }
  /** Defaults to the last ayah of the surah when the attribute is missing. */
  get toAyah(): number {
    const raw = this.getAttribute('to-ayah');
    if (raw === null) {
      const s = this.surah;
      return Number.isInteger(s) && s >= 1 && s <= surahCount() ? getSurahInfo(s).ayahCount : this.fromAyah;
    }
    return Number(raw);
  }
  get mode(): TasmeeMode { return this.getAttribute('mode') === 'show' ? 'show' : 'hide'; }

  /** The attribute range, clamped to the surah. Null when the surah number is not valid. */
  private validRange(): { surah: number; fromAyah: number; toAyah: number } | null {
    const surah = this.surah;
    if (!Number.isInteger(surah) || surah < 1 || surah > surahCount()) return null;
    const max = getSurahInfo(surah).ayahCount;
    const from = Number.isInteger(this.fromAyah) ? Math.max(1, Math.min(this.fromAyah, max)) : 1;
    const to = Number.isInteger(this.toAyah) ? Math.max(from, Math.min(this.toAyah, max)) : max;
    return { surah, fromAyah: from, toAyah: to };
  }

  /** Starts listening. Must be called from a user gesture (a click). */
  async start(): Promise<void> {
    this.ensureController();
    this.reset();
    await this.controller!.start();
    this.refreshButton();
  }

  /** Stops listening and finishes the recitation (words not reached become missing). */
  async stop(): Promise<void> {
    if (!this.controller) return;
    await this.controller.stop();
    this.refreshButton();
    this.render();
  }

  /** Clears the judgements. The model stays loaded. */
  reset(): void {
    if (this.controller?.currentState === 'listening') return;
    this.recitation = null;
    this.final = false;
    this.render();
  }

  private toggle(): void {
    if (this.controller?.currentState === 'listening') {
      void this.stop();
    } else {
      void this.start();
    }
  }

  private ensureController(): void {
    if (this.controller) return;
    const assetBase = this.getAttribute('asset-base') ?? DEFAULT_ASSET_BASE;
    this.controller = new RecitationController({
      target: this,
      assetBase,
      getRange: () => this.validRange(),
      onWords: (_changes, recitation) => {
        this.recitation = recitation;
        this.final = recitation.snapshot().final;
        this.render();
      },
    });
  }

  private refreshButton(): void {
    const state = this.controller?.currentState ?? 'idle';
    this.statusEl.textContent = LABELS[state];
    this.button.textContent = state === 'listening' ? 'أوقف' : 'ابدأ القراءة';
    this.button.disabled = state === 'loading' || state === 'stopping';
  }

  /** Recomputes the word list from the attributes and redraws. */
  private rebuild(): void {
    const range = this.validRange();
    if (!range) {
      this.textEl.innerHTML = '<p class="empty">رقم السورة غير صحيح</p>';
      this.words = [];
      return;
    }
    try {
      this.words = getRangeWords(range.surah, range.fromAyah, range.toAyah);
    } catch {
      this.words = [];
      this.textEl.innerHTML = '<p class="empty">نطاق الآيات غير صحيح</p>';
      return;
    }
    this.refreshButton();
    this.render();
  }

  private statusFor(index: number): WordStatus {
    return this.recitation?.snapshot().judgements[index]?.status ?? 'pending';
  }

  private render(): void {
    const doc = this.root.ownerDocument;
    const frag = doc.createDocumentFragment();
    const mode = this.mode;
    const final = this.final;
    let lastAyah = -1;
    this.words.forEach((w, i) => {
      if (w.ayah !== lastAyah) {
        if (lastAyah !== -1) frag.appendChild(this.ayahMark(doc, lastAyah));
        lastAyah = w.ayah;
      }
      const status = this.statusFor(i);
      const span = doc.createElement('span');
      span.className = 'word';
      span.dataset.status = status;
      const revealed = mode === 'show' || status === 'correct' || ((status === 'wrong' || status === 'missing') && final);
      if (revealed) {
        span.textContent = w.text;
      } else {
        span.textContent = '    ';
        span.dataset.status = status === 'pending' ? 'hidden' : status;
      }
      if (status === 'unsure') {
        span.title = UNSURE_MESSAGE;
        span.dataset.status = 'unsure';
      }
      frag.appendChild(span);
      if (status === 'unsure') {
        const hint = doc.createElement('span');
        hint.className = 'hint';
        hint.textContent = UNSURE_MESSAGE;
        frag.appendChild(hint);
      }
      frag.appendChild(doc.createTextNode(' '));
    });
    if (lastAyah !== -1) frag.appendChild(this.ayahMark(doc, lastAyah));
    this.textEl.replaceChildren(frag);
    this.renderScore();
  }

  private ayahMark(doc: Document, ayah: number): HTMLElement {
    const mark = doc.createElement('span');
    mark.className = 'ayah-mark';
    mark.textContent = `﴿${ayah.toLocaleString('ar-EG')}﴾`;
    return mark;
  }

  private renderScore(): void {
    if (!this.recitation) {
      this.scoreEl.textContent = '';
      return;
    }
    const snap = this.recitation.snapshot();
    const percent = memorizationPercent(snap.counts);
    this.scoreEl.textContent = `${percent}%`;
  }
}

export function defineQuranTasmee(name = 'quran-tasmee'): void {
  if (!customElements.get(name)) customElements.define(name, QuranTasmeeElement);
}
