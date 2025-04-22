
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface PortfolioValueHeaderProps {
  portfolioValue: number;
  portfolioChange: number;
  onRefresh: () => void;
  isLoading: boolean;
  formattedPortfolioValue?: string; // Added optional prop
}

export const PortfolioValueHeader = ({
  portfolioValue,
  portfolioChange,
  onRefresh,
  isLoading,
  formattedPortfolioValue
}: PortfolioValueHeaderProps) => (
  <div>
    <div className="flex justify-between items-center mb-2">
      <h2 className="text-lg font-semibold">Portfolio Value</h2>
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={onRefresh}
        className="h-8 px-2"
        disabled={isLoading}
      >
        <RefreshCw className="h-4 w-4 mr-1" />
        <span className="text-xs">Refresh</span>
      </Button>
    </div>
    <p className="text-2xl font-bold text-primary">
      {formattedPortfolioValue || 
       `$${portfolioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}`}
    </p>
    <div className="flex items-center gap-2">
      <p className={`text-xs ${portfolioChange >= 0 ? 'text-success' : 'text-destructive'}`}>
        {portfolioChange >= 0 ? '🔼 +' : '🔽 '}{portfolioChange.toFixed(2)}% (24h)
      </p>
    </div>
  </div>
);
