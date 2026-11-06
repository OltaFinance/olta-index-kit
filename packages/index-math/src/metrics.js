/**
 * Descriptive statistics on a level series. These functions describe past
 * values. They say nothing about future values.
 */

/** Simple returns from a level series. */
export function returnsFromLevels(levels) {
  const out = []
  for (let i = 1; i < levels.length; i++) out.push(levels[i] / levels[i - 1] - 1)
  return out
}

/** Total change from first to last level. */
export function totalChange(levels) {
  if (levels.length < 2) return 0
  return levels[levels.length - 1] / levels[0] - 1
}

/** Sample standard deviation of returns, scaled by sqrt(periodsPerYear). */
export function annualizedVolatility(returns, periodsPerYear = 365) {
  const n = returns.length
  if (n < 2) return 0
  const mean = returns.reduce((s, r) => s + r, 0) / n
  const variance = returns.reduce((s, r) => s + (r - mean) ** 2, 0) / (n - 1)
  return Math.sqrt(variance) * Math.sqrt(periodsPerYear)
}

/** Largest peak-to-trough decline, returned as a negative fraction. */
export function maxDrawdown(levels) {
  let peak = -Infinity
  let worst = 0
  for (const v of levels) {
    peak = Math.max(peak, v)
    worst = Math.min(worst, v / peak - 1)
  }
  return worst
}

/**
 * Mean excess return over its standard deviation, annualized.
 * Undefined (null) on fewer than 30 observations or zero volatility.
 */
export function sharpeRatio(returns, periodsPerYear = 365, riskFreePerPeriod = 0) {
  const n = returns.length
  if (n < 30) return null
  const excess = returns.map((r) => r - riskFreePerPeriod)
  const mean = excess.reduce((s, r) => s + r, 0) / n
  const sd = Math.sqrt(excess.reduce((s, r) => s + (r - mean) ** 2, 0) / (n - 1))
  if (sd === 0) return null
  return (mean / sd) * Math.sqrt(periodsPerYear)
}
