
import { useState, useEffect } from "react";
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
  const [newPositionId, setNewPositionId] = useState<string | null>(null);
  
  // Order positions with most recent first
  const orderedPositions = [...lendingPositions].sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
  
  // Effect to highlight new position
  useEffect(() => {
    if (newPositionId) {
      setTimeout(() => setNewPositionId(null), 3000);
    }
  }, [newPositionId]);
  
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
    const id = Date.now().toString();
    createLendingPosition(asset, amount, apy);
    setIsLendOpen(false);
    setNewPositionId(id);
    
    // Force portfolio refresh
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(refreshEvent);
    
    toast({
      title: "Posição Criada",
      description: `Você emprestou ${amount} ${asset} ao pool`
    });
  };
  
  return (
    <>
      {orderedPositions.length === 0 ? (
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
              <PositionsHeader mode="lending" count={orderedPositions.length} />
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
            {orderedPositions.map(position => (
              <div 
                id={`position-${position.id}`}
                key={position.id}
                className={`transition-all duration-300 rounded-lg ${newPositionId === position.id ? 'bg-muted/50 shadow-md' : ''}`}
              >
                <MobileLendingPositionCard 
                  key={position.id} 
                  position={position} 
                  onWithdraw={handleWithdraw} 
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
