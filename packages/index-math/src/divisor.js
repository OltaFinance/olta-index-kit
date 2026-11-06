/**
 * Divisor-based index level and multi-asset net asset value.
 *
 * Level = sum(quantity_i * price_i) / divisor
 *
 * The divisor is set once at the base date so the index starts at a chosen
 * base level, then adjusted at each rebalance so the level does not jump when
 * quantities change at unchanged prices. This is the usual convention of
 * index providers.
 *
 * Coverage renormalisation: when some prices are missing, the level is
 * computed on the covered assets and divided by the covered share of the
 * reference weights. Below a minimum coverage the function returns null
 * (fail closed) instead of a misleading number.
 *
 * Numbers are IEEE 754 doubles. Onchain code should use fixed-point integers
 * with explicit rounding.
 */

function isPrice(p) {
  return p !== null && p !== undefined && Number.isFinite(Number(p))
}

/** Value of a basket: sum of quantity times price over the given assets. */
export function basketValue(quantities, prices, assets = Object.keys(quantities)) {
  return assets.reduce((sum, a) => sum + Number(quantities[a]) * Number(prices[a]), 0)
}

/** Divisor that makes the basket start at `baseLevel`. */
export function initialDivisor(quantities, prices, baseLevel = 1000) {
  if (!(baseLevel > 0)) throw new Error('baseLevel must be positive')
  const v = basketValue(quantities, prices)
  if (!(v > 0)) throw new Error('basket value must be positive')
  return v / baseLevel
}

/** Value share of each asset, used as reference weights for coverage. */
export function valueWeights(quantities, prices) {
  const v = basketValue(quantities, prices)
  return Object.fromEntries(
    Object.keys(quantities).map((a) => [a, (Number(quantities[a]) * Number(prices[a])) / v]),
  )
}

/**
 * Index level.
 * @param {Record<string, number>} quantities
 * @param {Record<string, number|null>} prices
 * @param {number} divisor
 * @param {{ referenceWeights?: Record<string, number>, minCoverage?: number }} [options]
 * @returns {{ level: number|null, coverage: number|null, missing: string[], reason?: string }}
 */
export function indexLevel(quantities, prices, divisor, options = {}) {
  if (!(divisor > 0)) throw new Error('divisor must be positive')
  const { referenceWeights = null, minCoverage = 0.95 } = options
  const assets = Object.keys(quantities)
  const covered = assets.filter((a) => isPrice(prices[a]))
  const missing = assets.filter((a) => !covered.includes(a))
  if (missing.length === 0) {
    return { level: basketValue(quantities, prices, assets) / divisor, coverage: 1, missing }
  }
  if (!referenceWeights) {
    return { level: null, coverage: null, missing, reason: 'missing price and no reference weights' }
  }
  const coverage = covered.reduce((s, a) => s + (referenceWeights[a] || 0), 0)
  if (coverage < minCoverage) {
    return { level: null, coverage, missing, reason: `coverage ${coverage} below ${minCoverage}` }
  }
  return { level: basketValue(quantities, prices, covered) / divisor / coverage, coverage, missing }
}

/**
 * Divisor after a composition change, so the level is continuous:
 * D' = D * V_after / V_before, both valued at the same prices.
 */
export function adjustDivisor(divisor, quantitiesBefore, quantitiesAfter, prices) {
  const before = basketValue(quantitiesBefore, prices)
  if (!(before > 0)) throw new Error('value before rebalance must be positive')
  return divisor * (basketValue(quantitiesAfter, prices) / before)
}

/**
 * Index series across a list of steps. The divisor is adjusted only when the
 * quantities change, so the level moves with prices alone.
 * @param {{ label: string, quantities: Record<string, number>, prices: Record<string, number> }[]} steps
 * @param {number} [baseLevel]
 */
export function divisorSeries(steps, baseLevel = 1000) {
  if (!steps.length) return []
  let divisor = initialDivisor(steps[0].quantities, steps[0].prices, baseLevel)
  let previous = steps[0].quantities
  return steps.map((step, i) => {
    const changed = i > 0 && JSON.stringify(step.quantities) !== JSON.stringify(previous)
    if (changed) divisor = adjustDivisor(divisor, previous, step.quantities, step.prices)
    previous = step.quantities
    return {
      label: step.label,
      divisor,
      divisorAdjusted: changed,
      level: basketValue(step.quantities, step.prices) / divisor,
    }
  })
}

/**
 * Net asset value per share of a multi-asset vault, computed offchain from
 * the vault holdings and a price per asset.
 * @param {Record<string, number>} holdings quantity of each asset held by the vault
 * @param {Record<string, number>} prices price of each asset in the quote currency
 * @param {number} totalShares shares outstanding
 */
export function navPerShare(holdings, prices, totalShares) {
  if (!(totalShares > 0)) throw new Error('totalShares must be positive')
  for (const a of Object.keys(holdings)) {
    if (!isPrice(prices[a])) throw new Error(`no price for ${a}`)
  }
  const nav = basketValue(holdings, prices)
  return { nav, navPerShare: nav / totalShares }
}
