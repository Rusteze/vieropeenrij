import { normalizeResponse } from "@/lib/text";

type TopItem = { word: string };

export type TopMatchResult = {
  rank: number | null;
  isFuzzy: boolean;
  matchedWord: string | null;
};

function damerauLevenshtein(a: string, b: string): number {
  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );

  for (let i = 0; i <= a.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }

  return matrix[a.length][b.length];
}

function typoThreshold(wordLength: number): number {
  if (wordLength <= 4) return 1;
  if (wordLength <= 8) return 2;
  return 2;
}

export function findTopMatch(answer: string, top: TopItem[]): TopMatchResult {
  const normalizedAnswer = normalizeResponse(answer);
  if (!normalizedAnswer || top.length === 0) {
    return { rank: null, isFuzzy: false, matchedWord: null };
  }

  const exactIndex = top.findIndex(
    (item) => normalizeResponse(item.word) === normalizedAnswer,
  );
  if (exactIndex >= 0) {
    return { rank: exactIndex + 1, isFuzzy: false, matchedWord: top[exactIndex].word };
  }

  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let i = 0; i < top.length; i += 1) {
    const candidate = normalizeResponse(top[i].word);
    const distance = damerauLevenshtein(normalizedAnswer, candidate);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }

  if (bestIndex === -1) {
    return { rank: null, isFuzzy: false, matchedWord: null };
  }

  const threshold = typoThreshold(normalizedAnswer.length);
  const candidateWord = normalizeResponse(top[bestIndex].word);
  const relativeDistance = bestDistance / Math.max(normalizedAnswer.length, candidateWord.length, 1);

  if (bestDistance <= threshold && relativeDistance <= 0.34) {
    return {
      rank: bestIndex + 1,
      isFuzzy: true,
      matchedWord: top[bestIndex].word,
    };
  }

  return { rank: null, isFuzzy: false, matchedWord: null };
}
