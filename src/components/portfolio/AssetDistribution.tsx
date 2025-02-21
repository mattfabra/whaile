
import { Card } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const mockData = [
  { name: "Bitcoin", value: 40, color: "#F7931A" },
  { name: "Ethereum", value: 30, color: "#627EEA" },
  { name: "Solana", value: 15, color: "#00FFA3" },
  { name: "Other", value: 15, color: "#38BDF8" },
];

export const AssetDistribution = () => {
  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Asset Distribution</h2>
      
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="h-[200px] w-full md:w-1/2">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={mockData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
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
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-1 flex-col gap-2">
          {mockData.map((asset, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: asset.color }}
                />
                <span>{asset.name}</span>
              </div>
              <span>{asset.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
