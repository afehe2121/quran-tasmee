import { describe, expect, it } from 'vitest';
import { Recitation } from '../src/align/recitation';
import { getRangeWords } from '../src/quran/quran';

describe('Recitation', () => {
  const words = getRangeWords(1, 1, 2);

  it('reports only the words whose status changed', () => {
    const r = new Recitation(words);
    const first = r.addHeard('بِسْمِ ٱللَّهِ');
    expect(first.map((c) => c.status)).toEqual(['correct', 'correct']);
    expect(r.addHeard('الرحمن')).toHaveLength(1);
    expect(r.snapshot().percent).toBe(38); // 3 of 8 words
    expect(r.snapshot().final).toBe(false);
  });

  it('settles pending words to missing on finish', () => {
    const r = new Recitation(words);
    r.addHeard('بسم الله');
    expect(r.snapshot().counts.pending).toBe(words.length - 2);
    r.finish();
    const snap = r.snapshot();
    expect(snap.final).toBe(true);
    expect(snap.counts.pending).toBe(0);
    expect(snap.counts.missing).toBe(words.length - 2);
  });

  it('ignores text after finish', () => {
    const r = new Recitation(words);
    r.finish();
    expect(r.addHeard('بسم')).toEqual([]);
  });
});
