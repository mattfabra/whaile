
import React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, stripActionTags } from "@/services/ai";

interface ChatMessagesProps {
  messages: ChatMessage[];
  isLoading: boolean;
  scrollAreaRef: React.RefObject<HTMLDivElement>;
}

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  isLoading,
  scrollAreaRef
}) => {
  // Render message content with formatted text
  const renderMessageContent = (content: string) => {
    // Strip action tags for display
    const displayContent = stripActionTags(content);
    
    // Clean up any system message artifacts
    const cleanedContent = displayContent
      .replace(/<s>\[INST\].*?\[\/INST\]<\/s>/gs, '')
      .replace(/^System:.*?$/gm, '')
      .trim();
    
    // Split by newlines and convert to paragraphs
    return cleanedContent.split("\n").map((paragraph, i) => (
      <p key={i} className={paragraph.trim() === "" ? "h-4" : ""}>
        {paragraph}
      </p>
    ));
  };
  
  return (
    <ScrollArea className="flex-1 h-[400px]" ref={scrollAreaRef}>
      <div className="p-4 space-y-4">
        {/* Default greeting */}
        {messages.length === 0 && (
          <div className="bg-muted/30 p-3 rounded-lg">
            <p className="text-sm">
              Hello! I'm your AI Assistant. I can help you with trading, investments, market info, and executing actions on the platform. How can I assist you today?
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
              className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                message.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/50 text-foreground"
              }`}
            >
              <div className="prose prose-sm max-w-none dark:prose-invert">
                {renderMessageContent(message.content)}
              </div>
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-start space-x-2">
            <div className="space-y-2 max-w-[75%]">
              <Skeleton className="h-4 w-[250px]" />
              <Skeleton className="h-4 w-[200px]" />
              <Skeleton className="h-4 w-[170px]" />
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  );
};
