import { similarity } from '../text/similarity';
import { skeleton } from '../text/normalize';

export type WordStatus = 'pending' | 'correct' | 'unsure' | 'wrong' | 'missing';

export interface AlignOptions {
  /** Below this similarity a word is judged wrong. Between this and 1 it is unsure. */
  unsureMinSimilarity: number;
  /** When true, reference words after the last heard word are missing, not pending. */
  final: boolean;
}

export const DEFAULT_ALIGN_OPTIONS: AlignOptions = {
  unsureMinSimilarity: 0.6,
  final: false,
};

export interface WordJudgement {
  status: WordStatus;
  /** The recognised word this reference word was matched to, if any. */
  heard?: string;
  /** Similarity of the match, 0 to 1, when a word was matched. */
  similarity?: number;
}

export interface AlignResult {
  judgements: WordJudgement[];
  /** Heard words that matched no reference word (for example, repeats). */
  extra: number;
}

const INSERT_COST = 1;
const DELETE_COST = 1;

/** Cost of matching a reference key with a heard key: exact is 0, otherwise 1 - similarity. */
function substitutionCost(ref: string, heard: string): number {
  return ref === heard ? 0 : 1 - similarity(ref, heard);
}

/**
 * Aligns the reference words of the selected range with the words heard so far.
 *
 * Classification of each reference word that was matched to a heard word:
 * - exact key match: correct;
 * - close but not exact (including alef-only differences): unsure;
 * - far apart (similarity below the threshold): wrong.
 * A reference word skipped between two matched words is missing. Reference words
 * after the last heard word are pending until the recitation is final.
 */
export function alignRecitation(
  refKeys: readonly string[],
  heardKeys: readonly string[],
  options: AlignOptions = DEFAULT_ALIGN_OPTIONS,
): AlignResult {
  const n = refKeys.length;
  const m = heardKeys.length;
  const cost: Float64Array[] = [];
  for (let i = 0; i <= n; i++) cost.push(new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) cost[i][0] = cost[i - 1][0] + DELETE_COST;
  for (let j = 1; j <= m; j++) cost[0][j] = cost[0][j - 1] + INSERT_COST;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diagonal = cost[i - 1][j - 1] + substitutionCost(refKeys[i - 1], heardKeys[j - 1]);
      const deletion = cost[i - 1][j] + DELETE_COST;
      const insertion = cost[i][j - 1] + INSERT_COST;
      cost[i][j] = Math.min(diagonal, deletion, insertion);
    }
  }

  const judgements: WordJudgement[] = new Array(n);
  let extra = 0;
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const sub = substitutionCost(refKeys[i - 1], heardKeys[j - 1]);
      if (cost[i][j] === cost[i - 1][j - 1] + sub) {
        judgements[i - 1] = judgeMatch(refKeys[i - 1], heardKeys[j - 1], options);
        i--;
        j--;
        continue;
      }
    }
    if (i > 0 && cost[i][j] === cost[i - 1][j] + DELETE_COST) {
      // Every heard word is used before this point only when j is the full length.
      const trailing = j === m;
      judgements[i - 1] = {
        status: trailing && !options.final ? 'pending' : 'missing',
      };
      i--;
      continue;
    }
    extra++;
    j--;
  }
  return { judgements, extra };
}

function judgeMatch(ref: string, heard: string, options: AlignOptions): WordJudgement {
  const sim = similarity(ref, heard);
  if (ref === heard) return { status: 'correct', heard, similarity: 1 };
  if (sim >= options.unsureMinSimilarity || skeleton(ref) === skeleton(heard)) {
    return { status: 'unsure', heard, similarity: sim };
  }
  return { status: 'wrong', heard, similarity: sim };
}
