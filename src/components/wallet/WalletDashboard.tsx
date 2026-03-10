import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useSolanaBalance } from "@/hooks/useSolanaBalance";
import { Copy, QrCode, ArrowUpRight, ArrowDownLeft, RefreshCw, Link, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import QRCode from "qrcode";

interface WalletDashboardProps {
  onSendClick?: () => void;
}

export function WalletDashboard({ onSendClick }: WalletDashboardProps) {
  const { address, walletType } = useUnifiedWallet();
  const { 
    solBalance, 
    solBalanceFormatted, 
    tokens, 
    isLoading, 
    lastUpdated,
    refresh 
  } = useSolanaBalance(address);
  
  const [showQR, setShowQR] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");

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

  const getWalletIcon = () => {
    if (walletType === 'external') return <Link className="h-3 w-3" />;
    return <Wallet className="h-3 w-3" />;
  };

  const getWalletLabel = () => {
    if (walletType === 'external') return 'On-Chain';
    return 'WhAiLe';
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Balance</CardTitle>
          <Badge variant={walletType === 'external' ? 'default' : 'secondary'} className="gap-1">
            {getWalletIcon()}
            {getWalletLabel()}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="text-4xl font-bold">
              {solBalanceFormatted} SOL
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
            {lastUpdated && (
              <p className="text-xs text-muted-foreground">
                Atualizado: {lastUpdated.toLocaleTimeString()}
              </p>
            )}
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
          <Button variant="ghost" size="icon" onClick={refresh} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {tokens.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              {isLoading ? "Loading tokens..." : "No SPL tokens found"}
            </p>
          ) : (
            <div className="space-y-2">
              {tokens.map((token) => (
                <div key={token.mint} className="flex items-center justify-between p-3 rounded-lg border">
                  <div>
                    <div className="font-medium">{token.symbol}</div>
                    <div className="text-sm text-muted-foreground">{token.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{token.balanceFormatted}</div>
                    {token.value > 0 && (
                      <div className="text-sm text-muted-foreground">
                        ${token.value.toFixed(2)}
                      </div>
                    )}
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
            <DialogTitle>Receive SOL</DialogTitle>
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
