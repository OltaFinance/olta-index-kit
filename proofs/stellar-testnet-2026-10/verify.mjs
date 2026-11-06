// Checks that every transaction of a proof file exists on Stellar testnet and succeeded.
// Read-only: queries the public Horizon API, signs nothing.
// Usage: node proofs/stellar-testnet-2026-10/verify.mjs [proof.json]
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const file = process.argv[2] ?? path.join(here, 'run-2026-10-25.json')
const proof = JSON.parse(await readFile(file, 'utf8'))
let failed = 0
for (const t of proof.transactions) {
  const r = await fetch(`https://horizon-testnet.stellar.org/transactions/${t.hash}`)
  if (r.status === 404) { failed++; console.log(`missing  ${t.step}  (testnet reset?)`); continue }
  const tx = await r.json()
  const ok = tx.successful === true
  if (!ok) failed++
  console.log(`${ok ? 'ok      ' : 'FAILED  '} ${t.step}  ledger ${tx.ledger}  ${tx.created_at}`)
}
console.log(failed ? `\n${failed} transaction(s) not verified` : '\nall transactions verified')
process.exit(failed ? 1 : 0)
