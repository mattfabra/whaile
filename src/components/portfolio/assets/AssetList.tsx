import React, { useEffect, useState } from "react";
import { Asset } from "@/types/wallet";
import { AssetListItem } from "./AssetListItem";
import { CryptoPrice } from "@/services/crypto/types";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { WalletAssetDetailSheet, type WalletAssetDetail } from "@/components/wallet/WalletAssetDetailSheet";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLanguage } from "@/contexts/LanguageContext";

interface AssetListProps {
  assets: Asset[];
  prices: CryptoPrice[];
}

type PortfolioAsset = Asset & { address?: string; logoURI?: string; isNative?: boolean };

export const AssetList = ({ assets, prices }: AssetListProps) => {
  const { t } = useLanguage();
  const [refreshKey, setRefreshKey] = useState(0);
  const [detail, setDetail] = useState<WalletAssetDetail | null>(null);
  const { walletAddress } = useUnifiedWallet();
  const { rate: usdBrl } = useUsdBrlRate();

  useEffect(() => {
    const handlePortfolioUpdate = () => {
      setRefreshKey((prev) => prev + 1);
    };

    window.addEventListener("portfolio-updated", handlePortfolioUpdate);
    return () => {
      window.removeEventListener("portfolio-updated", handlePortfolioUpdate);
    };
  }, []);

  if (assets.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        {t("portfolio.noAssets")}
      </div>
    );
  }

  const getPrice = (symbol: string, mint?: string): number => {
    const byMint = mint
      ? prices.find((p) => p.mint === mint && p.price > 0)?.price
      : undefined;
    if (byMint) return byMint;
    const priceData = prices.find((p) => p.symbol.toUpperCase() === symbol.toUpperCase());
    return priceData?.price ?? 0;
  };

  const sortedAssets = [...assets].sort((a, b) => {
    const aMint = (a as PortfolioAsset).address;
    const bMint = (b as PortfolioAsset).address;
    const valueA = a.amount * getPrice(a.symbol, aMint);
    const valueB = b.amount * getPrice(b.symbol, bMint);
    return valueB - valueA;
  });

  return (
    <>
      <div className="divide-y divide-border/50" key={refreshKey}>
        {sortedAssets.map((asset, index) => {
          const row = asset as PortfolioAsset;
          const priceData = prices.find(
            (p) =>
              (row.address && p.mint === row.address) ||
              p.symbol.toUpperCase() === asset.symbol.toUpperCase(),
          );
          const change = priceData?.change24h;
          const currentPrice = getPrice(asset.symbol, row.address);
          const availableBalance = collateralManagementService.getAvailableBalance(
            asset.symbol,
            asset.amount,
          );
          const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
          const availableValue = availableBalance * currentPrice;

          return (
            <AssetListItem
              key={`${asset.symbol}-${row.address || index}-${asset.amount.toFixed(4)}`}
              asset={asset}
              currentPrice={currentPrice}
              change={change}
              currentValue={availableValue}
              availableBalance={availableBalance}
              lockedAmount={lockedAmount}
              onOpenDetail={() => {
                const usdValue = currentPrice > 0 ? asset.amount * currentPrice : null;
                const brlValue =
                  usdValue != null && usdBrl ? usdValue * usdBrl : null;
                setDetail({
                  id: row.isNative || asset.symbol.toUpperCase() === "SOL"
                    ? "native:SOL"
                    : row.address || asset.symbol,
                  symbol: asset.symbol,
                  name: asset.name || asset.symbol,
                  mint: row.address,
                  logoURI: row.logoURI,
                  amount: asset.amount,
                  usdValue,
                  brlValue,
                  change24hPct:
                    typeof change === "number" && Number.isFinite(change) ? change : null,
                });
              }}
            />
          );
        })}
      </div>

      <WalletAssetDetailSheet
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        asset={detail}
        walletAddress={walletAddress}
        onAskWhaile={(question) => {
          window.dispatchEvent(
            new CustomEvent("alfred:open", { detail: { message: question, send: false, full: true } }),
          );
        }}
      />
    </>
  );
};
