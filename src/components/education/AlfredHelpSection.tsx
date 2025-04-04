
import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";

export const AlfredHelpSection = () => {
  const handleClick = () => {
    // Esta função será usada para chamar o chat do Alfred quando minimizado
    const chat = document.querySelector('[style*="max-height: 50px"]');
    if (chat) {
      chat.dispatchEvent(new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        view: window
      }));
    }
  };

  return (
    <Button 
      variant="outline" 
      onClick={handleClick}
      className="fixed bottom-6 right-6 rounded-full p-4 shadow-lg bg-background z-40 flex gap-2"
    >
      <HelpCircle className="h-5 w-5" />
      <span className="hidden sm:inline">Ajuda do Alfred</span>
    </Button>
  );
};
