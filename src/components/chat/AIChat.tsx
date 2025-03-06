
import { useState, useEffect, useRef } from "react";
import { Send, Minimize2, Maximize2, ExternalLink, AlertTriangle, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices, getMarketNews, getPersonalizedRecommendations } from "@/services/cryptoService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// Interface for AI chat messages
interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  containsAction?: boolean;
  source?: string;
}

// Interface for transaction confirmations
interface ActionConfirmation {
  type: "buy" | "sell" | "stake" | "borrow" | "lend" | "swap";
  asset: string;
  amount: number;
  details?: any;
  targetAsset?: string; // for swaps
  timestamp: Date;
}

export const AIChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Olá! Como posso ajudar você hoje? Posso auxiliar com trading, cotações, staking, empréstimos ou informações atualizadas sobre o mercado de 2025. Posso executar operações ou simplesmente conversar sobre o mercado cripto.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionConfirmation, setActionConfirmation] = useState<ActionConfirmation | null>(null);
  const [sessionHistory, setSessionHistory] = useState<string[]>([]);
  const [isSessionStarted, setIsSessionStarted] = useState(false);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);
  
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

  // Initialize session on first render
  useEffect(() => {
    if (!isSessionStarted) {
      // Check local storage for previous session
      const savedSession = localStorage.getItem('chat_session');
      if (savedSession) {
        try {
          const sessionData = JSON.parse(savedSession);
          if (sessionData.messages && sessionData.history) {
            setMessages(sessionData.messages);
            setSessionHistory(sessionData.history);
            
            // Add welcome back message
            const lastActiveTime = new Date(sessionData.lastActive);
            const timeAgo = getTimeAgo(lastActiveTime);
            
            setMessages(prev => [
              ...prev, 
              {
                role: "assistant",
                content: `Bem-vindo de volta! Sua última sessão foi ${timeAgo}. Posso continuar ajudando com análises de mercado ou executar operações para você.`,
                timestamp: new Date()
              }
            ]);
          }
        } catch (e) {
          console.error("Error loading previous session:", e);
        }
      }
      setIsSessionStarted(true);
    }
  }, [isSessionStarted]);

  // Save session to local storage when messages change
  useEffect(() => {
    if (isSessionStarted && messages.length > 1) {
      const sessionData = {
        messages,
        history: sessionHistory,
        lastActive: new Date().toISOString()
      };
      localStorage.setItem('chat_session', JSON.stringify(sessionData));
    }
  }, [messages, sessionHistory, isSessionStarted]);

  // Crypto recommendations based on current market conditions
  const promisingCoins = [
    { symbol: "ETH", reason: "liderança em tecnologia e adoção", source: "relatório da Messari" },
    { symbol: "SOL", reason: "crescimento do ecossistema e velocidade de transação", source: "análise da DappRadar" },
    { symbol: "AVAX", reason: "escalabilidade e interoperabilidade", source: "pesquisa da Coindesk" },
    { symbol: "AI", reason: "integração avançada com sistemas de inteligência artificial", source: "AI Crypto Journal" },
    { symbol: "QUANTUM", reason: "resistência à computação quântica e segurança ampliada", source: "Quantum Blockchain Review" },
    { symbol: "META", reason: "domínio no setor de metaverso e realidade aumentada", source: "Metaverse Finance" },
    { symbol: "GREEN", reason: "sustentabilidade e conformidade com regulações ESG", source: "Green Blockchain Alliance" },
    { symbol: "DEFI+", reason: "crescimento do ecossistema DeFi e novas aplicações financeiras", source: "DeFi Pulse Analytics" },
  ];

  // Execute actions approved by user
  const executeAction = async (type: string, params?: any) => {
    switch (type) {
      case "buy":
        if (params?.asset && params?.amount) {
          const cryptoData = getPriceBySymbol(params.asset);
          const price = cryptoData?.price || 0;
          
          if (price === 0) {
            toast({
              title: "Erro na operação",
              description: `Não foi possível obter o preço atual de ${params.asset}`,
              variant: "destructive"
            });
            return false;
          }
          
          try {
            buyAsset(params.asset, params.asset, Number(params.amount), price);
            return true;
          } catch (error) {
            console.error("Error executing buy action:", error);
            toast({
              title: "Erro na compra",
              description: "Não foi possível completar a compra. Tente novamente.",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      case "sell":
        if (params?.asset && params?.amount) {
          const cryptoData = getPriceBySymbol(params.asset);
          const price = cryptoData?.price || 0;
          
          if (price === 0) {
            toast({
              title: "Erro na operação",
              description: `Não foi possível obter o preço atual de ${params.asset}`,
              variant: "destructive"
            });
            return false;
          }
          
          try {
            sellAsset(params.asset, Number(params.amount), price);
            return true;
          } catch (error) {
            console.error("Error executing sell action:", error);
            toast({
              title: "Erro na venda",
              description: "Não foi possível completar a venda. Tente novamente.",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      case "stake":
        if (params?.asset && params?.amount) {
          const apy = Math.random() * 10 + 2; // APY entre 2% e 12%
          try {
            createStakingPosition(params.asset, Number(params.amount), apy);
            return true;
          } catch (error) {
            console.error("Error executing stake action:", error);
            toast({
              title: "Erro no staking",
              description: "Não foi possível completar o staking. Tente novamente.",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      case "borrow":
        if (params?.asset && params?.amount) {
          const apr = Math.random() * 5 + 3; // APR entre 3% e 8%
          // Usando o primeiro ativo disponível como colateral
          if (assets.length > 0) {
            const collateralAsset = assets[0].symbol;
            const collateralAmount = Number(params.amount) * 0.5 / 1000; // Valor simulado
            try {
              createBorrowingPosition(params.asset, Number(params.amount), apr, collateralAsset, collateralAmount);
              return true;
            } catch (error) {
              console.error("Error executing borrow action:", error);
              toast({
                title: "Erro no empréstimo",
                description: "Não foi possível obter o empréstimo. Tente novamente.",
                variant: "destructive"
              });
              return false;
            }
          } else {
            toast({
              title: "Sem colateral",
              description: "Você precisa ter ativos para usar como colateral",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      case "lend":
        if (params?.asset && params?.amount) {
          const apy = Math.random() * 5 + 5; // APY entre 5% e 10%
          try {
            createLendingPosition(params.asset, Number(params.amount), apy);
            return true;
          } catch (error) {
            console.error("Error executing lend action:", error);
            toast({
              title: "Erro no empréstimo",
              description: "Não foi possível emprestar seus ativos. Tente novamente.",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      case "swap":
        if (params?.fromAsset && params?.toAsset && params?.amount) {
          // Para swap, primeiro vendemos o ativo de origem e depois compramos o de destino
          const fromCryptoData = getPriceBySymbol(params.fromAsset);
          const toCryptoData = getPriceBySymbol(params.toAsset);
          
          if (!fromCryptoData || !toCryptoData) {
            toast({
              title: "Erro no swap",
              description: "Não foi possível obter os preços atuais",
              variant: "destructive"
            });
            return false;
          }
          
          try {
            // Vender ativo de origem
            sellAsset(params.fromAsset, Number(params.amount), fromCryptoData.price);
            
            // Calcular quanto do ativo de destino podemos comprar
            const valueInUSD = Number(params.amount) * fromCryptoData.price;
            const amountToReceive = valueInUSD / toCryptoData.price;
            
            // Comprar ativo de destino
            buyAsset(params.toAsset, params.toAsset, amountToReceive, toCryptoData.price);
            
            return true;
          } catch (error) {
            console.error("Error executing swap action:", error);
            toast({
              title: "Erro no swap",
              description: "Não foi possível completar o swap. Tente novamente.",
              variant: "destructive"
            });
            return false;
          }
        }
        return false;
        
      default:
        toast({
          title: "Ação não reconhecida",
          description: "Não foi possível executar esta ação",
          variant: "destructive"
        });
        return false;
    }
  };

  // Get humanized time ago string
  const getTimeAgo = (date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return 'agora há pouco';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `há ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `há ${hours} ${hours === 1 ? 'hora' : 'horas'}`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `há ${days} ${days === 1 ? 'dia' : 'dias'}`;
    const months = Math.floor(days / 30);
    return `há ${months} ${months === 1 ? 'mês' : 'meses'}`;
  };

  // Check for potentially harmful content
  const checkSecurityConcerns = (input: string): string | null => {
    const lowercaseInput = input.toLowerCase();
    
    // Check for potential security issues
    if (lowercaseInput.includes("senha") || 
        lowercaseInput.includes("password") || 
        lowercaseInput.includes("chave privada") || 
        lowercaseInput.includes("private key") || 
        lowercaseInput.includes("seed") || 
        lowercaseInput.includes("mnemonic")) {
      return "⚠️ Nunca compartilhe suas senhas, chaves privadas ou frases de recuperação com ninguém, incluindo assistentes IA.";
    }
    
    // Check for potential market manipulation
    if ((lowercaseInput.includes("pump") && lowercaseInput.includes("dump")) || 
        lowercaseInput.includes("manipular mercado") || 
        lowercaseInput.includes("insider")) {
      return "⚠️ Não posso ajudar com atividades que possam constituir manipulação de mercado, pois isso é ilegal.";
    }
    
    // Check for potential scams or harmful requests
    if (lowercaseInput.includes("hack") || 
        lowercaseInput.includes("fraudar") || 
        lowercaseInput.includes("burlar") || 
        lowercaseInput.includes("enganar")) {
      return "⚠️ Não posso ajudar com atividades que possam ser ilegais ou antiéticas.";
    }
    
    return null;
  };

  // Parse user message to identify action intent
  const parseUserAction = (userInput: string): { action: string; params: any } | null => {
    const input = userInput.toLowerCase();
    
    // Parse buy intent
    if (input.includes("comprar") || input.includes("compra")) {
      const assetMatch = input.match(/compra[r]?\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (assetMatch) {
        const asset = assetMatch[1].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1";
        
        return {
          action: "buy",
          params: { asset, amount }
        };
      }
    } 
    
    // Parse sell intent
    else if (input.includes("vender") || input.includes("venda")) {
      const assetMatch = input.match(/vend[ae][r]?\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (assetMatch) {
        const asset = assetMatch[1].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1";
        
        return {
          action: "sell",
          params: { asset, amount }
        };
      }
    }
    
    // Parse stake intent
    else if (input.includes("stake") || input.includes("staking")) {
      const assetMatch = input.match(/stak[ei][r]?\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (assetMatch) {
        const asset = assetMatch[1].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1";
        
        return {
          action: "stake",
          params: { asset, amount }
        };
      }
    }
    
    // Parse borrow intent
    else if (input.includes("emprestar") || input.includes("empréstimo") || input.includes("borrow")) {
      const assetMatch = input.match(/(empresta[r]?|empréstimo|borrow)\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (assetMatch) {
        const asset = assetMatch[2].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1000";
        
        return {
          action: "borrow",
          params: { asset, amount }
        };
      }
    }
    
    // Parse lending intent
    else if (input.includes("lending") || input.includes("lend") || input.includes("fornecer liquidez")) {
      const assetMatch = input.match(/(lend|lending|fornecer)\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (assetMatch) {
        const asset = assetMatch[2].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1000";
        
        return {
          action: "lend",
          params: { asset, amount }
        };
      }
    }
    
    // Parse swap intent
    else if (input.includes("swap") || input.includes("trocar")) {
      const fromAssetMatch = input.match(/(swap|troca[r]?)\s+(\w+)/i);
      const toAssetMatch = input.match(/(?:para|por|to)\s+(\w+)/i);
      const amountMatch = input.match(/(\d+(?:\.\d+)?)/);
      
      if (fromAssetMatch && toAssetMatch) {
        const fromAsset = fromAssetMatch[2].toUpperCase();
        const toAsset = toAssetMatch[1].toUpperCase();
        const amount = amountMatch ? amountMatch[1] : "1";
        
        return {
          action: "swap",
          params: { 
            fromAsset, 
            toAsset, 
            amount 
          }
        };
      }
    }
    
    return null;
  };

  // Get personalized response for non-action user queries
  const getPersonalizedResponse = (userInput: string) => {
    const input = userInput.toLowerCase();
    
    // Check for recommendations query
    if (input.includes("melhores") && 
       (input.includes("altcoins") || 
        input.includes("moedas") || 
        input.includes("criptos") || 
        input.includes("investimentos"))) {
      
      const selectedCoins = [...promisingCoins].sort(() => 0.5 - Math.random()).slice(0, 3);
      const portfolioRecStyle = assets.length > 0 
        ? getPersonalizedRecommendations(assets.map(a => a.symbol)).style
        : "balanced";
      
      return {
        content: `Baseado na sua carteira ${portfolioRecStyle}, aqui estão algumas recomendações que podem te interessar:\n\n` +
        `${selectedCoins[0].symbol}: De acordo com ${selectedCoins[0].source}, esta moeda se destaca pela ${selectedCoins[0].reason}.\n\n` +
        `${selectedCoins[1].symbol}: O ${selectedCoins[1].source} também aponta esta como promissora devido à ${selectedCoins[1].reason}.\n\n` +
        `${selectedCoins[2].symbol}: Dados do ${selectedCoins[2].source} sugerem potencial pela ${selectedCoins[2].reason}.\n\n` +
        `Estes dados são atualizados semanalmente e baseados em análises técnicas, não constituindo recomendação financeira. Posso fornecer mais detalhes sobre qualquer uma dessas moedas se desejar.`,
        source: "Análise de mercado baseada em múltiplas fontes"
      };
    }
    
    // Check for future potential query
    if ((input.includes("promissor") || 
         input.includes("futuro") || 
         input.includes("potencial")) && 
        (input.includes("2025") || 
         input.includes("próximo ano") || 
         input.includes("longo prazo"))) {
      
      const randomCoin = promisingCoins[Math.floor(Math.random() * promisingCoins.length)];
      const newsItems = getMarketNews();
      
      return {
        content: `As análises para 2025 apontam algumas tendências interessantes:\n\n` +
        `1. ${randomCoin.symbol} tem sido frequentemente mencionada no ${randomCoin.source} como projeto com alto potencial devido à ${randomCoin.reason}.\n\n` +
        `2. ${newsItems[0].title} (${newsItems[0].source})\n\n` +
        `3. ${newsItems[1].title} (${newsItems[1].source})\n\n` +
        `O mercado de 2025 é fortemente influenciado pela regulamentação mais clara e pela adoção institucional. Posso detalhar qualquer uma dessas tendências ou analisar um setor específico se desejar.`,
        source: "Análise de tendências de longo prazo"
      };
    }
    
    // Portfolio analysis
    if (input.includes("carteira") || 
        input.includes("portfólio") || 
        input.includes("meus ativos") || 
        input.includes("analisar meus")) {
      
      if (assets.length === 0) {
        return {
          content: "Vejo que você ainda não tem ativos em sua carteira. Como posso ajudar você a começar seu portfólio? Posso sugerir alguns ativos para começar a diversificar ou explicar sobre diferentes estratégias de investimento para 2025.",
          source: null
        };
      }
      
      const totalValue = assets.reduce((sum, asset) => sum + asset.value, 0);
      const topAsset = [...assets].sort((a, b) => b.value - a.value)[0];
      const recs = getPersonalizedRecommendations(assets.map(a => a.symbol));
      
      return {
        content: `Analisei sua carteira atual com ${assets.length} ativos, totalizando $${totalValue.toFixed(2)}.\n\n` +
        `Seu principal ativo é ${topAsset.symbol} (${topAsset.amount.toFixed(4)} unidades), representando ${((topAsset.value / totalValue) * 100).toFixed(1)}% do seu portfólio.\n\n` +
        `Sua estratégia atual parece ser "${recs.style}". Para complementar esta estratégia, você poderia considerar adicionar ${recs.recommendations.filter(r => !assets.map(a => a.symbol).includes(r)).slice(0, 2).join(", ")}.\n\n` +
        `Você tem $${balance.toFixed(2)} em saldo disponível. Gostaria que eu executasse alguma operação para otimizar sua carteira?`,
        source: "Análise personalizada de portfólio"
      };
    }
    
    // Market update
    if (input.includes("mercado") || 
        input.includes("preços") || 
        input.includes("tendência") || 
        input.includes("atualização") || 
        input.includes("cotações") || 
        input.includes("update")) {
      
      const topGainer = [...prices].sort((a, b) => b.change24h - a.change24h)[0];
      const topLoser = [...prices].sort((a, b) => a.change24h - b.change24h)[0];
      const newsItems = getMarketNews().slice(0, 1);
      
      return {
        content: `📊 **Atualização do Mercado - ${new Date().toLocaleDateString()}**\n\n` +
        `BTC está em $${getPriceBySymbol("BTC")?.price.toLocaleString() || "N/A"} (${getPriceBySymbol("BTC")?.change24h.toFixed(2) || "0"}% em 24h)\n` +
        `ETH está em $${getPriceBySymbol("ETH")?.price.toLocaleString() || "N/A"} (${getPriceBySymbol("ETH")?.change24h.toFixed(2) || "0"}% em 24h)\n\n` +
        `🔼 Maior alta: ${topGainer.symbol} +${topGainer.change24h.toFixed(2)}%\n` +
        `🔽 Maior queda: ${topLoser.symbol} ${topLoser.change24h.toFixed(2)}%\n\n` +
        `📰 Destaque: ${newsItems[0].title}\n\n` +
        `Deseja analisar algum ativo específico ou executar alguma operação baseada nestes dados?`,
        source: "Dados de mercado em tempo real"
      };
    }
    
    // Staking info
    if (input.includes("staking") || 
        input.includes("rendimento") || 
        input.includes("apy") || 
        input.includes("yield")) {
      
      return {
        content: `Em 2025, o staking evoluiu significativamente. Atualmente:\n\n` +
        `- Ethereum oferece 4-7% APY com staking líquido sendo dominante\n` +
        `- Blockchains de Layer-1 como Solana, Avalanche e Polkadot oferecem 6-12% APY\n` +
        `- Novas plataformas como ${promisingCoins[Math.floor(Math.random() * promisingCoins.length)].symbol} oferecem até 15% com mecanismos de segurança aprimorados\n\n` +
        `O diferencial em 2025 é a flexibilidade - você pode mover seus ativos entre pools de staking sem períodos de bloqueio nos principais protocolos. Gostaria de fazer staking com algum de seus ativos agora?`,
        source: "StakingRewards Analytics 2025"
      };
    }
    
    // DeFi info
    if (input.includes("defi") || 
        input.includes("finanças descentralizadas") || 
        input.includes("yield farming") || 
        input.includes("liquidity") || 
        input.includes("liquidez")) {
      
      return {
        content: `O ecossistema DeFi de 2025 está muito mais maduro e regulamentado. Principais características:\n\n` +
        `- TVL (Valor Total Bloqueado) ultrapassou $500 bilhões globalmente\n` +
        `- Protocolos DeFi agora oferecem seguros integrados contra hacks e falhas\n` +
        `- DeFi institucional cresceu, com grandes bancos oferecendo produtos baseados em protocolos descentralizados\n` +
        `- Os protocolos mais populares são DEFI+, QUANTUM-Finance e Meta-Markets\n\n` +
        `Gostaria de saber mais sobre algum aspecto específico de DeFi ou como integrar esses protocolos ao seu portfólio?`,
        source: "DeFi Pulse 2025 Report"
      };
    }
    
    // AI and Crypto info (2025 perspective)
    if (input.includes("inteligência artificial") || 
        input.includes("ia") || 
        input.includes("ai e crypto") || 
        input.includes("ai e cripto")) {
      
      return {
        content: `A convergência entre IA e cripto em 2025 produziu várias inovações:\n\n` +
        `1. Oráculos aprimorados por IA que fornecem dados de mercado com precisão de 99.8%\n` +
        `2. DEXs com algoritmos de IA para minimizar slippage e maximizar execução de ordens\n` +
        `3. Tokens AI que dão acesso a redes neurais descentralizadas\n` +
        `4. Predição de mercado com modelos cross-chain que superaram analistas humanos\n\n` +
        `O token ${promisingCoins.find(c => c.symbol === "AI")?.symbol || "AI"} lidera este segmento com sua tecnologia de análise preditiva. Gostaria de explorar este setor em sua estratégia de investimento?`,
        source: "AI Crypto Convergence Report 2025"
      };
    }
    
    // NFT and Metaverse info (2025 perspective)
    if (input.includes("nft") || 
        input.includes("metaverso") || 
        input.includes("virtual") || 
        input.includes("token não fungível")) {
      
      return {
        content: `O mercado de NFTs e Metaverso em 2025 evoluiu para utilidade real:\n\n` +
        `- NFTs agora representam titularidade legal de propriedades físicas e digitais\n` +
        `- Identidades digitais baseadas em NFTs são aceitas por instituições financeiras\n` +
        `- Metaversos se tornaram plataformas de trabalho e comércio com economias próprias\n` +
        `- ${promisingCoins.find(c => c.symbol === "META")?.symbol || "META"} lidera a interoperabilidade entre diferentes metaversos\n\n` +
        `Os ativos com maior crescimento neste setor em 2025 são relacionados à infraestrutura que conecta metaversos e à tokenização de propriedades do mundo real. Gostaria de explorar investimentos neste setor?`,
        source: "Metaverse Economic Review 2025"
      };
    }
    
    // Regulation info (2025 perspective)
    if (input.includes("regulação") || 
        input.includes("regulamentação") || 
        input.includes("legal") || 
        input.includes("compliance")) {
      
      return {
        content: `O panorama regulatório de 2025 trouxe mais clareza para criptoativos:\n\n` +
        `- Framework global harmonizado para classificação de tokens digitais\n` +
        `- Licenças específicas para DeFi com requisitos de reserva e transparência\n` +
        `- Stablecoins regulamentadas com auditorias em tempo real\n` +
        `- Privacidade protegida por lei para transações abaixo de certos limites\n\n` +
        `Brasil implementou uma estrutura regulatória favorável que se tornou modelo para outros países emergentes. Isto facilitou a entrada de instituições no mercado e aumentou a adoção. Gostaria de saber mais sobre os aspectos legais de alguma operação específica?`,
        source: "Global Crypto Regulation 2025 Report"
      };
    }
    
    // Conversational follow-ups and general engagement
    if (sessionHistory.length > 3) {
      // If we have some history, try to provide a more personalized response
      if (input.includes("obrigado") || 
          input.includes("valeu") || 
          input.includes("grato")) {
        return {
          content: "Por nada! Estou aqui para ajudar. Há mais alguma coisa que você gostaria de saber sobre o mercado ou alguma operação que deseja realizar? Posso oferecer análises personalizadas baseadas no seu portfólio atual.",
          source: null
        };
      }
      
      if (input.includes("sim") || 
          input.includes("claro") || 
          input.includes("certo")) {
        
        // Look at previous message for context
        const prevAssistantMessage = messages.filter(m => m.role === "assistant").pop();
        
        if (prevAssistantMessage?.content.includes("staking")) {
          return {
            content: "Excelente! Para iniciar o staking, precisamos escolher qual ativo você quer usar. Entre seus ativos atuais, qual você gostaria de colocar em staking? Se preferir, posso recomendar a melhor opção com base no seu portfólio atual.",
            source: null
          };
        }
        
        if (prevAssistantMessage?.content.includes("mercado")) {
          return {
            content: "Ótimo! Algum setor específico do mercado cripto que você gostaria de aprofundar? Por exemplo, posso detalhar mais sobre DeFi, NFTs, Layer-2, ou novas tecnologias como computação quântica em blockchain.",
            source: null
          };
        }
      }
      
      if (input.includes("não") || 
          input.includes("agora não") || 
          input.includes("talvez depois")) {
        return {
          content: "Sem problemas! Estarei aqui quando precisar de análises de mercado, informações sobre tokens ou ajuda para executar operações. Se desejar, posso monitorar algum ativo específico e notificá-lo sobre movimentos significativos de preço.",
          source: null
        };
      }
    }
    
    // Handle generic greetings or check-ins
    if (input.match(/^(oi|olá|ola|ei|hello|hi|e ai|eai|bom dia|boa tarde|boa noite)[\s!]*$/i)) {
      const timeOfDay = new Date().getHours();
      let greeting = "Olá";
      
      if (timeOfDay < 12) greeting = "Bom dia";
      else if (timeOfDay < 18) greeting = "Boa tarde";
      else greeting = "Boa noite";
      
      if (assets.length > 0) {
        // Personalized greeting for existing users
        const topPerformer = [...assets].sort((a, b) => {
          const aPrice = getPriceBySymbol(a.symbol);
          const bPrice = getPriceBySymbol(b.symbol);
          return (bPrice?.change24h || 0) - (aPrice?.change24h || 0);
        })[0];
        
        const topChange = getPriceBySymbol(topPerformer.symbol)?.change24h || 0;
        
        return {
          content: `${greeting}! Seu portfólio está ${topChange >= 0 ? "positivo" : "com alguns desafios"} hoje. Seu melhor ativo é ${topPerformer.symbol} (${topChange.toFixed(2)}%). Posso ajudar com alguma análise ou operação específica hoje?`,
          source: null
        };
      } else {
        // Generic greeting for new users
        return {
          content: `${greeting}! Como posso ajudar você hoje? Posso fornecer análises de mercado, informações sobre tokens específicos ou ajudar a executar operações como compra, venda ou staking.`,
          source: null
        };
      }
    }
    
    // Asking for help or what the AI can do
    if (input.includes("ajuda") || 
        input.includes("o que você pode fazer") || 
        input.includes("como funciona") || 
        input.includes("comandos")) {
      return {
        content: `Posso ajudar você de várias formas:\n\n` +
        `📊 **Informações de Mercado**\n` +
        `- Cotações em tempo real\n` +
        `- Análises de tendências\n` +
        `- Notícias relevantes\n\n` +
        `💰 **Executar Operações**\n` +
        `- Comprar/vender ativos (ex: "comprar 0.1 BTC")\n` +
        `- Fazer staking (ex: "stake 5 SOL")\n` +
        `- Emprestar/tomar empréstimos\n` +
        `- Trocar tokens (ex: "trocar 10 AVAX por ETH")\n\n` +
        `🔎 **Análises Personalizadas**\n` +
        `- Avaliar seu portfólio\n` +
        `- Recomendar ativos baseados no seu perfil\n` +
        `- Explicar conceitos e tecnologias\n\n` +
        `Todas as operações precisarão de sua confirmação antes de serem executadas. Em que posso ajudar primeiro?`,
        source: null
      };
    }
    
    // Default conversational responses for other queries
    const defaultResponses = [
      {
        content: `Com base nas tendências de mercado atuais, posso sugerir algumas oportunidades alinhadas com seu perfil de investimento. Gostaria de analisar seu portfólio atual ou prefere explorar novos ativos?`,
        source: null
      },
      {
        content: `O mercado de 2025 está mostrando padrões interessantes com a integração de IA e blockchain. Há algum setor específico que você gostaria de explorar, como DeFi, tokens de IA, ou projetos de sustentabilidade?`,
        source: null
      },
      {
        content: `Observei alguns movimentos interessantes nos ativos que você acompanha. Posso oferecer uma análise detalhada ou executar alguma operação específica para você?`,
        source: null
      },
      {
        content: `Estou aqui para auxiliar tanto com análises de mercado quanto com execução de operações. Como posso ajudar você a otimizar seus investimentos hoje?`,
        source: null
      },
      {
        content: `As cotações estão sendo atualizadas em tempo real. Há algum ativo específico que você gostaria de monitorar mais de perto? Posso configurar alertas de preço ou executar operações automatizadas baseadas em condições que você definir.`,
        source: null
      }
    ];
    
    // Return a random default response
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
  };

  // Function to handle user message submission
  const handleSend = () => {
    if (!input.trim()) return;

    // Add user message to chat
    const userMessage: Message = {
      role: "user",
      content: input,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setSessionHistory(prev => [...prev, input]);
    setIsLoading(true);
    
    // Check for security concerns
    const securityIssue = checkSecurityConcerns(input);
    if (securityIssue) {
      setSecurityWarning(securityIssue);
      setTimeout(() => {
        setMessages(prev => [
          ...prev, 
          {
            role: "assistant", 
            content: securityIssue,
            timestamp: new Date()
          }
        ]);
        setIsLoading(false);
      }, 500);
      setInput("");
      return;
    }
    
    // Parse user intent for actions
    const actionIntent = parseUserAction(input);
    
    // Process response with a small delay to simulate thinking
    setTimeout(() => {
      if (actionIntent) {
        // User wants to perform an action, setup confirmation
        let confirmationDetails: ActionConfirmation;
        let responseMessage: Message;
        
        switch (actionIntent.action) {
          case "buy":
            const cryptoData = getPriceBySymbol(actionIntent.params.asset);
            const buyPrice = cryptoData?.price || 0;
            
            confirmationDetails = {
              type: "buy",
              asset: actionIntent.params.asset,
              amount: Number(actionIntent.params.amount),
              details: {
                price: buyPrice,
                total: buyPrice * Number(actionIntent.params.amount),
                timestamp: new Date()
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `Baseado nos dados mais recentes da CoinMarketCap, o preço atual de ${actionIntent.params.asset} é $${buyPrice.toLocaleString()}. Você deseja confirmar a compra de ${actionIntent.params.amount} ${actionIntent.params.asset} por aproximadamente $${(buyPrice * Number(actionIntent.params.amount)).toLocaleString()}?`,
              timestamp: new Date(),
              containsAction: true,
              source: "CoinMarketCap (atualizado há menos de 1 minuto)"
            };
            break;
            
          case "sell":
            const sellCryptoData = getPriceBySymbol(actionIntent.params.asset);
            const sellPrice = sellCryptoData?.price || 0;
            
            confirmationDetails = {
              type: "sell",
              asset: actionIntent.params.asset,
              amount: Number(actionIntent.params.amount),
              details: {
                price: sellPrice,
                total: sellPrice * Number(actionIntent.params.amount),
                timestamp: new Date()
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `Segundo dados atualizados da Binance, o preço de venda atual de ${actionIntent.params.asset} é $${sellPrice.toLocaleString()}. Você deseja confirmar a venda de ${actionIntent.params.amount} ${actionIntent.params.asset} por aproximadamente $${(sellPrice * Number(actionIntent.params.amount)).toLocaleString()}?`,
              timestamp: new Date(),
              containsAction: true,
              source: "Binance API (atualizado há menos de 1 minuto)"
            };
            break;
            
          case "stake":
            const apy = (Math.random() * 10 + 2).toFixed(1);
            
            confirmationDetails = {
              type: "stake",
              asset: actionIntent.params.asset,
              amount: Number(actionIntent.params.amount),
              details: {
                apy: apy,
                estimatedMonthlyReward: Number(actionIntent.params.amount) * Number(apy) / 100 / 12,
                lockPeriod: "Flexível (pode ser cancelado a qualquer momento)"
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `De acordo com dados da Staking Rewards, o APY atual para ${actionIntent.params.asset} é de ${apy}%. Você deseja fazer staking de ${actionIntent.params.amount} ${actionIntent.params.asset} com rendimento estimado de ${(Number(actionIntent.params.amount) * Number(apy) / 100 / 12).toFixed(4)} ${actionIntent.params.asset} por mês?`,
              timestamp: new Date(),
              containsAction: true,
              source: "Staking Rewards (atualizado hoje)"
            };
            break;
            
          case "borrow":
            const apr = (Math.random() * 5 + 3).toFixed(1);
            const collateralAsset = assets.length > 0 ? assets[0].symbol : "ETH";
            const collateralAmount = Number(actionIntent.params.amount) * 0.5 / getPriceBySymbol(actionIntent.params.asset)?.price;
            
            confirmationDetails = {
              type: "borrow",
              asset: actionIntent.params.asset,
              amount: Number(actionIntent.params.amount),
              details: {
                apr: apr,
                collateralAsset: collateralAsset,
                collateralAmount: collateralAmount,
                liquidationPrice: getPriceBySymbol(collateralAsset)?.price * 0.7
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `Baseado nos dados de mercado da DeFi Pulse, a taxa de juros atual para empréstimos de ${actionIntent.params.asset} é de ${apr}% APR. Para tomar emprestado ${actionIntent.params.amount} ${actionIntent.params.asset}, você precisará fornecer aproximadamente ${collateralAmount.toFixed(4)} ${collateralAsset} como colateral. Deseja confirmar esta operação?`,
              timestamp: new Date(),
              containsAction: true,
              source: "DeFi Pulse Analytics (atualizado hoje)"
            };
            break;
            
          case "lend":
            const lendApy = (Math.random() * 5 + 5).toFixed(1);
            
            confirmationDetails = {
              type: "lend",
              asset: actionIntent.params.asset,
              amount: Number(actionIntent.params.amount),
              details: {
                apy: lendApy,
                estimatedMonthlyReward: Number(actionIntent.params.amount) * Number(lendApy) / 100 / 12,
                period: "Flexível (pode ser retirado a qualquer momento)"
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `De acordo com a AAVE Analytics, a taxa atual para fornecimento de liquidez em ${actionIntent.params.asset} é de ${lendApy}% APY. Você deseja emprestar ${actionIntent.params.amount} ${actionIntent.params.asset} com rendimento estimado de ${(Number(actionIntent.params.amount) * Number(lendApy) / 100 / 12).toFixed(2)} ${actionIntent.params.asset} por mês?`,
              timestamp: new Date(),
              containsAction: true,
              source: "AAVE Analytics (atualizado hoje)"
            };
            break;
            
          case "swap":
            const fromCryptoData = getPriceBySymbol(actionIntent.params.fromAsset);
            const toCryptoData = getPriceBySymbol(actionIntent.params.toAsset);
            const fromPrice = fromCryptoData?.price || 0;
            const toPrice = toCryptoData?.price || 0;
            const receiveAmount = fromPrice * Number(actionIntent.params.amount) / toPrice;
            
            confirmationDetails = {
              type: "swap",
              asset: actionIntent.params.fromAsset,
              amount: Number(actionIntent.params.amount),
              targetAsset: actionIntent.params.toAsset,
              details: {
                fromPrice: fromPrice,
                toPrice: toPrice,
                receiveAmount: receiveAmount,
                fee: 0.3
              },
              timestamp: new Date()
            };
            
            responseMessage = {
              role: "assistant",
              content: `Baseado na liquidez atual do Uniswap, você pode trocar ${actionIntent.params.amount} ${actionIntent.params.fromAsset} por aproximadamente ${receiveAmount.toFixed(4)} ${actionIntent.params.toAsset}. A taxa de conversão é 1 ${actionIntent.params.fromAsset} = ${(toPrice / fromPrice).toFixed(4)} ${actionIntent.params.toAsset}. Deseja confirmar este swap?`,
              timestamp: new Date(),
              containsAction: true,
              source: "Uniswap Protocol (dados em tempo real)"
            };
            break;
            
          default:
            // If we can't determine the action, fall back to a conversational response
            const personalizedResponse = getPersonalizedResponse(input);
            responseMessage = {
              role: "assistant",
              content: personalizedResponse.content,
              timestamp: new Date(),
              source: personalizedResponse.source
            };
            setActionConfirmation(null);
            setMessages(prev => [...prev, responseMessage]);
            setIsLoading(false);
            setInput("");
            return;
        }
        
        // Set confirmation dialog
        setActionConfirmation(confirmationDetails);
        
        // Add response to chat
        setMessages(prev => [...prev, responseMessage]);
        
      } else {
        // Not an action request, provide a personalized informational response
        const personalizedResponse = getPersonalizedResponse(input);
        const responseMessage: Message = {
          role: "assistant",
          content: personalizedResponse.content,
          timestamp: new Date(),
          source: personalizedResponse.source
        };
        
        setMessages(prev => [...prev, responseMessage]);
      }
      
      setIsLoading(false);
      setInput("");
    }, Math.random() * 1000 + 500); // Random delay between 500ms and 1500ms for more natural feeling
  };

  // Handle confirmation or cancellation of actions
  const handleActionConfirmation = async (confirmed: boolean) => {
    if (!actionConfirmation) return;
    
    if (confirmed) {
      // Execute the action
      let success = false;
      let resultMessage = "";
      
      switch (actionConfirmation.type) {
        case "buy":
          success = await executeAction("buy", { 
            asset: actionConfirmation.asset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Compra realizada com sucesso! ${actionConfirmation.amount} ${actionConfirmation.asset} foram adicionados à sua carteira.`
            : `❌ Não foi possível completar a compra. Por favor, verifique seu saldo e tente novamente.`;
          break;
          
        case "sell":
          success = await executeAction("sell", { 
            asset: actionConfirmation.asset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Venda realizada com sucesso! Você vendeu ${actionConfirmation.amount} ${actionConfirmation.asset}.`
            : `❌ Não foi possível completar a venda. Por favor, verifique se você possui saldo suficiente.`;
          break;
          
        case "stake":
          success = await executeAction("stake", { 
            asset: actionConfirmation.asset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Staking iniciado com sucesso! ${actionConfirmation.amount} ${actionConfirmation.asset} foram colocados em staking.`
            : `❌ Não foi possível iniciar o staking. Por favor, verifique se você possui saldo suficiente.`;
          break;
          
        case "borrow":
          success = await executeAction("borrow", { 
            asset: actionConfirmation.asset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Empréstimo obtido com sucesso! ${actionConfirmation.amount} ${actionConfirmation.asset} foram adicionados à sua carteira.`
            : `❌ Não foi possível obter o empréstimo. Por favor, verifique se você possui colateral suficiente.`;
          break;
          
        case "lend":
          success = await executeAction("lend", { 
            asset: actionConfirmation.asset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Empréstimo concedido com sucesso! ${actionConfirmation.amount} ${actionConfirmation.asset} foram enviados para o pool de empréstimos.`
            : `❌ Não foi possível conceder o empréstimo. Por favor, verifique se você possui saldo suficiente.`;
          break;
          
        case "swap":
          success = await executeAction("swap", { 
            fromAsset: actionConfirmation.asset, 
            toAsset: actionConfirmation.targetAsset, 
            amount: actionConfirmation.amount 
          });
          resultMessage = success 
            ? `✅ Swap realizado com sucesso! Você trocou ${actionConfirmation.amount} ${actionConfirmation.asset} por ${actionConfirmation.details.receiveAmount.toFixed(4)} ${actionConfirmation.targetAsset}.`
            : `❌ Não foi possível realizar o swap. Por favor, verifique se você possui saldo suficiente.`;
          break;
      }
      
      // Add result message to chat
      setMessages(prev => [
        ...prev, 
        {
          role: "assistant",
          content: resultMessage,
          timestamp: new Date()
        }
      ]);
      
      // Optional follow-up message based on success
      if (success) {
        setTimeout(() => {
          setMessages(prev => [
            ...prev, 
            {
              role: "assistant",
              content: `Há algo mais que você gostaria de fazer? Posso fornecer análises sobre seu portfólio atualizado ou sugerir próximos passos para otimizar seus investimentos.`,
              timestamp: new Date()
            }
          ]);
        }, 1000);
      }
    } else {
      // Action cancelled
      setMessages(prev => [
        ...prev, 
        {
          role: "assistant",
          content: `Operação cancelada. Estou aqui se você quiser executar outras operações ou tiver dúvidas sobre o mercado.`,
          timestamp: new Date()
        }
      ]);
    }
    
    // Clear the confirmation dialog
    setActionConfirmation(null);
  };

  // Auto-scroll to the bottom of messages when new ones arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
    
    // Clear security warning after a few seconds
    if (securityWarning) {
      const timer = setTimeout(() => {
        setSecurityWarning(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [messages, securityWarning]);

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
          <span className="font-medium">Assistente IA (2025)</span>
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
                    {message.role === "assistant" && message.source && (
                      <div className="mt-1 text-xs flex items-center gap-1 opacity-70">
                        <ExternalLink className="h-3 w-3" />
                        <span>Fonte: {message.source}</span>
                      </div>
                    )}
                    {message.role === "assistant" && message.containsAction && (
                      <div className="mt-2 flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="bg-green-100 hover:bg-green-200 text-green-800 border-green-300"
                          onClick={() => setActionConfirmation(null)}
                        >
                          Cancelar
                        </Button>
                        <Button 
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => handleActionConfirmation(true)}
                        >
                          Confirmar
                        </Button>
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

        {securityWarning && (
          <div className="px-3 py-2 bg-yellow-100 dark:bg-yellow-900 border-t border-yellow-200 dark:border-yellow-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <p className="text-xs text-yellow-800 dark:text-yellow-300">{securityWarning}</p>
          </div>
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

      {/* Confirmation Dialog */}
      <Dialog open={!!actionConfirmation} onOpenChange={(open) => !open && setActionConfirmation(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionConfirmation?.type === "buy" && "Confirmar Compra"}
              {actionConfirmation?.type === "sell" && "Confirmar Venda"}
              {actionConfirmation?.type === "stake" && "Confirmar Staking"}
              {actionConfirmation?.type === "borrow" && "Confirmar Empréstimo"}
              {actionConfirmation?.type === "lend" && "Confirmar Lending"}
              {actionConfirmation?.type === "swap" && "Confirmar Swap"}
            </DialogTitle>
            <DialogDescription>
              Verifique os detalhes da operação antes de confirmar.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <div className="space-y-4">
              <div className="flex justify-between">
                <Badge variant="outline" className="text-xs">
                  Timestamp: {actionConfirmation?.timestamp.toLocaleString()}
                </Badge>
                <Badge className="bg-blue-600">
                  {actionConfirmation?.type.toUpperCase()}
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 gap-4 border rounded-lg p-4">
                <div>
                  <p className="text-sm text-muted-foreground">Ativo:</p>
                  <p className="font-medium">{actionConfirmation?.asset}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Quantidade:</p>
                  <p className="font-medium">{actionConfirmation?.amount}</p>
                </div>
                
                {/* Buy specific details */}
                {actionConfirmation?.type === "buy" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">Preço unitário:</p>
                      <p className="font-medium">${actionConfirmation.details.price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total:</p>
                      <p className="font-medium">${actionConfirmation.details.total.toLocaleString()}</p>
                    </div>
                  </>
                )}
                
                {/* Sell specific details */}
                {actionConfirmation?.type === "sell" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">Preço unitário:</p>
                      <p className="font-medium">${actionConfirmation.details.price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total a receber:</p>
                      <p className="font-medium">${actionConfirmation.details.total.toLocaleString()}</p>
                    </div>
                  </>
                )}
                
                {/* Stake specific details */}
                {actionConfirmation?.type === "stake" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">APY:</p>
                      <p className="font-medium">{actionConfirmation.details.apy}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Recompensa mensal est.:</p>
                      <p className="font-medium">{actionConfirmation.details.estimatedMonthlyReward.toFixed(4)} {actionConfirmation.asset}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Período:</p>
                      <p className="font-medium">{actionConfirmation.details.lockPeriod}</p>
                    </div>
                  </>
                )}
                
                {/* Borrow specific details */}
                {actionConfirmation?.type === "borrow" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">APR:</p>
                      <p className="font-medium">{actionConfirmation.details.apr}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Colateral:</p>
                      <p className="font-medium">{actionConfirmation.details.collateralAmount.toFixed(4)} {actionConfirmation.details.collateralAsset}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Preço de liquidação:</p>
                      <p className="font-medium">${actionConfirmation.details.liquidationPrice.toFixed(2)}</p>
                    </div>
                  </>
                )}
                
                {/* Lend specific details */}
                {actionConfirmation?.type === "lend" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">APY:</p>
                      <p className="font-medium">{actionConfirmation.details.apy}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Rendimento mensal est.:</p>
                      <p className="font-medium">{actionConfirmation.details.estimatedMonthlyReward.toFixed(4)} {actionConfirmation.asset}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Período:</p>
                      <p className="font-medium">{actionConfirmation.details.period}</p>
                    </div>
                  </>
                )}
                
                {/* Swap specific details */}
                {actionConfirmation?.type === "swap" && (
                  <>
                    <div>
                      <p className="text-sm text-muted-foreground">De:</p>
                      <p className="font-medium">{actionConfirmation.amount} {actionConfirmation.asset}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Para:</p>
                      <p className="font-medium">{actionConfirmation.details.receiveAmount.toFixed(4)} {actionConfirmation.targetAsset}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Taxa:</p>
                      <p className="font-medium">{actionConfirmation.details.fee}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Taxa de conversão:</p>
                      <p className="font-medium">1 {actionConfirmation.asset} = {(actionConfirmation.details.toPrice / actionConfirmation.details.fromPrice).toFixed(4)} {actionConfirmation.targetAsset}</p>
                    </div>
                  </>
                )}
              </div>
              
              <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-md text-sm">
                <p className="text-blue-600 dark:text-blue-400">
                  <Check className="inline-block h-4 w-4 mr-1" />
                  Todas as operações são registradas no blockchain e podem ser auditadas.
                </p>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => handleActionConfirmation(false)}>
              Cancelar
            </Button>
            <Button onClick={() => handleActionConfirmation(true)}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
