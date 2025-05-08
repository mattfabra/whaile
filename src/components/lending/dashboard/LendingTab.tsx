
import { useState } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";
import { MobileLendingPositionCard } from "../MobileLendingPositionCard";
import { EmptyStateCard } from "../EmptyStateCard";
import { PositionsHeader } from "../PositionsHeader";
import { LendingForm } from "../forms/LendingForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export function LendingTab() {
  const { lendingPositions, assets, withdrawLending, createLendingPosition } = useWallet();
  const { toast } = useToast();
  
  const [isLendOpen, setIsLendOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  
  const handleWithdraw = (id: string) => {
    const position = lendingPositions.find(pos => pos.id === id);
    if (position) {
      withdrawLending(id, position.amount);
      toast({
        title: "Resgate Realizado",
        description: `Você resgatou ${position.amount} ${position.asset}`,
      });
    }
  };

  const handleSubmitLendingPosition = (asset: string, amount: number, apy: number) => {
    createLendingPosition(asset, amount, apy);
    setIsLendOpen(false);
    
    toast({
      title: "Posição Criada",
      description: `Você emprestou ${amount} ${asset} ao pool`
    });
  };
  
  return (
    <>
      {lendingPositions.length === 0 ? (
        <Drawer open={isLendOpen} onOpenChange={setIsLendOpen}>
          <Button 
            onClick={() => setIsLendOpen(true)} 
            className="w-full mb-4"
            variant="outline"
          >
            <Plus className="h-4 w-4 mr-2" />
            Emprestar Tokens
          </Button>
          <EmptyStateCard mode="lending" />
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Emprestar Tokens</DrawerTitle>
            </DrawerHeader>
            <LendingForm
              assets={assets}
              selectedAsset={selectedAsset}
              setSelectedAsset={setSelectedAsset}
              onClose={() => setIsLendOpen(false)}
              onSubmit={handleSubmitLendingPosition}
            />
          </DrawerContent>
        </Drawer>
      ) : (
        <div className="space-y-3">
          <Drawer open={isLendOpen} onOpenChange={setIsLendOpen}>
            <div className="flex items-center justify-between">
              <PositionsHeader mode="lending" count={lendingPositions.length} />
              <Button 
                onClick={() => setIsLendOpen(true)} 
                size="sm"
                variant="outline"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Empréstimo
              </Button>
            </div>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Emprestar Tokens</DrawerTitle>
              </DrawerHeader>
              <LendingForm
                assets={assets}
                selectedAsset={selectedAsset}
                setSelectedAsset={setSelectedAsset}
                onClose={() => setIsLendOpen(false)}
                onSubmit={handleSubmitLendingPosition}
              />
            </DrawerContent>
          </Drawer>
          
          <div className="space-y-2">
            {lendingPositions.map(position => (
              <MobileLendingPositionCard 
                key={position.id} 
                position={position} 
                onWithdraw={handleWithdraw} 
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
