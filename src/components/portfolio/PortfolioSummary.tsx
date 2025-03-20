
import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const mockData = [
  { name: "Jan", value: 45000 },
  { name: "Feb", value: 52000 },
  { name: "Mar", value: 49000 },
  { name: "Apr", value: 63000 },
  { name: "May", value: 58000 },
  { name: "Jun", value: 71000 },
];

export const PortfolioSummary = () => {
  return (
    <div>
      <div className="mb-2">
        <h2 className="text-lg font-semibold">Portfolio Value</h2>
        <p className="text-2xl font-bold text-primary">$71,000.00</p>
        <p className="text-success text-xs">+5.3% (24h)</p>
      </div>

      <div className="h-[180px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mockData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis 
              dataKey="name" 
              stroke="#888888"
              tick={{ fontSize: 10 }}
            />
            <YAxis 
              stroke="#888888"
              tick={{ fontSize: 10 }}
              width={40}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(0, 0, 0, 0.8)",
                border: "none",
                borderRadius: "8px",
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
    </div>
  );
};
