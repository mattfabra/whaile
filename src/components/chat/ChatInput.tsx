
import React from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ChatInputProps {
  inputValue: string;
  setInputValue: (value: string) => void;
  handleSendMessage: () => void;
  handleKeyPress: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  isLoading: boolean;
  isCompact?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  inputValue,
  setInputValue,
  handleSendMessage,
  handleKeyPress,
  isLoading,
  isCompact = false
}) => {
  const onSendMessage = () => {
    if (!inputValue.trim()) return;
    handleSendMessage();
    // Auto-clear input after sending
    setInputValue("");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    handleKeyPress(e);
    if (e.key === "Enter" && !e.shiftKey && inputValue.trim()) {
      // Auto-clear input after sending
      setInputValue("");
    }
  };

  return (
    <div className={`p-2 border-t bg-background/90 backdrop-blur-sm ${isCompact ? 'py-1' : ''}`}>
      <div className="flex space-x-2">
        <Input
          placeholder="Ask Alfred anything..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={onKeyDown}
          className={`flex-1 shadow-sm ${isCompact ? 'h-7 text-[10px]' : 'h-8 text-xs'}`}
          autoFocus
        />
        <Button
          size="sm"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
          className={`shadow-sm px-2 ${isCompact ? 'h-7' : 'h-8'}`}
        >
          <Send className={isCompact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
        </Button>
      </div>
      {!isCompact && (
        <div className="mt-1 text-xs text-muted-foreground flex items-center">
          <Badge variant="outline" className="text-[10px] mr-1 h-4">
            Alfred
          </Badge>
          <span className="text-[10px]">Use: buy, sell, stake, lend, borrow, withdraw, repay</span>
        </div>
      )}
    </div>
  );
};
