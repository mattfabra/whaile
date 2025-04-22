
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { PortfolioChartTooltip } from "./PortfolioChartTooltip";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioLineChartProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
}

export const PortfolioLineChart = ({ data, isLoading }: PortfolioLineChartProps) => {
  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart 
        data={data} 
        margin={{ top: 10, right: 5, bottom: 20, left: 0 }}
      >
        <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
        <XAxis 
          dataKey="name" 
          stroke="#888888"
          tick={{ fontSize: 10 }}
          tickMargin={10}
        />
        <YAxis 
          stroke="#888888"
          tick={{ fontSize: 10 }}
          width={40}
          tickFormatter={(value) => `$${value.toLocaleString('en-US', {notation: 'compact'})}`}
        />
        <Tooltip content={<PortfolioChartTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke="#38BDF8"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 5, strokeWidth: 1 }}
          connectNulls={true}
          animationDuration={300}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};
