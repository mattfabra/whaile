
import { useEffect } from "react";
import { ChatMessage } from "@/services/ai";

/**
 * Hook to automatically scroll to the bottom of the chat when new messages arrive
 */
export const useScrollToBottom = (
  messages: ChatMessage[],
  scrollAreaRef: React.RefObject<HTMLDivElement>
) => {
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages, scrollAreaRef]);
};
