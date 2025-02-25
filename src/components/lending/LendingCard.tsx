
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { ArrowDownUp, PiggyBank } from "lucide-react";

export const LendingCard = () => {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-semibold">Lending & Borrowing</h2>
        <Button variant="outline" size="sm">
          <PiggyBank className="h-4 w-4 mr-2" />
          My Positions
        </Button>
      </div>

      <Tabs defaultValue="lend" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="lend">Lend</TabsTrigger>
          <TabsTrigger value="borrow">Borrow</TabsTrigger>
        </TabsList>

        <TabsContent value="lend">
          <div className="space-y-4">
            {[
              { asset: "ETH", apy: "3.2%", tvl: "$12.5M" },
              { asset: "USDT", apy: "8.5%", tvl: "$25.1M" },
              { asset: "BTC", apy: "2.8%", tvl: "$18.7M" },
            ].map((market, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{market.asset}</p>
                  <p className="text-sm text-muted-foreground">TVL: {market.tvl}</p>
                </div>
                <div className="text-right">
                  <p className="text-success font-medium">{market.apy} APY</p>
                  <Button size="sm" variant="outline" className="mt-1">
                    Lend
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="borrow">
          <div className="space-y-4">
            {[
              { asset: "ETH", apr: "5.8%", available: "$8.2M" },
              { asset: "USDT", apr: "12.5%", available: "$15.3M" },
              { asset: "BTC", apr: "6.2%", available: "$10.1M" },
            ].map((market, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{market.asset}</p>
                  <p className="text-sm text-muted-foreground">Available: {market.available}</p>
                </div>
                <div className="text-right">
                  <p className="text-destructive font-medium">{market.apr} APR</p>
                  <Button size="sm" variant="outline" className="mt-1">
                    Borrow
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
};
