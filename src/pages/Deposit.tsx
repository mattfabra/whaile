import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GlassBackButton } from "@/components/ui/glass-back-button";
import { 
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
import { useLanguage } from "@/contexts/LanguageContext";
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
  const { t } = useLanguage();
  const { assets } = useWallet();
  
  const [cryptoSelected, setCryptoSelected] = useState("BTC");
  const [networkSelected, setNetworkSelected] = useState("BTC");
  const [copyState, setCopyState] = useState<{ [key: string]: boolean }>({});

  const [recipientAddress, setRecipientAddress] = useState("");
  const [sendCryptoSelected, setSendCryptoSelected] = useState("BTC");
  const [sendAmount, setSendAmount] = useState("");
  const [gasFee, setGasFee] = useState("0.0001");

  const [buyFiatSelected, setBuyFiatSelected] = useState("BRL");
  const [buyCryptoSelected, setBuyCryptoSelected] = useState("BTC");
  const [buyAmount, setBuyAmount] = useState("");
  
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
    { value: "BRL", label: t("deposit.fiatBrl") },
    { value: "USD", label: t("deposit.fiatUsd") },
    { value: "EUR", label: t("deposit.fiatEur") },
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
      title: t("deposit.addressCopiedTitle"),
      description: t("deposit.addressCopiedDesc"),
    });
    
    setTimeout(() => {
      setCopyState({ ...copyState, [address]: false });
    }, 3000);
  };

  const handleSendCrypto = () => {
    if (!recipientAddress || !sendAmount || parseFloat(sendAmount) <= 0) {
      toast({
        title: t("deposit.incompleteTitle"),
        description: t("deposit.incompleteDesc"),
        variant: "destructive",
      });
      return;
    }

    toast({
      title: t("deposit.transferDoneTitle"),
      description: t("deposit.transferDoneDesc")
        .replace("{amount}", sendAmount)
        .replace("{symbol}", sendCryptoSelected),
    });
    
    setRecipientAddress("");
    setSendAmount("");
  };

  const handleBuyCrypto = () => {
    toast({
      title: t("deposit.redirectTitle"),
      description: t("deposit.redirectDesc")
        .replace("{amount}", buyAmount)
        .replace("{symbol}", buyCryptoSelected)
        .replace("{fiat}", buyFiatSelected),
    });
    
    setBuyAmount("");
  };

  const currentAddress = cryptoSelected && networkSelected ? 
    cryptoAddresses[cryptoSelected as keyof typeof cryptoAddresses][networkSelected] : "";

  return (
    <div className="container mx-auto p-4 pb-20 lg:max-w-6xl lg:px-6 lg:py-8">
      <GlassBackButton onClick={() => navigate(-1)} className="mb-6" label={t("common.back")} />

      <main className="max-w-md mx-auto lg:max-w-3xl">
        <Card className="p-6">
          <h1 className="text-2xl font-bold mb-6">{t("deposit.title")}</h1>
          
          <Tabs defaultValue="send" className="w-full">
            <TabsList className="grid grid-cols-3 mb-6 w-full">
              <TabsTrigger value="receive" className="flex items-center gap-1.5">
                <QrCode className="h-4 w-4" />
                <span>{t("common.receive")}</span>
              </TabsTrigger>
              <TabsTrigger value="send" className="flex items-center gap-1.5">
                <Send className="h-4 w-4" />
                <span>{t("common.send")}</span>
              </TabsTrigger>
              <TabsTrigger value="buy" className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4" />
                <span>{t("common.buy")}</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="receive" className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="crypto-select">{t("deposit.selectCrypto")}</Label>
                  <Select 
                    value={cryptoSelected} 
                    onValueChange={handleCryptoSelect}
                  >
                    <SelectTrigger id="crypto-select" className="w-full">
                      <SelectValue placeholder={t("deposit.selectCrypto")} />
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
                  <Label htmlFor="network-select">{t("deposit.selectNetwork")}</Label>
                  <Select 
                    value={networkSelected} 
                    onValueChange={setNetworkSelected}
                  >
                    <SelectTrigger id="network-select" className="w-full">
                      <SelectValue placeholder={t("deposit.selectNetwork")} />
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
                      {t("deposit.scanOrAddress")}
                    </p>
                  </div>
                  
                  <Label className="mb-2 block">{t("deposit.depositAddress")}</Label>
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
                        <CheckCircle className="h-4 w-4 text-success" />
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
                        {t("deposit.copied")}
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        {t("deposit.copyAddress")}
                      </>
                    )}
                  </Button>
                  
                  <div className="mt-4 bg-warning/10 border border-warning/20 rounded-md p-3 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-warning mb-1">{t("deposit.important")}</p>
                      <p className="text-muted-foreground">
                        {t("deposit.networkWarning")
                          .replace("{crypto}", cryptoSelected)
                          .replace("{network}", networkSelected)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="send" className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="recipient-address">{t("deposit.destinationAddress")}</Label>
                  <div className="relative">
                    <Input 
                      id="recipient-address" 
                      placeholder={t("deposit.pasteAddress")} 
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
                          <p className="text-sm font-medium mb-2">{t("deposit.recentAddresses")}</p>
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
                  <Label htmlFor="send-crypto-select">{t("deposit.crypto")}</Label>
                  <Select 
                    value={sendCryptoSelected} 
                    onValueChange={setSendCryptoSelected}
                  >
                    <SelectTrigger id="send-crypto-select" className="w-full">
                      <SelectValue placeholder={t("deposit.selectCrypto")} />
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
                    <Label htmlFor="send-amount">{t("common.value")}</Label>
                    <Label className="text-sm text-muted-foreground">
                      {t("deposit.available")} {assets.find(a => a.symbol === sendCryptoSelected)?.amount || 0} {sendCryptoSelected}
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
                  <span className="text-muted-foreground">{t("deposit.networkFee")}</span>
                  <span className="font-medium">{gasFee} {sendCryptoSelected}</span>
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button className="w-full">
                      <Send className="h-4 w-4 mr-2" />
                      {t("deposit.confirmSend")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t("deposit.confirmTransferTitle")}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("deposit.confirmTransferBody")
                          .replace("{amount}", sendAmount)
                          .replace("{symbol}", sendCryptoSelected)}
                        <div className="font-mono bg-muted p-2 mt-2 rounded-md text-xs break-all">
                          {recipientAddress || t("deposit.noAddress")}
                        </div>
                        <div className="mt-2">
                          {t("deposit.networkFeeLabel")} {gasFee} {sendCryptoSelected}
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                      <AlertDialogAction onClick={handleSendCrypto}>
                        {t("common.confirm")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TabsContent>
            
            <TabsContent value="buy" className="space-y-5">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fiat-select">{t("deposit.fiatPay")}</Label>
                  <Select 
                    value={buyFiatSelected} 
                    onValueChange={setBuyFiatSelected}
                  >
                    <SelectTrigger id="fiat-select" className="w-full">
                      <SelectValue placeholder={t("deposit.selectFiat")} />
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
                  <Label htmlFor="buy-crypto-select">{t("deposit.crypto")}</Label>
                  <Select 
                    value={buyCryptoSelected} 
                    onValueChange={setBuyCryptoSelected}
                  >
                    <SelectTrigger id="buy-crypto-select" className="w-full">
                      <SelectValue placeholder={t("deposit.selectCrypto")} />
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
                  <Label htmlFor="buy-amount">{t("deposit.amountIn").replace("{fiat}", buyFiatSelected)}</Label>
                  <Input 
                    id="buy-amount" 
                    type="number" 
                    placeholder="0.00" 
                    value={buyAmount}
                    onChange={(e) => setBuyAmount(e.target.value)}
                  />
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <p className="mb-2">{t("deposit.youReceiveApprox")}</p>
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
                  {t("common.buy")}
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
