import { beforeEach, describe, expect, it } from 'vitest';
import { applyReferenceSwaps, readReferenceLedger, reconcileReferencePnl, writeReferenceLedger } from '@/services/alfred/portfolioReference';

const at = '2026-11-22T01:00:00Z';
const holding = { id: 'native:SOL', symbol: 'SOL', amount: 2, currentBrl: 1000 };
beforeEach(() => localStorage.clear());
describe('Observed and recorded BRL cost for portfolio UI', () => {
  it('freezes the first observed balance instead of inventing a purchase price', () => {
    const first = reconcileReferencePnl([holding], null, at);
    const next = reconcileReferencePnl([{ ...holding, currentBrl: 1200 }], first.ledger, '2026-11-23T00:00:00Z');
    expect(first.pnl.totalBrl).toBe(0);
    expect(next.pnl.totalBrl).toBe(200);
    expect(next.pnl.totalPct).toBe(20);
    expect(next.usesReference).toBe(true);
    expect(next.ledger.lots[holding.id].observedAt).toBe(at);
  });
  it('prioritizes independently recorded internal cost over a first observation', () => {
    const first = reconcileReferencePnl([holding], null, at);
    const next = reconcileReferencePnl([{ ...holding, costBrl: 800 }], first.ledger, at);
    expect(next.pnl.totalBrl).toBe(200);
    expect(next.usesReference).toBe(false);
  });
  it('carries internal swap cost without using present-day price or FX and without duplication', () => {
    const first = reconcileReferencePnl([holding], null, at);
    const swap = { signature: 'confirmed-1', at, fromId: holding.id, toId: 'USDC-mint', fromAmount: 1, toAmount: 150 };
    const ledger = applyReferenceSwaps(first.ledger, [swap, swap]);
    const next = reconcileReferencePnl([{ ...holding, amount: 1, currentBrl: 600 }, { id: 'USDC-mint', symbol: 'USDC', amount: 150, currentBrl: 750 }], ledger, at);
    expect(ledger.lots['USDC-mint'].costBrl).toBe(500);
    expect(ledger.processed).toEqual(['confirmed-1']);
    expect(next.pnl.totalBrl).toBe(350);
    expect(first.ledger.lots[holding.id].amount).toBe(2);
  });
  it('does not treat an external deposit as profit or move the reference of existing units', () => {
    const first = reconcileReferencePnl([holding], null, at);
    const next = reconcileReferencePnl([{ ...holding, amount: 3, currentBrl: 1800 }], first.ledger, at);
    expect(next.ledger.lots[holding.id].costBrl).toBe(1600);
    expect(next.pnl.totalBrl).toBe(200);
  });
  it('reduces cost proportionally when units leave without counting withdrawn funds as a loss', () => {
    const first = reconcileReferencePnl([holding], null, at);
    const next = reconcileReferencePnl([{ ...holding, amount: 1, currentBrl: 600 }], first.ledger, at);
    expect(next.pnl.totalBrl).toBe(100);
    expect(next.pnl.assets[0].costBrl).toBe(500);
  });
  it('suppresses totals and does not create a baseline when the market price is unavailable', () => {
    const result = reconcileReferencePnl([{ ...holding, currentBrl: null }], null, at);
    expect(result.pnl.totalBrl).toBeNull();
    expect(result.ledger.lots[holding.id]).toBeUndefined();
  });
  it('persists references per owner and preserves case-sensitive Solana wallet isolation', () => {
    const result = reconcileReferencePnl([holding], null, at);
    writeReferenceLedger('user:AbC', result.ledger);
    expect(readReferenceLedger('user:AbC')?.lots[holding.id].costBrl).toBe(1000);
    expect(readReferenceLedger('user:abc')).toBeNull();
    expect(readReferenceLedger('other-user:AbC')).toBeNull();
  });
});