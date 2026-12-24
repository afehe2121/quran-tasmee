import { alignRecitation, DEFAULT_ALIGN_OPTIONS, type WordJudgement, type WordStatus } from './align';
import { countStatuses, memorizationPercent, type StatusCounts } from './score';
import type { QuranWord } from '../quran/quran';
import { wordKeys } from '../text/normalize';

export interface WordChange {
  /** Position of the word in the selected range. */
  position: number;
  word: QuranWord;
  status: WordStatus;
  heard?: string;
  similarity?: number;
}

export interface RecitationSnapshot {
  judgements: readonly WordJudgement[];
  counts: StatusCounts;
  percent: number;
  extra: number;
  final: boolean;
}

/**
 * One recitation of a range of ayat. Recognised text is added piece by piece;
 * every piece re-aligns the whole recitation so that earlier judgements can
 * settle (for example, a word becomes missing once the reader has moved past it).
 */
export class Recitation {
  private readonly words: readonly QuranWord[];
  private readonly refKeys: readonly string[];
  private heardKeys: string[] = [];
  private judgements: WordJudgement[];
  private extraCount = 0;
  private isFinal = false;

  constructor(words: readonly QuranWord[]) {
    this.words = words;
    this.refKeys = words.map((w) => w.key);
    this.judgements = words.map(() => ({ status: 'pending' as const }));
  }

  /** Adds text recognised from the next piece of audio. Returns the words whose status changed. */
  addHeard(text: string): WordChange[] {
    if (this.isFinal) return [];
    this.heardKeys.push(...wordKeys(text));
    return this.realign();
  }

  /** Marks the recitation as finished: words not reached become missing. */
  finish(): WordChange[] {
    if (this.isFinal) return [];
    this.isFinal = true;
    return this.realign();
  }

  snapshot(): RecitationSnapshot {
    const statuses = this.judgements.map((j) => j.status);
    const counts = countStatuses(statuses);
    return {
      judgements: this.judgements,
      counts,
      percent: memorizationPercent(counts),
      extra: this.extraCount,
      final: this.isFinal,
    };
  }

  private realign(): WordChange[] {
    const result = alignRecitation(this.refKeys, this.heardKeys, {
      ...DEFAULT_ALIGN_OPTIONS,
      final: this.isFinal,
    });
    const changes: WordChange[] = [];
    result.judgements.forEach((next, position) => {
      const prev = this.judgements[position];
      const statusChanged = prev.status !== next.status;
      const heardChanged = next.status !== 'pending' && next.status !== 'correct' && prev.heard !== next.heard;
      if (statusChanged || heardChanged) {
        changes.push({ position, word: this.words[position], status: next.status, heard: next.heard, similarity: next.similarity });
      }
    });
    this.judgements = result.judgements;
    this.extraCount = result.extra;
    return changes;
  }
}
