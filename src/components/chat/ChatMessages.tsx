
import React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, stripActionTags } from "@/services/ai";
import { Check } from "lucide-react";

interface ChatMessagesProps {
  messages: ChatMessage[];
  isLoading: boolean;
  scrollAreaRef: React.RefObject<HTMLDivElement>;
  isCompact?: boolean;
}

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  isLoading,
  scrollAreaRef,
  isCompact = false
}) => {
  // Render message content with formatted text
  const renderMessageContent = (content: string, role: string) => {
    // Strip action tags for display
    const displayContent = stripActionTags(content);
    
    // Clean up any system message artifacts
    const cleanedContent = displayContent
      .replace(/<s>\[INST\].*?\[\/INST\]<\/s>/gs, '')
      .replace(/^System:.*?$/gm, '')
      .trim();
    
    // Format transaction confirmations for assistant messages
    if (role === "assistant" && cleanedContent.includes("Action completed")) {
      const lines = cleanedContent.split("\n");
      return (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-medium">
            <Check className="h-4 w-4 text-green-500" />
            {lines[0]}
          </div>
          <ul className="pl-5 space-y-0.5 text-sm">
            {lines.slice(1).map((line, i) => (
              <li key={i} className={line.trim() === "" ? "h-2" : ""}>
                {line}
              </li>
            ))}
          </ul>
        </div>
      );
    }
    
    // Normal message formatting
    return cleanedContent.split("\n").map((paragraph, i) => (
      <p key={i} className={paragraph.trim() === "" ? "h-2" : ""}>
        {paragraph}
      </p>
    ));
  };
  
  return (
    <ScrollArea className={`flex-1 ${isCompact ? 'h-[60px]' : 'h-[180px]'}`} ref={scrollAreaRef}>
      <div className={`p-2 space-y-2 ${isCompact ? 'py-1' : ''}`}>
        {/* Default greeting */}
        {messages.length === 0 && (
          <div className="bg-muted/30 p-2 rounded-lg">
            <p className="text-xs">
              Hello! I am Alfred. What do you need? Buy, sell, stake, lend, borrow, withdraw, or repay? Just use action verbs and specific amounts. Ex: 'Buy 0.5 BTC' or 'Stake 1 ETH'. Ask about the market anytime!
            </p>
          </div>
        )}

        {/* Chat messages */}
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex flex-col ${
              message.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[85%] px-2 py-1 rounded-lg text-xs ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/50 text-foreground"
              } ${isCompact ? 'py-0.5 text-[10px]' : ''}`}
            >
              <div className="prose prose-xs max-w-none dark:prose-invert">
                {renderMessageContent(message.content, message.role)}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-start space-x-2">
            <div className="space-y-1.5 max-w-[75%]">
              <Skeleton className={`h-3 w-[200px] ${isCompact ? 'h-2 w-[100px]' : ''}`} />
              {!isCompact && (
                <>
                  <Skeleton className="h-3 w-[160px]" />
                  <Skeleton className="h-3 w-[130px]" />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  );
};
