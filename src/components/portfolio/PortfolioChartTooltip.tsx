
import { TooltipProps } from "recharts";

export const PortfolioChartTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-3 bg-black/80 rounded-lg border border-gray-700 text-white shadow-lg">
        <div className="flex items-center gap-2">
          <span className="text-gray-300">📅</span>
          <span className="font-medium">{label}</span>
          <span className="mx-1 text-gray-400">|</span>
          <span className="text-gray-300">💰</span>
          <span className="font-medium">${payload[0].value?.toLocaleString('en-US', {maximumFractionDigits: 2})}</span>
        </div>
      </div>
    );
  }
  return null;
};
