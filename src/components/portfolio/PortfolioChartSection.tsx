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
  <div className="mt-3">
    {!isLoading && data.length === 1 && (
      <p className="text-xs text-muted-foreground text-center mb-2">
        Seu histórico começou hoje. Volte amanhã para ver a evolução.
      </p>
    )}
    <div className="h-[250px] w-full lg:h-[290px]">
      {isLoading && data.length === 0 ? (
        <PortfolioChartSpinner />
      ) : (
        <PortfolioLineChart data={data} isLoading={false} />
      )}
    </div>

    {period && onPeriodChange && (
      <div className="mt-2 flex justify-between gap-1 border-t border-border/40 pt-3">
        <ToggleGroup
          type="single"
          size="sm"
          variant="default"
          value={String(period)}
          onValueChange={(v) => {
            if (!v) return;
            const next = Number(v) as PortfolioHistoryPeriod;
            if (next === 7 || next === 30 || next === 90) onPeriodChange(next);
          }}
          className="w-full justify-between gap-1"
        >
          <ToggleGroupItem value="7" className="h-9 min-w-0 flex-1 rounded-full border-0 text-xs text-muted-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground">
            7D
          </ToggleGroupItem>
          <ToggleGroupItem value="30" className="h-9 min-w-0 flex-1 rounded-full border-0 text-xs text-muted-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground">
            30D
          </ToggleGroupItem>
          <ToggleGroupItem value="90" className="h-9 min-w-0 flex-1 rounded-full border-0 text-xs text-muted-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground">
            90D
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    )}
  </div>
);
