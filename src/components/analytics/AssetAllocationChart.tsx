import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { formatCurrency } from "@/utils/cryptoFormatters";

interface AssetAllocation {
  asset: string;
  value: number;
  percentage: number;
  change24h: number;
}

interface AssetAllocationChartProps {
  data: AssetAllocation[];
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export const AssetAllocationChart = ({ data }: AssetAllocationChartProps) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Asset Allocation</h3>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ asset, percentage }) => `${asset} ${percentage.toFixed(1)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-popover border border-border rounded-lg p-3 shadow-lg">
                        <p className="text-sm font-medium">{data.asset}</p>
                        <p className="text-lg font-bold text-primary">
                          ${formatCurrency(data.value)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {data.percentage.toFixed(2)}%
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Asset List */}
        <div className="space-y-3">
          {data.map((asset, index) => (
            <div 
              key={asset.asset}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
            >
              <div className="flex items-center gap-3">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <div>
                  <p className="font-medium">{asset.asset}</p>
                  <p className="text-sm text-muted-foreground">
                    ${formatCurrency(asset.value)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold">{asset.percentage.toFixed(2)}%</p>
                <p className={`text-sm ${asset.change24h >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
