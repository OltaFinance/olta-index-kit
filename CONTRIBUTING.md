# Contributing

Thank you for your interest. This repository is maintained by a small team, so we keep the rules short and strict.

## What we welcome

- Fixes and tests for `packages/index-math` and `packages/stellar-readers`.
- Clearer documentation and examples.
- Reports of incorrect results, with a failing test if you can.

## What we do not accept

- Changes to the files under `proofs/`: they are records of past runs.
- New dependencies in `packages/index-math` (it stays dependency-free).
- New assets, index compositions or weighting parameters.
- Pull requests opened for bounties or points programs.

## How

1. One pull request, one topic.
2. For a bug in `index-math`, add a test that fails before your change.
3. Run `npm test` in the package you changed.
4. Sign off every commit (Developer Certificate of Origin, https://developercertificate.org): `git commit -s`. The sign-off certifies that you wrote the change or have the right to submit it under the licence of this repository.
5. Say in the pull request description whether you used an AI coding assistant, and for which part.

We aim to answer every pull request within seven days. A pull request without activity for 30 days may be closed.

By contributing you agree that your contribution is licensed under the Apache License 2.0 (code) or CC BY 4.0 (documentation).

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
