
import React from "react";
import { MessageCircle, MinusCircle, MaximizeIcon, XCircle } from "lucide-react";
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
    <div className="p-3 border-b flex justify-between items-center bg-primary/10 backdrop-blur px-[16px] py-[12px] mx-0 my-0">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-primary py-0" />
        <h3 className="font-semibold my-0 px-0 py-0">Alfred AI</h3>
      </div>
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" onClick={() => setIsMinimized(!isMinimized)} className="h-8 w-8 py-[2px] hover:bg-primary/10">
          {isMinimized ? <MaximizeIcon className="h-4 w-4" /> : <MinusCircle className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
};
