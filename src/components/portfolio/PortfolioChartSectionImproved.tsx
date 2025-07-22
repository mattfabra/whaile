
import React from "react";
import { PortfolioLineChartImproved } from "./PortfolioLineChartImproved";
import { PortfolioChartSpinner } from "./PortfolioChartSpinner";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioChartSectionImprovedProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
}

export const PortfolioChartSectionImproved = ({ data, isLoading }: PortfolioChartSectionImprovedProps) => (
  <div className="h-[200px] w-full mt-4 rounded-lg overflow-hidden">
    {isLoading ? (
      <PortfolioChartSpinner />
    ) : (
      <PortfolioLineChartImproved data={data} isLoading={false} />
    )}
  </div>
);
