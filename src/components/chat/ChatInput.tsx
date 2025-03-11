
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
  isMinimized?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  inputValue,
  setInputValue,
  handleSendMessage,
  handleKeyPress,
  isLoading,
  isMinimized = false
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

  if (isMinimized) {
    return (
      <div className="flex items-center space-x-2 px-3 py-2">
        <Input
          placeholder="Ask Alfred anything..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="flex-1 h-8 text-sm bg-background/80"
          autoFocus
        />
        <Button
          size="icon"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
          className="h-8 w-8"
        >
          <Send className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="p-3 border-t bg-background/90 backdrop-blur-sm">
      <div className="flex space-x-2">
        <Input
          placeholder="Ask Alfred anything or give a command..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="flex-1 shadow-sm"
          autoFocus
        />
        <Button
          size="icon"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
          className="shadow-sm"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="text-xs mr-1">
          Alfred
        </Badge>
        Use action verbs: buy, sell, stake, lend, borrow, withdraw, repay
      </div>
    </div>
  );
};
