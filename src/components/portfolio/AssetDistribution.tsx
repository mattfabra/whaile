
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const mockData = [
  { name: "BTC", value: 40, color: "#F7931A" },
  { name: "ETH", value: 30, color: "#627EEA" },
  { name: "SOL", value: 15, color: "#00FFA3" },
  { name: "Other", value: 15, color: "#38BDF8" },
];

export const AssetDistribution = () => {
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold">Asset Distribution</h2>
      
      <div className="flex flex-col gap-1">
        <div className="h-[140px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={mockData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={50}
                paddingAngle={4}
                dataKey="value"
              >
                {mockData.map((entry, index) => (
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
                itemStyle={{
                  color: "#ffffff"
                }}
                labelStyle={{
                  color: "#ffffff"
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-x-1 mt-1">
          {mockData.map((asset, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <div
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: asset.color }}
                />
                <span className="text-[10px]">{asset.name}</span>
              </div>
              <span className="text-[10px] font-medium">{asset.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
