import { MultiChainWallet } from "@/components/web3/MultiChainWallet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wallet, Globe, Coins, ArrowLeftRight, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { WalletConnectButton } from "@/components/blockchain/WalletConnectButton";

const Web3Dashboard = () => {
  const navigate = useNavigate();

  return (
    <main className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Web3 Dashboard
            </h1>
            <p className="text-muted-foreground">
              Multi-chain wallet management and cross-chain operations
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <WalletConnectButton variant="outline" size="sm" />
          <Badge variant="secondary" className="px-3 py-1">
            <Globe className="w-4 h-4 mr-2" />
            Multi-Chain
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="wallet" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="wallet" className="flex items-center gap-2">
            <Wallet className="w-4 h-4" />
            Wallet
          </TabsTrigger>
          <TabsTrigger value="nfts" className="flex items-center gap-2">
            <Coins className="w-4 h-4" />
            NFTs
          </TabsTrigger>
          <TabsTrigger value="bridge" className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4" />
            Bridge
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <Globe className="w-4 h-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="wallet" className="space-y-6">
          <MultiChainWallet />
        </TabsContent>

        <TabsContent value="nfts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>NFT Collection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Coins className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">NFT management coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bridge" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cross-Chain Bridge</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <ArrowLeftRight className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Cross-chain bridging coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Web3 Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Globe className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Web3 analytics coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default Web3Dashboard;