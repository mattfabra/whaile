
import { TOKEN_LENDING_RATES, DEFAULT_RATE, TOKEN_LIQUIDITY, LENDING_POSITIONS_KEY, BORROWING_POSITIONS_KEY } from '../constants';

describe('Lending Constants', () => {
  test('TOKEN_LENDING_RATES should have BTC entry with correct APY and APR', () => {
    expect(TOKEN_LENDING_RATES).toHaveProperty('BTC');
    expect(TOKEN_LENDING_RATES.BTC).toHaveProperty('apy');
    expect(TOKEN_LENDING_RATES.BTC).toHaveProperty('apr');
    expect(TOKEN_LENDING_RATES.BTC.apy).toBe(3.5);
    expect(TOKEN_LENDING_RATES.BTC.apr).toBe(5.2);
  });

  test('DEFAULT_RATE should have correct APY and APR', () => {
    expect(DEFAULT_RATE).toHaveProperty('apy');
    expect(DEFAULT_RATE).toHaveProperty('apr');
    expect(DEFAULT_RATE.apy).toBe(4.0);
    expect(DEFAULT_RATE.apr).toBe(6.0);
  });

  test('TOKEN_LIQUIDITY should have BTC entry with correct value', () => {
    expect(TOKEN_LIQUIDITY).toHaveProperty('BTC');
    expect(TOKEN_LIQUIDITY.BTC).toBe(5000000);
  });

  test('Storage keys should be defined correctly', () => {
    expect(LENDING_POSITIONS_KEY).toBe('whAiLe_lending_positions');
    expect(BORROWING_POSITIONS_KEY).toBe('whAiLe_borrowing_positions');
  });
});
