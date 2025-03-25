
import { Header } from "@/components/layout/Header";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { Card } from "@/components/ui/card";

const DEXPage = () => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-4">DEX Trading Platform</h1>
          
          <Card className="p-4 mb-6">
            <p className="text-muted-foreground mb-4">
              Trade and swap crypto assets directly from your wallet with our decentralized exchange platform.
              No intermediaries, full control of your funds.
            </p>
          </Card>
          
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <QuickTrade />
            </div>
            <div>
              <Card className="p-4 h-full">
                <h2 className="text-xl font-bold mb-4">Market Overview</h2>
                <div className="space-y-4">
                  <div className="p-3 bg-muted/30 rounded-md">
                    <div className="flex justify-between mb-2">
                      <span className="text-muted-foreground">24h Volume</span>
                      <span className="font-medium">$1.24B</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-muted-foreground">Total Liquidity</span>
                      <span className="font-medium">$8.76B</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Active Pairs</span>
                      <span className="font-medium">215</span>
                    </div>
                  </div>
                  
                  <div className="p-3 bg-muted/30 rounded-md">
                    <h3 className="font-medium mb-2">Popular Trading Pairs</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span>BTC/USDT</span>
                        <span className="text-success">+2.4%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>ETH/USDT</span>
                        <span className="text-success">+1.8%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span>SOL/USDT</span>
                        <span className="text-destructive">-0.7%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DEXPage;
