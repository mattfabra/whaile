
import React, { useCallback } from "react";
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
  // Memoize callback functions to prevent unnecessary re-renders
  const onSendMessage = useCallback(() => {
    if (!inputValue.trim()) return;
    handleSendMessage();
    // Auto-clear input after sending
    setInputValue("");
  }, [inputValue, handleSendMessage, setInputValue]);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    handleKeyPress(e);
    if (e.key === "Enter" && !e.shiftKey && inputValue.trim()) {
      // Auto-clear input after sending
      setInputValue("");
    }
  }, [inputValue, handleKeyPress, setInputValue]);

  const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, [setInputValue]);

  return (
    <div className="p-3 border-t bg-background/90 backdrop-blur-sm">
      <div className="flex space-x-2">
        <Input
          placeholder="Ask Alfred anything or give a command..."
          value={inputValue}
          onChange={onChange}
          onKeyDown={onKeyDown}
          className="flex-1 shadow-sm"
          autoFocus
          aria-label="Chat input"
        />
        <Button
          size="icon"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
          className="shadow-sm"
          aria-label="Send message"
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
