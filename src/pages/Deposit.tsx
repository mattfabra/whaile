import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  ArrowLeft, 
  QrCode, 
  CreditCard, 
  ArrowUpFromLine, 
  ArrowDownFromLine, 
  Wallet,
  Link,
  ExternalLink,
  HelpCircle,
  Copy,
  ChevronLeft
} from "lucide-react";
import { useNavigate, Link as RouterLink } from "react-router-dom";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWallet } from "@/contexts/WalletContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { WalletConnectButton } from "@/components/blockchain/WalletConnectButton";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";

const DepositPage = () => {
  const navigate = useNavigate();
  const [activeOnRamp, setActiveOnRamp] = useState<string | null>(null);
  const { addFunds } = useWallet();
  const isMobile = useIsMobile();
  const { connect } = useWalletConnection();
  const { toast } = useToast();

  const walletProviders = [
    { id: "metamask", name: "MetaMask", icon: "/metamask.svg", color: "bg-orange-500" },
    { id: "trustwallet", name: "Trust Wallet", icon: "/trust.svg", color: "bg-blue-500" },
    { id: "rabby", name: "Rabby", icon: "/rabby.svg", color: "bg-purple-500" },
    { id: "walletconnect", name: "WalletConnect", icon: "/walletconnect.svg", color: "bg-blue-600" }
  ];

  const onRampProviders = [
    { id: "moonpay", name: "MoonPay", methods: ["Credit Card", "Bank Transfer"], color: "bg-purple-600" },
    { id: "ramp", name: "Ramp Network", methods: ["Credit Card", "PIX", "Bank Transfer"], color: "bg-blue-500" },
    { id: "transak", name: "Transak", methods: ["Credit Card", "PIX", "Bank Transfer"], color: "bg-teal-600" }
  ];

  const handleConnectWallet = (providerId: string) => {
    console.log(`Connecting to ${providerId}...`);
    
    switch(providerId) {
      case "metamask":
        if (typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask) {
          connect();
        } else {
          toast({
            title: "MetaMask não encontrado",
            description: "Por favor instale a extensão MetaMask para continuar.",
            variant: "destructive",
          });
          window.open("https://metamask.io/download/", "_blank");
        }
        break;
      case "trustwallet":
        toast({
          title: "Conectando Trust Wallet",
          description: "Iniciando conexão com Trust Wallet...",
        });
        window.open("https://trustwallet.com/", "_blank");
        break;
      case "rabby":
        toast({
          title: "Conectando Rabby",
          description: "Iniciando conexão com Rabby Wallet...",
        });
        window.open("https://rabby.io/", "_blank");
        break;
      case "walletconnect":
        toast({
          title: "Conectando WalletConnect",
          description: "Iniciando conexão via WalletConnect...",
        });
        connect();
        break;
      default:
        toast({
          title: "Provedor não suportado",
          description: "Este provedor de carteira ainda não é suportado.",
          variant: "destructive",
        });
    }
  };

  const handleOnRampSelection = (providerId: string) => {
    setActiveOnRamp(providerId);
  };

  const simulatePurchase = () => {
    addFunds(100);
    setActiveOnRamp(null);
  };

  const handleGoBack = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="container mx-auto px-3 py-4 md:px-4 md:py-6">
        <Button 
          variant="ghost" 
          onClick={handleGoBack} 
          className="mb-4 px-2 h-8 md:h-10" 
          size={isMobile ? "sm" : "default"}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          <span>Back</span>
        </Button>

        <Card className="p-3 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl md:text-3xl font-bold">📥 Transfer Funds</h1>
            <WalletConnectButton size="sm" />
          </div>
          
          <div className="mb-5 p-3 md:p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-2">
              <HelpCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-blue-700 dark:text-blue-300 mb-1">Available Methods</h3>
                <p className="text-sm text-blue-600 dark:text-blue-400 mb-2">
                  WhAiLe oferece múltiplas maneiras de transferir fundos:
                </p>
                <ul className="text-xs text-blue-600 dark:text-blue-400 space-y-1 list-disc ml-4">
                  <li><strong>Wallets Externas:</strong> Conecte MetaMask, Trust Wallet e outras carteiras</li>
                  <li><strong>On-Ramp Services:</strong> Compre cripto diretamente com cartão de crédito, PIX ou transferência</li>
                  <li><strong>Receber & Enviar:</strong> Transferências diretas de e para outras carteiras cripto</li>
                </ul>
              </div>
            </div>
          </div>

          <Tabs defaultValue="wallet" className="w-full">
            <TabsList className={`grid w-full ${isMobile ? 'grid-cols-2' : 'grid-cols-4'} gap-1 mb-5 bg-transparent`}>
              {[
                { value: 'wallet', icon: Wallet, label: 'Connect Wallet' },
                { value: 'receive', icon: ArrowDownFromLine, label: 'Receive' },
                { value: 'send', icon: ArrowUpFromLine, label: 'Send' },
                { value: 'card', icon: CreditCard, label: 'Buy Crypto' }
              ].map(({ value, icon: Icon, label }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex flex-col items-center gap-1 py-2 px-1"
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-xs">{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="wallet" className="mt-1">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Conecte uma carteira externa para transferir seus ativos para o WhAiLe.
                </p>
                
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                  {walletProviders.map((wallet) => (
                    <Button
                      key={wallet.id}
                      variant="outline"
                      className="h-16 md:h-24 flex flex-col items-center justify-center gap-2 p-2 hover:border-primary/50"
                      onClick={() => handleConnectWallet(wallet.id)}
                    >
                      <div className={`w-8 h-8 rounded-full ${wallet.color} flex items-center justify-center mb-1`}>
                        <Link className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-xs">{wallet.name}</span>
                    </Button>
                  ))}
                </div>
                
                <div className="bg-muted/30 p-3 rounded-md mt-4">
                  <h3 className="text-sm font-medium mb-2">Como conectar:</h3>
                  <ol className="text-xs text-muted-foreground space-y-1 list-decimal ml-5">
                    <li>Selecione um provedor de carteira acima</li>
                    <li>Aprove a conexão em seu aplicativo de carteira</li>
                    <li>Seus ativos ficarão disponíveis para transferência</li>
                    <li>As transações requerem confirmação pela carteira conectada</li>
                  </ol>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="receive" className="mt-1">
              <div className="space-y-4">
                <div className="flex justify-center mb-2">
                  <div className="bg-muted p-3 md:p-4 rounded-lg">
                    <QrCode className="h-36 w-36 md:h-40 md:w-40" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="receive-address">Receive Address</Label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input id="receive-address" value="0x1234...5678" readOnly className="min-w-0" />
                    <Button variant="outline" className="whitespace-nowrap sm:w-auto w-full">
                      <Copy className="mr-1 h-4 w-4" />
                      Copy
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Envie apenas ativos suportados para este endereço. Os fundos estarão disponíveis após as confirmações da rede.
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="send" className="mt-1">
              <div className="space-y-4">
                <Card className="p-4 border-0 shadow-sm bg-muted/30">
                  <h3 className="font-semibold mb-4 text-sm md:text-base">Send Crypto</h3>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="asset" className="block mb-1.5">Asset</Label>
                      <select 
                        id="asset"
                        className="w-full p-2 rounded-md border bg-background h-10 text-sm"
                      >
                        <option>Bitcoin (BTC)</option>
                        <option>Ethereum (ETH)</option>
                        <option>USDT</option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="recipient" className="block mb-1.5">Recipient Address</Label>
                      <Input id="recipient" placeholder="Enter recipient's address" />
                    </div>
                    <div>
                      <Label htmlFor="amount" className="block mb-1.5">Amount</Label>
                      <Input id="amount" type="number" placeholder="0.00" />
                    </div>
                    <Button className="w-full mt-2">Send</Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="card" className="mt-1">
              <div className="space-y-4">
                {!activeOnRamp ? (
                  <>
                    <p className="text-sm text-muted-foreground mb-3">
                      Selecione um serviço para comprar cripto diretamente:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {onRampProviders.map((provider) => (
                        <Button
                          key={provider.id}
                          variant="outline"
                          className="h-20 flex flex-col items-center justify-center gap-1 p-2 hover:border-primary/50"
                          onClick={() => handleOnRampSelection(provider.id)}
                        >
                          <div className={`w-8 h-8 rounded-full ${provider.color} flex items-center justify-center`}>
                            <CreditCard className="h-4 w-4 text-white" />
                          </div>
                          <span className="text-xs font-medium">{provider.name}</span>
                          <span className="text-[10px] text-muted-foreground text-center">
                            {provider.methods.join(" • ")}
                          </span>
                        </Button>
                      ))}
                    </div>
                    
                    <div className="bg-muted/30 p-3 rounded-md mt-3">
                      <div className="flex items-start gap-2">
                        <HelpCircle className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                        <div className="space-y-2">
                          <p className="text-xs">
                            Os serviços On-Ramp permitem comprar cripto diretamente com moeda fiduciária. 
                            O WhAiLe não processa pagamentos diretamente - todas as transações são gerenciadas 
                            pelos provedores parceiros seguindo as regulamentações locais.
                          </p>
                          <div className="flex gap-1">
                            <Button variant="link" size="sm" className="text-xs h-auto p-0">
                              Saiba mais
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-sm md:text-base">
                        {onRampProviders.find(p => p.id === activeOnRamp)?.name}
                      </h3>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setActiveOnRamp(null)}
                        className="h-8 px-2"
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Back
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="crypto" className="block">Cryptocurrency</Label>
                        <select 
                          id="crypto"
                          className="w-full p-2 rounded-md border bg-background h-10 text-sm"
                        >
                          <option>Bitcoin (BTC)</option>
                          <option>Ethereum (ETH)</option>
                          <option>Tether (USDT)</option>
                          <option>BNB (BNB)</option>
                          <option>Solana (SOL)</option>
                        </select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="fiat-amount" className="block">Amount (BRL)</Label>
                        <Input id="fiat-amount" type="number" placeholder="0.00" />
                        <p className="text-xs text-muted-foreground mt-1">Minimum: R$ 50,00</p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="payment" className="block mb-1.5">Payment Method</Label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Button 
                            variant="outline" 
                            className="justify-start h-auto py-2 px-3"
                          >
                            <CreditCard className="h-4 w-4 mr-2 flex-shrink-0" />
                            <div className="text-left">
                              <div className="text-xs font-medium">Credit Card</div>
                              <div className="text-[10px] text-muted-foreground">Fee: 3.5%</div>
                            </div>
                          </Button>
                          <Button 
                            variant="outline" 
                            className="justify-start h-auto py-2 px-3"
                          >
                            <img src="/pix.svg" alt="PIX" className="h-4 w-4 mr-2 flex-shrink-0" />
                            <div className="text-left">
                              <div className="text-xs font-medium">PIX</div>
                              <div className="text-[10px] text-muted-foreground">Fee: 1.5%</div>
                            </div>
                          </Button>
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full mt-3"
                        onClick={simulatePurchase}
                      >
                        Continue
                      </Button>
                      
                      <p className="text-xs text-center text-muted-foreground mt-2">
                        Ao continuar, você será redirecionado para o site do provedor
                        para concluir a compra de forma segura.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default DepositPage;
