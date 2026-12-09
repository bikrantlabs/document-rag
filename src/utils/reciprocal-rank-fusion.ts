type Ranked = { id: string };

/**
 *
 * @param lists  any array of items that must have an unique id.
 * @param param1 k - a smoothing constant(default 60), limit - number of items returned
 * @returns T - array of items
 *
 * This algorithm loops over each item in a array, and calculate the score for that `item` in every other arrays provided.
 * The score calculation function is: ∑1/(k + rank(item)). The rank(item) is the position of item(0,1,2,3...) in the array.
 *
 * See https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion
 */
export function reciprocalRankFusion<T extends Ranked>(
  lists: T[][],
  { k = 60, limit = 10 }: { k?: number; limit?: number } = {},
): (T & { rrfScore: number })[] {
  const scores = new Map<string, number>();
  const items = new Map<string, T>();

  for (const list of lists) {
    list.forEach((item, index) => {
      const rank = index + 1; // 1-based
      scores.set(item.id, (scores.get(item.id) ?? 0) + 1 / (k + rank));
      if (!items.has(item.id)) items.set(item.id, item);
    });
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, rrfScore]) => ({ ...items.get(id)!, rrfScore }));
}
