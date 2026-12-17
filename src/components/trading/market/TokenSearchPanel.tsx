import { lazy, Suspense, useMemo, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CryptoSearchBar } from "@/components/trading/crypto-market/CryptoSearchBar";
import { preloadSwap } from "@/components/trading/preloadSwap";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";
import { displayAssetTicker } from "@/lib/assetDisplay";
import { isWhaileAsset, whaileSwapSymbol } from "@/config/whaileAssets";
import { XSTOCKS } from "@/config/xstocks";
import type { CryptoPrice } from "@/services/crypto/types";
import { MarketSnapshotChart } from "./MarketSnapshotChart";
import { RelatedNews } from "./RelatedNews";

const SwapDialog = lazy(() => preloadSwap().then((m) => ({ default: m.SwapDialog })));

export const TokenSearchPanel = () => {
  const { t } = useLanguage();
  const { prices } = useCryptoPrices();
  const [symbol, setSymbol] = useState("SOL");
  const [swapOpen, setSwapOpen] = useState(false);

  // Only stocks and crypto that whaile offers; the market feed carries many more.
  // Every whaile stock stays searchable even before its quote arrives (no invented price).
  const whailePrices = useMemo(() => {
    const listed = prices.filter((p) => isWhaileAsset(p.symbol));
    const have = new Set(listed.map((p) => p.symbol.toUpperCase()));
    const pending = XSTOCKS.filter((s) => !have.has(s.symbol.toUpperCase())).map(
      (s) => ({ symbol: s.symbol, name: s.name, price: 0, change24h: 0, image: s.logoURI }) as CryptoPrice,
    );
    return [...listed, ...pending];
  }, [prices]);

  const selected = useMemo(
    () => whailePrices.find((p) => p.symbol.toUpperCase() === symbol.toUpperCase()),
    [whailePrices, symbol],
  );
  const swapSymbol = whaileSwapSymbol(symbol);
  const warmSwap = () => { void preloadSwap().catch(() => {}); };

  return (
    <div className="space-y-6">
      <CryptoSearchBar
        prices={whailePrices}
        onSelect={(crypto) => setSymbol(crypto.symbol)}
        placeholder={t("cryptoSearch.placeholder")}
      />

      <div className="w-full">
        <MarketSnapshotChart symbol={symbol} name={selected?.name} />
      </div>

      {swapSymbol && (
        <Button
          type="button"
          size="lg"
          className="w-full gap-2"
          onPointerEnter={warmSwap}
          onFocus={warmSwap}
          onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            setSwapOpen(true);
          }}
        >
          <ShoppingCart className="h-4 w-4 shrink-0" />
          {fillMessage(t("research.buy"), displayAssetTicker(swapSymbol))}
        </Button>
      )}

      <RelatedNews symbol={symbol} />

      {swapOpen && swapSymbol && (
        <Suspense fallback={null}>
          <SwapDialog open={swapOpen} onOpenChange={setSwapOpen} preselectedToken={swapSymbol} />
        </Suspense>
      )}
    </div>
  );
};

export default TokenSearchPanel;
