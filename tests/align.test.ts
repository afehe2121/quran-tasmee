import { describe, expect, it } from 'vitest';
import { alignRecitation, DEFAULT_ALIGN_OPTIONS } from '../src/align/align';
import { countStatuses, memorizationPercent } from '../src/align/score';

const ref = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

function statuses(heard: string[], final = false): string[] {
  return alignRecitation(ref, heard, { ...DEFAULT_ALIGN_OPTIONS, final }).judgements.map((j) => j.status);
}

describe('alignRecitation', () => {
  it('marks exact matches correct', () => {
    expect(statuses(['بسم', 'الله', 'الرحمن', 'الرحيم'])).toEqual(['correct', 'correct', 'correct', 'correct']);
  });

  it('leaves unreached words pending until the recitation is final', () => {
    expect(statuses(['بسم', 'الله'])).toEqual(['correct', 'correct', 'pending', 'pending']);
    expect(statuses(['بسم', 'الله'], true)).toEqual(['correct', 'correct', 'missing', 'missing']);
  });

  it('marks a skipped word in the middle missing', () => {
    expect(statuses(['بسم', 'الرحمن', 'الرحيم'])).toEqual(['correct', 'missing', 'correct', 'correct']);
  });

  it('marks a clearly different word wrong', () => {
    const result = alignRecitation(['بسم', 'الله', 'الرحمن'], ['بسم', 'كتاب', 'الرحمن'], DEFAULT_ALIGN_OPTIONS);
    expect(result.judgements[1].status).toBe('wrong');
    expect(result.judgements[1].heard).toBe('كتاب');
    expect(result.judgements[1].similarity).toBeLessThan(0.6);
  });

  it('marks a close but different word unsure, never wrong', () => {
    const result = alignRecitation(['الكتاب'], ['الكتاد'], DEFAULT_ALIGN_OPTIONS);
    expect(result.judgements[0].status).toBe('unsure');
  });

  it('marks alef-only differences unsure', () => {
    const result = alignRecitation(['ملك'], ['مالك'], DEFAULT_ALIGN_OPTIONS);
    expect(result.judgements[0].status).toBe('unsure');
  });

  it('counts extra heard words without judging the reference', () => {
    const result = alignRecitation(['بسم', 'الله'], ['بسم', 'يا', 'الله'], DEFAULT_ALIGN_OPTIONS);
    expect(result.extra).toBe(1);
    expect(result.judgements.map((j) => j.status)).toEqual(['correct', 'correct']);
  });

  it('handles empty input on both sides', () => {
    expect(alignRecitation([], [], DEFAULT_ALIGN_OPTIONS)).toEqual({ judgements: [], extra: 0 });
    expect(alignRecitation(ref, [], { ...DEFAULT_ALIGN_OPTIONS, final: true }).judgements.every((j) => j.status === 'missing')).toBe(true);
  });
});

describe('score', () => {
  it('counts statuses and computes the percentage over all words', () => {
    const counts = countStatuses(['correct', 'correct', 'unsure', 'wrong', 'missing', 'pending']);
    expect(counts).toEqual({ total: 6, correct: 2, unsure: 1, wrong: 1, missing: 1, pending: 1 });
    expect(memorizationPercent(counts)).toBe(33);
  });

  it('rounds to a whole number and gives 0 for an empty range', () => {
    expect(memorizationPercent({ total: 3, correct: 2 })).toBe(67);
    expect(memorizationPercent({ total: 0, correct: 0 })).toBe(0);
  });
});
