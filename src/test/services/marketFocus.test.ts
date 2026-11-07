import { describe, expect, it } from 'vitest';
import { detectMarketFocus } from '@/services/alfred/marketFocus';
import { getXStockBySymbol } from '@/config/xstocks';
import { parseBrlSwap } from '../../../supabase/functions/alfred-chat/swapPrecalc';

describe('Market focus presentation', () => {
  it('identifies a single SOL analysis without opening an operation', () => {
    expect(detectMarketFocus('Como está SOL?', 'SOL tem risco e preço atualizado.')).toBe('SOL');
  });
  it('does not attach market cards to prepared confirmations', () => {
    expect(detectMarketFocus('Preço SOL', 'Preparei o swap de SOL para você.')).toBeNull();
  });
  it('does not arbitrarily pick an asset in comparisons', () => {
    expect(detectMarketFocus('Análise SOL e BTC', 'SOL e BTC têm riscos diferentes.')).toBeNull();
  });
  it('recognizes NEAR and keeps its canonical symbol', () => {
    expect(detectMarketFocus('Preço NEAR?', 'wNEAR tem cotação em reais.')).toBe('wNEAR');
  });
  it('registers Take-Two exact identity and decimals', () => {
    expect(getXStockBySymbol('TTWO')).toMatchObject({ symbol: 'TTWOx', ticker: 'TTWO', name: 'Take-Two Interactive (Rockstar/GTA)', decimals: 8, mint: 'XssvmC28hqLgtT5kf8R8eAv3mejy4XftJ6MXB8QywTa' });
  });
  it('parses BRL swaps for NEAR aliases deterministically', () => {
    expect(parseBrlSwap('trocar R$ 100 de SOL para NEAR')).toEqual({ brl: 100, from: 'SOL', to: 'WNEAR' });
    expect(parseBrlSwap('trocar R$ 100 de wNEAR para USDC')).toEqual({ brl: 100, from: 'WNEAR', to: 'USDC' });
  });
  it('parses BRL swaps for TTWO ticker', () => {
    expect(parseBrlSwap('trocar R$ 100 de USDC para TTWO')).toEqual({ brl: 100, from: 'USDC', to: 'TTWOX' });
  });
});