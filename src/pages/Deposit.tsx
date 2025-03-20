
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Wallet, ArrowDownFromLine, ArrowUpFromLine, CreditCard, ArrowRightFromLine, Copy, RefreshCw, QrCode, ChevronDown, AlertTriangle, LogOut, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WalletConnectButton } from "@/components/blockchain/WalletConnectButton";

const DepositPage = () => {
  const navigate = useNavigate();
  const { connect, isConnected, disconnect, account } = useWalletConnection();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [selectedNetwork, setSelectedNetwork] = useState("ethereum");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [selectedCrypto, setSelectedCrypto] = useState("ETH");

  const walletProviders = [
    { id: "metamask", name: "MetaMask", icon: "/metamask.svg" },
    { id: "trustwallet", name: "Trust Wallet", icon: "/trust.svg" },
    { id: "rabby", name: "Rabby", icon: "/rabby.svg" },
    { id: "walletconnect", name: "WalletConnect", icon: "/walletconnect.svg" }
  ];

  const networkOptions = [
    { id: "ethereum", name: "Ethereum (ETH)", fee: "~0.002 ETH" },
    { id: "binance", name: "BNB Chain (BNB)", fee: "~0.0005 BNB" },
    { id: "polygon", name: "Polygon (MATIC)", fee: "~0.01 MATIC" },
    { id: "arbitrum", name: "Arbitrum (ETH)", fee: "~0.0001 ETH" },
    { id: "optimism", name: "Optimism (ETH)", fee: "~0.0001 ETH" }
  ];

  const cryptoOptions = [
    { id: "ETH", name: "Ethereum (ETH)" },
    { id: "BNB", name: "Binance Coin (BNB)" },
    { id: "MATIC", name: "Polygon (MATIC)" },
    { id: "USDT", name: "Tether (USDT)" },
    { id: "USDC", name: "USD Coin (USDC)" }
  ];

  const handleGoBack = () => {
    setSelectedAction(null);
    if (selectedAction === null) {
      navigate("/");
    }
  };

  const handleConnectWallet = (providerId: string) => {
    console.log(`Connecting to ${providerId}...`);
    switch (providerId) {
      case "metamask":
        if (typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask) {
          connect();
        } else {
          toast({
            title: "MetaMask não encontrado",
            description: "Por favor instale a extensão MetaMask para continuar.",
            variant: "destructive"
          });
          window.open("https://metamask.io/download/", "_blank");
        }
        break;
      case "trustwallet":
        toast({
          title: "Conectando Trust Wallet",
          description: "Iniciando conexão com Trust Wallet..."
        });
        if (typeof window !== 'undefined' && window.ethereum) {
          const hasTrustWallet = window.ethereum.isTrust === true;
          if (hasTrustWallet) {
            connect();
          } else {
            window.open("https://trustwallet.com/download", "_blank");
          }
        } else {
          window.open("https://trustwallet.com/download", "_blank");
        }
        break;
      case "rabby":
        toast({
          title: "Conectando Rabby",
          description: "Iniciando conexão com Rabby Wallet..."
        });
        if (typeof window !== 'undefined' && window.ethereum) {
          const hasRabby = window.ethereum.isRabby === true;
          if (hasRabby) {
            connect();
          } else {
            window.open("https://rabby.io/", "_blank");
          }
        } else {
          window.open("https://rabby.io/", "_blank");
        }
        break;
      case "walletconnect":
        toast({
          title: "Conectando WalletConnect",
          description: "Iniciando conexão via WalletConnect..."
        });
        connect();
        break;
      default:
        toast({
          title: "Provedor não suportado",
          description: "Este provedor de carteira ainda não é suportado.",
          variant: "destructive"
        });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Endereço copiado!",
      description: "O endereço foi copiado para sua área de transferência."
    });
  };

  const generateNewAddress = () => {
    toast({
      title: "Gerando novo endereço",
      description: "Esta funcionalidade será implementada em breve."
    });
  };

  const handleSend = () => {
    if (!destinationAddress) {
      toast({
        title: "Endereço inválido",
        description: "Por favor, insira um endereço de destino válido.",
        variant: "destructive"
      });
      return;
    }

    if (!sendAmount || parseFloat(sendAmount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor válido para envio.",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Transação iniciada",
      description: `Enviando ${sendAmount} ${selectedCrypto} para ${destinationAddress.slice(0, 6)}...${destinationAddress.slice(-4)}`
    });

    // Simulação de processamento
    setTimeout(() => {
      toast({
        title: "Transação enviada!",
        description: "Sua transação foi enviada com sucesso para a rede."
      });
      setDestinationAddress("");
      setSendAmount("");
      setSelectedAction(null);
    }, 2000);
  };

  const handleBuyCrypto = (method: string) => {
    switch (method) {
      case "card":
        toast({
          title: "Redirecionando para processamento",
          description: "Você será redirecionado para o processador de pagamentos."
        });
        window.open("https://www.moonpay.com/", "_blank");
        break;
      case "pix":
        toast({
          title: "Processamento via PIX",
          description: "Esta funcionalidade será implementada em breve."
        });
        break;
      case "p2p":
        toast({
          title: "Mercado P2P",
          description: "Redirecionando para o mercado P2P."
        });
        window.open("https://p2p.binance.com/", "_blank");
        break;
      default:
        toast({
          title: "Método não suportado",
          description: "Este método de pagamento ainda não é suportado.",
          variant: "destructive"
        });
    }
  };

  const handleWithdraw = (method: string) => {
    switch (method) {
      case "partner":
        toast({
          title: "Redirecionando para processamento",
          description: "Você será redirecionado para o processador de saques."
        });
        window.open("https://www.moonpay.com/sell", "_blank");
        break;
      case "p2p":
        toast({
          title: "Mercado P2P",
          description: "Redirecionando para o mercado P2P."
        });
        window.open("https://p2p.binance.com/", "_blank");
        break;
      case "card":
        toast({
          title: "Cartão de débito cripto",
          description: "Esta funcionalidade será implementada em breve."
        });
        break;
      default:
        toast({
          title: "Método não suportado",
          description: "Este método de saque ainda não é suportado.",
          variant: "destructive"
        });
    }
  };

  const selectedNetworkInfo = networkOptions.find(network => network.id === selectedNetwork);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-6 flex-1 flex flex-col">
        <Button 
          variant="ghost" 
          onClick={handleGoBack} 
          className="mb-6 self-start transition-transform hover:translate-x-[-5px]" 
          size={isMobile ? "sm" : "default"}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span>Voltar</span>
        </Button>

        <div className="glass-effect rounded-xl p-6 md:p-8 flex-1 flex flex-col">
          <h1 className="text-2xl md:text-3xl font-bold mb-6 text-center">Transferência</h1>
          
          {!selectedAction ? (
            <div className="grid grid-cols-2 gap-4 md:gap-6 mt-4">
              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 md:h-36 hover-glass transition-all duration-300 hover:scale-105"
                onClick={() => setSelectedAction("wallet")}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <Wallet className="h-6 w-6" />
                </div>
                <span className="text-base font-medium">Connect Wallet</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 md:h-36 hover-glass transition-all duration-300 hover:scale-105"
                onClick={() => {
                  if (!isConnected) {
                    toast({
                      title: "Carteira não conectada",
                      description: "Por favor, conecte sua carteira primeiro.",
                      variant: "destructive"
                    });
                    setSelectedAction("wallet");
                  } else {
                    setSelectedAction("receive");
                  }
                }}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <ArrowDownFromLine className="h-6 w-6" />
                </div>
                <span className="text-base font-medium">Receive</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 md:h-36 hover-glass transition-all duration-300 hover:scale-105"
                onClick={() => {
                  if (!isConnected) {
                    toast({
                      title: "Carteira não conectada",
                      description: "Por favor, conecte sua carteira primeiro.",
                      variant: "destructive"
                    });
                    setSelectedAction("wallet");
                  } else {
                    setSelectedAction("send");
                  }
                }}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <ArrowUpFromLine className="h-6 w-6" />
                </div>
                <span className="text-base font-medium">Send</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 md:h-36 hover-glass transition-all duration-300 hover:scale-105"
                onClick={() => setSelectedAction("buy")}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <CreditCard className="h-6 w-6" />
                </div>
                <span className="text-base font-medium">Buy Crypto</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 md:h-36 hover-glass transition-all duration-300 hover:scale-105 col-span-2 md:col-span-1"
                onClick={() => {
                  if (!isConnected) {
                    toast({
                      title: "Carteira não conectada",
                      description: "Por favor, conecte sua carteira primeiro.",
                      variant: "destructive"
                    });
                    setSelectedAction("wallet");
                  } else {
                    setSelectedAction("withdraw");
                  }
                }}
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                  <ArrowRightFromLine className="h-6 w-6" />
                </div>
                <span className="text-base font-medium">Sacar</span>
              </Button>
              
              {isConnected && (
                <div className="col-span-2 mt-4 flex justify-center">
                  <div className="bg-muted px-4 py-2 rounded-lg flex items-center">
                    <span className="text-sm mr-2">Conectado:</span>
                    <span className="text-sm font-mono">{account ? `${account.slice(0, 6)}...${account.slice(-4)}` : ''}</span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={disconnect} 
                      className="ml-2 p-1 h-auto"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              {selectedAction === "wallet" && (
                <div className="flex-1 flex flex-col items-center">
                  <h2 className="text-xl font-medium mb-6">Conectar Carteira</h2>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-2xl">
                    {walletProviders.map(provider => (
                      <Button 
                        key={provider.id} 
                        variant="outline" 
                        className="flex flex-col items-center justify-center h-24 p-2 hover:bg-accent/20 transition-all duration-300 hover:scale-105"
                        onClick={() => handleConnectWallet(provider.id)}
                      >
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-2">
                          <img src={provider.icon} alt={provider.name} className="w-6 h-6" />
                        </div>
                        <span className="text-xs text-center">{provider.name}</span>
                      </Button>
                    ))}
                  </div>
                  
                  {isConnected && (
                    <div className="mt-8 text-center">
                      <div className="bg-muted px-4 py-2 rounded-lg inline-flex items-center mb-4">
                        <span className="text-sm mr-2">Conectado:</span>
                        <span className="text-sm font-mono">{account ? `${account.slice(0, 6)}...${account.slice(-4)}` : ''}</span>
                      </div>
                      
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        onClick={disconnect} 
                        className="flex items-center"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        <span>Desconectar</span>
                      </Button>
                    </div>
                  )}
                  
                  <Button 
                    variant="ghost" 
                    className="mt-8" 
                    onClick={() => setSelectedAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              )}
              
              {selectedAction === "receive" && (
                <div className="flex-1 flex flex-col items-center">
                  <h2 className="text-xl font-medium mb-6">Receber</h2>
                  
                  <div className="w-full max-w-md space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Selecione a rede</label>
                      <Select defaultValue={selectedNetwork} onValueChange={setSelectedNetwork}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecione a rede" />
                        </SelectTrigger>
                        <SelectContent>
                          {networkOptions.map(network => (
                            <SelectItem key={network.id} value={network.id}>
                              {network.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {selectedNetworkInfo && (
                        <div className="flex items-center text-xs text-amber-500 mt-1">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          <span>Taxa de rede estimada: {selectedNetworkInfo.fee}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="bg-muted/30 p-4 rounded-xl flex flex-col items-center">
                      <div className="w-48 h-48 border-2 border-dashed border-muted-foreground flex items-center justify-center mb-4">
                        <QrCode className="h-24 w-24 text-muted-foreground/50" />
                      </div>
                      
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">Seu endereço</span>
                          <div className="flex items-center space-x-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 px-2" 
                              onClick={generateNewAddress}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              <span className="text-xs">Novo</span>
                            </Button>
                            
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-6 px-2" 
                              onClick={() => account && copyToClipboard(account)}
                            >
                              <Copy className="h-3 w-3 mr-1" />
                              <span className="text-xs">Copiar</span>
                            </Button>
                          </div>
                        </div>
                        
                        <div className="bg-muted p-3 rounded-md truncate text-sm font-mono">
                          {account ? `${account}` : "Conecte uma carteira primeiro"}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                      <div className="flex items-start">
                        <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground">
                          Certifique-se de enviar apenas ativos da rede {selectedNetworkInfo?.name}. Enviar ativos de outras redes pode resultar em perda permanente.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    className="mt-8" 
                    onClick={() => setSelectedAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              )}
              
              {selectedAction === "send" && (
                <div className="flex-1 flex flex-col items-center">
                  <h2 className="text-xl font-medium mb-6">Enviar</h2>
                  
                  <div className="w-full max-w-md space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Endereço de destino</label>
                      <input
                        type="text"
                        placeholder="0x..."
                        className="w-full p-3 rounded-md bg-muted border border-input"
                        value={destinationAddress}
                        onChange={(e) => setDestinationAddress(e.target.value)}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm text-muted-foreground">Rede</label>
                        <Select defaultValue={selectedNetwork} onValueChange={setSelectedNetwork}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a rede" />
                          </SelectTrigger>
                          <SelectContent>
                            {networkOptions.map(network => (
                              <SelectItem key={network.id} value={network.id}>
                                {network.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm text-muted-foreground">Moeda</label>
                        <Select defaultValue={selectedCrypto} onValueChange={setSelectedCrypto}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a moeda" />
                          </SelectTrigger>
                          <SelectContent>
                            {cryptoOptions.map(crypto => (
                              <SelectItem key={crypto.id} value={crypto.id}>
                                {crypto.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">Valor a enviar</label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="0.00"
                          className="w-full p-3 rounded-md bg-muted border border-input pr-16"
                          value={sendAmount}
                          onChange={(e) => setSendAmount(e.target.value)}
                        />
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                          <span className="text-sm text-muted-foreground">{selectedCrypto}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between bg-muted/30 p-3 rounded-md">
                      <span className="text-sm">Taxa estimada:</span>
                      <span className="text-sm font-medium">{selectedNetworkInfo?.fee}</span>
                    </div>
                    
                    <div className="space-y-2 mt-4">
                      <Button 
                        variant="default" 
                        className="w-full" 
                        onClick={handleSend}
                      >
                        Confirmar e Enviar
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="w-full" 
                        onClick={() => {
                          toast({
                            title: "Envio interno",
                            description: "Envio interno sem taxas será implementado em breve."
                          });
                        }}
                      >
                        Envio interno (sem taxas)
                      </Button>
                    </div>
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    className="mt-8" 
                    onClick={() => setSelectedAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              )}
              
              {selectedAction === "buy" && (
                <div className="flex-1 flex flex-col items-center">
                  <h2 className="text-xl font-medium mb-6">Comprar Crypto</h2>
                  
                  <div className="w-full max-w-md space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleBuyCrypto("card")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <CreditCard className="h-5 w-5" />
                          </div>
                          <div className="text-left">
                            <div className="font-medium">Cartão de Crédito/Débito</div>
                            <div className="text-xs text-muted-foreground">Via MoonPay, Transak ou Ramp</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">~5 min</div>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleBuyCrypto("pix")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M13 3L16.293 6.293C16.6835 6.68353 16.6835 7.31647 16.293 7.70711L7.70711 16.2929C7.31658 16.6834 6.68342 16.6834 6.29289 16.2929L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M21 11L17.707 7.70711C17.3165 7.31658 16.6834 7.31658 16.2929 7.70711L7.70711 16.2929C7.31658 16.6834 7.31658 17.3166 7.70711 17.7071L11 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className="text-left">
                            <div className="font-medium">PIX/TED</div>
                            <div className="text-xs text-muted-foreground">Transferência bancária local</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">~10-30 min</div>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleBuyCrypto("p2p")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M12 14C8.13401 14 5 17.134 5 21H19C19 17.134 15.866 14 12 14Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className="text-left">
                            <div className="font-medium">P2P Trading</div>
                            <div className="text-xs text-muted-foreground">Compre de outros usuários</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">Variável</div>
                      </Button>
                    </div>
                    
                    <div className="bg-muted/30 p-4 rounded-lg">
                      <h3 className="text-sm font-medium mb-2">Cotação em tempo real</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">1 BTC</span>
                          <span className="text-sm font-medium">R$ 289.475,00</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">1 ETH</span>
                          <span className="text-sm font-medium">R$ 13.872,50</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">1 USDT</span>
                          <span className="text-sm font-medium">R$ 5,26</span>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground text-right mt-2">
                        Atualizado há 1 minuto
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    className="mt-8" 
                    onClick={() => setSelectedAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              )}
              
              {selectedAction === "withdraw" && (
                <div className="flex-1 flex flex-col items-center">
                  <h2 className="text-xl font-medium mb-6">Sacar</h2>
                  
                  <div className="w-full max-w-md space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleWithdraw("partner")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M19 6V20C19 21.1046 18.1046 22 17 22H7C5.89543 22 5 21.1046 5 20V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M8 6V4C8 2.89543 8.89543 2 10 2H14C15.1046 2 16 2.89543 16 4V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M10 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M14 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className="text-left">
                            <div className="font-medium">Venda via Parceiro</div>
                            <div className="text-xs text-muted-foreground">MoonPay, Ramp, etc.</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">1-2 dias</div>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleWithdraw("p2p")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M12 14C8.13401 14 5 17.134 5 21H19C19 17.134 15.866 14 12 14Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className="text-left">
                            <div className="font-medium">P2P Trading</div>
                            <div className="text-xs text-muted-foreground">Venda para outros usuários</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">Variável</div>
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="flex items-center justify-between p-4 h-auto transition-all duration-300 hover:scale-102"
                        onClick={() => handleWithdraw("card")}
                      >
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mr-3">
                            <CreditCard className="h-5 w-5" />
                          </div>
                          <div className="text-left">
                            <div className="font-medium">Cartão de Débito Cripto</div>
                            <div className="text-xs text-muted-foreground">Gaste suas criptomoedas diretamente</div>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">Instantâneo</div>
                      </Button>
                    </div>
                    
                    <div className="bg-muted/30 p-4 rounded-lg">
                      <h3 className="text-sm font-medium mb-2">Taxas de conversão</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Taxa de processamento</span>
                          <span className="text-sm font-medium">1,5%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Tempo de processamento</span>
                          <span className="text-sm font-medium">1-2 dias úteis</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Valor mínimo</span>
                          <span className="text-sm font-medium">R$ 100,00</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    variant="ghost" 
                    className="mt-8" 
                    onClick={() => setSelectedAction(null)}
                  >
                    Voltar
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepositPage;
