
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Copy, 
  CheckCircle, 
  AlertCircle, 
  QrCode, 
  Send, 
  CreditCard,
  ChevronDown 
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useWallet } from "@/contexts/WalletContext";

const DepositPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { assets } = useWallet();
  
  // Estado para a aba "Receive"
  const [cryptoSelected, setCryptoSelected] = useState("BTC");
  const [networkSelected, setNetworkSelected] = useState("BTC");
  const [copyState, setCopyState] = useState<{ [key: string]: boolean }>({});

  // Estado para a aba "Send"
  const [recipientAddress, setRecipientAddress] = useState("");
  const [sendCryptoSelected, setSendCryptoSelected] = useState("BTC");
  const [sendAmount, setSendAmount] = useState("");
  const [gasFee, setGasFee] = useState("0.0001");

  // Estado para a aba "Buy"
  const [buyFiatSelected, setBuyFiatSelected] = useState("BRL");
  const [buyCryptoSelected, setBuyCryptoSelected] = useState("BTC");
  const [buyAmount, setBuyAmount] = useState("");
  
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const cryptoAddresses = {
    BTC: {
      BTC: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
      Lightning: "lnbc1500n1pvjluezpp5qqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfqqqsyqcyq5rqwzqfq"
    },
    ETH: {
      Ethereum: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      Arbitrum: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      Optimism: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    },
    SOL: {
      Solana: "HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH",
    },
    BNB: {
      "BNB Smart Chain": "bnb1grpf0955h0ykzq3ar5nmum7y6gdfl6lxfn46h2",
    },
    USDT: {
      Ethereum: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      Tron: "TNPeeaaFB7K9v1xNzDK9jCkc6a3yDSXJTg",
    },
    USDC: {
      Ethereum: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      Solana: "HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH",
    },
  };

  const fiatOptions = [
    { value: "BRL", label: "Real (BRL)" },
    { value: "USD", label: "Dólar (USD)" },
    { value: "EUR", label: "Euro (EUR)" },
  ];

  const getNetworks = (crypto: keyof typeof cryptoAddresses) => {
    return Object.keys(cryptoAddresses[crypto]);
  };

  const handleCryptoSelect = (value: string) => {
    setCryptoSelected(value as keyof typeof cryptoAddresses);
    setNetworkSelected(getNetworks(value as keyof typeof cryptoAddresses)[0]);
  };

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    setCopyState({ ...copyState, [address]: true });
    
    toast({
      title: "Endereço copiado",
      description: "O endereço foi copiado para a área de transferência",
    });
    
    setTimeout(() => {
      setCopyState({ ...copyState, [address]: false });
    }, 3000);
  };

  const handleSendCrypto = () => {
    // Simulando o envio de criptomoeda
    if (!recipientAddress || !sendAmount || parseFloat(sendAmount) <= 0) {
      toast({
        title: "Dados incompletos",
        description: "Por favor, preencha todos os campos corretamente.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Transferência realizada",
      description: `${sendAmount} ${sendCryptoSelected} enviado com sucesso.`,
    });
    
    // Reset dos campos após envio
    setRecipientAddress("");
    setSendAmount("");
  };

  const handleBuyCrypto = () => {
    // Simulação de integração com serviço de on-ramp
    toast({
      title: "Redirecionando para o gateway de pagamento",
      description: `Você será redirecionado para completar a compra de ${buyAmount} ${buyCryptoSelected} com ${buyFiatSelected}.`,
    });
    
    // Reset dos campos após compra
    setBuyAmount("");
  };

  const currentAddress = cryptoSelected && networkSelected ? 
    cryptoAddresses[cryptoSelected as keyof typeof cryptoAddresses][networkSelected] : "";

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button 
        variant="ghost" 
        onClick={handleBack}
        className="mb-6" 
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-md mx-auto">
        <Card className="p-6">
          <h1 className="text-2xl font-bold mb-6">Movimentar Ativos</h1>
          
          <Tabs defaultValue="receive" className="w-full">
            <TabsList className="grid grid-cols-3 mb-6 w-full">
              <TabsTrigger value="receive" className="flex items-center gap-1.5">
                <QrCode className="h-4 w-4" />
                <span>Receber</span>
              </TabsTrigger>
              <TabsTrigger value="send" className="flex items-center gap-1.5">
                <Send className="h-4 w-4" />
                <span>Enviar</span>
              </TabsTrigger>
              <TabsTrigger value="buy" className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4" />
                <span>Comprar</span>
              </TabsTrigger>
            </TabsList>
            
            {/* Aba Receber Crypto */}
            <TabsContent value="receive" className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="crypto-select">Selecione a criptomoeda</Label>
                  <Select 
                    value={cryptoSelected} 
                    onValueChange={handleCryptoSelect}
                  >
                    <SelectTrigger id="crypto-select" className="w-full">
                      <SelectValue placeholder="Selecione a criptomoeda" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(cryptoAddresses).map((crypto) => (
                        <SelectItem key={crypto} value={crypto}>
                          {crypto}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="network-select">Selecione a rede</Label>
                  <Select 
                    value={networkSelected} 
                    onValueChange={setNetworkSelected}
                  >
                    <SelectTrigger id="network-select" className="w-full">
                      <SelectValue placeholder="Selecione a rede" />
                    </SelectTrigger>
                    <SelectContent>
                      {getNetworks(cryptoSelected as keyof typeof cryptoAddresses).map((network) => (
                        <SelectItem key={network} value={network}>
                          {network}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="pt-4 border-t">
                  <div className="mb-4 flex flex-col items-center justify-center p-4 bg-muted rounded-md">
                    <div className="mb-4 bg-white p-3 rounded-md">
                      <QrCode className="h-32 w-32 text-primary" strokeWidth={1} />
                    </div>
                    <p className="text-sm text-center text-muted-foreground mb-1">
                      Escaneie o QR Code ou use o endereço abaixo
                    </p>
                  </div>
                  
                  <Label className="mb-2 block">Endereço de depósito</Label>
                  <div className="bg-muted p-3 rounded-md relative mb-4">
                    <div className="pr-8 break-all font-mono text-sm">{currentAddress}</div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 absolute top-2 right-2"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleCopyAddress(currentAddress);
                      }}
                    >
                      {copyState[currentAddress] ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  <Button 
                    className="w-full"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCopyAddress(currentAddress);
                    }}
                  >
                    {copyState[currentAddress] ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copiar Endereço
                      </>
                    )}
                  </Button>
                  
                  <div className="mt-4 bg-amber-500/10 border border-amber-500/20 rounded-md p-3 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-amber-600 mb-1">Importante</p>
                      <p className="text-muted-foreground">
                        Envie apenas {cryptoSelected} pela rede {networkSelected}. Enviar outros tokens ou usar uma rede diferente pode resultar na perda dos fundos.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            {/* Aba Enviar Crypto */}
            <TabsContent value="send" className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="recipient-address">Endereço de destino</Label>
                  <div className="relative">
                    <Input 
                      id="recipient-address" 
                      placeholder="Cole o endereço aqui" 
                      value={recipientAddress}
                      onChange={(e) => setRecipientAddress(e.target.value)}
                      className="font-mono pr-10"
                    />
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="absolute top-1 right-1 h-8 w-8 p-0"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <div className="p-2">
                          <p className="text-sm font-medium mb-2">Endereços recentes</p>
                          <div className="space-y-1">
                            <Button 
                              variant="ghost" 
                              className="w-full justify-start text-sm h-auto py-2" 
                              onClick={() => setRecipientAddress("0x3f5CE5FBFe3E9af3971dD833D26bA9b5C936f0bE")}
                            >
                              0x3f5CE5...6f0bE
                            </Button>
                            <Button 
                              variant="ghost" 
                              className="w-full justify-start text-sm h-auto py-2" 
                              onClick={() => setRecipientAddress("bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq")}
                            >
                              bc1qar0...f5mdq
                            </Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="send-crypto-select">Criptomoeda</Label>
                  <Select 
                    value={sendCryptoSelected} 
                    onValueChange={setSendCryptoSelected}
                  >
                    <SelectTrigger id="send-crypto-select" className="w-full">
                      <SelectValue placeholder="Selecione a criptomoeda" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(cryptoAddresses).map((crypto) => (
                        <SelectItem key={crypto} value={crypto}>
                          {crypto}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label htmlFor="send-amount">Valor</Label>
                    <Label className="text-sm text-muted-foreground">
                      Disponível: {assets.find(a => a.symbol === sendCryptoSelected)?.amount || 0} {sendCryptoSelected}
                    </Label>
                  </div>
                  <Input 
                    id="send-amount" 
                    type="number" 
                    placeholder="0.00" 
                    value={sendAmount}
                    onChange={(e) => setSendAmount(e.target.value)}
                  />
                </div>
                
                <div className="flex justify-between text-sm py-2 border-t">
                  <span className="text-muted-foreground">Taxa de rede estimada:</span>
                  <span className="font-medium">{gasFee} {sendCryptoSelected}</span>
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button className="w-full">
                      <Send className="h-4 w-4 mr-2" />
                      Confirmar Envio
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar transferência?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Você está prestes a enviar {sendAmount} {sendCryptoSelected} para:
                        <div className="font-mono bg-muted p-2 mt-2 rounded-md text-xs break-all">
                          {recipientAddress || "Nenhum endereço especificado"}
                        </div>
                        <div className="mt-2">
                          Taxa de rede: {gasFee} {sendCryptoSelected}
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleSendCrypto}>
                        Confirmar
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TabsContent>
            
            {/* Aba Comprar com Fiat */}
            <TabsContent value="buy" className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fiat-select">Moeda para pagamento</Label>
                  <Select 
                    value={buyFiatSelected} 
                    onValueChange={setBuyFiatSelected}
                  >
                    <SelectTrigger id="fiat-select" className="w-full">
                      <SelectValue placeholder="Selecione a moeda" />
                    </SelectTrigger>
                    <SelectContent>
                      {fiatOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="buy-crypto-select">Criptomoeda</Label>
                  <Select 
                    value={buyCryptoSelected} 
                    onValueChange={setBuyCryptoSelected}
                  >
                    <SelectTrigger id="buy-crypto-select" className="w-full">
                      <SelectValue placeholder="Selecione a criptomoeda" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(cryptoAddresses).map((crypto) => (
                        <SelectItem key={crypto} value={crypto}>
                          {crypto}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="buy-amount">Valor em {buyFiatSelected}</Label>
                  <Input 
                    id="buy-amount" 
                    type="number" 
                    placeholder="0.00" 
                    value={buyAmount}
                    onChange={(e) => setBuyAmount(e.target.value)}
                  />
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <p className="mb-2">Você receberá aproximadamente:</p>
                  <div className="bg-muted p-3 rounded-md">
                    <span className="font-medium">
                      {buyAmount ? (parseFloat(buyAmount) * 0.00017).toFixed(8) : "0.00000000"} {buyCryptoSelected}
                    </span>
                  </div>
                </div>
                
                <Button 
                  className="w-full"
                  onClick={handleBuyCrypto}
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Comprar {buyCryptoSelected}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </main>
    </div>
  );
};

export default DepositPage;
