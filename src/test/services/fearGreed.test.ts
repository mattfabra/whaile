import { describe, it, expect } from 'vitest';
import { fearGreedLabel, historicalSentiment, parseFearGreed, sentimentPoint } from '@/services/market/fearGreed';
import { detectChatVisual } from '@/services/alfred/marketFocus';
import { projectEye, springStep } from '@/components/whaile/watcherPhysics';
describe('Sentiment uses real samples and exact bands', () => {
  it.each([[0,'Medo Extremo'],[24,'Medo Extremo'],[25,'Medo'],[44,'Medo'],[45,'Neutro'],[55,'Neutro'],[56,'Ganância'],[75,'Ganância'],[76,'Ganância Extrema'],[100,'Ganância Extrema']])('classifies %s', (value, label) => expect(fearGreedLabel(Number(value))).toBe(label));
  it('rejects missing, invalid and out-of-range observations', () => expect(parseFearGreed({data: [{value:null,timestamp:1},{value:101,timestamp:1},{value:11,timestamp:1}]})).toEqual([{value:11,at:1000}]));
  it('never invents a historical baseline', () => {
    const samples = [{value:11,at:31*86400000},{value:20,at:30*86400000},{value:45,at:24*86400000},{value:70,at:86400000}];
    expect(historicalSentiment(samples,1)?.value).toBe(20);
    expect(historicalSentiment(samples,7)?.value).toBe(45);
    expect(historicalSentiment(samples,30)?.value).toBe(70);
    expect(historicalSentiment(samples,2)).toBeUndefined();
  });
  it('positions current value on the semicircle', () => {
    expect(sentimentPoint(0).x).toBeCloseTo(24);
    expect(sentimentPoint(100).x).toBeCloseTo(196);
    expect(sentimentPoint(50).y).toBeCloseTo(20);
  });
  it('attaches a general market visual but never to confirmations', () => {
    expect(detectChatVisual('Como está o mercado?', 'O mercado está misto.')).toEqual({kind:'macro'});
    expect(detectChatVisual('Como está o mercado?', 'confirmation_required')).toBeNull();
  });
});
describe('Watcher physics', () => {
  it('clamps extreme pointers and foreshortens the far eye', () => {
    expect(projectEye(.3,100,-100)).toEqual(projectEye(.3,.92,-.92));
    expect(projectEye(.3,.8,.2).sx).toBeLessThan(projectEye(-.3,.8,.2).sx);
    expect(projectEye(.3,.5,.5).tilt).toBe(3.5);
  });
  it('settles a damped spring without runaway long frames', () => {
    let p=0,v=0;
    for(let i=0;i<180;i++){ const next=springStep(p,v,.8,1/60);p=next.position;v=next.velocity; }
    expect(p).toBeCloseTo(.8,4);
    expect(v).toBeCloseTo(0,4);
    expect(springStep(0,0,1,20)).toEqual(springStep(0,0,1,1/30));
  });
});
