import React from "react";
import { PortfolioLineChart } from "./PortfolioLineChart";
import { PortfolioChartSpinner } from "./PortfolioChartSpinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
  <div className="mt-4">
    {!isLoading && data.length === 1 && (
      <p className="text-xs text-muted-foreground text-center mb-2">
        Seu histórico começou hoje. Volte amanhã para ver a evolução.
      </p>
    )}
    <div className="h-[200px] w-full rounded-lg overflow-hidden">
      {isLoading && data.length === 0 ? (
        <PortfolioChartSpinner />
      ) : (
        <PortfolioLineChart data={data} isLoading={false} />
      )}
    </div>

    {period && onPeriodChange && (
      <div className="flex justify-center mt-3">
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          value={String(period)}
          onValueChange={(v) => {
            if (!v) return;
            const next = Number(v) as PortfolioHistoryPeriod;
            if (next === 7 || next === 30 || next === 90) onPeriodChange(next);
          }}
          className="gap-1"
        >
          <ToggleGroupItem value="7" className="h-7 px-3 text-xs">
            7 dias
          </ToggleGroupItem>
          <ToggleGroupItem value="30" className="h-7 px-3 text-xs">
            30 dias
          </ToggleGroupItem>
          <ToggleGroupItem value="90" className="h-7 px-3 text-xs">
            90 dias
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    )}
  </div>
);
