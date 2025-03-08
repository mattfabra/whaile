
import React from "react";
import { GraduationCap, MinusCircle, MaximizeIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatHeaderProps {
  isMinimized: boolean;
  setIsMinimized: (value: boolean) => void;
  setIsOpen: (value: boolean) => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({ 
  isMinimized, 
  setIsMinimized, 
  setIsOpen 
}) => {
  return (
    <div className="p-3 border-b flex justify-between items-center bg-muted/50">
      <div className="flex items-center gap-2">
        <GraduationCap className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">AI Assistant</h3>
      </div>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setIsMinimized(!isMinimized)}
        >
          {isMinimized ? <MaximizeIcon className="h-4 w-4" /> : <MinusCircle className="h-4 w-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setIsOpen(false)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
