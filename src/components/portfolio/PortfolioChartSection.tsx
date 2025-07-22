
import React from "react";
import { PortfolioLineChart } from "./PortfolioLineChart";
import { PortfolioChartSpinner } from "./PortfolioChartSpinner";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioChartSectionProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
}

export const PortfolioChartSection = ({ data, isLoading }: PortfolioChartSectionProps) => (
  <div className="h-[200px] w-full mt-4 rounded-lg overflow-hidden">
    {isLoading ? (
      <PortfolioChartSpinner />
    ) : (
      <PortfolioLineChart data={data} isLoading={false} />
    )}
  </div>
);
