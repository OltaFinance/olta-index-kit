import { toDecimal } from './soroban.js'

/** SEP-40 asset helpers. */
export const otherAsset = (symbol) => ({ tag: 'Other', values: [symbol] })
export const stellarAsset = (contractId) => ({ tag: 'Stellar', values: [contractId] })

/**
 * Last price of an asset on a SEP-40 oracle (Reflector and RedStone both
 * expose this interface on Soroban).
 * @returns {{ ok: boolean, price?: string, timestamp?: number, ageSeconds?: number|null, error?: any }}
 */
export async function lastPrice(reader, oracleId, asset, { now } = {}) {
  const dec = await reader.read(oracleId, 'decimals')
  const decimals = dec.ok ? Number(dec.value) : null
  const r = await reader.read(oracleId, 'lastprice', { asset })
  if (!r.ok) return { ok: false, error: r.error }
  if (r.value === null) return { ok: true, price: null }
  const timestamp = Number(r.value.timestamp)
  return {
    ok: true,
    price: decimals === null ? String(r.value.price) : toDecimal(r.value.price, decimals),
    decimals,
    timestamp,
    ageSeconds: now ? now - timestamp : null,
    ledger: r.ledger,
  }
}

/** Assets listed by a SEP-40 oracle. */
export async function listedAssets(reader, oracleId) {
  const r = await reader.read(oracleId, 'assets')
  return r.ok ? r.value : []
}
