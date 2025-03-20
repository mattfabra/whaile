
import { Button } from "@/components/ui/button";
import { Wallet, ArrowDownFromLine, ArrowUpFromLine, CreditCard, ArrowRightFromLine, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const DepositPage = () => {
  const navigate = useNavigate();
  const { connect, isConnected, disconnect, account } = useWalletConnection();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [selectedAction, setSelectedAction] = useState<string | null>(null);

  const walletProviders = [
    { id: "metamask", name: "MetaMask", icon: "/metamask.svg" },
    { id: "trustwallet", name: "Trust Wallet", icon: "/trust.svg" },
    { id: "rabby", name: "Rabby", icon: "/rabby.svg" },
    { id: "walletconnect", name: "WalletConnect", icon: "/walletconnect.svg" }
  ];

  const handleGoBack = () => {
    navigate("/");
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
        window.open("https://trustwallet.com/", "_blank");
        break;
      case "rabby":
        toast({
          title: "Conectando Rabby",
          description: "Iniciando conexão com Rabby Wallet..."
        });
        window.open("https://rabby.io/", "_blank");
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

  const resetAction = () => {
    setSelectedAction(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-6 flex-1 flex flex-col">
        <Button 
          variant="ghost" 
          onClick={handleGoBack} 
          className="mb-6 self-start" 
          size={isMobile ? "sm" : "default"}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span>Voltar</span>
        </Button>

        <div className="glass-effect rounded-xl p-6 md:p-8 flex-1 flex flex-col">
          <h1 className="text-2xl md:text-3xl font-bold mb-8 text-center">Transferência</h1>
          
          {!selectedAction ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 mt-4">
              <Popover open={selectedAction === "wallet"} onOpenChange={() => {}}>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className="flex flex-col items-center justify-center h-32 hover-glass"
                    onClick={() => setSelectedAction("wallet")}
                  >
                    <Wallet className="h-8 w-8 mb-2" />
                    <span>Connect Wallet</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-72" align="center">
                  <div className="space-y-2">
                    <h3 className="font-medium text-center mb-4">Escolha uma carteira</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {walletProviders.map(provider => (
                        <Button 
                          key={provider.id} 
                          variant="outline" 
                          className="flex flex-col items-center justify-center h-24 p-2"
                          onClick={() => handleConnectWallet(provider.id)}
                        >
                          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-2">
                            <img src={provider.icon} alt={provider.name} className="w-6 h-6" />
                          </div>
                          <span className="text-xs">{provider.name}</span>
                        </Button>
                      ))}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-full mt-2" 
                      onClick={resetAction}
                    >
                      Cancelar
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 hover-glass"
                onClick={() => setSelectedAction("receive")}
              >
                <ArrowDownFromLine className="h-8 w-8 mb-2" />
                <span>Receive</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 hover-glass"
                onClick={() => setSelectedAction("send")}
              >
                <ArrowUpFromLine className="h-8 w-8 mb-2" />
                <span>Send</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 hover-glass"
                onClick={() => setSelectedAction("buy")}
              >
                <CreditCard className="h-8 w-8 mb-2" />
                <span>Buy Crypto</span>
              </Button>

              <Button 
                variant="outline" 
                className="flex flex-col items-center justify-center h-32 hover-glass"
                onClick={() => setSelectedAction("withdraw")}
              >
                <ArrowRightFromLine className="h-8 w-8 mb-2" />
                <span>Sacar</span>
              </Button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              {selectedAction === "receive" && (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <h2 className="text-xl font-medium">Receber</h2>
                  <div className="bg-muted p-4 rounded-lg w-fit">
                    <div className="w-48 h-48 border-2 border-dashed border-muted-foreground flex items-center justify-center">
                      <p className="text-sm text-muted-foreground text-center">
                        QR Code da carteira conectada aparecerá aqui
                      </p>
                    </div>
                  </div>
                  <div className="text-center w-full max-w-sm">
                    <p className="text-sm text-muted-foreground mb-2">Seu endereço</p>
                    <div className="bg-muted p-3 rounded-md truncate">
                      {isConnected && account 
                        ? `${account.slice(0, 10)}...${account.slice(-8)}`
                        : "Conecte uma carteira primeiro"}
                    </div>
                  </div>
                  <Button onClick={resetAction}>Voltar</Button>
                </div>
              )}
              
              {selectedAction === "send" && (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <h2 className="text-xl font-medium">Enviar</h2>
                  <div className="text-center w-full max-w-sm">
                    <p className="text-sm text-muted-foreground mb-4">
                      Conecte sua carteira para enviar criptomoedas
                    </p>
                  </div>
                  <Button onClick={resetAction}>Voltar</Button>
                </div>
              )}
              
              {selectedAction === "buy" && (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <h2 className="text-xl font-medium">Comprar Crypto</h2>
                  <div className="text-center w-full max-w-sm">
                    <p className="text-sm text-muted-foreground mb-4">
                      Escolha um método de pagamento para comprar criptomoedas
                    </p>
                  </div>
                  <Button onClick={resetAction}>Voltar</Button>
                </div>
              )}
              
              {selectedAction === "withdraw" && (
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <h2 className="text-xl font-medium">Sacar</h2>
                  <div className="text-center w-full max-w-sm">
                    <p className="text-sm text-muted-foreground mb-4">
                      Conecte sua carteira para sacar seus fundos
                    </p>
                  </div>
                  <Button onClick={resetAction}>Voltar</Button>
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
