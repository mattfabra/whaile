
import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const mockData = [
  { name: "Jan", value: 45000 },
  { name: "Feb", value: 52000 },
  { name: "Mar", value: 49000 },
  { name: "Apr", value: 63000 },
  { name: "May", value: 58000 },
  { name: "Jun", value: 71000 },
];

const allocationData = [
  { name: "BTC", value: 40, color: "#F7931A" },
  { name: "ETH", value: 30, color: "#627EEA" },
  { name: "SOL", value: 15, color: "#14F195" },
  { name: "Others", value: 15, color: "#9945FF" },
];

export const PortfolioSummary = () => {
  return (
    <div className="space-y-3">
      <div>
        <div className="flex justify-between items-center">
          <div>
            <p className="text-2xl font-bold text-primary">$71,000.00</p>
            <p className="text-success text-xs">+5.3% (24h)</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Weekly</p>
            <p className="text-success text-xs">+12.8%</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="h-[140px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mockData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
              <XAxis 
                dataKey="name" 
                stroke="#888888"
                tick={{ fontSize: 8 }}
              />
              <YAxis 
                stroke="#888888"
                tick={{ fontSize: 8 }}
                width={20}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(0, 0, 0, 0.8)",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "10px",
                  padding: "4px",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#38BDF8"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="h-[140px]">
          <p className="text-xs text-center text-muted-foreground mb-1">Asset Allocation</p>
          <ResponsiveContainer width="100%" height="80%">
            <PieChart>
              <Pie
                data={allocationData}
                cx="50%"
                cy="50%"
                innerRadius={25}
                outerRadius={40}
                paddingAngle={2}
                dataKey="value"
              >
                {allocationData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background/90 border border-border p-1 rounded-md text-[10px]">
                        <p>{`${payload[0].name}: ${payload[0].value}%`}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-1 mt-1">
            {allocationData.map((item, index) => (
              <div key={index} className="flex items-center text-[8px]">
                <div 
                  className="w-2 h-2 rounded-full mr-1"
                  style={{ backgroundColor: item.color }}
                ></div>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
