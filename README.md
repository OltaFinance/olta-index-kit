# olta-index-kit

Open building blocks behind OLTA, a platform of rules-based crypto indices priced at net asset value. OLTA is in public preview: positions in the app are simulated and nothing settles onchain yet.

This repository holds the parts we can share in the open:

| Folder | What it is | Status |
|---|---|---|
| [`packages/index-math`](packages/index-math) | Divisor-based index levels, multi-asset net asset value, median of price sources with staleness and deviation guards, Ledoit-Wolf covariance shrinkage, Hierarchical Risk Parity, descriptive statistics. Pure JavaScript, zero dependencies, tested. | v0.1.0 |
| [`packages/stellar-readers`](packages/stellar-readers) | Read-only helpers for Stellar Soroban: SEP-40 price oracles (Reflector, RedStone) and the state of a DeFindex vault with any number of assets. Simulation only, never signs. | v0.1.0 |
| [`proofs/stellar-testnet-2026-10`](proofs/stellar-testnet-2026-10) | A three-asset basket vault built on DeFindex and run on Stellar testnet: creation with an initial deposit, one rebalance through a Soroswap pair, a 10% withdrawal. Every transaction hash is listed and can be checked with one command. | archived run, see the note on the testnet reset |
| [`docs`](docs) | Architecture overview and a JSON schema for index factsheets, with a synthetic example. | v0.1.0 |

## Quick start

```bash
cd packages/index-math && npm test
```

```bash
node proofs/stellar-testnet-2026-10/verify.mjs
```

The second command queries the public Stellar testnet and checks that each transaction of the archived run exists and succeeded. The Stellar testnet is reset on 16 December 2026; after that date the archived hashes stop resolving and a replayed run is added next to them.

## Methodology

The index methodology (selection filters, weighting caps, rebalancing rules, divisor method) is published in the OLTA documentation: https://oltafinance.gitbook.io/oltafinance. This repository implements the arithmetic of that methodology. The index catalogue, its constituents and its live parameters stay in the OLTA application.

## What is not here

The production index catalogue, the weighting engine, the risk controls and the application are proprietary and stay private. So do smart contracts that have not been audited.

## How this code was written

Parts of this code and its documentation were written with the help of an AI coding assistant, then reviewed, tested and released by the OLTA team. Contributors are asked to say in their pull request when they used such tools (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Licence

Code: [Apache License 2.0](LICENSE). Documentation and proof files: [CC BY 4.0](LICENSE-docs). The OLTA name and index names are trademarks and are not licensed (see [TRADEMARKS.md](TRADEMARKS.md)).

## Disclaimer

This repository is software and documentation. It is not an offer, a solicitation or a recommendation to buy or sell any asset, and nothing in it is investment advice. See [DISCLAIMER.md](DISCLAIMER.md).

Security reports: [SECURITY.md](SECURITY.md).
