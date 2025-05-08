
import { useState } from "react";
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
  
  const userLTV = getLoanToValue(borrowingPositions, prices);
  
  const riskLevelMap = (level: 'high' | 'medium' | 'safe'): 'high' | 'medium' | 'low' => {
    if (level === 'safe') return 'low';
    return level;
  };
  const riskLevel = riskLevelMap(getLTVRiskLevel(userLTV));
  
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
    createBorrowingPosition(
      asset, 
      amount, 
      apr, 
      collateralAsset, 
      collateralAmount
    );
    
    setIsBorrowOpen(false);
    
    toast({
      title: "Empréstimo Realizado",
      description: `Você tomou ${amount} ${asset} usando ${collateralAmount} ${collateralAsset} como colateral`
    });
  };
  
  return (
    <>
      <LoanToValueIndicator userLTV={userLTV} riskLevel={riskLevel} />
      
      {borrowingPositions.length === 0 ? (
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
              <PositionsHeader mode="borrowing" count={borrowingPositions.length} />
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
            {borrowingPositions.map(position => (
              <MobileBorrowingPositionCard 
                key={position.id} 
                position={position} 
                onRepay={handleRepay} 
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
