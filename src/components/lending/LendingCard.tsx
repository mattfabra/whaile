
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { ArrowDownUp, PiggyBank } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export const LendingCard = () => {
  const [amount, setAmount] = useState("");
  const [showLendDialog, setShowLendDialog] = useState(false);
  const [showBorrowDialog, setShowBorrowDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [showRepayDialog, setShowRepayDialog] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [selectedPosition, setSelectedPosition] = useState<{asset: string, amount: string, value: string, apy?: string, apr?: string} | null>(null);
  const { toast } = useToast();

  const handleLendOrBorrow = (type: "lend" | "borrow") => {
    if (!amount) {
      toast({
        title: "Error",
        description: `Please enter an amount to ${type}`,
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Success",
      description: `Successfully ${type === "lend" ? "lent" : "borrowed"} ${amount} ${selectedAsset}`,
    });
    setAmount("");
    setShowLendDialog(false);
    setShowBorrowDialog(false);
  };

  const handleWithdrawOrRepay = (type: "withdraw" | "repay") => {
    if (!amount || !selectedPosition) {
      toast({
        title: "Error",
        description: `Please enter an amount to ${type}`,
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Success",
      description: `Successfully ${type === "withdraw" ? "withdrawn" : "repaid"} ${amount} ${selectedPosition.asset}`,
    });
    setAmount("");
    setShowWithdrawDialog(false);
    setShowRepayDialog(false);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-semibold">Lending & Borrowing</h2>
          <p className="text-sm text-muted-foreground">Empréstimos e rendimentos com seus ativos digitais</p>
        </div>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setShowPositionsDialog(true)}
        >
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
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-1"
                    onClick={() => {
                      setSelectedAsset(market.asset);
                      setShowLendDialog(true);
                    }}
                  >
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
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-1"
                    onClick={() => {
                      setSelectedAsset(market.asset);
                      setShowBorrowDialog(true);
                    }}
                  >
                    Borrow
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={showLendDialog} onOpenChange={setShowLendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Lend {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Lend</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Estimated APY: 3.2%
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLendDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleLendOrBorrow("lend")}>
              Confirm Lend
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBorrowDialog} onOpenChange={setShowBorrowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Borrow {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Borrow</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Interest Rate (APR): 5.8%
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBorrowDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleLendOrBorrow("borrow")}>
              Confirm Borrow
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPositionsDialog} onOpenChange={setShowPositionsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>My Positions</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Tabs defaultValue="lending" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="lending">Lending</TabsTrigger>
                <TabsTrigger value="borrowing">Borrowing</TabsTrigger>
              </TabsList>

              <TabsContent value="lending">
                <div className="space-y-4">
                  {[
                    { asset: "ETH", amount: "1.5", value: "$3,000", apy: "3.2%" },
                    { asset: "USDT", amount: "5000", value: "$5,000", apy: "8.5%" },
                  ].map((position, i) => (
                    <div key={i} className="p-4 bg-muted rounded-lg">
                      <div className="flex justify-between items-center">
                        <h3 className="font-medium">{position.asset}</h3>
                        <span className="text-success">{position.apy} APY</span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Amount: {position.amount}</span>
                        <span className="text-muted-foreground">Value: {position.value}</span>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="mt-3 w-full"
                        onClick={() => {
                          setSelectedPosition(position);
                          setShowWithdrawDialog(true);
                          setShowPositionsDialog(false);
                        }}
                      >
                        Withdraw
                      </Button>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="borrowing">
                <div className="space-y-4">
                  {[
                    { asset: "ETH", amount: "0.5", value: "$1,000", apr: "5.8%" },
                    { asset: "USDT", amount: "2000", value: "$2,000", apr: "12.5%" },
                  ].map((position, i) => (
                    <div key={i} className="p-4 bg-muted rounded-lg">
                      <div className="flex justify-between items-center">
                        <h3 className="font-medium">{position.asset}</h3>
                        <span className="text-destructive">{position.apr} APR</span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                        <span className="text-muted-foreground">Amount: {position.amount}</span>
                        <span className="text-muted-foreground">Value: {position.value}</span>
                      </div>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="mt-3 w-full"
                        onClick={() => {
                          setSelectedPosition(position);
                          setShowRepayDialog(true);
                          setShowPositionsDialog(false);
                        }}
                      >
                        Repay
                      </Button>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw {selectedPosition?.asset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Withdraw</label>
                <Input
                  type="number"
                  placeholder={`Max: ${selectedPosition?.amount}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You are about to withdraw from your lending position. This action cannot be undone.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWithdrawDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleWithdrawOrRepay("withdraw")}>
              Confirm Withdraw
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRepayDialog} onOpenChange={setShowRepayDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Repay {selectedPosition?.asset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Repay</label>
                <Input
                  type="number"
                  placeholder={`Max: ${selectedPosition?.amount}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You are about to repay your loan. This will reduce your debt and interest payments.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRepayDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => handleWithdrawOrRepay("repay")}>
              Confirm Repay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
