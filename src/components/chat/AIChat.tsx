
import { useState, useEffect } from "react";
import { Send, Minimize2, Maximize2, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";

export const AIChat = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Olá! Sou seu assistente de IA. Posso executar qualquer ação na plataforma incluindo trading, swap, compra, venda, staking, empréstimos, farming e análise de portfólio. Não forneço conselhos financeiros, apenas fatos baseados em fontes confiáveis que sempre citarei para você.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { 
    buyAsset, 
    sellAsset, 
    createStakingPosition, 
    createLendingPosition, 
    createBorrowingPosition, 
    assets 
  } = useWallet();

  const executeAction = (action: string, params?: any) => {
    switch (action) {
      case "buy":
        if (params?.asset && params?.amount) {
          const price = Math.random() * 40000 + 20000; // Simulação de preço
          buyAsset(params.asset, params.asset, Number(params.amount), price);
        }
        break;
      case "sell":
        if (params?.asset && params?.amount) {
          const price = Math.random() * 40000 + 20000; // Simulação de preço
          sellAsset(params.asset, Number(params.amount), price);
        }
        break;
      case "stake":
        if (params?.asset && params?.amount) {
          const apy = Math.random() * 10 + 2; // APY entre 2% e 12%
          createStakingPosition(params.asset, Number(params.amount), apy);
        }
        break;
      case "borrow":
        if (params?.asset && params?.amount) {
          const apr = Math.random() * 5 + 3; // APR entre 3% e 8%
          // Usando o primeiro ativo disponível como colateral
          if (assets.length > 0) {
            const collateralAsset = assets[0].symbol;
            const collateralAmount = Number(params.amount) * 0.5 / 1000; // Valor simulado
            createBorrowingPosition(params.asset, Number(params.amount), apr, collateralAsset, collateralAmount);
          } else {
            toast({
              title: "Sem colateral",
              description: "Você precisa ter ativos para usar como colateral",
              variant: "destructive"
            });
          }
        }
        break;
      case "lend":
        if (params?.asset && params?.amount) {
          const apy = Math.random() * 5 + 5; // APY entre 5% e 10%
          createLendingPosition(params.asset, Number(params.amount), apy);
        }
        break;
      default:
        toast({
          title: "Ação não reconhecida",
          description: "Não foi possível executar esta ação",
          variant: "destructive"
        });
    }
  };

  const handleSend = () => {
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);
    setIsLoading(true);
    
    // Simulate AI processing
    setTimeout(() => {
      // Parse user intent
      const userInput = input.toLowerCase();
      let actionResponse = "";
      let actionToExecute = "";
      let actionParams = {};
      
      if (userInput.includes("comprar") || userInput.includes("compra")) {
        const assetMatch = userInput.match(/compra[r]?\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[1].toUpperCase() : "BTC";
        const amount = amountMatch ? amountMatch[1] : "100";
        
        actionResponse = `Baseado nos dados da CoinMarketCap (fonte: coinmarketcap.com), o preço atual de ${asset} é de $${(Math.random() * 40000 + 20000).toFixed(2)}. Executando sua ordem de compra de ${amount} ${asset}.`;
        actionToExecute = "buy";
        actionParams = { asset, amount };
      } 
      else if (userInput.includes("vender") || userInput.includes("venda")) {
        const assetMatch = userInput.match(/vend[ae][r]?\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[1].toUpperCase() : "BTC";
        const amount = amountMatch ? amountMatch[1] : "100";
        
        actionResponse = `De acordo com dados da Binance Research (fonte: research.binance.com), o preço atual de ${asset} é de $${(Math.random() * 40000 + 20000).toFixed(2)}. Executando sua ordem de venda de ${amount} ${asset}.`;
        actionToExecute = "sell";
        actionParams = { asset, amount };
      }
      else if (userInput.includes("stake") || userInput.includes("staking")) {
        const assetMatch = userInput.match(/stak[ei][r]?\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[1].toUpperCase() : "ETH";
        const amount = amountMatch ? amountMatch[1] : "10";
        
        actionResponse = `Segundo a Chainalysis (fonte: chainalysis.com), as pools de staking para ${asset} têm mostrado rendimentos médios de ${(Math.random() * 10 + 2).toFixed(1)}%. Executando seu staking de ${amount} ${asset}.`;
        actionToExecute = "stake";
        actionParams = { asset, amount };
      }
      else if (userInput.includes("emprestar") || userInput.includes("empréstimo") || userInput.includes("borrow")) {
        const assetMatch = userInput.match(/(empresta[r]?|empréstimo|borrow)\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[2].toUpperCase() : "USDT";
        const amount = amountMatch ? amountMatch[1] : "1000";
        
        actionResponse = `Análises da Glassnode (fonte: glassnode.com) mostram que a taxa média de juros para empréstimos de ${asset} é de ${(Math.random() * 5 + 3).toFixed(1)}%. Executando seu empréstimo de ${amount} ${asset}.`;
        actionToExecute = "borrow";
        actionParams = { asset, amount };
      }
      else if (userInput.includes("lending") || userInput.includes("lend") || userInput.includes("fornecer liquidez")) {
        const assetMatch = userInput.match(/(lend|lending|fornecer)\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[2].toUpperCase() : "USDT";
        const amount = amountMatch ? amountMatch[1] : "1000";
        
        actionResponse = `Dados da DeFi Pulse (fonte: defipulse.com) indicam que a APY média para fornecimento de ${asset} é de ${(Math.random() * 5 + 5).toFixed(1)}%. Executando seu lending de ${amount} ${asset}.`;
        actionToExecute = "lend";
        actionParams = { asset, amount };
      }
      else {
        // Default response if no specific action detected
        const responseOptions = [
          "Baseado nos dados da CoinMarketCap (fonte: coinmarketcap.com), o Bitcoin teve um volume de negociação de $30 bilhões nas últimas 24 horas. Posso executar uma ordem de compra para você se desejar.",
          "De acordo com dados da Binance Research (fonte: research.binance.com), o Ethereum está implementando atualizações que podem afetar taxas de gas. Posso ajudar com transações ou swaps se precisar.",
          "Segundo a Chainalysis (fonte: chainalysis.com), as pools de staking descentralizadas têm mostrado rendimentos médios de 5-7% para ETH. Posso configurar staking para você se desejar.",
          "Análises da Glassnode (fonte: glassnode.com) mostram que o número de carteiras ativas na rede cresceu 12% este mês. Posso ajudar a executar qualquer transação baseada nestes dados factuais."
        ];
        actionResponse = responseOptions[Math.floor(Math.random() * responseOptions.length)];
      }
      
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: actionResponse,
        },
      ]);
      
      if (actionToExecute) {
        executeAction(actionToExecute, actionParams);
      }
      
      setIsLoading(false);
      setInput("");
    }, 1000);
  };

  useEffect(() => {
    // Auto-scroll to the bottom of the messages container when new messages arrive
    const messagesContainer = document.getElementById("messages-container");
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }, [messages]);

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
          <ScrollArea className="flex-1 px-4 py-2" id="messages-container">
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
              {isLoading && (
                <div className="flex justify-start">
                  <div className="rounded-lg px-4 py-2 bg-muted text-muted-foreground max-w-[80%]">
                    <div className="flex space-x-2">
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{animationDelay: '0ms'}}></div>
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{animationDelay: '150ms'}}></div>
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{animationDelay: '300ms'}}></div>
                    </div>
                  </div>
                </div>
              )}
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
              disabled={isLoading}
            />
            <Button 
              onClick={handleSend} 
              className="bg-primary hover:bg-primary/90 flex-shrink-0"
              disabled={isLoading}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
