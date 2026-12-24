import { defineQuranTasmee, QuranTasmeeElement, type TasmeeMode } from './element/quran-tasmee';

export { QuranTasmeeElement, defineQuranTasmee };
export type { TasmeeMode };
export * from './events';
export { alignRecitation, DEFAULT_ALIGN_OPTIONS } from './align/align';
export type { WordStatus, AlignOptions, WordJudgement } from './align/align';
export { countStatuses, memorizationPercent } from './align/score';
export type { StatusCounts } from './align/score';
export { getRangeWords, getSurahInfo, surahCount } from './quran/quran';
export type { QuranWord, SurahInfo } from './quran/quran';
export { MODEL_REPO, MODEL_REVISION, MODEL_DTYPE } from './model';

defineQuranTasmee();

declare global {
  interface HTMLElementTagNameMap {
    'quran-tasmee': QuranTasmeeElement;
  }
  interface HTMLElementEventMap {
    'tasmee-progress': CustomEvent<import('./events').TasmeeProgressDetail>;
    'tasmee-status': CustomEvent<import('./events').TasmeeStatusDetail>;
    'tasmee-word': CustomEvent<import('./events').TasmeeWordDetail>;
    'tasmee-unsure': CustomEvent<import('./events').TasmeeUnsureDetail>;
    'tasmee-result': CustomEvent<import('./events').TasmeeResultDetail>;
    'tasmee-error': CustomEvent<import('./events').TasmeeErrorDetail>;
  }
}
