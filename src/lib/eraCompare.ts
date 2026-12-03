import type { Product, TimelineEntry, Year } from '../../data/museum';

export function compareEras(
  product: Product,
  initial: Year,
  comparison: Year,
): readonly [TimelineEntry, TimelineEntry] | undefined {
  const { timeline } = product;

  for (let index = 0; index < timeline.length; index += 1) {
    const entry = timeline[index];
    const year = entry.year;
    if (year !== initial && year !== comparison) continue;
    if (initial === comparison) return [entry, entry];

    const initialFound = year === initial;
    const remaining = initialFound ? comparison : initial;
    // Continue after the first match. Earlier entries cannot match the remaining year.
    for (let next = index + 1; next < timeline.length; next += 1) {
      const candidate = timeline[next];
      if (candidate.year === remaining) return initialFound ? [entry, candidate] : [candidate, entry];
    }
    return undefined;
  }

  return undefined;
}
