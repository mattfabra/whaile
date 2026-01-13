import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useUnifiedBalance } from "@/hooks/useUnifiedBalance";
import { useNetwork } from "@/contexts/NetworkContext";
import { ethers } from "ethers";
import { toast } from "@/hooks/use-toast";
import { Loader2, Link, Wallet, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function SendReceive() {
  const { address, signer, walletType, isConnected } = useUnifiedWallet();
  const { nativeBalance, nativeSymbol } = useUnifiedBalance();
  const { currentNetwork } = useNetwork();
  
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [gasEstimate, setGasEstimate] = useState<string>("");

  const handleEstimateGas = async () => {
    if (!signer || !recipient || !amount) return;

    try {
      const tx = {
        to: recipient,
        value: ethers.parseEther(amount),
      };
      const estimate = await signer.estimateGas(tx);
      setGasEstimate(estimate.toString());
    } catch (error: any) {
      console.warn("Gas estimation failed:", error.message);
    }
  };

  const handleSend = async () => {
    if (!signer) {
      toast({
        title: "Wallet não conectada",
        description: "Conecte sua carteira para enviar transações",
        variant: "destructive",
      });
      return;
    }

    if (!recipient || !amount) {
      toast({
        title: "Informações faltando",
        description: "Preencha todos os campos",
        variant: "destructive",
      });
      return;
    }

    // Validate address
    if (!ethers.isAddress(recipient)) {
      toast({
        title: "Endereço inválido",
        description: "Por favor, insira um endereço válido",
        variant: "destructive",
      });
      return;
    }

    // Check balance
    const amountNum = parseFloat(amount);
    const balanceNum = parseFloat(nativeBalance);
    if (amountNum > balanceNum) {
      toast({
        title: "Saldo insuficiente",
        description: `Você tem apenas ${balanceNum.toFixed(4)} ${nativeSymbol}`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Build transaction - the DEX only builds, never executes
      const tx = {
        to: recipient,
        value: ethers.parseEther(amount),
      };

      // Request signature via connected wallet (MetaMask popup for external)
      toast({
        title: walletType === 'external' ? "Confirme na sua carteira" : "Assinando transação...",
        description: "A transação será enviada após confirmação",
      });

      const txResponse = await signer.sendTransaction(tx);

      toast({
        title: "Transação enviada!",
        description: `Hash: ${txResponse.hash.slice(0, 10)}...`,
      });

      // Wait for confirmation
      await txResponse.wait(1);

      toast({
        title: "Transação confirmada!",
        description: `${amount} ${nativeSymbol} enviado para ${recipient.slice(0, 6)}...${recipient.slice(-4)}`,
      });

      // Dispatch event for balance refresh
      window.dispatchEvent(new CustomEvent('transaction-complete'));

      setRecipient("");
      setAmount("");
      setGasEstimate("");
    } catch (error: any) {
      console.error("Transaction error:", error);
      
      // Handle user rejection
      if (error.code === 'ACTION_REJECTED' || error.code === 4001) {
        toast({
          title: "Transação cancelada",
          description: "Você rejeitou a transação",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Falha na transação",
          description: error.reason || error.message || "Erro desconhecido",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Send {nativeSymbol}</CardTitle>
        <Badge variant={walletType === 'external' ? 'default' : 'secondary'} className="gap-1">
          {getWalletIcon()}
          {getWalletLabel()}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {walletType === 'external' && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Transações serão assinadas pela sua carteira externa (MetaMask). 
              A DEX apenas monta a transação.
            </AlertDescription>
          </Alert>
        )}

        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-sm text-muted-foreground">Saldo disponível</p>
          <p className="text-lg font-semibold">{parseFloat(nativeBalance).toFixed(4)} {nativeSymbol}</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="recipient">Endereço do Destinatário</Label>
          <Input
            id="recipient"
            placeholder="0x..."
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="amount">Quantidade ({nativeSymbol})</Label>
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
              Gas estimado: {gasEstimate} units
            </p>
          )}
        </div>

        <Button
          onClick={handleSend}
          disabled={loading || !recipient || !amount || !isConnected}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {walletType === 'external' ? 'Aguardando assinatura...' : 'Enviando...'}
            </>
          ) : (
            "Enviar"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
