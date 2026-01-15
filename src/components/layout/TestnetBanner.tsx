import { useNetwork } from "@/contexts/NetworkContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, ExternalLink, Droplets, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { SEPOLIA_FAUCETS, getMintableTokens } from "@/config/testTokens";

const FAUCET_LINKS: Record<string, { name: string; url: string }[]> = {
  sepolia: SEPOLIA_FAUCETS.map(f => ({ name: f.name, url: f.url })),
  bscTestnet: [
    { name: "BNB Chain Faucet", url: "https://testnet.bnbchain.org/faucet-smart" }
  ],
  polygonAmoy: [
    { name: "Polygon Faucet", url: "https://faucet.polygon.technology/" }
  ]
};

export const TestnetBanner = () => {
  const { currentNetwork } = useNetwork();
  const [showTokenFaucets, setShowTokenFaucets] = useState(false);

  // Only show on testnets
  if (!currentNetwork.isTestnet) {
    return null;
  }

  const faucets = FAUCET_LINKS[currentNetwork.name] || FAUCET_LINKS.sepolia;
  const mintableTokens = getMintableTokens();

  return (
    <Alert variant="default" className="border-warning bg-warning/10 mb-4">
      <AlertTriangle className="h-4 w-4 text-warning" />
      <AlertTitle className="text-warning font-semibold flex items-center gap-2">
        🧪 Testnet Mode: {currentNetwork.name}
        <span className="text-xs font-normal text-muted-foreground">
          (Chain ID: {currentNetwork.chainId})
        </span>
      </AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p className="text-sm text-muted-foreground">
          Você está conectado a uma <strong>rede de teste</strong>. 
          Os tokens não têm valor real. Use os faucets abaixo para obter tokens de teste gratuitos.
        </p>
        
        {/* ETH Faucets */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Droplets className="h-4 w-4 text-primary" />
            Obter ETH de teste:
          </div>
          <div className="flex flex-wrap gap-2">
            {faucets.map((faucet, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                asChild
                className="text-xs h-7"
              >
                <a href={faucet.url} target="_blank" rel="noopener noreferrer">
                  {faucet.name}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </Button>
            ))}
          </div>
        </div>

        {/* Token Faucets Toggle */}
        {mintableTokens.length > 0 && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 p-0 hover:bg-transparent"
              onClick={() => setShowTokenFaucets(!showTokenFaucets)}
            >
              <Coins className="h-4 w-4 mr-1" />
              {showTokenFaucets ? 'Ocultar' : 'Mostrar'} faucets de tokens ERC-20
            </Button>
            
            {showTokenFaucets && (
              <div className="flex flex-wrap gap-2 mt-2">
                {mintableTokens.map((token, idx) => (
                  token.faucetUrl && (
                    <Button
                      key={idx}
                      variant="secondary"
                      size="sm"
                      asChild
                      className="text-xs h-7"
                    >
                      <a href={token.faucetUrl} target="_blank" rel="noopener noreferrer">
                        Mint {token.symbol}
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  )
                ))}
              </div>
            )}
          </div>
        )}

        {/* Important Notice */}
        <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
          💡 <strong>Dica:</strong> ETH nativo é automaticamente convertido para WETH nas operações. 
          Reserve ~0.01 ETH para taxas de gas.
        </div>
      </AlertDescription>
    </Alert>
  );
};
