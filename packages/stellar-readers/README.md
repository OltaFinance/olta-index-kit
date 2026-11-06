# @olta/stellar-readers

Read-only helpers for Stellar Soroban. Every call is a simulation: nothing is signed or submitted, and no secret key is needed.

```js
import { createReader, lastPrice, otherAsset, vaultState, holdingsFromFunds } from '@olta/stellar-readers'

const reader = createReader() // Stellar testnet by default
const xlm = await lastPrice(reader, '<SEP-40 oracle contract id>', otherAsset('XLM'))
const state = await vaultState(reader, '<DeFindex vault contract id>')
const holdings = holdingsFromFunds(state.fetch_total_managed_funds)
```

Oracle and vault addresses change when the testnet is reset. Take current addresses from the Stellar oracle providers page (https://developers.stellar.org/docs/data/oracles/oracle-providers) and the DeFindex and Soroswap repositories.
