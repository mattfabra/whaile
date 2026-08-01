
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowUp, ArrowDown } from "lucide-react";

interface SwapSwitchButtonProps {
  onClick: () => void;
}

export const SwapSwitchButton: React.FC<SwapSwitchButtonProps> = ({ onClick }) => (
  <div className="relative flex justify-center">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-border"></div>
    </div>
    <Button
      variant="outline"
      size="icon"
      className="relative bg-background z-10 rounded-full"
      onClick={onClick}
    >
      <div className="flex flex-col">
        <ArrowUp className="h-3 w-3" />
        <ArrowDown className="h-3 w-3" />
      </div>
    </Button>
  </div>
);
