import { getMarketHistoryId } from './symbolIds.ts';

for (const [symbol, expected] of [
  ['AAVE', 'aave'],
  ['ONDO', 'ondo-finance'],
  ['UNI', 'uniswap'],
  ['XRP', 'ripple'],
  ['WXRP', 'ripple'],
  ['LINK', 'chainlink'],
  ['AVAX', 'avalanche-2'],
  ['SOL', 'solana'],
  ['XMR', 'monero'],
]) {
  Deno.test(`${symbol} resolves to its market-history provider ID`, () => {
    if (getMarketHistoryId(symbol) !== expected) {
      throw new Error(`Incorrect market-history ID for ${symbol}`);
    }
  });
}

Deno.test('Symbol resolution ignores surrounding whitespace and case', () => {
  if (getMarketHistoryId(' aave ') !== 'aave') throw new Error('Normalization failed');
});

Deno.test('Unknown symbols remain unsupported', () => {
  if (getMarketHistoryId('UNKNOWN_TOKEN') !== undefined) throw new Error('Unknown symbol accepted');
});