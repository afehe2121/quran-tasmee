import { describe, expect, it } from 'vitest';
import { resample } from '../src/audio/resample';
import { SpeechSegmenter } from '../src/audio/segmenter';

const RATE = 16000;

function tone(ms: number, amp = 0.3): Float32Array {
  const n = Math.round((RATE * ms) / 1000);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = amp * Math.sin((2 * Math.PI * 220 * i) / RATE);
  return out;
}

function silence(ms: number): Float32Array {
  return new Float32Array(Math.round((RATE * ms) / 1000));
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

describe('resample', () => {
  it('returns a copy when the rate is unchanged', () => {
    const x = Float32Array.from([0.1, 0.2, 0.3]);
    const out = resample(x, 16000, 16000);
    expect(out).not.toBe(x);
    expect(out[0]).toBeCloseTo(0.1);
    expect(out[2]).toBeCloseTo(0.3);
  });

  it('halves the length for 32 kHz to 16 kHz and averages pairs', () => {
    const out = resample(Float32Array.from([1, 3, 5, 7]), 32000, 16000);
    expect(Array.from(out)).toEqual([2, 6]);
  });

  it('downsamples 48 kHz to 16 kHz to one third of the length', () => {
    expect(resample(new Float32Array(4800), 48000, 16000).length).toBe(1600);
  });
});

describe('SpeechSegmenter', () => {
  it('cuts a segment at a pause after speech', () => {
    const seg = new SpeechSegmenter({ sampleRate: RATE });
    const out = seg.push(concat(silence(300), tone(1000), silence(800)));
    expect(out).toHaveLength(1);
    expect(out[0].length).toBeGreaterThan(RATE);
  });

  it('keeps a short pause inside one segment', () => {
    const seg = new SpeechSegmenter({ sampleRate: RATE });
    const out = seg.push(concat(tone(500), silence(200), tone(500), silence(800)));
    expect(out).toHaveLength(1);
  });

  it('drops a click shorter than the minimum speech length', () => {
    const seg = new SpeechSegmenter({ sampleRate: RATE });
    const out = seg.push(concat(tone(60), silence(900)));
    expect(out).toHaveLength(0);
  });

  it('cuts long speech at the maximum segment length', () => {
    const seg = new SpeechSegmenter({ sampleRate: RATE, maxSegmentMs: 2000 });
    const out = seg.push(tone(5000));
    expect(out.length).toBeGreaterThanOrEqual(2);
  });

  it('flushes speech still open when the reader stops', () => {
    const seg = new SpeechSegmenter({ sampleRate: RATE });
    expect(seg.push(tone(1000))).toHaveLength(0);
    expect(seg.flush()).toHaveLength(1);
    expect(seg.flush()).toHaveLength(0);
  });
});
