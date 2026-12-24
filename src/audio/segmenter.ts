export interface SegmenterOptions {
  sampleRate: number;
  /** Silence after speech that ends a segment. */
  endSilenceMs: number;
  /** Segments are cut at this length even if the speaker has not paused. */
  maxSegmentMs: number;
  /** Segments with less speech than this are dropped (coughs, clicks). */
  minSpeechMs: number;
  /** Analysis frame length. */
  frameMs: number;
  /** Minimum RMS level that counts as speech. */
  minRms: number;
}

export const DEFAULT_SEGMENTER: SegmenterOptions = {
  sampleRate: 16000,
  endSilenceMs: 600,
  maxSegmentMs: 10000,
  minSpeechMs: 300,
  frameMs: 30,
  minRms: 0.012,
};

/**
 * Cuts a continuous audio stream into segments at pauses. Each segment is
 * sent to the recogniser as one piece, so words are not cut in half.
 * Pure: no timers, no browser APIs.
 */
export class SpeechSegmenter {
  private readonly options: SegmenterOptions;
  private readonly frameSize: number;
  private pending: Float32Array[] = [];
  private pendingSamples = 0;
  private speechSamples = 0;
  private silenceSamples = 0;
  private noiseRms = 0.005;
  private remainder = new Float32Array(0);

  constructor(options: Partial<SegmenterOptions> = {}) {
    this.options = { ...DEFAULT_SEGMENTER, ...options };
    this.frameSize = Math.round((this.options.sampleRate * this.options.frameMs) / 1000);
  }

  /** Feeds samples (at the configured rate). Returns the segments that are complete. */
  push(samples: Float32Array): Float32Array[] {
    const joined = new Float32Array(this.remainder.length + samples.length);
    joined.set(this.remainder, 0);
    joined.set(samples, this.remainder.length);
    const complete: Float32Array[] = [];
    let offset = 0;
    while (offset + this.frameSize <= joined.length) {
      const frame = joined.subarray(offset, offset + this.frameSize);
      offset += this.frameSize;
      const segment = this.processFrame(frame);
      if (segment) complete.push(segment);
    }
    this.remainder = joined.slice(offset);
    return complete;
  }

  /** Ends the current segment, if it contains enough speech. Used when the reader stops. */
  flush(): Float32Array[] {
    const segment = this.emit();
    return segment ? [segment] : [];
  }

  private processFrame(frame: Float32Array): Float32Array | null {
    const rms = Math.sqrt(frame.reduce((acc, x) => acc + x * x, 0) / frame.length);
    const threshold = Math.max(this.options.minRms, this.noiseRms * 3);
    const isSpeech = rms >= threshold;
    if (!isSpeech) this.noiseRms = 0.98 * this.noiseRms + 0.02 * rms;
    const duration = this.pendingSamples + frame.length;

    if (isSpeech) {
      this.pending.push(frame.slice());
      this.pendingSamples += frame.length;
      this.speechSamples += frame.length;
      this.silenceSamples = 0;
    } else if (this.speechSamples > 0) {
      this.pending.push(frame.slice());
      this.pendingSamples += frame.length;
      this.silenceSamples += frame.length;
    }

    if (this.speechSamples > 0 && this.silenceSamples >= this.msToSamples(this.options.endSilenceMs)) {
      return this.emit();
    }
    if (this.speechSamples > 0 && duration >= this.msToSamples(this.options.maxSegmentMs)) {
      return this.emit();
    }
    return null;
  }

  private emit(): Float32Array | null {
    const enough = this.speechSamples >= this.msToSamples(this.options.minSpeechMs);
    const out = new Float32Array(this.pendingSamples);
    let offset = 0;
    for (const part of this.pending) {
      out.set(part, offset);
      offset += part.length;
    }
    this.pending = [];
    this.pendingSamples = 0;
    this.speechSamples = 0;
    this.silenceSamples = 0;
    return enough ? out : null;
  }

  private msToSamples(ms: number): number {
    return Math.round((this.options.sampleRate * ms) / 1000);
  }
}
