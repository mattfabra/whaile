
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
}

export const ChatInput: React.FC<ChatInputProps> = ({
  inputValue,
  setInputValue,
  handleSendMessage,
  handleKeyPress,
  isLoading
}) => {
  const onSendMessage = () => {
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
    <div className="p-3 border-t">
      <div className="flex space-x-2">
        <Input
          placeholder="Ask me anything or give me a command..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="flex-1"
          autoFocus
        />
        <Button
          size="icon"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="text-xs mr-1">
          Alfred
        </Badge>
        Just use action verbs for transactions: buy, sell, stake, lend, borrow, withdraw, repay
      </div>
    </div>
  );
};
