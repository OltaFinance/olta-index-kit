import { test } from 'node:test'
import assert from 'node:assert/strict'
import { median, medianOfSources } from '../src/index.js'

test('median of odd and even lists', () => {
  assert.equal(median([3, 1, 2]), 2)
  assert.equal(median([1, 2, 3, 4]), 2.5)
  assert.equal(median([]), null)
})

test('an outlier is dropped', () => {
  const r = medianOfSources([{ source: 'a', price: 1 }, { source: 'b', price: 1.01 }, { source: 'c', price: 5 }], { maxDeviation: 0.02 })
  assert.ok(Math.abs(r.price - 1.005) < 1e-12)
  assert.deepEqual(r.dropped.map((q) => q.source), ['c'])
})

test('two disagreeing sources fail closed', () => {
  const r = medianOfSources([{ source: 'a', price: 1 }, { source: 'b', price: 1.2 }])
  assert.equal(r.price, null)
  assert.equal(r.reason, 'two sources disagree')
})

test('stale quotes are dropped', () => {
  const r = medianOfSources([{ source: 'a', price: 1, timestamp: 0, maxAge: 900 }], { now: 1000 })
  assert.equal(r.price, null)
  assert.equal(r.reason, 'no fresh source')
})
