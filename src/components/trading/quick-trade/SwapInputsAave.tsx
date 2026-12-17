import { displayAssetName, displayAssetTicker } from "@/lib/assetDisplay";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ChevronDown, ArrowUpDown } from "lucide-react";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useJupiterTokenList } from "@/hooks/useJupiterTokenList";
import { TokenPickerDrawer } from "./TokenPickerDrawer";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { TokenStatsWidget } from "@/components/trading/market/TokenStatsWidget";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapInputsAaveProps {
  fromCrypto: string;
  toCrypto: string;
  amount: string;
  fromCryptoBalance: number;
  usdValue: number;
  outputAmount: number;
  onAmountChange: (value: string) => void;
  onMaxClick: () => void;
  onSwitch: () => void;
  onFromCryptoChange: (symbol: string) => void;
  onToCryptoChange: (symbol: string) => void;
}

const MAX_LENGTH = 12;

const formatBalance = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 6 });

export const SwapInputsAave: React.FC<SwapInputsAaveProps> = ({
  fromCrypto,
  toCrypto,
  amount,
  fromCryptoBalance,
  usdValue,
  outputAmount,
  onAmountChange,
  onMaxClick,
  onSwitch,
  onFromCryptoChange,
  onToCryptoChange,
}) => {
  const { t } = useLanguage();
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const { getTokenBySymbol, ensureLoaded } = useJupiterTokenList("", []);

  // Garante que a lista da Jupiter esteja carregada para exibir os logos
  // dos tokens selecionados, mesmo sem abrir o seletor.
  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);
  const { rate: usdBrlRate } = useUsdBrlRate();

  const fromToken = getTokenBySymbol(fromCrypto);
  const toToken = getTokenBySymbol(toCrypto);

  const numericInput = useMemo(() => {
    const parsed = parseFloat(amount.replace(",", "."));
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [amount]);

  const isError = numericInput > fromCryptoBalance;
  const isMax = fromCryptoBalance > 0 && numericInput > 0 && numericInput >= fromCryptoBalance - 0.011;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(",", ".").replace(/[^0-9.]/g, "");
    if (val.split(".").length > 2) return;
    if (val.length > MAX_LENGTH) return;
    if (val.length > 1 && val.startsWith("0") && !val.startsWith("0.")) {
      onAmountChange(val.replace(/^0+/, ""));
      return;
    }
    onAmountChange(val);
  };

  const amountInputRef = useRef<HTMLInputElement>(null);

  // Tapping anywhere outside the amount field closes the iPhone keyboard.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const input = amountInputRef.current;
      if (!input || document.activeElement !== input) return;
      if (event.target instanceof Node && input.contains(event.target)) return;
      input.blur();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, []);

  return (
    <MotionConfig transition={{ type: "spring", stiffness: 150, damping: 19, mass: 1.2 }}>
      <div className="relative w-full space-y-1 select-none">
        <div className="rounded-3xl border border-border bg-card p-3.5 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
            <button
              type="button"
              onClick={() => setPicking("from")}
              className="flex min-w-0 items-center gap-3 rounded-2xl text-left transition-opacity hover:opacity-80"
            >
              <CryptoLogo symbol={fromCrypto} image={fromToken?.logoURI} size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-foreground sm:text-lg">
                  <span className="truncate">{fromCrypto ? displayAssetName(fromCrypto, fromToken?.name) : t("common.selectAssetAction")}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                </div>
                <div className="truncate text-xs text-muted-foreground sm:text-sm">
                  {t("common.balance")} {formatBalance(fromCryptoBalance)} {displayAssetTicker(fromCrypto)}
                </div>
              </div>
            </button>

            <div>
              <button
                type="button"
                onClick={onMaxClick}
                disabled={!fromCrypto || fromCryptoBalance <= 0}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:text-sm ${
                  isMax || isError
                    ? "bg-muted text-muted-foreground"
                    : "bg-muted text-foreground hover:bg-accent"
                }`}
              >
                {isError || isMax ? t("common.usingMax") : t("common.useMax")}
              </button>
            </div>
          </div>

          <div className="border-t border-border" />

          <div className="relative flex flex-col items-center overflow-hidden py-3 sm:py-8">
            <input
              ref={amountInputRef}
              inputMode="decimal"
              value={amount}
              onChange={handleInputChange}
              placeholder="0"
              aria-label={t("common.amountToSwap")}
              enterKeyHint="done"
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              className="h-14 w-full select-text bg-transparent text-center text-4xl font-medium tabular-nums text-foreground caret-foreground outline-none placeholder:text-muted-foreground sm:h-20 sm:text-6xl"
            />

            <div className="h-6 sm:mt-2 sm:h-8">
              <AnimatePresence mode="popLayout">
                {isError ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1, rotate: [-2, 2, -1, 1, 0] }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ opacity: { duration: 0.25 }, duration: 0.25, delay: 0.15 }}
                    className="text-sm font-medium text-destructive sm:text-base"
                  >
                    {t("common.insufficientBalance")} {displayAssetTicker(fromCrypto)}
                  </motion.div>
                ) : (
                  <motion.div
                    key="value"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 5 }}
                    className="flex items-center gap-1 text-sm font-medium text-muted-foreground sm:text-base"
                  >
                    <span>≈</span>
                    <span className="tabular-nums">
                      {(usdValue * (usdBrlRate || 0)).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </span>
                    <ArrowUpDown size={14} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="relative z-10 -my-2 flex h-4 items-center justify-center">
          <button
            type="button"
            onClick={onSwitch}
            aria-label={t("common.invertTokens")}
            className="rounded-full border border-border bg-background p-1.5 transition-colors hover:bg-muted"
          >
            <ChevronDown size={18} className="text-muted-foreground" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-3xl border border-border bg-card p-3.5 sm:p-6">
          <button
            type="button"
            onClick={() => setPicking("to")}
            className="flex min-w-0 items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <CryptoLogo symbol={toCrypto} image={toToken?.logoURI} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-foreground sm:text-lg">
                <span className="truncate">{toCrypto ? displayAssetName(toCrypto, toToken?.name) : t("common.selectAssetAction")}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
              <div className="truncate text-xs text-muted-foreground sm:text-sm">
                {t("common.receiveLabel")} {displayAssetTicker(toCrypto)}
              </div>
            </div>
          </button>

          <div className="truncate text-right text-lg font-medium tabular-nums text-foreground sm:text-2xl">
            {outputAmount.toLocaleString("pt-BR", { maximumFractionDigits: 6 })}
          </div>
        </div>

        {toCrypto && <TokenStatsWidget symbol={toCrypto} />}

        <TokenPickerDrawer
          open={picking !== null}
          side={picking ?? "from"}
          selectedSymbol={picking === "to" ? toCrypto : fromCrypto}
          excludeSymbols={picking === "to" ? [fromCrypto] : [toCrypto]}
          onSelect={picking === "to" ? onToCryptoChange : onFromCryptoChange}
          onClose={() => setPicking(null)}
        />
      </div>
    </MotionConfig>
  );
};
