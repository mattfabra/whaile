import { useMemo, useState } from "react";
import { CryptoSearchBar } from "@/components/trading/crypto-market/CryptoSearchBar";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { MarketSnapshotChart } from "./MarketSnapshotChart";
import { RelatedNews } from "./RelatedNews";

export const TokenSearchPanel = () => {
  const { prices } = useCryptoPrices();
  const [symbol, setSymbol] = useState("SOL");

  const selected = useMemo(
    () => prices.find((p) => p.symbol.toUpperCase() === symbol.toUpperCase()),
    [prices, symbol],
  );

  return (
    <div className="space-y-6">
      <CryptoSearchBar
        prices={prices}
        onSelect={(crypto) => setSymbol(crypto.symbol)}
        placeholder="Pesquise a moeda ou ação disponível na Whaile..."
      />

      <div className="flex justify-center">
        <MarketSnapshotChart symbol={symbol} name={selected?.name} />
      </div>

      <RelatedNews symbol={symbol} />
    </div>
  );
};

export default TokenSearchPanel;
