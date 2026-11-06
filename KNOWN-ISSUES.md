# Known issues and limits

Written by the OLTA team. Kept up to date with each release.

## Stellar testnet run (proofs/stellar-testnet-2026-10)

- The run used a disposable test key holding every vault role. A production vault would separate the manager and rebalance roles across distinct keys.
- A single depositor. Multi-depositor behaviour of a DeFindex vault with several assets is not exercised by this run.
- The first deposit into an empty DeFindex vault with several assets sets the asset ratio and mints shares equal to the raw sum of the deposited quantities. Later deposits must follow the current ratio.
- The vault swaps only between its own assets, through a direct Soroswap pair. Deeper liquidity on other Stellar venues is out of reach of the native rebalance.
- The vault reads no price oracle. Net asset value is computed offchain from the holdings and oracle prices.
- Test tokens have no market value. Test pair prices have no market meaning.
- The Stellar testnet is reset on 16 December 2026. The archived transaction hashes stop resolving after that date.

## packages/index-math

- Arithmetic uses IEEE 754 doubles. Onchain code should use fixed-point integers with explicit rounding.
- The Ledoit-Wolf implementation drops the rho term of the original estimator, as many single-target implementations do.
- Single-linkage clustering in the HRP module is O(n^3), which suits universes of up to a few dozen assets.
