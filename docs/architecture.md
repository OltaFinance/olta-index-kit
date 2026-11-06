# Architecture overview

This page describes how OLTA computes an index level and how a basket vault on Stellar is meant to work. It reflects what exists today: a public preview with simulated positions, and a prototype vault run on Stellar testnet.

```mermaid
flowchart LR
  subgraph Prices
    R[Reflector SEP-40]
    S[RedStone SEP-40]
  end
  M[median of sources<br/>staleness and deviation guards]
  V[DeFindex vault<br/>holds the basket assets]
  N[net asset value per share<br/>and index level, offchain]
  W[rebalance<br/>SwapExactIn on a Soroswap pair]
  R --> M
  S --> M
  V -- holdings --> N
  M -- prices --> N
  N -- target weights --> W
  W -- executed by the rebalance role --> V
```

## Index level

`level = sum(quantity_i * price_i) / divisor`. The divisor is set at the base date and adjusted at each rebalance so the level moves with prices only. When a price is missing, the level is renormalised on the covered share of the basket, and the calculation fails closed below a minimum coverage. Code: `packages/index-math/src/divisor.js`.

## Prices

Each asset is priced as the median of independent oracle quotes. Stale quotes and quotes too far from the median are dropped; two disagreeing sources fail closed. Code: `packages/index-math/src/median.js`.

## Vault

A DeFindex vault can hold several assets and rebalance through swaps on direct Soroswap pairs. It holds quantities and consults no oracle, so the net asset value per share is computed offchain from the vault holdings and the oracle prices. Code: `packages/stellar-readers/src/defindex.js`. Limits are listed in `KNOWN-ISSUES.md`.
