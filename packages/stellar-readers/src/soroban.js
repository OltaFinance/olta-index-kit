import { contract, rpc, scValToNative } from '@stellar/stellar-sdk'

export const TESTNET = {
  rpcUrl: 'https://soroban-testnet.stellar.org',
  networkPassphrase: 'Test SDF Network ; September 2015',
}

const toPlain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'bigint' ? x.toString() : x instanceof Map ? Object.fromEntries(x) : x)))

/** Exact decimal string from an integer amount with `decimals` digits. */
export function toDecimal(amount, decimals) {
  const n = BigInt(amount)
  const neg = n < 0n
  const s = (neg ? -n : n).toString().padStart(decimals + 1, '0')
  const whole = s.slice(0, s.length - decimals)
  const frac = s.slice(s.length - decimals).replace(/0+$/, '')
  return (neg ? '-' : '') + whole + (frac ? '.' + frac : '')
}

/**
 * Read-only contract caller. Every call is a simulation: nothing is signed
 * or submitted, and no secret key is needed.
 */
export function createReader(network = TESTNET) {
  const clients = new Map()
  async function client(contractId) {
    if (!clients.has(contractId)) clients.set(contractId, await contract.Client.from({ contractId, ...network }))
    return clients.get(contractId)
  }
  async function read(contractId, method, args = {}) {
    try {
      const c = await client(contractId)
      if (typeof c[method] !== 'function') return { ok: false, error: `method ${method} not found` }
      const tx = await c[method](args)
      const ledger = tx.simulation?.latestLedger !== undefined ? Number(tx.simulation.latestLedger) : null
      let value
      try {
        value = tx.result
      } catch (e) {
        const retval = tx.simulation?.result?.retval
        if (retval) return { ok: true, ledger, value: toPlain(scValToNative(retval)), rawDecode: true }
        throw e
      }
      if (value && typeof value.isOk === 'function') {
        if (!value.isOk()) return { ok: false, ledger, error: toPlain(value.unwrapErr()) }
        value = value.unwrap()
      }
      return { ok: true, ledger, value: toPlain(value ?? null) }
    } catch (e) {
      return { ok: false, error: String(e?.message ?? e).slice(0, 400) }
    }
  }
  async function latestLedger() {
    return (await new rpc.Server(network.rpcUrl).getLatestLedger()).sequence
  }
  return { read, latestLedger }
}
