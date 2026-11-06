/**
 * Median of independent price sources, with staleness and deviation guards.
 *
 * Each quote is { source, price, timestamp, maxAge } (seconds). Quotes older
 * than their maxAge are dropped. Quotes further than maxDeviation from the
 * median are dropped. With exactly two fresh sources the median is their
 * midpoint and a large gap cannot tell which one is wrong, so the function
 * fails closed. Below the quorum the price is null.
 */

export function median(values) {
  const v = [...values].sort((a, b) => a - b)
  if (v.length === 0) return null
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/**
 * @param {{ source: string, price: number|null, timestamp?: number, maxAge?: number }[]} quotes
 * @param {{ now?: number, maxDeviation?: number, quorum?: number }} [options]
 * @returns {{ price: number|null, kept: object[], dropped: object[], reason: string|null }}
 */
export function medianOfSources(quotes, options = {}) {
  const { now, maxDeviation = 0.02, quorum = 1 } = options
  const dropped = []
  const fresh = []
  for (const q of quotes) {
    if (q.price === null || q.price === undefined || !Number.isFinite(Number(q.price))) {
      dropped.push({ ...q, why: 'no price' })
      continue
    }
    const age = now !== undefined && q.timestamp !== undefined ? now - q.timestamp : null
    if (q.maxAge !== undefined && age !== null && age > q.maxAge) {
      dropped.push({ ...q, age, why: 'stale' })
      continue
    }
    fresh.push({ ...q, price: Number(q.price), age })
  }
  if (fresh.length === 0) return { price: null, kept: [], dropped, reason: 'no fresh source' }

  const m0 = median(fresh.map((q) => q.price))
  if (fresh.length === 2) {
    const gap = Math.abs(fresh[0].price - fresh[1].price) / m0
    if (gap > 2 * maxDeviation) {
      return {
        price: null,
        kept: [],
        dropped: [...dropped, ...fresh.map((q) => ({ ...q, why: 'two sources disagree' }))],
        reason: 'two sources disagree',
      }
    }
    if (quorum > 2) return { price: null, kept: fresh, dropped, reason: `quorum ${quorum} not met` }
    return { price: m0, kept: fresh, dropped, reason: null }
  }

  const kept = []
  for (const q of fresh) {
    const deviation = Math.abs(q.price - m0) / m0
    if (deviation > maxDeviation) dropped.push({ ...q, deviation, why: 'too far from median' })
    else kept.push({ ...q, deviation })
  }
  if (kept.length < quorum) return { price: null, kept, dropped, reason: `quorum ${quorum} not met` }
  return { price: median(kept.map((q) => q.price)), kept, dropped, reason: null }
}
