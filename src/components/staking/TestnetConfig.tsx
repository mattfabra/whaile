
import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { stakingConfig } from "./config";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { ExternalLink, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

interface TestnetConfigProps {
  onOpenChange: (open: boolean) => void;
}

export const TestnetConfig: React.FC<TestnetConfigProps> = ({ onOpenChange }) => {
  const { provider, chainId, isConnected } = useWalletConnection();
  const [selectedNetwork, setSelectedNetwork] = useState<string>("");
  const [isChangingNetwork, setIsChangingNetwork] = useState(false);

  // Verificar se o usuário já está em uma rede de teste
  const currentTestnet = stakingConfig.testNetworks.find(n => n.id === chainId);
  
  const handleChangeNetwork = async () => {
    if (!window.ethereum || !selectedNetwork) return;
    
    setIsChangingNetwork(true);
    
    const network = stakingConfig.testNetworks.find(n => n.id.toString() === selectedNetwork);
    if (!network) {
      setIsChangingNetwork(false);
      return;
    }
    
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: network.chainId }],
      });
    } catch (switchError: any) {
      // Essa rede não está instalada no MetaMask
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: network.chainId,
                chainName: network.name,
                nativeCurrency: {
                  name: network.currencySymbol,
                  symbol: network.currencySymbol,
                  decimals: 18
                },
                rpcUrls: [network.rpcUrl],
                blockExplorerUrls: [network.blockExplorer]
              }
            ],
          });
        } catch (addError) {
          console.error('Erro ao adicionar rede:', addError);
        }
      }
    } finally {
      setIsChangingNetwork(false);
    }
  };

  return (
    <Card className="p-4 mb-4">
      <h3 className="font-medium mb-2">Configuração de Testnet</h3>
      
      {currentTestnet ? (
        <Alert className="mb-3 bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-500 mt-1" />
            <AlertDescription className="text-amber-600 dark:text-amber-300">
              Você está conectado à rede de teste <Badge variant="outline" className="ml-1">{currentTestnet.name}</Badge>
            </AlertDescription>
          </div>
        </Alert>
      ) : (
        <p className="text-sm text-muted-foreground mb-3">
          Selecione uma rede de teste para experimentar a funcionalidade de staking sem usar dinheiro real.
        </p>
      )}
      
      <div className="space-y-3">
        <div className="grid gap-2">
          <Select 
            value={selectedNetwork} 
            onValueChange={setSelectedNetwork}
            disabled={!isConnected || isChangingNetwork}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma rede de teste" />
            </SelectTrigger>
            <SelectContent>
              {stakingConfig.testNetworks.map((network) => (
                <SelectItem key={network.id} value={network.id.toString()}>
                  {network.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Button 
            onClick={handleChangeNetwork}
            disabled={!selectedNetwork || isChangingNetwork || !isConnected}
            className="w-full"
          >
            {isChangingNetwork ? "Alterando rede..." : "Mudar para Testnet"}
          </Button>
        </div>
        
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="faucets">
            <AccordionTrigger className="text-sm">Como obter tokens de teste</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 text-sm">
                <p>Use estes faucets para obter tokens de teste gratuitamente:</p>
                <ul className="space-y-1">
                  {stakingConfig.testNetworks.map((network) => (
                    <li key={network.id} className="flex items-center gap-1">
                      <span className="font-medium">{network.name}:</span>
                      <a 
                        href={network.faucetUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:underline flex items-center"
                      >
                        {network.faucetUrl.replace("https://", "")}
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </Card>
  );
};
