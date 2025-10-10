import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCustomTokens } from "@/hooks/useCustomTokens";
import { TokenService } from "@/services/wallet/tokenService";
import { useNetwork } from "@/contexts/NetworkContext";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, Eye, EyeOff } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function TokenManagement() {
  const { currentNetwork, currentNetworkKey } = useNetwork();
  const { tokens, addToken, removeToken, toggleTokenVisibility } = useCustomTokens();
  const [showDialog, setShowDialog] = useState(false);
  const [tokenAddress, setTokenAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddToken = async () => {
    if (!tokenAddress) {
      toast({ title: "Please enter token address", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const tokenInfo = await TokenService.getTokenInfo(tokenAddress, currentNetworkKey);
      
      addToken({
        address: tokenAddress,
        symbol: tokenInfo.symbol,
        name: tokenInfo.name,
        decimals: tokenInfo.decimals,
        chainId: currentNetwork.chainId,
        visible: true,
      });

      toast({ title: "Token added successfully!" });
      setTokenAddress("");
      setShowDialog(false);
    } catch (error: any) {
      toast({
        title: "Failed to add token",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveToken = (address: string) => {
    removeToken(address);
    toast({ title: "Token removed" });
  };

  const networkTokens = tokens.filter(t => t.chainId === currentNetwork.chainId);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Manage Tokens</CardTitle>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Token
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Custom Token</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="tokenAddress">Token Contract Address</Label>
                <Input
                  id="tokenAddress"
                  placeholder="0x..."
                  value={tokenAddress}
                  onChange={(e) => setTokenAddress(e.target.value)}
                />
                <p className="text-sm text-muted-foreground">
                  Network: {currentNetwork.name}
                </p>
              </div>
              <Button
                onClick={handleAddToken}
                disabled={loading}
                className="w-full"
              >
                {loading ? "Adding..." : "Add Token"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {networkTokens.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No custom tokens added for {currentNetwork.name}
          </p>
        ) : (
          <div className="space-y-2">
            {networkTokens.map((token) => (
              <div
                key={token.address}
                className="flex items-center justify-between p-3 rounded-lg border"
              >
                <div className="flex-1">
                  <div className="font-medium">{token.symbol}</div>
                  <div className="text-sm text-muted-foreground">{token.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {token.address}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleTokenVisibility(token.address)}
                  >
                    {token.visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveToken(token.address)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
