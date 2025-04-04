
import { Button } from "@/components/ui/button";

export const AlfredHelpSection = () => {
  return (
    <div className="mt-8 p-4 bg-primary/5 rounded-lg">
      <h3 className="font-bold mb-2">Precisa de ajuda personalizada?</h3>
      <p className="text-sm text-muted-foreground mb-3">
        O Alfred AI está disponível para responder suas dúvidas. Basta minimizar esta janela e perguntar a ele!
      </p>
      <Button 
        variant="outline" 
        size="sm" 
        onClick={() => {
          // Esta função será usada para chamar o chat do Alfred quando minimizado
          const chat = document.querySelector('[style*="max-height: 50px"]');
          if (chat) {
            chat.dispatchEvent(new MouseEvent('click', {
              bubbles: true,
              cancelable: true,
              view: window
            }));
          }
        }}
      >
        Perguntar ao Alfred
      </Button>
    </div>
  );
};
