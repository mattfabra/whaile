import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { useStaking } from "@/contexts/StakingContext";
import { useEffect, useState } from "react";

interface WithdrawStakingDialogProps {
  position: any;
  stakingData: any;
  onWithdraw: (amount: number) => void;
}

export function WithdrawStakingDialog({
  position,
  stakingData,
  onWithdraw,
}: WithdrawStakingDialogProps) {
  const { toast } = useToast();
  const [withdrawAmount, setWithdrawAmount] = useState<string>("");
  const { isLoading, withdraw } = useStaking();

  useEffect(() => {
    setWithdrawAmount(stakingData.maxWithdrawAmount.toString());
  }, [stakingData.maxWithdrawAmount]);

  const handleWithdraw = async () => {
    try {
      if (withdrawAmount && parseFloat(withdrawAmount) > 0) {
        await withdraw(parseFloat(withdrawAmount));
        toast({
          title: "Retirada efetuada com sucesso!",
          description: "Seus tokens foram retirados da staking.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Erro",
          description: "Por favor, insira um valor válido para retirada.",
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao retirar",
        description: "Houve um problema ao processar sua retirada.",
      });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm">
          Retirar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Retirar seus tokens</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja retirar seus tokens?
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
              {formatStakingNumber(stakingData.maxWithdrawAmount)} {position.symbol}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="earned" className="text-right">
              Recompensas
            </Label>
            <div className="col-span-3 text-muted-foreground">
              {formatStakingNumber(position.earned)} {position.symbol}
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="total" className="text-right">
              Total
            </Label>
            <div className="col-span-3 text-muted-foreground">
              {formatStakingNumber(Number(withdrawAmount) + position.earned)} {position.symbol}
            </div>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleWithdraw} disabled={isLoading}>
            {isLoading ? "Retirando..." : "Confirmar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
