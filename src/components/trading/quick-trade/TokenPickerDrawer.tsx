import { displayAssetTicker } from "@/lib/assetDisplay";
import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, X, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useJupiterTokenList } from "@/hooks/useJupiterTokenList";
import { useDebounce } from "@/hooks/useDebounce";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { XSTOCKS } from "@/config/xstocks";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";
import {
  resolveToken,
  resolveTokenAsync,
  subscribeTokenCache,
  getTokenCacheVersion,
} from "@/services/solana/jupiterTokenCache";

const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

// Lista longa renderizada aos poucos: a rolagem fica leve em celulares.
const PAGE_SIZE = 40;

interface TokenOption {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  logoURI?: string;
}

interface TokenPickerDrawerProps {
  open: boolean;
  side: "from" | "to";
  selectedSymbol: string;
  excludeSymbols?: string[];
  onSelect: (symbol: string) => void;
  onClose: () => void;
}

const formatAmount = (value: number, numberLocale: string) => {
  if (!Number.isFinite(value) || value === 0) return "0";
  if (value < 0.0001) {
    return `<${(0.0001).toLocaleString(numberLocale, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`;
  }
  if (value < 1) return value.toLocaleString(numberLocale, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return value.toLocaleString(numberLocale, { maximumFractionDigits: 4 });
};

export const TokenPickerDrawer: React.FC<TokenPickerDrawerProps> = ({
  open,
  side,
  selectedSymbol,
  excludeSymbols = [],
  onSelect,
  onClose,
}) => {
  const { t, locale } = useLanguage();
  const numberLocale = intlLocale(locale);
  const reduce = useReducedMotion();
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  // Sobe o painel junto com o teclado do celular para o campo de busca ficar visível.
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      setKeyboardOffset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  // Só busca depois que o usuário para de digitar: evita recalcular a lista
  // inteira a cada tecla.
  const query = useDebounce(search, 250);

  const { tokens, isLoading, ensureLoaded } = useJupiterTokenList(query, excludeSymbols);
  const { getAssetBalance, tokenAssets } = useOnchainAssets();
  // Re-renderiza quando o cache resolver metadados de um mint (Helius DAS).
  useSyncExternalStore(subscribeTokenCache, getTokenCacheVersion);

  // Busca por endereço de mint colado/digitado: resolve via cache/Helius.
  const [mintOption, setMintOption] = useState<TokenOption | null>(null);
  const isMintQuery = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query.trim());
  useEffect(() => {
    if (!isMintQuery) {
      setMintOption(null);
      return;
    }
    const mint = query.trim();
    let cancelled = false;
    void resolveTokenAsync(mint).then((info) => {
      if (cancelled) return;
      if (info && info.name !== "Unknown Token") {
        setMintOption({
          symbol: info.symbol,
          name: info.name,
          address: mint,
          decimals: info.decimals,
          logoURI: info.logoURI,
        });
      } else {
        setMintOption(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, isMintQuery]);

  useEffect(() => {
    if (!open) return;
    ensureLoaded();
  }, [open, ensureLoaded]);

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, open]);

  const options = useMemo<TokenOption[]>(() => {
    const excludeSet = new Set(excludeSymbols.map((s) => s.toUpperCase()));
    const bySymbol = new Map<string, TokenOption>();

    // 1. Moedas que o usuário tem na carteira vêm primeiro (qualquer token
    // com saldo pode pagar ou receber no swap).
    const walletTokens = [...tokenAssets]
      .filter((a) => a.amount > 0 && a.address)
      .sort((a, b) => b.amount - a.amount);
    for (const a of walletTokens) {
      if (!a.address) continue;
      const key = a.symbol.toUpperCase();
      if (excludeSet.has(key)) continue;
      const cached = a.address ? resolveToken(a.address) : undefined;
      bySymbol.set(key, {
        symbol: a.symbol,
        name: a.name,
        address: a.address,
        decimals: a.decimals,
        logoURI: a.logoURI || cached?.logoURI,
      });
    }

    // 2. Lista verificada da Jupiter (não sobrescreve os tokens da carteira).
    for (const t of tokens) {
      const key = t.symbol.toUpperCase();
      if (!bySymbol.has(key)) bySymbol.set(key, t);
    }

    for (const s of XSTOCKS) {
      const key = s.symbol.toUpperCase();
      if (excludeSet.has(key)) continue;
      const existing = bySymbol.get(key);
      bySymbol.set(key, {
        symbol: s.symbol,
        name: s.name,
        address: s.mint,
        decimals: s.decimals,
        logoURI: s.logoURI || existing?.logoURI,
      });
    }

    const rawQuery = query.trim().toLowerCase();
    const q = rawQuery === 'wxrp' ? 'xrp' : rawQuery;
    const filtered = Array.from(bySymbol.values()).filter(
      (t) =>
        !excludeSet.has(t.symbol.toUpperCase()) &&
        (!q || t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)),
    );

    // 3. Mint colado na busca e resolvido via Helius: opção clicável no topo.
    if (mintOption && !excludeSet.has(mintOption.symbol.toUpperCase())) {
      const alreadyListed = filtered.some(
        (t) => t.address === mintOption.address || t.symbol.toUpperCase() === mintOption.symbol.toUpperCase(),
      );
      if (!alreadyListed) filtered.unshift(mintOption);
    }

    return filtered;
  }, [tokens, tokenAssets, excludeSymbols, query, mintOption]);

  const visibleOptions = useMemo(() => options.slice(0, visibleCount), [options, visibleCount]);

  // Portal to body: Vaul swap drawer creates a containing block; without a portal
  // the picker looks "squeezed" inside the swap sheet. z must beat DrawerContent (9999).
  // pointer-events-auto + data-vaul-no-drag: modal drawers mark body inert / steal drag.
  const sheet = (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            data-token-picker=""
            data-vaul-no-drag=""
            aria-label={t("common.closeTokenPicker")}
            onClick={onClose}
            onPointerDown={(e) => e.stopPropagation()}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-[10050] bg-background/70 backdrop-blur-sm"
          />

          <motion.div
            data-token-picker=""
            data-vaul-no-drag=""
            role="dialog"
            aria-modal="true"
            aria-label={t("common.selectToken")}
            initial={reduce ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: reduce ? 0.15 : 0.45, ease: EASE_DRAWER }}
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto fixed inset-x-0 bottom-0 z-[10060] mx-auto flex w-full max-w-none flex-col rounded-t-3xl border border-border bg-card p-4 shadow-2xl sm:max-w-lg"
            style={{
              paddingBottom: keyboardOffset > 0 ? keyboardOffset + 16 : undefined,
              maxHeight: "min(85dvh, 720px)",
            }}
          >
            <div className="mb-4 flex shrink-0 items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">{t("common.selectToken")}</p>
                <p className="text-xs text-muted-foreground">
                  {side === "from" ? t("common.tokenToPay") : t("common.tokenToReceive")}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mb-3 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                // Sem autoFocus: o teclado só abre quando o usuário toca no campo.
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onPointerDown={(e) => e.stopPropagation()}
                placeholder={t("common.searchToken")}
                className="pl-9"
                autoComplete="off"
                enterKeyHint="search"
              />
            </div>

            <div
              className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-1 [-webkit-overflow-scrolling:touch]"
              style={{ maxHeight: "min(50vh, 420px)" }}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
            >
              {isLoading && options.length === 0 ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-12 animate-pulse rounded-2xl bg-muted" />
                  ))}
                </div>
              ) : options.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {t("common.noTokenFound")}
                </p>
              ) : (
                visibleOptions.map((token) => {
                  const selected = token.symbol.toUpperCase() === selectedSymbol.toUpperCase();
                  const balance = getAssetBalance(token.symbol);
                  return (
                    <button
                      key={token.address}
                      type="button"
                      onClick={() => {
                        onSelect(token.symbol);
                        onClose();
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl border border-transparent p-3 text-left transition-colors hover:border-border hover:bg-muted/50"
                    >
                      <CryptoLogo symbol={token.symbol} logoURI={token.logoURI} mint={token.address} size="sm" />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-foreground">{token.name}</span>
                        <p className="truncate text-xs text-muted-foreground">
                          {displayAssetTicker(token.symbol)}
                        </p>
                      </div>
                      {balance > 0 && (
                        <span className="text-sm text-muted-foreground">{formatAmount(balance, numberLocale)}</span>
                      )}
                      {selected && <Check className="h-4 w-4 text-foreground" />}
                    </button>
                  );
                })
              )}

              {options.length > visibleOptions.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="w-full rounded-2xl border border-border p-3 text-sm text-muted-foreground hover:bg-muted/50"
                >
                  {t("common.showMoreAssets")}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return sheet;
  // Prefer portal inside open Swap dialog so focus trap / inert body cannot steal the search field.
  const portalRoot =
    (document.querySelector("[data-swap-dialog-portal]") as HTMLElement | null) || document.body;
  return createPortal(sheet, portalRoot);
};
