
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";

// Define colors for different cryptocurrencies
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
  // Add more colors for other cryptocurrencies
};

// Default color for cryptocurrencies not in the above list
const DEFAULT_COLOR = "#38BDF8";

export const AssetDistribution = () => {
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  const [distributionData, setDistributionData] = useState<any[]>([]);
  const [totalValue, setTotalValue] = useState(0);

  // Calculate asset distribution whenever assets or prices change
  useEffect(() => {
    if (assets.length === 0 || prices.length === 0) {
      setDistributionData([]);
      setTotalValue(0);
      return;
    }

    // Calculate total portfolio value
    const { currentValue } = calculatePortfolioValue(assets, prices);
    setTotalValue(currentValue);

    // Calculate percentage for each asset
    const distribution = assets.map(asset => {
      const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
      const value = priceData ? asset.amount * priceData.price : asset.value;
      const percentage = (value / currentValue) * 100;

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

  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold">Asset Distribution</h2>
      
      {distributionData.length > 0 ? (
        <div className="flex flex-col gap-1">
          <div className="h-[140px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={50}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(0, 0, 0, 0.8)",
                    border: "none",
                    borderRadius: "8px",
                    color: "#ffffff",
                  }}
                  formatter={(value: number, name: string, entry: any) => {
                    return [
                      `$${entry.payload.actualValue.toLocaleString('en-US', {maximumFractionDigits: 2})} (${value.toFixed(1)}%)`,
                      entry.payload.name
                    ];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-1 mt-1">
            {distributionData.map((asset, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: asset.color }}
                  />
                  <span className="text-[10px]">{asset.name}</span>
                </div>
                <span className="text-[10px] font-medium">{asset.value.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-[140px] text-xs text-muted-foreground">
          No assets in portfolio
        </div>
      )}
    </div>
  );
};
