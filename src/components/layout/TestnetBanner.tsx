import { useNetwork } from "@/contexts/NetworkContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const FAUCET_LINKS: Record<string, { name: string; url: string }[]> = {
  sepolia: [
    { name: "Alchemy Sepolia Faucet", url: "https://www.alchemy.com/faucets/ethereum-sepolia" },
    { name: "Infura Sepolia Faucet", url: "https://www.infura.io/faucet/sepolia" }
  ],
  bscTestnet: [
    { name: "BNB Chain Faucet", url: "https://testnet.bnbchain.org/faucet-smart" }
  ],
  polygonAmoy: [
    { name: "Polygon Faucet", url: "https://faucet.polygon.technology/" }
  ]
};

export const TestnetBanner = () => {
  const { currentNetwork } = useNetwork();
  const [isExpanded, setIsExpanded] = useState(false);

  // Only show on testnets
  if (!currentNetwork.isTestnet) {
    return null;
  }

  const faucets = FAUCET_LINKS[currentNetwork.name] || [];

  return (
    <Alert variant="default" className="border-warning bg-warning/10">
      <AlertTriangle className="h-4 w-4 text-warning" />
      <AlertTitle className="text-warning font-semibold">
        Testnet Mode: {currentNetwork.name}
      </AlertTitle>
      <AlertDescription className="mt-2 space-y-2">
        <p className="text-sm">
          Você está conectado a uma rede de teste. Use os faucets abaixo para obter tokens de teste gratuitos.
        </p>
        
        {faucets.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {faucets.map((faucet, idx) => (
              <Button
                key={idx}
                variant="outline"
                size="sm"
                asChild
                className="text-xs"
              >
                <a href={faucet.url} target="_blank" rel="noopener noreferrer">
                  {faucet.name}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </Button>
            ))}
          </div>
        )}
      </AlertDescription>
    </Alert>
  );
};
