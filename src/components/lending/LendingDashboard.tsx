
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getLoanToValue } from "@/services/crypto/ltvService";
import { getLTVRiskLevel } from "@/services/crypto/riskMitigationService";
import { RiskMitigationRules } from "./RiskMitigationRules";
import { useToast } from "@/hooks/use-toast";
import { MobileLendingPositionCard, MobileBorrowingPositionCard } from "./MobileLendingPositionCard";
import { LoanToValueIndicator } from "./LoanToValueIndicator";
import { EmptyStateCard } from "./EmptyStateCard";
import { PositionsHeader } from "./PositionsHeader";
import { LendingForm } from "./forms/LendingForm";
import { BorrowingForm } from "./forms/BorrowingForm";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export function LendingDashboard() {
  const { lendingPositions, borrowingPositions, assets, withdrawLending, repayBorrowing, createLendingPosition, createBorrowingPosition } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  
  const [isLendOpen, setIsLendOpen] = useState(false);
  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [activeTab, setActiveTab] = useState("lending");
  
  const userLTV = getLoanToValue(borrowingPositions, prices);
  
  const riskLevelMap = (level: 'high' | 'medium' | 'safe'): 'high' | 'medium' | 'low' => {
    if (level === 'safe') return 'low';
    return level;
  };
  const riskLevel = riskLevelMap(getLTVRiskLevel(userLTV));
  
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
  
  const handleCreateLending = (asset: string) => {
    setSelectedAsset(asset);
    setIsLendOpen(true);
  };

  const handleSubmitLendingPosition = (asset: string, amount: number, apy: number) => {
    createLendingPosition(asset, amount, apy);
    setIsLendOpen(false);
    
    toast({
      title: "Posição Criada",
      description: `Você emprestou ${amount} ${asset} ao pool`
    });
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
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">Mercado de Empréstimos</h2>
        <RiskMitigationRules />
      </div>
      
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="lending">Fornecendo</TabsTrigger>
          <TabsTrigger value="borrowing">Tomando</TabsTrigger>
        </TabsList>
        
        <TabsContent value="lending" className="pt-3">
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
        </TabsContent>
        
        <TabsContent value="borrowing" className="pt-3">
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
