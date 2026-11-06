/**
 * Read the state of a DeFindex vault (any number of assets). Simulation
 * only. The vault itself does not consult any price oracle: holdings are
 * quantities, and a net asset value is computed offchain from them.
 */
export async function vaultState(reader, vaultId) {
  const fields = ['name', 'symbol', 'get_assets', 'total_supply', 'fetch_total_managed_funds', 'get_manager', 'get_rebalance_manager', 'get_emergency_manager', 'get_fee_receiver']
  const out = { vault: vaultId }
  for (const f of fields) {
    const r = await reader.read(vaultId, f)
    out[f] = r.ok ? r.value : { error: r.error }
  }
  return out
}

/**
 * Holdings per asset from fetch_total_managed_funds, as numbers with the
 * given decimals (Stellar assets use 7).
 * @returns {Record<string, number>} keyed by asset contract id
 */
export function holdingsFromFunds(funds, decimals = 7) {
  const out = {}
  for (const f of funds || []) out[f.asset] = Number(f.total_amount) / 10 ** decimals
  return out
}
