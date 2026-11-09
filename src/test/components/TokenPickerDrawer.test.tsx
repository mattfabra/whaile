import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TokenPickerDrawer } from '@/components/trading/quick-trade/TokenPickerDrawer';
import { XSTOCKS } from '@/config/xstocks';

const mocks = vi.hoisted(() => ({ price: vi.fn(), select: vi.fn(), load: vi.fn() }));
vi.mock('@/hooks/useJupiterTokenList', () => ({ useJupiterTokenList: () => ({ tokens: [], isLoading: false, ensureLoaded: mocks.load }) }));
vi.mock('@/hooks/useOnchainAssets', () => ({ useOnchainAssets: () => ({ tokenAssets: [], getAssetBalance: () => 0 }) }));
vi.mock('@/services/solana/xstockPriceCache', () => ({ getXStockUsdPrice: mocks.price, getTradableXStockSymbols: () => new Set() }));
vi.mock('@/services/solana/jupiterTokenCache', () => ({ resolveToken: vi.fn(), resolveTokenAsync: vi.fn(), subscribeTokenCache: () => () => {}, getTokenCacheVersion: () => 0 }));
vi.mock('@/components/common/CryptoLogo', () => ({ CryptoLogo: () => null }));

describe('catalog-only token picker', () => {
  it('offers every registered xStock without any preexisting quote or bulk quote requests', () => {
    render(<TokenPickerDrawer open side="to" selectedSymbol="" onSelect={mocks.select} onClose={() => {}} />);
    while (screen.queryByRole('button', { name: 'Mostrar mais moedas' })) {
      fireEvent.click(screen.getByRole('button', { name: 'Mostrar mais moedas' }));
    }
    for (const stock of XSTOCKS) expect(screen.getByText(stock.symbol)).toBeTruthy();
    expect(mocks.price).not.toHaveBeenCalled();
    const stock = XSTOCKS.find(s => s.symbol === 'TTWOx');
    expect(stock).toBeDefined();
    fireEvent.click(screen.getByText('TTWOx'));
    expect(mocks.select).toHaveBeenCalledWith('TTWOx');
  });
});