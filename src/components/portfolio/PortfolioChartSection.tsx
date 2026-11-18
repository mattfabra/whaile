import React from "react";
import { PortfolioLineChart } from "./PortfolioLineChart";
import { WhaileLoading } from "@/components/whaile/WhaileLoading";
import { Tabs } from "@/components/ui/tabs";
import { FluidTabs } from "@/components/ui/fluid-tabs";
import type { PortfolioHistoryPeriod } from "@/hooks/usePortfolioValueHistory";

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface PortfolioChartSectionProps {
  data: HistoricalDataPoint[];
  isLoading: boolean;
  period?: PortfolioHistoryPeriod;
  onPeriodChange?: (p: PortfolioHistoryPeriod) => void;
}

export const PortfolioChartSection = ({
  data,
  isLoading,
  period,
  onPeriodChange,
}: PortfolioChartSectionProps) => (
  <div className="mt-3">
    <div className="h-[250px] w-full lg:h-[290px]">
      {isLoading && data.length === 0 ? (
        <div className="flex h-full items-center justify-center"><WhaileLoading /></div>
      ) : (
        <PortfolioLineChart data={data} isLoading={false} />
      )}
    </div>

    {period && onPeriodChange && (
      <div className="mt-2 flex justify-between gap-1 border-t border-border/40 pt-3">
        <Tabs
          value={String(period)}
          onValueChange={(v) => {
            const next = Number(v) as PortfolioHistoryPeriod;
            if (next === 7 || next === 30 || next === 90) onPeriodChange(next);
          }}
          className="w-full"
        >
          <FluidTabs
            label="Período"
            className="mb-0"
            value={String(period)}
            tabs={[
              { id: "7", label: "7D" },
              { id: "30", label: "30D" },
              { id: "90", label: "90D" },
            ]}
          />
        </Tabs>
      </div>
    )}
  </div>
);
