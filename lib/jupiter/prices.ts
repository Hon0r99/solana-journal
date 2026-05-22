// Price helpers built on the Jupiter client: current prices (for unrealized PnL)
// and SOL/USD at a given trade time (stored on the trade row at parse time).

// TODO: getSolPriceUsdAt(timestamp), getCurrentPrices(mints).
export async function getCurrentPrices(): Promise<Record<string, number>> {
  throw new Error("Not implemented");
}
