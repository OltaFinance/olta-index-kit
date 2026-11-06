# Stellar testnet run, 25 October 2026

A three-asset basket vault (XLM, test USDC, test EURC) created through the DeFindex factory on Stellar testnet, rebalanced once through a direct Soroswap pair, then partly withdrawn. All contracts are the public DeFindex and Soroswap testnet deployments; no new contract was written.

| Step | Transaction |
|---|---|
| Swap XLM to test USDC | [31b45211…](https://stellar.expert/explorer/testnet/tx/31b4521102da65869cf2f78ca849f316023da9516baa20a192d6ab9837531aec) |
| Swap XLM to test EURC | [aa073a87…](https://stellar.expert/explorer/testnet/tx/aa073a87e719ff96e9fe73be9a454aa4463b630cc4c8811e914bf4fa6daf426d) |
| Create vault with initial deposit | [072ee4f9…](https://stellar.expert/explorer/testnet/tx/072ee4f9bfae19c597986097b176ddd7ea2d9ca2153f12b1263e7d9963114ac8) |
| Rebalance (SwapExactIn) | [fb8faa28…](https://stellar.expert/explorer/testnet/tx/fb8faa28576eb6418e216e33b151552bb17662ff5cccbc0d226c69a5b00655c2) |
| Withdraw 10% of shares | [0f8e052f…](https://stellar.expert/explorer/testnet/tx/0f8e052fad5c9ecda4c1022518961033e2e82e1273fcbc096b109a9d25001c6b) |

Full record: [`run-2026-10-25.json`](run-2026-10-25.json). Check it: `node verify.mjs`.

The run used a disposable test key holding every vault role and a single depositor. See `KNOWN-ISSUES.md` at the root for the limits. The Stellar testnet is reset on 16 December 2026; a replayed run will be added here after that date.
