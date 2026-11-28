import { describe, it, expect, vi } from 'vitest';
import { calculatePortfolioAnalytics, publishPortfolioAnalytics, readPortfolioAnalytics, subscribePortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { analyticsHoldings } from '@/services/alfred/analyticsHoldings';
import { formatWealthContext } from '../../../supabase/functions/alfred-chat/wealthContext';
import { detectChatVisual } from '@/services/alfred/marketFocus';
const portfolio = (cash=20) => calculatePortfolioAnalytics([
  {id:'SOL',symbol:'SOL',assetClass:'crypto',valueUsd:40},
  {id:'stock',symbol:'AAPLx',assetClass:'rwa',valueUsd:20},
  {id:'USDC',symbol:'USDC',assetClass:'stables',valueUsd:cash},
  {id:'staking',symbol:'jitoSOL',assetClass:'yield',valueUsd:20},
],5);
describe('Deterministic wealth diagnostics', () => {
 it('computes four classes and exact gross weights', () => {
  const a=portfolio(); expect(a.totalUsd).toBe(100);expect(a.totalBrl).toBe(500);
  expect(a.classes.map(c=>c.pct)).toEqual([40,20,20,20]);
  expect(a.classes.map(c=>c.valueBrl)).toEqual([200,100,100,100]);
  expect(a.concentration.hhi).toBe(2800);expect(a.concentration.level).toBe('moderate');
 });
 it('idle alert only above R$50 with hypothetical annual 4.5–5%',()=>{
  expect(portfolio(10).idleCash.hasIdleCashAlert).toBe(false);
  const cash=portfolio(20).idleCash;expect(cash.hasIdleCashAlert).toBe(true);
  expect(cash.potentialAnnualUsdMin).toBeCloseTo(.9);expect(cash.potentialAnnualUsdMax).toBe(1);
  expect(cash.potentialAnnualBrlMin).toBeCloseTo(4.5);expect(cash.potentialAnnualBrlMax).toBe(5);
 });
 it.each([[50,'moderate'],[51,'high'],[30,'balanced'],[31,'moderate']])('concentration boundary %s', (weight,level)=>{
  const value=Number(weight);const a=calculatePortfolioAnalytics([{id:'a',symbol:'A',assetClass:'crypto',valueUsd:value},{id:'b',symbol:'B',assetClass:'rwa',valueUsd:(100-value)/3},{id:'c',symbol:'C',assetClass:'yield',valueUsd:(100-value)/3},{id:'d',symbol:'D',assetClass:'stables',valueUsd:(100-value)/3}],5);
  expect(a.concentration.level).toBe(level);
 });
 it('suppresses proportions and risks on incomplete prices and missing FX',()=>{
  const a=calculatePortfolioAnalytics([{id:'a',symbol:'A',assetClass:'crypto',valueUsd:null}],0);
  expect(a.complete).toBe(false);expect(a.classes[0].pct).toBeNull();expect(a.concentration.level).toBe('unavailable');expect(a.totalBrl).toBeNull();
 });
 it('uses canonical mints and excludes staking and RWA wallet duplicates',()=>{
  const holdings=analyticsHoldings({solBalance:0,tokens:[{mint:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',symbol:'USDC',amount:20,decimals:6},{mint:'fake',symbol:'USDC',amount:3,decimals:6},{mint:'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',symbol:'jitoSOL',amount:1,decimals:9},{mint:'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',symbol:'USDY',amount:10,decimals:6}],positions:{staking:[{type:'premium',tokenBalance:1,solEquivalent:1,valueUsd:100}],rwa:[{asset:'USDY',productKey:'ondo-dr',amountUsdc:10,currentValueUsd:10}]}},()=>1);
  expect(holdings.filter(h=>h.assetClass==='stables').map(h=>h.valueUsd)).toEqual([20]);
  expect(holdings.filter(h=>h.symbol==='jitoSOL')).toHaveLength(1);expect(holdings.filter(h=>h.symbol==='USDY')).toHaveLength(1);
 });
 it('publishes stable snapshots with wallet isolation',()=>{
  const listener=vi.fn();const stop=subscribePortfolioAnalytics(listener);const a=portfolio();
  publishPortfolioAnalytics('wallet-a',a);publishPortfolioAnalytics('wallet-a',portfolio());expect(listener).toHaveBeenCalledTimes(1);expect(readPortfolioAnalytics('wallet-b')).toBeNull();stop();
 });
 it('grounds backend in validated arithmetic and rejects manipulated percentages',()=>{
  const a=portfolio();expect(formatWealthContext(a)).toContain('WEALTH ADVISOR');expect(formatWealthContext(a)).toContain('40%');
  a.classes[0].pct=99;expect(formatWealthContext(a)).toContain('inválida');
 });
 it('detects wealth without interfering with confirmation cards',()=>{
  expect(detectChatVisual('Minha carteira tem dinheiro parado?', 'Aqui está sua composição.')).toEqual({kind:'idle'});
  expect(detectChatVisual('Qual a composição da minha carteira?', 'Aqui está sua composição.')).toEqual({kind:'wealth'});
  expect(detectChatVisual('Minha carteira', 'confirmation_required')).toBeNull();
 });
});
