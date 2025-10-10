import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { TokenService } from "@/services/wallet/tokenService";
import { Copy, QrCode, ArrowUpRight, ArrowDownLeft, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import QRCode from "qrcode";

interface TokenBalance {
  symbol: string;
  name: string;
  balance: string;
  balanceFormatted: string;
  decimals: number;
  address: string;
}

interface WalletDashboardProps {
  onSendClick?: () => void;
}

export function WalletDashboard({ onSendClick }: WalletDashboardProps) {
  const { address, balance } = useLocalWallet();
  const { currentNetwork } = useNetwork();
  const [tokens, setTokens] = useState<TokenBalance[]>([]);
  const [loading, setLoading] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

  const loadTokenBalances = async () => {
    if (!address) return;
    
    setLoading(true);
    try {
      // Common tokens by network
      const tokenAddresses = getCommonTokens(currentNetwork.chainId);
      
      const balances = await Promise.all(
        tokenAddresses.map(async (token) => {
          try {
            const balanceResult = await TokenService.getTokenBalance(
              token.address,
              address
            );
            const info = await TokenService.getTokenInfo(
              token.address
            );
            
            const balanceStr = typeof balanceResult === 'string' ? balanceResult : balanceResult.balance;
            
            return {
              symbol: info.symbol,
              name: info.name,
              balance: balanceStr,
              balanceFormatted: parseFloat(balanceStr).toFixed(4),
              decimals: info.decimals,
              address: token.address
            };
          } catch (error) {
            return null;
          }
        })
      );

      setTokens(balances.filter((b): b is TokenBalance => b !== null && parseFloat(b.balance) > 0));
    } catch (error) {
      console.error("Error loading token balances:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTokenBalances();
  }, [address, currentNetwork]);

  const copyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      toast({ title: "Address copied!", description: address });
    }
  };

  const generateQR = async () => {
    if (!address) return;
    try {
      const url = await QRCode.toDataURL(address, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      setQrDataUrl(url);
      setShowQR(true);
    } catch (error) {
      toast({ title: "Error generating QR code", variant: "destructive" });
    }
  };

  const truncateAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Balance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="text-4xl font-bold">
              {parseFloat(balance || "0").toFixed(4)} {currentNetwork.nativeCurrency.symbol}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <span className="text-sm">{truncateAddress(address || "")}</span>
              <Button variant="ghost" size="icon" onClick={copyAddress}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={generateQR}>
                <QrCode className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="flex-1 gap-2" onClick={onSendClick}>
              <ArrowUpRight className="h-4 w-4" />
              Send
            </Button>
            <Button variant="outline" className="flex-1 gap-2" onClick={generateQR}>
              <ArrowDownLeft className="h-4 w-4" />
              Receive
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Tokens</CardTitle>
          <Button variant="ghost" size="icon" onClick={loadTokenBalances} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {tokens.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No tokens found
            </p>
          ) : (
            <div className="space-y-2">
              {tokens.map((token) => (
                <div key={token.address} className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-medium">{token.symbol}</div>
                    <div className="text-sm text-muted-foreground">{token.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{token.balanceFormatted}</div>
                    <div className="text-sm text-muted-foreground">{token.symbol}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showQR} onOpenChange={setShowQR}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Receive {currentNetwork.nativeCurrency.symbol}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center">
              {qrDataUrl && <img src={qrDataUrl} alt="QR Code" className="rounded-lg" />}
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground break-all">{address}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={copyAddress}>
                <Copy className="h-4 w-4 mr-2" />
                Copy Address
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function getCommonTokens(chainId: number) {
  const tokens: { [key: number]: { address: string; symbol: string }[] } = {
    1: [ // Ethereum Mainnet
      { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", symbol: "USDC" },
      { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", symbol: "USDT" },
      { address: "0x6B175474E89094C44Da98b954EedeAC495271d0F", symbol: "DAI" },
    ],
    11155111: [ // Sepolia
      { address: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", symbol: "USDC" },
    ],
    56: [ // BSC
      { address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", symbol: "USDC" },
      { address: "0x55d398326f99059fF775485246999027B3197955", symbol: "USDT" },
    ],
    137: [ // Polygon
      { address: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174", symbol: "USDC" },
      { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", symbol: "USDT" },
    ],
  };

  return tokens[chainId] || [];
}
