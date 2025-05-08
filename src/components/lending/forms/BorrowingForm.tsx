
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Asset } from "@/types/wallet";
import { DrawerFooter } from "@/components/ui/drawer";
import { useToast } from "@/hooks/use-toast";

interface BorrowingFormProps {
  assets: Asset[];
  selectedAsset: string;
  setSelectedAsset: (asset: string) => void;
  onClose: () => void;
  onSubmit: (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => void;
}

export function BorrowingForm({ 
  assets, 
  selectedAsset, 
  setSelectedAsset, 
  onClose, 
  onSubmit 
}: BorrowingFormProps) {
  const [amount, setAmount] = useState("");
  const [collateralAsset, setCollateralAsset] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const { toast } = useToast();

  const handleSubmitBorrowing = () => {
    if (!selectedAsset || !amount || !collateralAsset || !collateralAmount || 
        isNaN(parseFloat(amount)) || isNaN(parseFloat(collateralAmount))) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos corretamente",
        variant: "destructive"
      });
      return;
    }
    
    onSubmit(
      selectedAsset, 
      parseFloat(amount), 
      3.5, 
      collateralAsset, 
      parseFloat(collateralAmount)
    );
    
    setAmount("");
    setCollateralAsset("");
    setCollateralAmount("");
  };

  return (
    <>
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Token para tomar emprestado</label>
          <select 
            className="w-full p-2 rounded-md border bg-muted"
            value={selectedAsset}
            onChange={(e) => setSelectedAsset(e.target.value)}
          >
            <option value="">Selecione...</option>
            <option value="USDC">USDC</option>
            <option value="USDT">USDT</option>
            <option value="DAI">DAI</option>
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
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Token para colateral</label>
          <select 
            className="w-full p-2 rounded-md border bg-muted"
            value={collateralAsset}
            onChange={(e) => setCollateralAsset(e.target.value)}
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
          <label className="text-sm font-medium">Quantidade de colateral</label>
          <input
            type="number"
            className="w-full p-2 rounded-md border bg-muted"
            placeholder="0.0"
            value={collateralAmount}
            onChange={(e) => setCollateralAmount(e.target.value)}
          />
        </div>
        
        <div className="bg-muted/30 p-3 rounded-lg">
          <div className="flex justify-between mb-2">
            <span className="text-sm">Taxa de juros (APR)</span>
            <span className="text-sm font-medium text-orange-500">3.5%</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Tome empréstimos depositando colateral para garantir seus empréstimos.
          </p>
        </div>
      </div>
      <DrawerFooter>
        <Button onClick={handleSubmitBorrowing} className="w-full">Confirmar</Button>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
      </DrawerFooter>
    </>
  );
}
