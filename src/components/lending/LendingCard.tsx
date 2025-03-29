
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { ArrowDownUp, PiggyBank } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { getEstimatedApy, getEstimatedApr } from "@/services/crypto/lendingService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const LendingCard = () => {
  const { toast } = useToast();
  const { 
    assets, 
    lendingPositions, 
    borrowingPositions, 
    createLendingPosition, 
    createBorrowingPosition,
    withdrawLending,
    repayBorrowing
  } = useWallet();
  
  const [amount, setAmount] = useState("");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [collateralAsset, setCollateralAsset] = useState("");
  const [showLendDialog, setShowLendDialog] = useState(false);
  const [showBorrowDialog, setShowBorrowDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [showRepayDialog, setShowRepayDialog] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [selectedPositionId, setSelectedPositionId] = useState<string>("");

  // Available lending markets (static for demo)
  const lendingMarkets = [
    { asset: "ETH", apy: 3.2, tvl: "$12.5M" },
    { asset: "USDT", apy: 8.5, tvl: "$25.1M" },
    { asset: "BTC", apy: 2.8, tvl: "$18.7M" },
  ];

  // Available borrowing markets (static for demo)
  const borrowingMarkets = [
    { asset: "ETH", apr: 5.8, available: "$8.2M" },
    { asset: "USDT", apr: 12.5, available: "$15.3M" },
    { asset: "BTC", apr: 6.2, available: "$10.1M" },
  ];

  const handleLend = () => {
    if (!amount || !selectedAsset) {
      toast({
        title: "Erro",
        description: "Por favor, informe um valor e ativo",
        variant: "destructive",
      });
      return;
    }
    
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, informe um valor positivo",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Get the APY for the selected asset
      const apy = getEstimatedApy(selectedAsset);
      createLendingPosition(selectedAsset, numericAmount, apy);
      
      setAmount("");
      setShowLendDialog(false);
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${numericAmount} ${selectedAsset} com sucesso`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar o empréstimo",
        variant: "destructive",
      });
    }
  };

  const handleBorrow = () => {
    if (!amount || !selectedAsset || !collateralAsset || !collateralAmount) {
      toast({
        title: "Erro",
        description: "Por favor, preencha todos os campos",
        variant: "destructive",
      });
      return;
    }
    
    const numericAmount = parseFloat(amount);
    const numericCollateral = parseFloat(collateralAmount);
    if (isNaN(numericAmount) || numericAmount <= 0 || isNaN(numericCollateral) || numericCollateral <= 0) {
      toast({
        title: "Valores inválidos",
        description: "Por favor, informe valores positivos",
        variant: "destructive",
      });
      return;
    }
    
    try {
      // Get the APR for the selected asset
      const apr = getEstimatedApr(selectedAsset);
      createBorrowingPosition(selectedAsset, numericAmount, apr, collateralAsset, numericCollateral);
      
      setAmount("");
      setCollateralAmount("");
      setShowBorrowDialog(false);
      
      toast({
        title: "Empréstimo obtido",
        description: `Você obteve ${numericAmount} ${selectedAsset} usando ${numericCollateral} ${collateralAsset} como colateral`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao obter o empréstimo",
        variant: "destructive",
      });
    }
  };

  const handleWithdraw = () => {
    if (!amount || !selectedPositionId) {
      toast({
        title: "Erro",
        description: "Por favor, informe um valor para retirar",
        variant: "destructive",
      });
      return;
    }
    
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, informe um valor positivo",
        variant: "destructive",
      });
      return;
    }
    
    try {
      withdrawLending(selectedPositionId, numericAmount);
      
      setAmount("");
      setShowWithdrawDialog(false);
      
      toast({
        title: "Retirada realizada",
        description: `Você retirou ${numericAmount} com sucesso`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar a retirada",
        variant: "destructive",
      });
    }
  };

  const handleRepay = () => {
    if (!amount || !selectedPositionId) {
      toast({
        title: "Erro",
        description: "Por favor, informe um valor para pagar",
        variant: "destructive",
      });
      return;
    }
    
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, informe um valor positivo",
        variant: "destructive",
      });
      return;
    }
    
    try {
      repayBorrowing(selectedPositionId, numericAmount);
      
      setAmount("");
      setShowRepayDialog(false);
      
      toast({
        title: "Pagamento realizado",
        description: `Você pagou ${numericAmount} com sucesso`,
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar o pagamento",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl md:text-2xl font-semibold">Lending & Borrowing</h2>
          <p className="text-sm text-muted-foreground">Empréstimos e rendimentos com seus ativos digitais</p>
        </div>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => setShowPositionsDialog(true)}
        >
          <PiggyBank className="h-4 w-4 mr-2" />
          Minhas Posições
        </Button>
      </div>

      <Tabs defaultValue="lend" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="lend">Emprestar</TabsTrigger>
          <TabsTrigger value="borrow">Tomar Emprestado</TabsTrigger>
        </TabsList>

        <TabsContent value="lend">
          <div className="space-y-4">
            {lendingMarkets.map((market, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{market.asset}</p>
                  <p className="text-sm text-muted-foreground">TVL: {market.tvl}</p>
                </div>
                <div className="text-right">
                  <p className="text-success font-medium">{market.apy}% APY</p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-1"
                    onClick={() => {
                      setSelectedAsset(market.asset);
                      setShowLendDialog(true);
                    }}
                  >
                    Emprestar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="borrow">
          <div className="space-y-4">
            {borrowingMarkets.map((market, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{market.asset}</p>
                  <p className="text-sm text-muted-foreground">Disponível: {market.available}</p>
                </div>
                <div className="text-right">
                  <p className="text-destructive font-medium">{market.apr}% APR</p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-1"
                    onClick={() => {
                      setSelectedAsset(market.asset);
                      setShowBorrowDialog(true);
                    }}
                  >
                    Tomar Empréstimo
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={showLendDialog} onOpenChange={setShowLendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Emprestar {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade para emprestar</label>
                <Input
                  type="number"
                  placeholder="Digite a quantidade"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  APY estimado: {getEstimatedApy(selectedAsset)}%
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLendDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleLend}>
              Confirmar Empréstimo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBorrowDialog} onOpenChange={setShowBorrowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tomar Emprestado {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade a tomar emprestado</label>
                <Input
                  type="number"
                  placeholder="Digite a quantidade"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Ativo para colateral</label>
                <Select value={collateralAsset} onValueChange={setCollateralAsset}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um ativo" />
                  </SelectTrigger>
                  <SelectContent>
                    {assets.map((asset, index) => (
                      <SelectItem key={index} value={asset.symbol}>
                        {asset.symbol} (Disponível: {asset.amount.toFixed(4)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade para colateral</label>
                <Input
                  type="number"
                  placeholder="Digite a quantidade para colateral"
                  value={collateralAmount}
                  onChange={(e) => setCollateralAmount(e.target.value)}
                />
              </div>
              
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Taxa de juros (APR): {getEstimatedApr(selectedAsset)}%
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBorrowDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleBorrow}>
              Confirmar Empréstimo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPositionsDialog} onOpenChange={setShowPositionsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Minhas Posições</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Tabs defaultValue="lending" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="lending">Emprestando</TabsTrigger>
                <TabsTrigger value="borrowing">Tomando Emprestado</TabsTrigger>
              </TabsList>

              <TabsContent value="lending">
                <div className="space-y-4">
                  {lendingPositions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">
                      Você não tem posições de empréstimo ativas.
                    </p>
                  ) : (
                    lendingPositions.map((position) => (
                      <div key={position.id} className="p-4 bg-muted rounded-lg">
                        <div className="flex justify-between items-center">
                          <h3 className="font-medium">{position.asset}</h3>
                          <span className="text-success">{position.apy}% APY</span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <span className="text-muted-foreground">Quantidade: {position.amount.toFixed(4)}</span>
                          <span className="text-muted-foreground">Juros: {position.interest.toFixed(4)}</span>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="mt-3 w-full"
                          onClick={() => {
                            setSelectedPositionId(position.id);
                            setSelectedAsset(position.asset);
                            setShowWithdrawDialog(true);
                            setShowPositionsDialog(false);
                          }}
                        >
                          Retirar
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>

              <TabsContent value="borrowing">
                <div className="space-y-4">
                  {borrowingPositions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">
                      Você não tem empréstimos ativos.
                    </p>
                  ) : (
                    borrowingPositions.map((position) => (
                      <div key={position.id} className="p-4 bg-muted rounded-lg">
                        <div className="flex justify-between items-center">
                          <h3 className="font-medium">{position.asset}</h3>
                          <span className="text-destructive">{position.apr}% APR</span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <span className="text-muted-foreground">Quantidade: {position.amount.toFixed(4)}</span>
                          <span className="text-muted-foreground">Juros: {position.interest.toFixed(4)}</span>
                        </div>
                        <div className="mt-2 text-sm bg-background/50 p-2 rounded">
                          <p className="text-muted-foreground">
                            Colateral: {position.collateral.amount.toFixed(4)} {position.collateral.asset}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="mt-3 w-full"
                          onClick={() => {
                            setSelectedPositionId(position.id);
                            setSelectedAsset(position.asset);
                            setShowRepayDialog(true);
                            setShowPositionsDialog(false);
                          }}
                        >
                          Pagar
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retirar {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade para retirar</label>
                <Input
                  type="number"
                  placeholder="Digite a quantidade"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Você está prestes a retirar sua posição de empréstimo. Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowWithdrawDialog(false);
              setShowPositionsDialog(true);
            }}>
              Cancelar
            </Button>
            <Button onClick={handleWithdraw}>
              Confirmar Retirada
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showRepayDialog} onOpenChange={setShowRepayDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pagar {selectedAsset}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade para pagar</label>
                <Input
                  type="number"
                  placeholder="Digite a quantidade"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Você está prestes a pagar seu empréstimo. Isso reduzirá sua dívida e os juros.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowRepayDialog(false);
              setShowPositionsDialog(true);
            }}>
              Cancelar
            </Button>
            <Button onClick={handleRepay}>
              Confirmar Pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
