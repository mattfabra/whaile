
import { useState, useEffect } from "react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getLoanToValue } from "@/services/crypto/ltvService";
import { getLTVRiskLevel } from "@/services/crypto/riskMitigationService";
import { useToast } from "@/hooks/use-toast";
import { MobileBorrowingPositionCard } from "../MobileLendingPositionCard";
import { LoanToValueIndicator } from "../LoanToValueIndicator";
import { EmptyStateCard } from "../EmptyStateCard";
import { PositionsHeader } from "../PositionsHeader";
import { BorrowingForm } from "../forms/BorrowingForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export function BorrowingTab() {
  const { borrowingPositions, assets, repayBorrowing, createBorrowingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  
  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [newPositionId, setNewPositionId] = useState<string | null>(null);
  
  // Order positions with most recent first
  const orderedPositions = [...borrowingPositions].sort((a, b) => 
    new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );
  
  const userLTV = getLoanToValue(orderedPositions, prices);
  
  const riskLevelMap = (level: 'high' | 'medium' | 'safe'): 'high' | 'medium' | 'low' => {
    if (level === 'safe') return 'low';
    return level;
  };
  const riskLevel = riskLevelMap(getLTVRiskLevel(userLTV));
  
  // Effect to highlight new position
  useEffect(() => {
    if (newPositionId) {
      setTimeout(() => setNewPositionId(null), 3000);
    }
  }, [newPositionId]);
  
  const handleRepay = (id: string) => {
    const position = borrowingPositions.find(pos => pos.id === id);
    if (position) {
      repayBorrowing(id, position.amount);
      toast({
        title: "Empréstimo Pago",
        description: `Você pagou ${position.amount} ${position.asset}`,
      });
    }
  };

  const handleSubmitBorrowingPosition = (
    asset: string, 
    amount: number, 
    apr: number, 
    collateralAsset: string, 
    collateralAmount: number
  ) => {
    const id = Date.now().toString();
    createBorrowingPosition(
      asset, 
      amount, 
      apr, 
      collateralAsset, 
      collateralAmount
    );
    
    setIsBorrowOpen(false);
    setNewPositionId(id);
    
    // Force portfolio refresh
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(refreshEvent);
    
    toast({
      title: "Empréstimo Realizado",
      description: `Você tomou ${amount} ${asset} usando ${collateralAmount} ${collateralAsset} como colateral`
    });
  };
  
  return (
    <>
      <LoanToValueIndicator userLTV={userLTV} riskLevel={riskLevel} />
      
      {orderedPositions.length === 0 ? (
        <Drawer open={isBorrowOpen} onOpenChange={setIsBorrowOpen}>
          <Button 
            onClick={() => setIsBorrowOpen(true)} 
            className="w-full mb-4"
            variant="outline"
          >
            <Plus className="h-4 w-4 mr-2" />
            Tomar Empréstimo
          </Button>
          <EmptyStateCard mode="borrowing" />
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Tomar Empréstimo</DrawerTitle>
            </DrawerHeader>
            <BorrowingForm
              assets={assets}
              selectedAsset={selectedAsset}
              setSelectedAsset={setSelectedAsset}
              onClose={() => setIsBorrowOpen(false)}
              onSubmit={handleSubmitBorrowingPosition}
            />
          </DrawerContent>
        </Drawer>
      ) : (
        <div className="space-y-3">
          <Drawer open={isBorrowOpen} onOpenChange={setIsBorrowOpen}>
            <div className="flex items-center justify-between">
              <PositionsHeader mode="borrowing" count={orderedPositions.length} />
              <Button 
                onClick={() => setIsBorrowOpen(true)} 
                size="sm"
                variant="outline"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Empréstimo
              </Button>
            </div>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Tomar Empréstimo</DrawerTitle>
              </DrawerHeader>
              <BorrowingForm
                assets={assets}
                selectedAsset={selectedAsset}
                setSelectedAsset={setSelectedAsset}
                onClose={() => setIsBorrowOpen(false)}
                onSubmit={handleSubmitBorrowingPosition}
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
                <MobileBorrowingPositionCard 
                  position={position} 
                  onRepay={handleRepay} 
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
