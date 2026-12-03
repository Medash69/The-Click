import type { Product, TimelineEntry, Year } from '../../data/museum';

export function compareEras(
  product: Product,
  initial: Year,
  comparison: Year,
): readonly [TimelineEntry, TimelineEntry] | undefined {
  const first = product.timeline.find((entry) => entry.year === initial);
  const second = product.timeline.find((entry) => entry.year === comparison);
  return first && second ? [first, second] : undefined;
}
