# OLTA index kit

OLTA builds crypto index baskets. One position gives you a diversified slice of the market, managed for you and rebalanced on schedule by a proprietary engine, then reviewed by the OLTA Team.

This kit is the open part of OLTA: the index arithmetic, the readers we use onchain and proofs anyone can check. It starts with Stellar, the first chain we build on.

OLTA is in public preview. The app is a testnet version: positions are simulated and onchain settlement is planned for mainnet.

## How an OLTA basket works

1. **Screening.** Assets are screened before they enter a basket.
2. **Weighting.** Each basket has its own weighting method, from fixed transparent weights to capped market value or risk-based weights.
3. **Pricing.** Every asset is priced as the median of independent sources, with guards against stale or outlying quotes.
4. **Net asset value.** The basket is valued from its holdings. The index level moves with prices only, through a divisor adjusted at each rebalance.
5. **Rebalancing.** Baskets are rebalanced on schedule and reviewed by the OLTA Team.

The full methodology is in the OLTA docs: https://oltafinance.gitbook.io/oltafinance

## What is in this kit

### Common building blocks

| Folder | What it is | Status |
|---|---|---|
| [`packages/index-math`](packages/index-math) | Divisor-based index levels, multi-asset net asset value, median of price sources with staleness and deviation guards, Ledoit-Wolf covariance shrinkage, Hierarchical Risk Parity, descriptive statistics. Pure JavaScript, zero dependencies, tested. | v0.1.0 |
| [`docs`](docs) | Architecture overview and a JSON schema for index factsheets, with a synthetic example. | v0.1.0 |

### Stellar, the first chain

| Folder | What it is | Status |
|---|---|---|
| [`packages/stellar-readers`](packages/stellar-readers) | Read-only helpers for Stellar Soroban: SEP-40 price oracles (Reflector, RedStone) and the state of a DeFindex vault with any number of assets. Simulation only, never signs. | v0.1.0 |
| [olta-stellar-contracts](https://github.com/OltaFinance/olta-stellar-contracts) | Soroban contracts around DeFindex vaults: a median of two oracles, a one-payment purchase of several vaults and a guard on rebalancing. Testnet only, unaudited. Separate repository. | v0.1.0 |
| [`proofs/stellar-testnet-2026-10`](proofs/stellar-testnet-2026-10) | A three-asset basket vault built on DeFindex and run on Stellar testnet: creation with an initial deposit, one rebalance through a Soroswap pair, a 10% withdrawal. Every transaction hash is listed and can be checked with one command. | archived run |

### More chains

A chain gets its own readers and proofs here once its code has run on a public testnet and been checked.

## Quick start

```bash
cd packages/index-math && npm test
```

```bash
node proofs/stellar-testnet-2026-10/verify.mjs
```

The second command queries the public Stellar testnet and checks that each transaction of the archived run exists and succeeded. The Stellar testnet is reset from time to time. If the archived hashes stop resolving after a reset, a replayed run is added next to them.

## What stays private

The index catalogue, the weighting engine, the risk controls and the app are proprietary. This kit implements the arithmetic of the methodology. Constituents and current parameters are kept in the app.

## How this code was written

AI coding agents wrote this code and its documentation under the founder's direction. The OLTA Team tests and releases it. The code has had no independent review and no audit yet. Contributors are asked to say in their pull request when they used such tools (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Links

- Website: https://olta.finance
- App, testnet version: https://app.olta.finance
- Docs: https://oltafinance.gitbook.io/oltafinance
- Contact: business@olta.finance

## Licence

Code: [Apache License 2.0](LICENSE). Documentation and proof files: [CC BY 4.0](LICENSE-docs). The OLTA name and index names are trademarks and are not licensed (see [TRADEMARKS.md](TRADEMARKS.md)).

## Disclaimer

This repository is software and documentation. It is not an offer, a solicitation or a recommendation to buy or sell any asset, and nothing in it is investment advice. See [DISCLAIMER.md](DISCLAIMER.md).

Security reports: [SECURITY.md](SECURITY.md).
