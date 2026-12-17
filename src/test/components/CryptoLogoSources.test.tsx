import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import { STOCK_LOGOS } from '@/config/stockLogos';
import { getLogoForSymbol } from '@/config/tokenLogos';

const src = (ui: React.ReactElement) => render(ui).container.querySelector('img')?.getAttribute('src');

describe('CryptoLogo sources (Minha carteira and lists)', () => {
  it('a stock shows the company logo by original ticker, token symbol or mint, never the list image', () => {
    const listImage = 'https://example.com/token-list/nvdax.png';
    expect(src(<CryptoLogo symbol="NVDA" logoURI={listImage} />)).toBe(STOCK_LOGOS.NVDA);
    expect(src(<CryptoLogo symbol="NVDAx" logoURI={listImage} />)).toBe(STOCK_LOGOS.NVDA);
    expect(src(<CryptoLogo symbol="?" mint="XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2" logoURI={listImage} />)).toBe(STOCK_LOGOS.MCD);
  });

  it('a crypto shows the registered high-resolution logo before a small external one', () => {
    const small = 'https://assets.coingecko.com/coins/images/4128/small/solana.png';
    expect(src(<CryptoLogo symbol="SOL" image={small} />)).toBe(getLogoForSymbol('SOL'));
    expect(getLogoForSymbol('SOL')).toContain('/large/');
    for (const symbol of ['TRX', 'SUI', 'ENA', 'RENDER']) expect(getLogoForSymbol(symbol)).toBeTruthy();
  });
});
