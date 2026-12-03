type SizeEntry = Pick<PerformanceResourceTiming, 'transferSize' | 'encodedBodySize' | 'decodedBodySize'> & { deliveryType?: string }

export function getBudget(previous: number | null, floor: number) {
  return previous === null ? null : Math.max(floor, Math.floor(previous * 2 / 3))
}

export function bytesFor(entry: SizeEntry) {
  const { transferSize: transferred, encodedBodySize: encoded, decodedBodySize: decoded } = entry
  const cache = transferred === 0 && (decoded > 0 || encoded > 0 || entry.deliveryType === 'cache')
  return { transferred, encoded, decoded, cache, known: transferred > 0 || cache }
}

export function measureEntries(entries: SizeEntry[]) {
  return entries.reduce((totals, entry) => {
    const result = bytesFor(entry)
    totals.transferred += result.transferred
    totals.encoded += result.encoded
    totals.decoded += result.decoded
    totals.cache += Number(result.cache)
    totals.unknown += Number(!result.known)
    return totals
  }, { transferred: 0, encoded: 0, decoded: 0, cache: 0, unknown: 0 })
}
