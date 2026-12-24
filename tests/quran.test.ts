import { describe, expect, it } from 'vitest';
import { getRangeWords, getSurahInfo, parseTanzil, surahCount, SURAH_NAMES_AR } from '../src/quran/quran';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const TANZIL_PATH = join(__dirname, '..', 'src', 'data', 'quran-uthmani.txt');

describe('Tanzil text', () => {
  it('is the file that was checked, byte for byte', () => {
    const digest = createHash('sha256').update(readFileSync(TANZIL_PATH)).digest('hex');
    expect(digest).toBe('bf4f57b968d03f4131c070b1e285da9be0e0a108a21c910e872801ca273312c8');
  });

  it('contains the 114 surahs and 6236 verses', () => {
    expect(surahCount()).toBe(114);
    const total = Array.from({ length: 114 }, (_, i) => getSurahInfo(i + 1).ayahCount).reduce((a, b) => a + b, 0);
    expect(total).toBe(6236);
    expect(SURAH_NAMES_AR).toHaveLength(114);
  });

  it('skips the copyright block when parsing', () => {
    const parsed = parseTanzil('1|1|بِسْمِ\nPLEASE DO NOT REMOVE\n');
    expect([...parsed.surahs.keys()]).toEqual([1]);
  });
});

describe('getRangeWords', () => {
  it('returns Al-Fatiha with its 7 ayat and keeps the display text', () => {
    const words = getRangeWords(1, 1, 7);
    expect(new Set(words.map((w) => w.ayah)).size).toBe(7);
    expect(words[0].text).toContain('ب');
    expect(words[0].key).toBe('بسم');
    expect(words.every((w) => w.key.length > 0)).toBe(true);
  });

  it('rejects a range outside the surah', () => {
    expect(() => getRangeWords(1, 1, 8)).toThrow(RangeError);
    expect(() => getRangeWords(115, 1, 1)).toThrow(RangeError);
  });
});
