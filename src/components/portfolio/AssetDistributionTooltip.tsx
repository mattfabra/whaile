
import { TooltipProps } from "recharts";

interface AssetTooltipData {
  name: string;
  value: number;
  color: string;
  actualValue: number;
}

export const AssetDistributionTooltip = ({ active, payload }: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as AssetTooltipData;
    
    return (
      <div className="bg-background/95 backdrop-blur-lg border border-border/50 rounded-xl p-4 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200">
        <div className="flex items-center gap-3">
          <div 
            className="w-4 h-4 rounded-full shadow-sm" 
            style={{ backgroundColor: data.color }}
          />
          <div className="flex flex-col">
            <span className="font-semibold text-foreground text-sm">
              {data.name}
            </span>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono font-medium text-foreground">
                ${data.actualValue.toLocaleString('en-US', { 
                  minimumFractionDigits: 2, 
                  maximumFractionDigits: 2 
                })}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="font-medium">
                {data.value.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return null;
};
