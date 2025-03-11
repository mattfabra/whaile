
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
    <div className="p-2 border-t bg-background/90 backdrop-blur-sm">
      <div className="flex space-x-2">
        <Input
          placeholder="Ask Alfred..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="flex-1 h-8 text-sm shadow-sm"
          autoFocus
        />
        <Button
          size="sm"
          onClick={onSendMessage}
          disabled={isLoading || !inputValue.trim()}
          className="h-8 w-8 p-0 shadow-sm"
        >
          <Send className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
};
