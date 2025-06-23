
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { useStaking } from "@/contexts/StakingContext";
import { useEffect, useState } from "react";
import { StakingPosition } from "@/types/wallet";
import { Coins, ArrowDownUp, TrendingUp } from "lucide-react";

interface WithdrawStakingDialogProps {
  position: StakingPosition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWithdraw: (amount: number) => void;
}

export function WithdrawStakingDialog({
  position,
  open,
  onOpenChange,
  onWithdraw,
}: WithdrawStakingDialogProps) {
  const { toast } = useToast();
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const { isLoading, withdraw } = useStaking();

  // Set up default values when position changes
  useEffect(() => {
    if (position) {
      const maxAmount = position.amount || 0;
      setWithdrawAmount(maxAmount.toString());
    }
  }, [position]);

  const handleWithdraw = async () => {
    try {
      if (withdrawAmount && parseFloat(withdrawAmount) > 0 && position) {
        console.log("Attempting to withdraw:", position.id, parseFloat(withdrawAmount));
        await withdraw(position.id, parseFloat(withdrawAmount));
        if (onWithdraw) {
          onWithdraw(parseFloat(withdrawAmount));
        }
        toast({
          title: "Retirada efetuada com sucesso!",
          description: `${formatStakingNumber(parseFloat(withdrawAmount) + position.rewards)} ${position.asset} foram devolvidos para sua carteira.`,
        });
        onOpenChange(false);
      } else {
        toast({
          variant: "destructive",
          title: "Valor inválido",
          description: "Por favor, insira um valor válido para retirada.",
        });
      }
    } catch (error) {
      console.error("Error in handleWithdraw:", error);
      toast({
        variant: "destructive",
        title: "Erro ao retirar",
        description: "Houve um problema ao processar sua retirada.",
      });
    }
  };

  if (!position) return null;

  const totalToReceive = Number(withdrawAmount) + position.rewards;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center pb-2">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Coins className="w-6 h-6 text-primary" />
          </div>
          <DialogTitle className="text-xl">Retirar Staking</DialogTitle>
          <p className="text-muted-foreground text-sm">
            Confirme os detalhes da sua retirada
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Amount Input */}
          <div className="space-y-2">
            <Label htmlFor="amount" className="text-sm font-medium">
              Quantidade a retirar
            </Label>
            <div className="relative">
              <Input
                type="number"
                id="amount"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="pr-16"
                placeholder="0.00"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                {position.asset}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Disponível: {formatStakingNumber(position.amount)} {position.asset}
            </p>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="bg-muted/50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <ArrowDownUp className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Valor</span>
                </div>
                <p className="font-semibold">
                  {formatStakingNumber(Number(withdrawAmount) || 0)} {position.asset}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-green-50 dark:bg-green-950">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span className="text-xs text-muted-foreground">Ganhos</span>
                </div>
                <p className="font-semibold text-green-600">
                  +{formatStakingNumber(position.rewards)} {position.asset}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Total to Receive */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">
                  Total a receber
                </p>
                <p className="text-2xl font-bold text-primary">
                  {formatStakingNumber(totalToReceive)} {position.asset}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleWithdraw} 
              disabled={isLoading || !withdrawAmount || Number(withdrawAmount) <= 0}
              className="flex-1"
            >
              {isLoading ? "Processando..." : "Confirmar Retirada"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
