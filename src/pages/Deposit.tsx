
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Copy, CheckCircle, AlertCircle } from "lucide-react";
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

const DepositPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [cryptoSelected, setCryptoSelected] = useState("BTC");
  const [networkSelected, setNetworkSelected] = useState("BTC");
  const [copyState, setCopyState] = useState<{ [key: string]: boolean }>({});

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
          <h1 className="text-2xl font-bold mb-6">Depositar</h1>
          
          <Tabs defaultValue="crypto">
            <TabsList className="grid grid-cols-2 mb-6 w-full">
              <TabsTrigger value="crypto">Crypto</TabsTrigger>
              <TabsTrigger value="fiat">Fiat</TabsTrigger>
            </TabsList>
            
            <TabsContent value="crypto" className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="crypto-select">Selecione a criptomoeda</Label>
                  <Select 
                    value={cryptoSelected} 
                    onValueChange={handleCryptoSelect}
                  >
                    <SelectTrigger id="crypto-select">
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
                    <SelectTrigger id="network-select">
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
                  <Label className="mb-2 block">Endereço de Depósito</Label>
                  <div className="bg-muted p-3 rounded-md relative mb-2">
                    <div className="pr-8 break-all">{currentAddress}</div>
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
                  
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-md p-3 flex items-start gap-3">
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
            
            <TabsContent value="fiat" className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fiat-select">Selecione a moeda</Label>
                  <Select>
                    <SelectTrigger id="fiat-select">
                      <SelectValue placeholder="Selecione a moeda" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BRL">Real (BRL)</SelectItem>
                      <SelectItem value="USD">Dólar (USD)</SelectItem>
                      <SelectItem value="EUR">Euro (EUR)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="payment-method">Método de pagamento</Label>
                  <Select>
                    <SelectTrigger id="payment-method">
                      <SelectValue placeholder="Selecione o método" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pix">Pix</SelectItem>
                      <SelectItem value="ted">TED</SelectItem>
                      <SelectItem value="credit-card">Cartão de crédito</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="amount">Valor</Label>
                  <Input id="amount" type="number" placeholder="0.00" />
                </div>
                
                <Button 
                  className="w-full"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toast({
                      title: "Funcionalidade em desenvolvimento",
                      description: "O depósito via fiat será implementado em breve",
                    });
                  }}
                >
                  Continuar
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
