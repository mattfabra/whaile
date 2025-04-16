
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

interface SwapHeaderProps {
  lastUpdate?: Date;
  onRefresh?: () => void;
}

export const SwapHeader = ({ lastUpdate, onRefresh }: SwapHeaderProps) => {
  return (
    <div className="flex justify-between items-center">
      <div className="text-sm text-muted-foreground">
        {lastUpdate && `Last update: ${lastUpdate.toLocaleTimeString()}`}
      </div>
      {onRefresh && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onRefresh}
          className="h-8 px-2"
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          <span className="text-xs">Refresh</span>
        </Button>
      )}
    </div>
  );
};
