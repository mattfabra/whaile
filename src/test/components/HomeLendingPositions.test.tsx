import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HomeActivePositionsCard } from '@/components/home/HomeActivePositionsCard';
import { HomeActionGrid } from '@/components/home/HomeActionGrid';

const mocks = vi.hoisted(() => ({
  snapshot: {
    summary: {
      stakingCurrentUsd: 10,
      liquidityMarketUsd: 20,
      rwaCurrentUsd: 15,
      lendingCurrentUsd: 25,
    },
    brlRate: 5,
    isReady: true,
    stakingPositions: [{}],
    liquidityPositions: [{}],
    rwaPositions: [{}],
    lendingPositions: [{}, {}],
  },
}));

vi.mock('@/hooks/positions/usePositionsSnapshot', () => ({
  usePositionsSnapshot: () => mocks.snapshot,
}));

afterEach(cleanup);

describe('Posições ativas na Home', () => {
  it('cartão inclui Empréstimos no total e na contagem', () => {
    render(<MemoryRouter><HomeActivePositionsCard /></MemoryRouter>);

    expect(screen.getByText('R$ 350,00')).not.toBeNull();
    expect(screen.getByText('5 posições ativas')).not.toBeNull();
  });

  it('grade de ações inclui Empréstimos no total sem mudar o layout', () => {
    render(<MemoryRouter><HomeActionGrid /></MemoryRouter>);

    expect(screen.getByText('R$ 350,00')).not.toBeNull();
  });
});
