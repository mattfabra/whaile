
import { useState } from "react";
import { Send, Minimize2, Maximize2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export const AIChat = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Hello! I'm your AI assistant. I can help you with any action including trading, swapping, buying, selling, staking, lending, borrowing, farming, and portfolio analysis. Note: I provide execution assistance but not financial advice.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: "I understand your request. Let me help you execute that action.",
      },
    ]);
    setInput("");
  };

  return (
    <div className={cn(
      "fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 transition-all duration-300 ease-in-out px-4",
      isExpanded ? "h-[500px]" : "h-[120px]"
    )}>
      <Card className="h-full flex flex-col bg-card relative shadow-lg overflow-hidden">
        <div 
          className="p-3 flex items-center justify-between cursor-pointer border-b"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className="font-medium">AI Assistant</span>
          <Button variant="ghost" size="icon">
            {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
        
        {isExpanded && (
          <ScrollArea className="flex-1 px-4 py-2">
            <div className="space-y-4">
              {messages.map((message, i) => (
                <div
                  key={i}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`rounded-lg px-4 py-2 max-w-[80%] ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}

        <div className="p-3 border-t bg-background flex items-center">
          <div className="flex gap-2 w-full items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Run any command..."
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              className="flex-1"
            />
            <Button onClick={handleSend} className="bg-blue-500 hover:bg-blue-600 flex-shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
