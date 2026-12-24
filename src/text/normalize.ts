/**
 * Comparison-only normalisation for Arabic words.
 *
 * The Tanzil text is never changed. These functions build the keys that
 * recognised words are compared with, so that spelling conventions (for
 * example Uthmani vs standard spelling) do not count as recitation errors.
 */

/** Harakat, Quranic marks (including the superscript alef) and tatweel. */
const MARKS = /[\p{Mn}\p{Me}ـ]/gu;

/** Letter variants unified to one form. */
const LETTER_MAP: Readonly<Record<string, string>> = {
  'ٱ': 'ا', // alef wasla
  أ: 'ا', // alef with hamza above
  إ: 'ا', // alef with hamza below
  آ: 'ا', // alef with madda
  ى: 'ي', // alef maqsura
  ة: 'ه', // ta marbuta
  ؤ: 'و', // waw with hamza
  ۥ: 'و', // small waw
  ئ: 'ي', // ya with hamza
  ۦ: 'ي', // small ya
  ء: '', // standalone hamza is dropped
};

/** Spellings of the same word that differ only in one letter. */
const WORD_VARIANTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/رحمان/g, 'رحمن'], // الرحمان (plain alef) is read as الرحمن
];

/** Normalises a text and returns its words, with spaces between them. */
export function normalizeArabic(text: string): string {
  let mapped = '';
  for (const ch of text.normalize('NFC').replace(MARKS, '')) {
    mapped += LETTER_MAP[ch] ?? ch;
  }
  return mapped.replace(/[\p{P}\p{S}\p{N}\p{Z}\p{Cf}]+/gu, ' ').trim();
}

/** Comparison keys for a text, one per word, with empty words removed. */
export function wordKeys(text: string): string[] {
  return normalizeArabic(text)
    .split(' ')
    .filter((w) => w.length > 0)
    .map((w) => {
      let key = w;
      for (const [pattern, replacement] of WORD_VARIANTS) {
        key = key.replace(pattern, replacement);
      }
      return key;
    });
}

/** Key without alef. Words that differ only in alef share a skeleton. */
export function skeleton(key: string): string {
  return key.replace(/ا/g, '');
}
