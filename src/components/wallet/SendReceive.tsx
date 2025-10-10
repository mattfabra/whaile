import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { TransactionService } from "@/services/wallet/transactionService";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export function SendReceive() {
  const { address, signer } = useLocalWallet();
  const { currentNetwork, currentNetworkKey } = useNetwork();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [gasEstimate, setGasEstimate] = useState<string>("");

  const handleEstimateGas = async () => {
    if (!address || !recipient || !amount) return;

    try {
      const estimate = await TransactionService.estimateGas(
        address,
        {
          to: recipient,
          value: amount,
        },
        currentNetworkKey
      );
      setGasEstimate(estimate);
    } catch (error: any) {
      toast({
        title: "Gas estimation failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSend = async () => {
    if (!signer || !recipient || !amount) {
      toast({
        title: "Missing information",
        description: "Please fill all fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const gasFees = await TransactionService.getGasFees(currentNetworkKey);
      
      const tx = await TransactionService.sendTransaction(
        signer,
        {
          to: recipient,
          value: amount,
          gasLimit: gasEstimate || gasFees.gasLimit,
          maxFeePerGas: gasFees.maxFeePerGas,
          maxPriorityFeePerGas: gasFees.maxPriorityFeePerGas,
        },
        currentNetworkKey
      );

      toast({
        title: "Transaction sent!",
        description: `Hash: ${tx.hash}`,
      });

      // Wait for confirmation
      await TransactionService.waitForTransaction(tx.hash, 1, currentNetworkKey);

      toast({
        title: "Transaction confirmed!",
        description: `${amount} ${currentNetwork.nativeCurrency.symbol} sent to ${recipient}`,
      });

      setRecipient("");
      setAmount("");
      setGasEstimate("");
    } catch (error: any) {
      toast({
        title: "Transaction failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send {currentNetwork.nativeCurrency.symbol}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="recipient">Recipient Address</Label>
          <Input
            id="recipient"
            placeholder="0x..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="amount">Amount ({currentNetwork.nativeCurrency.symbol})</Label>
          <Input
            id="amount"
            type="number"
            step="0.0001"
            placeholder="0.0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onBlur={handleEstimateGas}
          />
          {gasEstimate && (
            <p className="text-sm text-muted-foreground">
              Estimated gas: {gasEstimate} units
            </p>
          )}
        </div>

        <Button
          onClick={handleSend}
          disabled={loading || !recipient || !amount}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            "Send"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
