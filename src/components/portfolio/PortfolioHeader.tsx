
import React from 'react';
import { CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Leaf, RefreshCw } from "lucide-react";

interface PortfolioHeaderProps {
  onRefresh: () => void;
  hasEcoMode: boolean;
}

export const PortfolioHeader: React.FC<PortfolioHeaderProps> = ({ onRefresh, hasEcoMode }) => {
  return (
    <CardHeader className="pb-2">
      <div className="flex items-center justify-between">
        <CardTitle className="text-lg flex items-center">
          Personal Portfolio
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onRefresh}
            className="h-7 px-2"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            <span className="text-xs">Refresh</span>
          </Button>
          {hasEcoMode && (
            <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30">
              <Leaf className="h-3 w-3 mr-1" /> WhAiLe Verde
            </Badge>
          )}
        </div>
      </div>
    </CardHeader>
  );
};
