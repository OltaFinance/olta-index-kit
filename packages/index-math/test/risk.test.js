import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sampleCovariance, ledoitWolfShrinkage, buildHrpPortfolio, maxDrawdown, totalChange, returnsFromLevels, sharpeRatio } from '../src/index.js'

// Deterministic synthetic returns: two correlated assets and one independent asset.
function synthetic(n = 250) {
  const rows = []
  let s = 7
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5 }
  for (let t = 0; t < n; t++) {
    const common = rnd() * 0.04
    rows.push([common + rnd() * 0.01, common + rnd() * 0.01, rnd() * 0.02])
  }
  return rows
}

test('sample covariance is symmetric', () => {
  const { cov } = sampleCovariance(synthetic())
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.equal(cov[i][j], cov[j][i])
})

test('Ledoit-Wolf intensity is in [0, 1] and keeps the diagonal', () => {
  const r = ledoitWolfShrinkage(synthetic())
  assert.ok(r.alpha >= 0 && r.alpha <= 1)
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(r.shrunkCov[i][i] - r.sampleCov[i][i]) < 1e-15)
})

test('HRP weights are positive and sum to 1', () => {
  const { weights, sortedIndex } = buildHrpPortfolio(synthetic())
  assert.equal(weights.length, 3)
  assert.ok(weights.every((w) => w > 0))
  assert.ok(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-12)
  assert.deepEqual([...sortedIndex].sort(), [0, 1, 2])
})

test('drawdown, total change and Sharpe guard', () => {
  assert.equal(maxDrawdown([100, 120, 90, 130]), 90 / 120 - 1)
  assert.ok(Math.abs(totalChange([100, 110]) - 0.1) < 1e-12)
  assert.equal(sharpeRatio(returnsFromLevels([1, 2, 3])), null)
})
