# @olta/index-math

Pure JavaScript, zero dependencies.

```js
import { initialDivisor, indexLevel, adjustDivisor, medianOfSources, buildHrpPortfolio } from '@olta/index-math'

const quantities = { A: 10, B: 5 }
const prices = { A: 2, B: 4 }
const divisor = initialDivisor(quantities, prices, 1000)
indexLevel(quantities, prices, divisor) // { level: 1000, coverage: 1, missing: [] }
```

| Module | Functions |
|---|---|
| `divisor.js` | `basketValue`, `initialDivisor`, `valueWeights`, `indexLevel`, `adjustDivisor`, `divisorSeries`, `navPerShare` |
| `median.js` | `median`, `medianOfSources` |
| `ledoit-wolf.js` | `sampleCovariance`, `constantCorrelationTarget`, `ledoitWolfShrinkage` |
| `hrp.js` | `correlationToDistance`, `singleLinkageCluster`, `quasiDiagonalize`, `hrpWeights`, `buildHrpPortfolio` |
| `metrics.js` | `returnsFromLevels`, `totalChange`, `annualizedVolatility`, `maxDrawdown`, `sharpeRatio` |

Tests: `npm test` (Node 20 or later).
