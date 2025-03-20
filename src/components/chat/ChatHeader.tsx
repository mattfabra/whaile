
import React from "react";
import { MessageCircle, MinusCircle, MaximizeIcon, X } from "lucide-react";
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
  const toggleMinimize = () => {
    // Toggle the minimized state
    setIsMinimized(!isMinimized);
  };

  return (
    <div className="p-2 border-b flex justify-between items-center bg-primary/10 backdrop-blur z-50">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-4 w-4 text-primary" />
        <h3 className="font-semibold text-sm">Alfred AI</h3>
        {isMinimized && (
          <span className="text-xs text-muted-foreground">
            Disponível para ajudar
          </span>
        )}
      </div>
      <div className="flex gap-1">
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleMinimize} 
          className="h-7 w-7 p-1 hover:bg-primary/10"
          title={isMinimized ? "Expandir chat" : "Minimizar chat"}
        >
          {isMinimized ? <MaximizeIcon className="h-4 w-4" /> : <MinusCircle className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
};
