
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Asset } from "@/types/wallet";
import { DrawerFooter } from "@/components/ui/drawer";
import { useToast } from "@/hooks/use-toast";

interface LendingFormProps {
  assets: Asset[];
  selectedAsset: string;
  setSelectedAsset: (asset: string) => void;
  onClose: () => void;
  onSubmit: (asset: string, amount: number, apy: number) => void;
}

export function LendingForm({ 
  assets, 
  selectedAsset, 
  setSelectedAsset, 
  onClose, 
  onSubmit 
}: LendingFormProps) {
  const [amount, setAmount] = useState("");
  const { toast } = useToast();

  const handleSubmitLending = () => {
    if (!selectedAsset || !amount || isNaN(parseFloat(amount))) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos corretamente",
        variant: "destructive"
      });
      return;
    }
    
    onSubmit(selectedAsset, parseFloat(amount), 5.5);
    setAmount("");
  };

  return (
    <>
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Selecione o token</label>
          <select 
            className="w-full p-2 rounded-md border bg-muted"
            value={selectedAsset}
            onChange={(e) => setSelectedAsset(e.target.value)}
          >
            <option value="">Selecione...</option>
            {assets.map(asset => (
              <option key={asset.symbol} value={asset.symbol}>
                {asset.symbol} - Disponível: {asset.amount.toFixed(4)}
              </option>
            ))}
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Quantidade</label>
          <input
            type="number"
            className="w-full p-2 rounded-md border bg-muted"
            placeholder="0.0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        
        <div className="bg-muted/30 p-3 rounded-lg">
          <div className="flex justify-between mb-2">
            <span className="text-sm">APY Esperado</span>
            <span className="text-sm font-medium text-green-500">5.5%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Empreste seus tokens e ganhe juros ao fornecer liquidez ao protocolo.
          </p>
        </div>
      </div>
      <DrawerFooter>
        <Button onClick={handleSubmitLending} className="w-full">Confirmar</Button>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
      </DrawerFooter>
    </>
  );
}
