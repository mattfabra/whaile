
import React, { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { CryptoDropdown } from "./CryptoDropdown";
import { XSTOCKS } from "@/config/xstocks";
import {
  getTradableXStockSymbols,
  getXStockUsdPrice,
} from "@/services/solana/xstockPriceCache";
import { useLanguage } from "@/contexts/LanguageContext";

interface SwapCryptoSelectorProps {
  label: string;
  value: string;
  onChange: (symbol: string) => void;
  excludeSymbols?: string[];
}

export const SwapCryptoSelector: React.FC<SwapCryptoSelectorProps> = ({
  label,
  value,
  onChange,
  excludeSymbols = [],
}) => {
  const { t } = useLanguage();
  const [tradable, setTradable] = useState<Set<string>>(() => getTradableXStockSymbols());

  // Warm the cache for every xStock so we know which ones are tradable.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all(
        XSTOCKS.map((s) => getXStockUsdPrice(s.symbol).catch(() => 0)),
      );
      if (!cancelled) setTradable(getTradableXStockSymbols());
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const customTokens = useMemo(() => {
    return XSTOCKS.filter((s) => tradable.has(s.symbol.toUpperCase())).map((s) => ({
      symbol: s.symbol,
      name: `${s.name} (Ação tokenizada)`,
      address: s.mint,
      decimals: s.decimals,
      logoURI: s.logoURI,
    }));
  }, [tradable]);

  return (
    <div>
      <Label>{label}</Label>
      <CryptoDropdown
        value={value}
        onChange={onChange}
        excludeSymbols={excludeSymbols}
        customTokens={customTokens}
        mergeCustomTokens
        placeholder={label.startsWith(t("common.from")) ? t("swap.selectSell") : t("swap.selectReceive")}
      />
    </div>
  );
};
