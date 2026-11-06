import { test } from 'node:test'
import assert from 'node:assert/strict'
import { basketValue, initialDivisor, valueWeights, indexLevel, adjustDivisor, divisorSeries, navPerShare } from '../src/index.js'

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`)
const q = { A: 10, B: 5 }
const p = { A: 2, B: 4 } // value 40

test('initial divisor sets the base level', () => {
  const d = initialDivisor(q, p, 100)
  close(d, 0.4)
  close(indexLevel(q, p, d).level, 100)
})

test('coverage renormalisation keeps the level when one price is missing', () => {
  const d = initialDivisor(q, p, 100)
  const w = valueWeights(q, p)
  close(indexLevel(q, { A: 2, B: null }, d, { referenceWeights: w, minCoverage: 0.5 }).level, 100)
})

test('below minimum coverage the level is null (fail closed)', () => {
  const d = initialDivisor(q, p, 100)
  const r = indexLevel(q, { A: 2, B: null }, d, { referenceWeights: valueWeights(q, p), minCoverage: 0.95 })
  assert.equal(r.level, null)
})

test('missing price without reference weights is null', () => {
  assert.equal(indexLevel(q, { A: 2, B: null }, 1).level, null)
})

test('divisor adjustment keeps the level continuous across a rebalance', () => {
  const d = initialDivisor(q, p, 100)
  const q2 = { A: 5, B: 7 } // value 38 at the same prices
  const d2 = adjustDivisor(d, q, q2, p)
  close(indexLevel(q2, p, d2).level, 100)
  close(basketValue(q2, p) / d, 95) // without the adjustment the level would drop to 95
})

test('divisor series moves with prices only', () => {
  const s = divisorSeries([
    { label: 't0', quantities: q, prices: p },
    { label: 't1', quantities: { A: 5, B: 7 }, prices: p },
    { label: 't2', quantities: { A: 5, B: 7 }, prices: { A: 2.2, B: 4.4 } },
  ], 100)
  close(s[0].level, 100)
  close(s[1].level, 100)
  close(s[2].level, 110)
  assert.equal(s[1].divisorAdjusted, true)
  assert.equal(s[2].divisorAdjusted, false)
})

test('net asset value per share', () => {
  const r = navPerShare({ XLM: 3000, USDC: 300 }, { XLM: 0.2, USDC: 1 }, 3300)
  close(r.nav, 900)
  close(r.navPerShare, 900 / 3300)
  assert.throws(() => navPerShare({ XLM: 1 }, {}, 1))
})
