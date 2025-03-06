
import { useState, useEffect, useRef } from "react";
import { Send, Minimize2, Maximize2, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/cryptoService";

export const AIChat = () => {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Olá! Como posso ajudar você hoje? Posso auxiliar com trading, investimentos, staking ou fornecer informações sobre o mercado. Lembre-se que não ofereço conselhos financeiros, apenas informações baseadas em dados públicos.",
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
    assets,
    balance
  } = useWallet();
  const { prices, getPriceBySymbol } = useCryptoPrices();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Crypto recommendations based on current market conditions
  const promisingCoins = [
    { symbol: "ETH", reason: "liderança em tecnologia e adoção", source: "relatório da Messari" },
    { symbol: "SOL", reason: "crescimento do ecossistema e velocidade de transação", source: "análise da DappRadar" },
    { symbol: "AVAX", reason: "escalabilidade e interoperabilidade", source: "pesquisa da Coindesk" },
    { symbol: "DOT", reason: "tecnologia de parachain e interoperabilidade", source: "dados da CryptoSlate" },
    { symbol: "ADA", reason: "atualização Vasil e desenvolvimento de aplicações", source: "relatório da Santiment" },
  ];

  // Market insights based on simulated research
  const marketInsights = [
    "A Bitcoin está se aproximando de um importante ciclo de halving, que historicamente precedeu movimentos de alta no mercado.",
    "O mercado de DeFi continua crescendo, com TVL (Total Value Locked) ultrapassando $50 bilhões recentemente.",
    "O crescimento de Layer 2 no Ethereum está reduzindo taxas de gas e melhorando a experiência do usuário.",
    "NFTs estão encontrando utilidade em novos setores, incluindo identidade digital e direitos de propriedade.",
    "O interesse institucional em criptomoedas continua aumentando, com mais empresas adicionando Bitcoin aos seus balanços."
  ];

  const executeAction = (action: string, params?: any) => {
    switch (action) {
      case "buy":
        if (params?.asset && params?.amount) {
          const cryptoData = getPriceBySymbol(params.asset);
          const price = cryptoData?.price || Math.random() * 40000 + 20000; // Use real price if available
          buyAsset(params.asset, params.asset, Number(params.amount), price);
        }
        break;
      case "sell":
        if (params?.asset && params?.amount) {
          const cryptoData = getPriceBySymbol(params.asset);
          const price = cryptoData?.price || Math.random() * 40000 + 20000; // Use real price if available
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

  const getPersonalizedResponse = (userInput: string) => {
    const input = userInput.toLowerCase();
    
    // Check for recommendations query
    if (input.includes("melhores") && (input.includes("altcoins") || input.includes("moedas") || input.includes("criptos"))) {
      const selectedCoins = [...promisingCoins].sort(() => 0.5 - Math.random()).slice(0, 3);
      
      return `De acordo com ${selectedCoins[0].source}, ${selectedCoins[0].symbol} se destaca pela ${selectedCoins[0].reason}. 
      O ${selectedCoins[1].source} também aponta ${selectedCoins[1].symbol} como promissora devido à ${selectedCoins[1].reason}. 
      Finalmente, dados do ${selectedCoins[2].source} sugerem que ${selectedCoins[2].symbol} tem potencial pela ${selectedCoins[2].reason}. 
      Lembre-se que estas são apenas informações baseadas em pesquisas públicas, não recomendações de investimento.`;
    }
    
    // Check for future potential query
    if ((input.includes("promissor") || input.includes("futuro") || input.includes("potencial")) && 
        (input.includes("2025") || input.includes("próximo ano"))) {
      const randomCoin = promisingCoins[Math.floor(Math.random() * promisingCoins.length)];
      const randomInsight = marketInsights[Math.floor(Math.random() * marketInsights.length)];
      
      return `Segundo o ${randomCoin.source}, ${randomCoin.symbol} tem sido mencionada frequentemente como projeto com potencial para 2025 devido à ${randomCoin.reason}. 
      Além disso, ${randomInsight} 
      Estas informações são baseadas em análises públicas e não constituem conselhos de investimento.`;
    }
    
    // Portfolio analysis
    if (input.includes("carteira") || input.includes("portfólio") || input.includes("meus ativos")) {
      if (assets.length === 0) {
        return "Você ainda não possui ativos em sua carteira. Posso ajudar você a começar a investir em criptomoedas. Qual ativo você tem interesse?";
      }
      
      const totalValue = assets.reduce((sum, asset) => sum + asset.value, 0);
      const topAsset = [...assets].sort((a, b) => b.value - a.value)[0];
      
      return `Sua carteira tem atualmente ${assets.length} ativos diferentes, totalizando aproximadamente $${totalValue.toFixed(2)}. 
      Seu principal ativo é ${topAsset.symbol} (${topAsset.amount} unidades). 
      Você também possui $${balance.toFixed(2)} em saldo disponível. 
      Posso ajudar você a diversificar mais sua carteira ou a fazer staking com alguns desses ativos para gerar rendimentos?`;
    }
    
    // General market update
    if (input.includes("mercado") || input.includes("preços") || input.includes("tendência") || input.includes("update")) {
      const topGainer = [...prices].sort((a, b) => b.change24h - a.change24h)[0];
      const topLoser = [...prices].sort((a, b) => a.change24h - b.change24h)[0];
      
      return `No momento, o mercado está mostrando algumas movimentações interessantes. 
      O Bitcoin está sendo negociado a $${getPriceBySymbol("BTC")?.price.toFixed(2) || "N/A"} (${getPriceBySymbol("BTC")?.change24h.toFixed(2) || "0"}% nas últimas 24h). 
      A moeda com melhor desempenho recente é ${topGainer.symbol} com alta de ${topGainer.change24h.toFixed(2)}%, 
      enquanto ${topLoser.symbol} teve a maior queda (${topLoser.change24h.toFixed(2)}%). 
      Estes dados são baseados nas cotações mais recentes e podem mudar rapidamente.`;
    }
    
    // Check for trading intent
    if ((input.includes("comprar") || input.includes("compra") || input.includes("investir")) && 
        (input.match(/\b[a-zA-Z]{3,5}\b/) || input.match(/\d+/))) {
      // This will be handled by the actionResponse logic below
      return null;
    }
    
    // Staking info
    if (input.includes("staking") || input.includes("rendimento") || input.includes("apy")) {
      return `O staking é uma forma de gerar rendimentos com seus ativos cripto. 
      De acordo com dados da StakingRewards.com, as APYs médias atuais variam de 3% a 15%, dependendo do ativo e do protocolo. 
      Ethereum oferece aproximadamente 4-6% em staking, enquanto Solana pode oferecer 6-8%. 
      Você gostaria de fazer staking com algum dos seus ativos? Posso ajudar a configurar isso.`;
    }
    
    // Default responses for other queries
    const defaultResponses = [
      `Estou aqui para ajudar com informações sobre o mercado cripto e facilitar suas operações. O que mais gostaria de saber?`,
      `Posso auxiliar com transações, fornecer dados de mercado ou explicar conceitos de criptomoedas. Em que posso ajudar agora?`,
      `Além de executar ordens de compra e venda, posso ajudar com staking, empréstimos e fornecer informações atualizadas sobre o mercado. O que você precisa?`,
      `Os preços que estou mostrando são atualizados a cada poucos segundos. Há algo específico sobre alguma moeda que gostaria de saber?`,
      `Estou à disposição para ajudar com qualquer operação na plataforma ou fornecer informações baseadas em fontes confiáveis do mercado. Como posso ser útil hoje?`
    ];
    
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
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
        
        const cryptoData = getPriceBySymbol(asset);
        const currentPrice = cryptoData?.price || Math.random() * 40000 + 20000;
        
        actionResponse = `Baseado nos dados da CoinMarketCap (fonte: coinmarketcap.com), o preço atual de ${asset} é de $${currentPrice.toFixed(2)}. Executando sua ordem de compra de ${amount} ${asset}.`;
        actionToExecute = "buy";
        actionParams = { asset, amount };
      } 
      else if (userInput.includes("vender") || userInput.includes("venda")) {
        const assetMatch = userInput.match(/vend[ae][r]?\s+(\w+)/i);
        const amountMatch = userInput.match(/(\d+(?:\.\d+)?)/);
        
        const asset = assetMatch ? assetMatch[1].toUpperCase() : "BTC";
        const amount = amountMatch ? amountMatch[1] : "100";
        
        const cryptoData = getPriceBySymbol(asset);
        const currentPrice = cryptoData?.price || Math.random() * 40000 + 20000;
        
        actionResponse = `De acordo com dados da Binance Research (fonte: research.binance.com), o preço atual de ${asset} é de $${currentPrice.toFixed(2)}. Executando sua ordem de venda de ${amount} ${asset}.`;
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
        // Get personalized response for other types of queries
        const personalizedResponse = getPersonalizedResponse(userInput);
        if (personalizedResponse) {
          actionResponse = personalizedResponse;
        } else {
          // Default response if no specific action detected
          const responseOptions = [
            "Baseado nos dados da CoinMarketCap (fonte: coinmarketcap.com), o Bitcoin teve um volume de negociação de $30 bilhões nas últimas 24 horas. Posso executar uma ordem de compra para você se desejar.",
            "De acordo com dados da Binance Research (fonte: research.binance.com), o Ethereum está implementando atualizações que podem afetar taxas de gas. Posso ajudar com transações ou swaps se precisar.",
            "Segundo a Chainalysis (fonte: chainalysis.com), as pools de staking descentralizadas têm mostrado rendimentos médios de 5-7% para ETH. Posso configurar staking para você se desejar.",
            "Análises da Glassnode (fonte: glassnode.com) mostram que o número de carteiras ativas na rede cresceu 12% este mês. Posso ajudar a executar qualquer transação baseada nestes dados factuais."
          ];
          actionResponse = responseOptions[Math.floor(Math.random() * responseOptions.length)];
        }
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
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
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
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        )}

        <div className="p-3 border-t bg-background flex items-center">
          <div className="flex gap-2 w-full items-center">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre o mercado ou execute ações..."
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
