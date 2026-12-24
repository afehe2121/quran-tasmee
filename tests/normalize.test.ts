import { describe, expect, it } from 'vitest';
import { normalizeArabic, skeleton, wordKeys } from '../src/text/normalize';
import { similarity, editDistance } from '../src/text/similarity';

describe('normalizeArabic', () => {
  it('removes harakat and the Quranic marks', () => {
    expect(normalizeArabic('بِسْمِ ٱللَّهِ')).toBe('بسم الله');
  });

  it('unifies alef forms and ta marbuta', () => {
    expect(normalizeArabic('إِيَّاكَ أَعْبُدُ')).toBe('اياك اعبد');
    expect(normalizeArabic('الصلاة')).toBe('الصلاه');
  });

  it('replaces punctuation and digits with spaces', () => {
    expect(wordKeys('الحمد ۝ لله ١ رب')).toEqual(['الحمد', 'لله', 'رب']);
  });
});

describe('wordKeys', () => {
  it('drops empty words', () => {
    expect(wordKeys('   ')).toEqual([]);
    expect(wordKeys('ء')).toEqual([]);
  });

  it('reads the common mispronunciation الرحمان as الرحمن', () => {
    expect(wordKeys('الرحمان')).toEqual(['الرحمن']);
    expect(wordKeys('الرحمن')).toEqual(['الرحمن']);
  });
});

describe('skeleton', () => {
  it('ignores alef so that alef-only differences share a skeleton', () => {
    expect(skeleton('ملك')).toBe(skeleton('مالك'));
    expect(skeleton('ملك')).not.toBe(skeleton('ملكه'));
  });
});

describe('similarity', () => {
  it('computes edit distance', () => {
    expect(editDistance('كتب', 'كتب')).toBe(0);
    expect(editDistance('كتب', 'كتر')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
  });

  it('is 1 for equal words and 1 for two empty strings', () => {
    expect(similarity('الله', 'الله')).toBe(1);
    expect(similarity('', '')).toBe(1);
  });

  it('is 1 minus distance over the longer length', () => {
    expect(similarity('abcd', 'abcx')).toBeCloseTo(0.75);
  });
});
