
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, 
  QrCode, 
  CreditCard, 
  ArrowUpFromLine, 
  ArrowDownFromLine, 
  Wallet,
  Link,
  ExternalLink,
  HelpCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWallet } from "@/contexts/WalletContext";
import { useIsMobile } from "@/hooks/use-mobile";

const DepositPage = () => {
  const navigate = useNavigate();
  const [activeOnRamp, setActiveOnRamp] = useState<string | null>(null);
  const { addFunds } = useWallet();
  const isMobile = useIsMobile();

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
    // Here we would typically initialize the wallet connection logic
  };

  const handleOnRampSelection = (providerId: string) => {
    setActiveOnRamp(providerId);
  };

  const simulatePurchase = () => {
    // This is a simulation - in a real app, this would be handled by the on-ramp service
    addFunds(100);
    setActiveOnRamp(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card className="p-4 md:p-6">
          <h1 className="text-2xl md:text-3xl font-bold mb-4">📥 Transfer Funds</h1>
          
          {/* Information Section */}
          <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start">
              <HelpCircle className="h-5 w-5 text-blue-500 mr-2 flex-shrink-0 mt-0.5" />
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
            <TabsList className={`grid w-full ${isMobile ? 'grid-cols-2 gap-1' : 'grid-cols-4'} mb-6 bg-transparent`}>
              {[
                { value: 'wallet', icon: Wallet, label: 'Connect Wallet' },
                { value: 'receive', icon: ArrowDownFromLine, label: 'Receive' },
                { value: 'send', icon: ArrowUpFromLine, label: 'Send' },
                { value: 'card', icon: CreditCard, label: 'Buy Crypto' }
              ].map(({ value, icon: Icon, label }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex flex-col items-center gap-1 py-2 px-1 transition-colors"
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-xs whitespace-nowrap">{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {/* Connect Wallet Tab */}
            <TabsContent value="wallet">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Conecte uma carteira externa para transferir seus ativos para o WhAiLe.
                </p>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {walletProviders.map((wallet) => (
                    <Button
                      key={wallet.id}
                      variant="outline"
                      className={`${isMobile ? 'h-16' : 'h-24'} flex flex-col items-center justify-center gap-2 p-2 hover:border-primary/50`}
                      onClick={() => handleConnectWallet(wallet.id)}
                    >
                      <div className={`w-8 h-8 rounded-full ${wallet.color} flex items-center justify-center`}>
                        <Link className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-xs">{wallet.name}</span>
                    </Button>
                  ))}
                </div>
                
                <div className="bg-muted/30 p-3 rounded-md mt-5">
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

            {/* Receive Tab */}
            <TabsContent value="receive">
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="bg-muted p-4 rounded-lg">
                    <QrCode className={`${isMobile ? 'h-24 w-24' : 'h-32 w-32'}`} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Receive Address</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input value="0x1234...5678" readOnly className="min-w-0" />
                    <Button variant="outline" className="whitespace-nowrap sm:w-auto w-full">Copy</Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Envie apenas ativos suportados para este endereço. Os fundos estarão disponíveis após as confirmações da rede.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Send Tab */}
            <TabsContent value="send">
              <div className="space-y-4">
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">Send Crypto</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium block mb-1">Asset</label>
                      <select className="w-full p-2 rounded-md border bg-background h-10">
                        <option>Bitcoin (BTC)</option>
                        <option>Ethereum (ETH)</option>
                        <option>USDT</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium block mb-1">Recipient Address</label>
                      <Input placeholder="Enter recipient's address" />
                    </div>
                    <div>
                      <label className="text-sm font-medium block mb-1">Amount</label>
                      <Input type="number" placeholder="0.00" />
                    </div>
                    <Button className="w-full mt-2">Send</Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            {/* Buy Crypto Tab */}
            <TabsContent value="card">
              <div className="space-y-4">
                {!activeOnRamp ? (
                  <>
                    <p className="text-sm text-muted-foreground mb-3">
                      Selecione um serviço para comprar cripto diretamente:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {onRampProviders.map((provider) => (
                        <Button
                          key={provider.id}
                          variant="outline"
                          className={`${isMobile ? 'h-20' : 'h-24'} flex flex-col items-center justify-center gap-1 p-2 hover:border-primary/50`}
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
                    
                    <div className="bg-muted p-3 rounded-md mt-3">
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
                      <h3 className="font-medium">
                        {onRampProviders.find(p => p.id === activeOnRamp)?.name}
                      </h3>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setActiveOnRamp(null)}
                      >
                        Back
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium block">Cryptocurrency</label>
                        <select className="w-full p-2 rounded-md border bg-background h-10">
                          <option>Bitcoin (BTC)</option>
                          <option>Ethereum (ETH)</option>
                          <option>Tether (USDT)</option>
                          <option>BNB (BNB)</option>
                          <option>Solana (SOL)</option>
                        </select>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium block">Amount (BRL)</label>
                        <Input type="number" placeholder="0.00" />
                        <p className="text-xs text-muted-foreground mt-1">Minimum: R$ 50,00</p>
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-sm font-medium block mb-1">Payment Method</label>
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
                        className="w-full mt-2"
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
