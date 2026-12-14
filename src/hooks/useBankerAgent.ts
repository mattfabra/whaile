/**
 * Whaile Banker no app: observa a carteira e emite alertas proativos.
 * Não assina nem envia tx — só mensagem + badge.
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { fetchCryptoNews } from "@/services/crypto/cryptoNewsApi";
import {
  buildRelatedNewsEvent,
  buildWhyMovedEvent,
  evaluateBankerPortfolio,
  filterFreshBankerEvents,
  formatBankerMessage,
  type BankerEvent,
  type BankerHolding,
  type BankerPortfolioSnapshot,
} from "@/lib/banker/agentRules";
import {
  markBankerAlertsRead,
  pushBankerAlerts,
  recentBankerDedupeKeys,
  unreadBankerCount,
} from "@/services/banker/bankerAlertStore";
import { playBankerAlertSound } from "@/services/banker/bankerSound";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AppLocale } from "@/lib/i18n/locale";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDT_MINT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

export function useBankerUnreadBadge(owner: string | null) {
  const [count, setCount] = useState(() => unreadBankerCount(owner));
  useEffect(() => {
    const sync = () => setCount(unreadBankerCount(owner));
    sync();
    window.addEventListener("whaile-banker-alerts-changed", sync);
    return () => window.removeEventListener("whaile-banker-alerts-changed", sync);
  }, [owner]);
  return count;
}

async function enrichWithPortfolioNews(
  holdings: BankerHolding[],
  totalBrl: number,
  baseEvents: BankerEvent[],
  locale: AppLocale,
): Promise<BankerEvent[]> {
  // locale selects headline language (market-news) and explain copy.
  const moved = new Set(
    baseEvents.filter((e) => e.type === "holding_move").map((e) => String(e.payload?.symbol || "")),
  );
  // Top holdings by value — candidatos a notícia cruzada / why-moved.
  const ranked = [...holdings]
    .filter((h) => h.valueBrl >= 15 && !["USDC", "USDT"].includes(h.symbol.toUpperCase()))
    .sort((a, b) => b.valueBrl - a.valueBrl)
    .slice(0, 3);

  const extra: BankerEvent[] = [];
  for (const h of ranked) {
    const sym = h.symbol.toUpperCase();
    try {
      const articles = await fetchCryptoNews(sym, locale);
      const top = articles[0];
      if (!top) continue;
      const article = { title: top.title, source: top.source, url: top.url, date: top.date };
      if (moved.has(sym)) {
        const why = buildWhyMovedEvent(h, article, locale === "en" ? "en" : "pt");
        if (why) extra.push(why);
      } else {
        const news = buildRelatedNewsEvent(h, article, totalBrl, locale === "en" ? "en" : "pt");
        if (news) extra.push(news);
      }
    } catch {
      /* empty — sem notícia fabricada */
    }
  }

  // why_moved substitui holding_move do mesmo símbolo pra não duplicar.
  const whySyms = new Set(extra.filter((e) => e.type === "why_moved").map((e) => String(e.payload?.symbol || "")));
  const withoutDupMoves = baseEvents.filter(
    (e) => !(e.type === "holding_move" && whySyms.has(String(e.payload?.symbol || ""))),
  );
  return [...extra, ...withoutDupMoves];
}

export function useBankerAgent(opts?: {
  chatOpen?: boolean;
  /** When false, banker does not evaluate or emit alerts in the app. Default true. */
  enabled?: boolean;
  onAlertMessages?: (messages: { id: string; content: string }[]) => void;
}) {
  const { user } = useAuth();
  const { locale } = useLanguage();
  const { address, tokens, solBalance, isBalanceReady } = useUnifiedWallet();
  const earn = usePositionsSnapshot();
  const { prices } = useCryptoPrices();
  const owner = user?.id ? `user:${user.id}` : address ? `wallet:${address}` : null;
  const lastEval = useRef(0);
  const chatOpen = opts?.chatOpen ?? false;
  const agentEnabled = opts?.enabled !== false;
  const onAlertRef = useRef(opts?.onAlertMessages);
  onAlertRef.current = opts?.onAlertMessages;
  const busy = useRef(false);

  useEffect(() => {
    if (chatOpen && owner) markBankerAlertsRead(owner);
  }, [chatOpen, owner]);

  const priceBySymbol = useCallback(() => {
    const map = new Map<string, { price: number; change24h: number }>();
    for (const p of prices || []) {
      const sym = String(p.symbol || "").toUpperCase();
      if (!sym) continue;
      map.set(sym, { price: Number(p.price) || 0, change24h: Number(p.change24h) || 0 });
    }
    return map;
  }, [prices]);

  useEffect(() => {
    if (!agentEnabled || !owner || !address || !isBalanceReady || busy.current) return;
    const now = Date.now();
    if (now - lastEval.current < 90_000) return;
    lastEval.current = now;
    busy.current = true;

    void (async () => {
      try {
        const px = priceBySymbol();
        const brlRate = earn.brlRate && earn.brlRate > 0 ? earn.brlRate : null;
        const solUsd = (earn.solPrice && earn.solPrice > 0 ? earn.solPrice : px.get("SOL")?.price) || 0;
        const toBrl = (usd: number) => (brlRate ? usd * brlRate : usd * 5);

        const holdings: BankerHolding[] = [];
        let usdcBrl = 0;

        if (solBalance > 0.001 && solUsd > 0) {
          holdings.push({
            symbol: "SOL",
            valueBrl: toBrl(solBalance * solUsd),
            amountTokens: solBalance,
            change24hPct: px.get("SOL")?.change24h ?? null,
          });
        }

        for (const t of tokens || []) {
          const mint = t.mint || "";
          const sym = (t.symbol || "").toUpperCase();
          const amount = Number(t.amount) || 0;
          if (!(amount > 0)) continue;

          if (mint === USDC_MINT || sym === "USDC") {
            const brl = toBrl(amount);
            usdcBrl += brl;
            holdings.push({ symbol: "USDC", mint, valueBrl: brl, amountTokens: amount, change24hPct: 0 });
            continue;
          }
          if (mint === USDT_MINT || sym === "USDT") {
            const brl = toBrl(amount);
            usdcBrl += brl;
            holdings.push({ symbol: "USDT", mint, valueBrl: brl, amountTokens: amount, change24hPct: 0 });
            continue;
          }

          const quote = px.get(sym);
          const pxUsd = quote?.price || 0;
          const valueUsd = amount * pxUsd;
          if (!(valueUsd > 0.5)) continue;
          holdings.push({
            symbol: sym || mint.slice(0, 4),
            mint,
            valueBrl: toBrl(valueUsd),
            amountTokens: amount,
            change24hPct: quote ? quote.change24h : null,
          });
        }

        for (const s of earn.stakingPositions || []) {
          const usd = Number(s.currentUsd) || 0;
          if (!(usd > 1)) continue;
          holdings.push({
            symbol: s.type === "premium" ? "JITOSOL" : "BSOL",
            valueBrl: toBrl(usd),
            change24hPct: px.get("SOL")?.change24h ?? null,
          });
        }

        for (const r of earn.rwaPositions || []) {
          const usd = Number(r.currentValueUsd) || 0;
          if (!(usd > 1)) continue;
          holdings.push({
            symbol: String(r.asset || r.productKey || "RWA").toUpperCase().slice(0, 12),
            valueBrl: toBrl(usd),
            change24hPct: null,
          });
        }

        const totalBrl = holdings.reduce((s, h) => s + (h.valueBrl || 0), 0);
        if (!(totalBrl > 0)) return;

        const usdcLending = (earn.lendingPositions || []).find(
          (p) => String(p.token || "").toUpperCase() === "USDC" && Number(p.apy) > 0,
        );

        const snap: BankerPortfolioSnapshot = {
          holdings,
          totalBrl,
          usdcBrl,
          lendingApyPct: usdcLending ? Number(usdcLending.apy) : null,
          lendingToken: usdcLending ? "USDC" : "USDC",
        };

        const base = evaluateBankerPortfolio(snap, locale === "en" ? "en" : "pt");
        const enriched = await enrichWithPortfolioNews(holdings, totalBrl, base, locale);
        const events = filterFreshBankerEvents(enriched, recentBankerDedupeKeys(owner));
        // Prioriza why_moved / related_news / rebalance no lote curto.
        const priority = ["why_moved", "related_news", "holding_move", "rebalance_proposal", "concentration_risk", "lending_opportunity", "idle_cash"];
        events.sort((a, b) => priority.indexOf(a.type) - priority.indexOf(b.type));
        const batch = events.slice(0, 2);
        const added = pushBankerAlerts(owner, batch);
        if (!added.length) return;

        playBankerAlertSound();
        onAlertRef.current?.(
          added.map((a) => ({
            id: a.id,
            content: formatBankerMessage(a, locale),
          })),
        );

        for (const a of added) {
          if (a.type !== "rebalance_proposal") continue;
          const amount = Number(a.payload?.amountTokens);
          const fromToken = String(a.payload?.fromToken || a.payload?.symbol || "");
          if (!(amount > 0) || !fromToken || fromToken === "USDC") continue;
          window.dispatchEvent(
            new CustomEvent("whaile-banker-propose", {
              detail: {
                type: "confirmation_required",
                operation: "swap",
                summary: `Rebalance sugerido: trocar ~${amount.toFixed(4)} ${fromToken} por USDC`,
                message: a.body,
                fromToken,
                toToken: "USDC",
                amount,
                details: {
                  fromToken,
                  toToken: "USDC",
                  amount: String(amount),
                  banker: "rebalance_proposal",
                  reason: "concentration",
                },
              },
            }),
          );
          break;
        }
      } finally {
        busy.current = false;
      }
    })();
  }, [
    owner,
    address,
    isBalanceReady,
    tokens,
    solBalance,
    priceBySymbol,
    earn.brlRate,
    earn.solPrice,
    earn.stakingPositions,
    earn.rwaPositions,
    earn.lendingPositions,
    locale,
    agentEnabled,
  ]);

  return {
    owner,
    unreadCount: unreadBankerCount(owner),
  };
}
