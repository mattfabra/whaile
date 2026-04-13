
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { AssetDistributionTooltip } from "./AssetDistributionTooltip";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";

// Define colors for different cryptocurrencies with gradients
const CRYPTO_COLORS: Record<string, string> = {
  BTC: "#F7931A",
  ETH: "#627EEA", 
  SOL: "#00FFA3",
  XRP: "#23292F",
  ADA: "#0033AD",
  DOT: "#E6007A",
  AVAX: "#E84142",
  MATIC: "#8247E5",
  LINK: "#2A5ADA",
  USDT: "#26A17B",
  // Add more vibrant colors
  USDC: "#2775CA",
  BNB: "#F3BA2F",
  ATOM: "#2E3148",
  LUNA: "#FFD83D",
  NEAR: "#00C08B",
};

// Default color for cryptocurrencies not in the above list
const DEFAULT_COLOR = "#38BDF8";


export const AssetDistribution = () => {
  const { assets: localAssets } = useWallet();
  const { isConnected } = useUnifiedWallet();
  const { assets: onchainAssets } = useOnchainAssets();
  const { prices } = useCryptoPrices();
  
  // Use on-chain assets when connected, fallback to local
  // Filter out LST tokens (jitoSOL, bSOL) — they belong in Earn Positions
  const LST_SYMBOLS = ['JITOSOL', 'BSOL'];
  const rawAssets = isConnected ? onchainAssets : localAssets;
  const assets = rawAssets.filter(a => !LST_SYMBOLS.includes(a.symbol.toUpperCase()));
  const [distributionData, setDistributionData] = useState<any[]>([]);
  const [totalValue, setTotalValue] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Calculate asset distribution whenever assets or prices change
  useEffect(() => {
    if (assets.length === 0 || prices.length === 0) {
      setDistributionData([]);
      setTotalValue(0);
      return;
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
    setTotalValue(totalAvailableValue);

    // Calculate percentage for each asset using available balance
    const distribution = assets.map(asset => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      const lockedAmount = collateralManagementService.getLockedAmount(asset.symbol);
      const availableAmount = Math.max(0, asset.amount - lockedAmount);
      const value = priceData ? availableAmount * priceData.price : 0;
      const percentage = totalAvailableValue > 0 ? (value / totalAvailableValue) * 100 : 0;

      return {
        name: asset.symbol,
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
      
      setDistributionData(topAssets);
    } else {
      setDistributionData(distribution);
    }
  }, [assets, prices]);

  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  const onPieLeave = () => {
    setActiveIndex(null);
  };

  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold text-foreground">Asset Distribution</h2>
      
      {distributionData.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="h-[160px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
                <defs>
                  {distributionData.map((entry, index) => (
                    <linearGradient
                      key={`gradient-${index}`}
                      id={`gradient-${index}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={entry.color} stopOpacity={0.8} />
                      <stop offset="100%" stopColor={entry.color} stopOpacity={1} />
                    </linearGradient>
                  ))}
                </defs>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={65}
                  paddingAngle={2}
                  dataKey="value"
                  onMouseEnter={onPieEnter}
                  onMouseLeave={onPieLeave}
                  className="cursor-pointer outline-none"
                >
                  {distributionData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={`url(#gradient-${index})`}
                      stroke={activeIndex === index ? "hsl(var(--primary))" : "transparent"}
                      strokeWidth={activeIndex === index ? 2 : 0}
                      className={`transition-all duration-300 ${
                        activeIndex === index ? 'drop-shadow-lg' : ''
                      }`}
                      style={{
                        filter: activeIndex === index ? 'brightness(1.1)' : 'brightness(1)',
                        transform: activeIndex === index ? 'scale(1.02)' : 'scale(1)',
                        transformOrigin: 'center',
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={<AssetDistributionTooltip />}
                  cursor={false}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 mt-2">
            {distributionData.map((asset, index) => (
              <div 
                key={index} 
                className={`flex items-center justify-between p-2 rounded-lg transition-all duration-200 hover:bg-muted/50 cursor-pointer ${
                  activeIndex === index ? 'bg-muted/70 scale-105' : ''
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shadow-sm"
                    style={{ 
                      backgroundColor: asset.color,
                      boxShadow: activeIndex === index ? `0 0 8px ${asset.color}40` : 'none'
                    }}
                  />
                  <span className="text-xs font-medium text-foreground">{asset.name}</span>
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
            <div className="text-2xl mb-2 opacity-50">📊</div>
            <div>No assets in portfolio</div>
          </div>
        </div>
      )}
    </div>
  );
};
