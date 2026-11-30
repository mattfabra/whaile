import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { YieldSimulationCard } from '@/components/alfred/YieldSimulationCard';
const mocks = vi.hoisted(() => ({ swap: vi.fn(), observed: true }));
vi.mock('@/hooks/useLiveApyRates', () => ({ useLiveApyRates: () => ({ fetchedAt: new Date().toISOString(), staking: { bsol: 7, jitosol: 8 }, rwa: { ondoUsdy: 5, mapleSyrup: 9 }, lending: { sol: 3, usdt: 6 }, source: { ondoUsdy: mocks.observed ? 'defillama' : 'fallback', kaminoSol: 'kamino' } }) }));
vi.mock('@/components/trading/preloadSwap', () => ({ preloadSwap: async () => ({ SwapDialog: (props: unknown) => { mocks.swap(props); return null; } }) }));
describe('Yield simulation review controls', () => {
  beforeEach(() => { mocks.swap.mockClear(); mocks.observed = true; });
  it('routes USDY review to Real Yield without opening swap or executing', () => {
    render(<MemoryRouter><Routes><Route path="/" element={<YieldSimulationCard request={{ amountBrl: 2000, months: 6, products: ['usdy'] }} />} /><Route path="/earn" element={<div role="status">Renda Real</div>} /></Routes></MemoryRouter>);
    expect(mocks.swap).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Revisar depósito' }).getAttribute('href')).toBe('/earn?tab=realyield');
    fireEvent.click(screen.getByRole('link', { name: 'Revisar depósito' }));
    expect(screen.getByRole('status')).toBeDefined();
    expect(mocks.swap).not.toHaveBeenCalled();
  });
  it('links Kamino to the existing lending page, not an execution callback', () => {
    render(<MemoryRouter><Routes><Route path="/" element={<YieldSimulationCard request={{ amountBrl: 2000, months: 6, products: ['kamino-sol'] }} />} /><Route path="/lending" element={<div role="status">Destino existente</div>} /></Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole('link', { name: 'Revisar depósito' }));
    expect(screen.getByRole('status')).toBeDefined();
    expect(mocks.swap).not.toHaveBeenCalled();
  });
  it('does not offer a scenario review based on fallback APY', () => {
    mocks.observed = false;
    render(<MemoryRouter><YieldSimulationCard request={{ amountBrl: 2000, months: 6, products: ['usdy'] }} /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: 'Revisar no Swap' })).toBeNull();
    expect(mocks.swap).not.toHaveBeenCalled();
  });
});