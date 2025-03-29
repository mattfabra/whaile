import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Drawer, DrawerTrigger, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from "@/components/ui/drawer";
import { useWallet } from "@/contexts/WalletContext";
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { Card, CardContent } from "@/components/ui/card";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getLoanToValue } from "@/services/crypto/ltvService";
import { getLTVRiskLevel } from "@/services/crypto/riskMitigationService";
import { Info, ArrowUpCircle, ArrowDownCircle, AlertTriangle, Plus, ShieldAlert } from "lucide-react";
import { MobileLendingPositionCard, MobileBorrowingPositionCard } from "./MobileLendingPositionCard";
import { RiskMitigationRules } from "./RiskMitigationRules";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";

export function LendingDashboard() {
  const { lendingPositions, borrowingPositions, assets, setAssets, withdrawLending, repayBorrowing, createLendingPosition, createBorrowingPosition, setBorrowingPositions } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  const [isLendOpen, setIsLendOpen] = useState(false);
  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [amount, setAmount] = useState("");
  const [collateralAsset, setCollateralAsset] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [activeTab, setActiveTab] = useState("lending");
  
  const userLTV = getLoanToValue(borrowingPositions, prices);
  const riskLevel = getLTVRiskLevel(userLTV);
  const riskColor = riskLevel === 'high' ? "text-red-500" : riskLevel === 'medium' ? "text-orange-500" : "text-green-500";
  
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
  
  const submitLendingPosition = () => {
    if (!selectedAsset || !amount || isNaN(parseFloat(amount))) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos corretamente",
        variant: "destructive"
      });
      return;
    }
    
    createLendingPosition(selectedAsset, parseFloat(amount), 5.5);
    setIsLendOpen(false);
    setAmount("");
    
    toast({
      title: "Posição Criada",
      description: `Você emprestou ${amount} ${selectedAsset} ao pool`
    });
  };
  
  const submitBorrowingPosition = () => {
    if (!selectedAsset || !amount || !collateralAsset || !collateralAmount || 
        isNaN(parseFloat(amount)) || isNaN(parseFloat(collateralAmount))) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos corretamente",
        variant: "destructive"
      });
      return;
    }
    
    createBorrowingPosition(
      selectedAsset, 
      parseFloat(amount), 
      3.5, 
      collateralAsset, 
      parseFloat(collateralAmount)
    );
    
    setIsBorrowOpen(false);
    setAmount("");
    setCollateralAsset("");
    setCollateralAmount("");
    
    toast({
      title: "Empréstimo Realizado",
      description: `Você tomou ${amount} ${selectedAsset} usando ${collateralAmount} ${collateralAsset} como colateral`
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
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-3">Você ainda não tem posições de empréstimo</p>
              <Drawer open={isLendOpen} onOpenChange={setIsLendOpen}>
                <DrawerTrigger asChild>
                  <Button className="mobile-button bg-primary">
                    <Plus className="h-4 w-4 mr-1" /> Emprestar Tokens
                  </Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Emprestar Tokens</DrawerTitle>
                  </DrawerHeader>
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
                    <Button onClick={submitLendingPosition} className="w-full">Confirmar</Button>
                    <Button variant="outline" onClick={() => setIsLendOpen(false)}>Cancelar</Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-medium">Suas posições ({lendingPositions.length})</h3>
                <Drawer open={isLendOpen} onOpenChange={setIsLendOpen}>
                  <DrawerTrigger asChild>
                    <Button size="sm" variant="outline">
                      <Plus className="h-4 w-4 mr-1" /> Nova
                    </Button>
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>Emprestar Tokens</DrawerTitle>
                    </DrawerHeader>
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
                      <Button onClick={submitLendingPosition} className="w-full">Confirmar</Button>
                      <Button variant="outline" onClick={() => setIsLendOpen(false)}>Cancelar</Button>
                    </DrawerFooter>
                  </DrawerContent>
                </Drawer>
              </div>
              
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
          {userLTV > 0 && (
            <div className="bg-muted/20 p-3 rounded-lg mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className={`h-4 w-4 ${riskColor}`} />
                <div>
                  <p className="text-xs font-medium">Loan-to-Value (LTV)</p>
                  <p className="text-xs text-muted-foreground">
                    Risco {riskLevel === 'high' ? 'alto' : riskLevel === 'medium' ? 'médio' : 'baixo'}
                  </p>
                </div>
              </div>
              <div className={`text-lg font-bold ${riskColor}`}>
                {userLTV.toFixed(2)}%
              </div>
            </div>
          )}
          
          {borrowingPositions.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground mb-3">Você ainda não tem empréstimos ativos</p>
              <Drawer open={isBorrowOpen} onOpenChange={setIsBorrowOpen}>
                <DrawerTrigger asChild>
                  <Button className="mobile-button bg-primary">
                    <Plus className="h-4 w-4 mr-1" /> Tomar Empréstimo
                  </Button>
                </DrawerTrigger>
                <DrawerContent>
                  <DrawerHeader>
                    <DrawerTitle>Tomar Empréstimo</DrawerTitle>
                  </DrawerHeader>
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
                    <Button onClick={submitBorrowingPosition} className="w-full">Confirmar</Button>
                    <Button variant="outline" onClick={() => setIsBorrowOpen(false)}>Cancelar</Button>
                  </DrawerFooter>
                </DrawerContent>
              </Drawer>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-medium">Empréstimos ativos ({borrowingPositions.length})</h3>
                <Drawer open={isBorrowOpen} onOpenChange={setIsBorrowOpen}>
                  <DrawerTrigger asChild>
                    <Button size="sm" variant="outline">
                      <Plus className="h-4 w-4 mr-1" /> Novo
                    </Button>
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>Tomar Empréstimo</DrawerTitle>
                    </DrawerHeader>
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
                      <Button onClick={submitBorrowingPosition} className="w-full">Confirmar</Button>
                      <Button variant="outline" onClick={() => setIsBorrowOpen(false)}>Cancelar</Button>
                    </DrawerFooter>
                  </DrawerContent>
                </Drawer>
              </div>
              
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
