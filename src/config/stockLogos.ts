import aapl from '@/assets/stocks/aapl-official.svg.asset.json';
import adbe from '@/assets/stocks/adbe-official.svg.asset.json';
import aep from '@/assets/stocks/aep-official.svg.asset.json';
import amd from '@/assets/stocks/amd-official.svg.asset.json';
import amzn from '@/assets/stocks/amzn-official.svg.asset.json';
import avgo from '@/assets/stocks/avgo-official.svg.asset.json';
import brkb from '@/assets/stocks/brkb-official.svg.asset.json';
import coin from '@/assets/stocks/coin-official.svg.asset.json';
import crwd from '@/assets/stocks/crwd-official.svg.asset.json';
import cvx from '@/assets/stocks/cvx-official.svg.asset.json';
import googl from '@/assets/stocks/googl-official.svg.asset.json';
import hood from '@/assets/stocks/hood-official.svg.asset.json';
import jpm from '@/assets/stocks/jpm-official.svg.asset.json';
import ma from '@/assets/stocks/ma-official.svg.asset.json';
import meta from '@/assets/stocks/meta-official.svg.asset.json';
import mrvl from '@/assets/stocks/mrvl-official.svg.asset.json';
import msft from '@/assets/stocks/msft-official.svg.asset.json';
import mstr from '@/assets/stocks/mstr-official.svg.asset.json';
import mu from '@/assets/stocks/mu-official.svg.asset.json';
import nee from '@/assets/stocks/nee-official.svg.asset.json';
import nflx from '@/assets/stocks/nflx-official.svg.asset.json';
import nvda from '@/assets/stocks/nvda-official.svg.asset.json';
import pltr from '@/assets/stocks/pltr-official.svg.asset.json';
import qqq from '@/assets/stocks/qqq-official.svg.asset.json';
import rklb from '@/assets/stocks/rklb-official.svg.asset.json';
import sndk from '@/assets/stocks/sndk-official.svg.asset.json';
import spcx from '@/assets/stocks/spcx-official.svg.asset.json';
import spy from '@/assets/stocks/spy-official.svg.asset.json';
import tsla from '@/assets/stocks/tsla-official.svg.asset.json';
import ttwo from '@/assets/stocks/ttwo-official.svg.asset.json';
import v from '@/assets/stocks/v-official.svg.asset.json';
import xle from '@/assets/stocks/xle-official.svg.asset.json';
import xom from '@/assets/stocks/xom-official.svg.asset.json';
import crcl from '@/assets/stocks/crcl-official.svg.asset.json';
import mcd from '@/assets/stocks/mcd-official.svg.asset.json';
import ko from '@/assets/stocks/ko-official.svg.asset.json';
import pep from '@/assets/stocks/pep-official.svg.asset.json';
import gme from '@/assets/stocks/gme-official.svg.asset.json';
import intcLogo from '@/assets/stocks/intc-official.svg.asset.json';
import tsm from '@/assets/stocks/tsm-official.svg.asset.json';
import wmt from '@/assets/stocks/wmt-official.svg.asset.json';
import lly from '@/assets/stocks/lly-official.svg.asset.json';
import orcl from '@/assets/stocks/orcl-official.svg.asset.json';
import unh from '@/assets/stocks/unh-official.svg.asset.json';
import cost from '@/assets/stocks/cost-official.svg.asset.json';
import uber from '@/assets/stocks/uber-official.svg.asset.json';
import meli from '@/assets/stocks/meli-official.svg.asset.json';
import pbr from '@/assets/stocks/pbr-official.svg.asset.json';
import uso from '@/assets/stocks/uso-official.svg.asset.json';
import ishares from '@/assets/stocks/ishares-official.svg.asset.json';

/** Official company marks, keyed by the original stock ticker (presentation only). */
export const STOCK_LOGOS: Record<string, string> = {
  AAPL: aapl.url,
  ADBE: adbe.url,
  AEP: aep.url,
  AMD: amd.url,
  AMZN: amzn.url,
  AVGO: avgo.url,
  "BRK.B": brkb.url,
  COIN: coin.url,
  CRWD: crwd.url,
  CVX: cvx.url,
  GOOGL: googl.url,
  HOOD: hood.url,
  JPM: jpm.url,
  MA: ma.url,
  META: meta.url,
  MRVL: mrvl.url,
  MSFT: msft.url,
  MSTR: mstr.url,
  MU: mu.url,
  NEE: nee.url,
  NFLX: nflx.url,
  NVDA: nvda.url,
  PLTR: pltr.url,
  QQQ: qqq.url,
  RKLB: rklb.url,
  SNDK: sndk.url,
  SPCX: spcx.url,
  SPY: spy.url,
  TSLA: tsla.url,
  TTWO: ttwo.url,
  V: v.url,
  XLE: xle.url,
  XOM: xom.url,
  CRCL: crcl.url,
  MCD: mcd.url,
  KO: ko.url,
  PEP: pep.url,
  GME: gme.url,
  INTC: intcLogo.url,
  TSM: tsm.url,
  WMT: wmt.url,
  LLY: lly.url,
  ORCL: orcl.url,
  UNH: unh.url,
  COST: cost.url,
  UBER: uber.url,
  MELI: meli.url,
  PBR: pbr.url,
  USO: uso.url,
  SOXX: ishares.url,
  IBIT: ishares.url,
};

export const getStockLogo = (ticker: string): string | undefined => STOCK_LOGOS[ticker.toUpperCase()];
