
import React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatMessage, stripActionTags } from "@/services/ai";
import { Check, AlertCircle } from "lucide-react";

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
    
    // Format transaction confirmations
    if (role === "assistant" && cleanedContent.includes("✅ Ação concluída")) {
      const lines = cleanedContent.split("\n");
      return (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-medium text-green-600 dark:text-green-500">
            <Check className="h-4 w-4" />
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
    
    // Format error messages
    if (role === "assistant" && cleanedContent.includes("❌ Ação falhou")) {
      const lines = cleanedContent.split("\n");
      return (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-medium text-destructive">
            <AlertCircle className="h-4 w-4" />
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
    
    // Handle question formatting (for incomplete actions)
    if (role === "assistant" && 
        (cleanedContent.includes("Qual") || 
         cleanedContent.includes("Quanto") || 
         cleanedContent.includes("Por qual") ||
         cleanedContent.includes("Como") ||
         cleanedContent.includes("Poderia")) &&
        cleanedContent.length < 100) {
      return (
        <div className="space-y-1">
          <div className="font-medium">
            {cleanedContent}
          </div>
        </div>
      );
    }
    
    // Normal message formatting
    return cleanedContent.split("\n").map((paragraph, i) => (
      <p key={i} className={paragraph.trim() === "" ? "h-4" : ""}>
        {paragraph}
      </p>
    ));
  };
  
  return (
    <ScrollArea className="flex-1 h-[300px]" ref={scrollAreaRef}>
      <div className="p-4 space-y-4">
        {/* Default greeting */}
        {messages.length === 0 && (
          <div className="bg-muted/30 p-3 rounded-lg">
            <p className="text-sm">
              Olá! Sou o Alfred, seu assistente na WhAiLe. Como posso ajudar hoje? Posso comprar, vender, trocar criptomoedas, realizar staking, lending ou sacar fundos. Basta me dizer o que precisa!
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
                {renderMessageContent(message.content, message.role)}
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
