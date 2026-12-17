
import { displayAssetTicker } from "@/lib/assetDisplay";
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useMemo, useRef, useState } from "react";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { BRAND_COLORS } from "@/config/tokenLogos";
import { useLanguage } from "@/contexts/LanguageContext";

// Cor default para tokens sem marca conhecida
const DEFAULT_COLOR = "#38BDF8";
const CRYPTO_COLORS = BRAND_COLORS;


export const AssetDistribution = ({ hideTitle = false }: { hideTitle?: boolean } = {}) => {  const { t } = useLanguage();

  const pointerTypeRef = useRef<string>("mouse");
  const { assets: localAssets } = useWallet();
  const { isConnected } = useUnifiedWallet();
  const { assets: onchainAssets } = useOnchainAssets();
  const { prices } = useCryptoPrices();
  
  // Use on-chain assets when connected, fallback to local
  // Filter out LST tokens (jitoSOL, bSOL) — they belong in Earn Positions
  const LST_SYMBOLS = ['JITOSOL', 'BSOL'];
  const rawAssets = isConnected ? onchainAssets : localAssets;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Calculate asset distribution whenever assets or prices change
  const distributionData = useMemo(() => {
    const assets = rawAssets.filter(a => !LST_SYMBOLS.includes(a.symbol.toUpperCase()));

    if (assets.length === 0 || prices.length === 0) {
      return [];
    }

    // Calculate total available portfolio value
    let totalAvailableValue = 0;
    assets.forEach(asset => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      const availableAmount = Math.max(0, asset.amount - lockedAmount);
      const value = priceData ? availableAmount * priceData.price : 0;
      totalAvailableValue += value;
    });
    // Calculate percentage for each asset using available balance
    const distribution = assets.map(asset => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      const availableAmount = Math.max(0, asset.amount - lockedAmount);
      const value = priceData ? availableAmount * priceData.price : 0;
      const percentage = totalAvailableValue > 0 ? (value / totalAvailableValue) * 100 : 0;

      return {
        name: displayAssetTicker(asset.symbol),
        value: percentage,
        // Use predefined color or default
        color: CRYPTO_COLORS[asset.symbol.toUpperCase()] || DEFAULT_COLOR,
        actualValue: value,
      };
    });

    // Sort by value (descending)
    distribution.sort((a, b) => b.value - a.value);

    // If there are more than 5 assets, combine the smallest ones into "Other"
    if (distribution.length > 5) {
      const topAssets = distribution.slice(0, 4);
      const otherAssets = distribution.slice(4);
      
      const otherValue = otherAssets.reduce((sum, asset) => sum + asset.value, 0);
      const otherActualValue = otherAssets.reduce((sum, asset) => sum + asset.actualValue, 0);
      
      topAssets.push({
        name: "Other",
        value: otherValue,
        color: "#6B7280", // Gray color for "Other"
        actualValue: otherActualValue,
      });
      
      return topAssets;
    } else {
      return distribution;
    }
  }, [rawAssets, prices]);

  // Touch devices fire synthetic mouseenter before click; ignore it so one tap selects.
  const onPieEnter = (_: any, index: number) => {
    if (pointerTypeRef.current !== "mouse") return;
    setActiveIndex(index);
  };

  const onPieLeave = () => {
    if (pointerTypeRef.current !== "mouse") return;
    setActiveIndex(null);
  };

  const onPieClick = (_: any, index: number) => {
    if (pointerTypeRef.current === "mouse") setActiveIndex(index);
    else setActiveIndex((prev) => (prev === index ? null : index));
  };

  const centerData = activeIndex !== null ? distributionData[activeIndex] : null;

  return (
    <div>
      {!hideTitle && <h2 className="mb-3 text-lg font-semibold text-foreground">{t("portfolio.assetDistribution")}</h2>}
      
      {distributionData.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="relative h-[180px] w-full" onPointerDownCapture={(e) => { pointerTypeRef.current = e.pointerType; }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  onMouseEnter={onPieEnter}
                  onMouseLeave={onPieLeave}
                  onClick={onPieClick}
                  className="cursor-pointer outline-none"
                  isAnimationActive={false}
                >
                  {distributionData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke="transparent"
                      strokeWidth={0}
                      style={{
                        opacity: activeIndex === null || activeIndex === index ? 1 : 0.3,
                        filter: activeIndex === index ? 'brightness(1.12)' : 'brightness(1)',
                        transition: 'opacity 200ms ease, filter 200ms ease',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                {centerData ? (
                  <>
                    <div className="text-sm font-semibold text-foreground">{centerData.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {centerData.value.toFixed(1)}%
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-foreground">Total</div>
                    <div className="text-xs text-muted-foreground">100%</div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 mt-2">
            {distributionData.map((asset, index) => (
              <div 
                key={index} 
                className={`flex items-center justify-between p-2 rounded-lg transition-all duration-200 hover:bg-muted/50 cursor-pointer ${
                  activeIndex === index ? 'bg-muted/70' : ''
                }`}
                style={{
                  opacity: activeIndex === null || activeIndex === index ? 1 : 0.45,
                }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setActiveIndex(index); }}
                onPointerLeave={(e) => { if (e.pointerType === "mouse") setActiveIndex(null); }}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") setActiveIndex((prev) => (prev === index ? null : index));
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: asset.color }}
                  />
                  <span className="text-xs font-medium text-foreground truncate">{asset.name}</span>
                </div>
                <span className="text-xs font-semibold text-muted-foreground">
                  {asset.value.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-[160px] text-xs text-muted-foreground bg-muted/20 rounded-lg border border-dashed border-muted-foreground/30">
          <div className="text-center">
            <div>{t("portfolio.noAssets")}</div>
          </div>
        </div>
      )}
    </div>
  );
};
