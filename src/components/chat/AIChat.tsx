
import { useState } from "react";
import { Send, Minimize2, Maximize2, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export const AIChat = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Olá! Sou seu assistente de IA. Posso executar qualquer ação na plataforma incluindo trading, swap, compra, venda, staking, empréstimos, farming e análise de portfólio. Não forneço conselhos financeiros, apenas fatos baseados em fontes confiáveis que sempre citarei para você.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    
    // Simulate AI response based on factual information
    const responseOptions = [
      {
        content: "Baseado nos dados da CoinMarketCap (fonte: coinmarketcap.com), o Bitcoin teve um volume de negociação de $30 bilhões nas últimas 24 horas. Posso executar uma ordem de compra para você se desejar.",
      },
      {
        content: "De acordo com dados da Binance Research (fonte: research.binance.com), o Ethereum está implementando atualizações que podem afetar taxas de gas. Posso ajudar com transações ou swaps se precisar.",
      },
      {
        content: "Segundo a Chainalysis (fonte: chainalysis.com), as pools de staking descentralizadas têm mostrado rendimentos médios de 5-7% para ETH. Posso configurar staking para você se desejar.",
      },
      {
        content: "Análises da Glassnode (fonte: glassnode.com) mostram que o número de carteiras ativas na rede cresceu 12% este mês. Posso ajudar a executar qualquer transação baseada nestes dados factuais.",
      },
    ];
    
    // Pick a random response that emphasizes factual information with sources
    const randomResponse = responseOptions[Math.floor(Math.random() * responseOptions.length)];
    
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: randomResponse.content,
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
          <span className="font-medium">Assistente IA</span>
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
                    {message.role === "assistant" && message.content.includes("fonte:") && (
                      <div className="mt-1 text-xs flex items-center gap-1 opacity-70">
                        <ExternalLink className="h-3 w-3" />
                        <span>Fonte citada</span>
                      </div>
                    )}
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
              placeholder="Execute qualquer ação no app..."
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
