
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { useStaking } from "@/contexts/StakingContext";
import { useEffect, useState } from "react";
import { StakingPosition } from "@/types/wallet";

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
  const [stakingData, setStakingData] = useState({
    maxWithdrawAmount: 0
  });

  // Set up default values when position changes
  useEffect(() => {
    if (position) {
      const maxAmount = position.amount || 0;
      setStakingData({ maxWithdrawAmount: maxAmount });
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
          title: "Erro",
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

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Retirar seus tokens</AlertDialogTitle>
          <AlertDialogDescription>
            Você receberá o valor investido + as recompensas acumuladas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="amount" className="text-right">
              Montante
            </Label>
            <Input
              type="number"
              id="amount"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="col-span-3"
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="available" className="text-right">
              Disponível
            </Label>
            <div className="col-span-3 text-muted-foreground">
              {formatStakingNumber(stakingData.maxWithdrawAmount)} {position.asset}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="earned" className="text-right">
              Recompensas
            </Label>
            <div className="col-span-3 text-muted-foreground">
              {formatStakingNumber(position.rewards)} {position.asset}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="total" className="text-right">
              Total a receber
            </Label>
            <div className="col-span-3 text-green-600 font-medium">
              {formatStakingNumber(Number(withdrawAmount) + position.rewards)} {position.asset}
            </div>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => onOpenChange(false)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleWithdraw} disabled={isLoading}>
            {isLoading ? "Retirando..." : "Confirmar Retirada"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
