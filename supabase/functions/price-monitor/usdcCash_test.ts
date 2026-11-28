import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { parseUsdcBalance, usdcCashValueBrl, readUsdcCash } from './usdcCash.ts';

Deno.test('USDC alerts: unavailable balances and prices never become a fabricated cash value', () => {
  assertEquals(usdcCashValueBrl(90, 1, 5), 450);
  assertEquals(usdcCashValueBrl(90, undefined, 5), null);
  assertEquals(usdcCashValueBrl(90, 1, null), null);
  assertEquals(parseUsdcBalance({ result: { value: [] } }, 'wallet'), 0);
  assertEquals(parseUsdcBalance({ error: { code: 429 } }, 'wallet'), null);
});

Deno.test('USDC alerts: invalid wallets perform no network request', async () => {
  let calls = 0;
  const fetcher: typeof fetch = () => { calls++; throw new Error('Unexpected network request'); };
  assertEquals(await readUsdcCash('invalid', 'https://rpc.example.test', fetcher), null);
  assertEquals(calls, 0);
});