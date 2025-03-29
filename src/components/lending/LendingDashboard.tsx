
import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Coins, TrendingUp, ArrowDown, ArrowUp, AlertTriangle, 
  Shield, DollarSign, Wallet, Lock, BarChart
} from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { 
  getAvailableLendingMarkets,
  getAvailableBorrowingMarkets,
  getHealthFactors,
  getLendingBorrowingSummary
} from "@/services/crypto/lendingService";
import { 
  calculateMaxBorrowAmount,
  getAssetRiskFactor 
} from "@/services/crypto/ltvService";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { useLiquidationMonitor } from "@/contexts/wallet/useLiquidationMonitor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function LendingDashboard() {
  const { 
    assets, setAssets, 
    lendingPositions, borrowingPositions, 
    createLendingPosition, withdrawLending,
    createBorrowingPosition, repayBorrowing,
    setBorrowingPositions
  } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  
  // Estados para diálogos
  const [lendDialogOpen, setLendDialogOpen] = useState(false);
  const [borrowDialogOpen, setBorrowDialogOpen] = useState(false);
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [repayDialogOpen, setRepayDialogOpen] = useState(false);
  
  // Estados para formulários
  const [selectedLendAsset, setSelectedLendAsset] = useState("USDT");
  const [lendAmount, setLendAmount] = useState("");
  const [selectedBorrowAsset, setSelectedBorrowAsset] = useState("USDT");
  const [borrowAmount, setBorrowAmount] = useState("");
  const [selectedCollateralAsset, setSelectedCollateralAsset] = useState("ETH");
  const [collateralAmount, setCollateralAmount] = useState("");
  const [selectedWithdrawPosition, setSelectedWithdrawPosition] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [selectedRepayPosition, setSelectedRepayPosition] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState("");
  
  // Calcular mercados disponíveis
  const lendingMarkets = getAvailableLendingMarkets(lendingPositions, borrowingPositions);
  const borrowingMarkets = getAvailableBorrowingMarkets(lendingPositions, borrowingPositions);
  const healthFactors = getHealthFactors(borrowingPositions, prices);
  const summary = getLendingBorrowingSummary(lendingPositions, borrowingPositions, prices);
  
  // Sistema de monitoramento de liquidação
  const { liquidationWarnings } = useLiquidationMonitor(
    borrowingPositions, 
    prices, 
    setAssets, 
    setBorrowingPositions
  );
  
  // Encontrar o APY atual do ativo selecionado
  const selectedLendMarket = lendingMarkets.find(m => m.asset === selectedLendAsset);
  const selectedBorrowMarket = borrowingMarkets.find(m => m.asset === selectedBorrowAsset);
  
  // Calcula o valor máximo que pode ser emprestado com base no colateral selecionado
  const maxBorrowAmount = calculateMaxBorrowAmount(
    selectedCollateralAsset,
    Number(collateralAmount) || 0,
    selectedBorrowAsset,
    prices
  );
  
  // LTV estimado
  const estimatedLtv = collateralAmount && borrowAmount ? 
    (Number(borrowAmount) / maxBorrowAmount) * getAssetRiskFactor(selectedCollateralAsset) * 100 : 0;
  
  // Handles para ações de empréstimo
  const handleLend = () => {
    if (!selectedLendAsset || !lendAmount || isNaN(Number(lendAmount)) || Number(lendAmount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor válido para emprestar.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      createLendingPosition(
        selectedLendAsset, 
        Number(lendAmount), 
        selectedLendMarket?.apy || 5.0
      );
      setLendDialogOpen(false);
      setLendAmount("");
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${lendAmount} ${selectedLendAsset} e começará a ganhar juros.`,
      });
    } catch (error) {
      toast({
        title: "Erro ao emprestar",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar o empréstimo",
        variant: "destructive",
      });
    }
  };
  
  const handleBorrow = () => {
    if (!selectedBorrowAsset || !borrowAmount || !selectedCollateralAsset || !collateralAmount ||
        isNaN(Number(borrowAmount)) || Number(borrowAmount) <= 0 ||
        isNaN(Number(collateralAmount)) || Number(collateralAmount) <= 0) {
      toast({
        title: "Valores inválidos",
        description: "Por favor, insira valores válidos para o empréstimo e colateral.",
        variant: "destructive",
      });
      return;
    }
    
    if (Number(borrowAmount) > maxBorrowAmount) {
      toast({
        title: "Valor de empréstimo muito alto",
        description: `O valor máximo de empréstimo para este colateral é ${maxBorrowAmount.toFixed(6)} ${selectedBorrowAsset}`,
        variant: "destructive",
      });
      return;
    }
    
    try {
      createBorrowingPosition(
        selectedBorrowAsset,
        Number(borrowAmount),
        selectedBorrowMarket?.apr || 8.0,
        selectedCollateralAsset,
        Number(collateralAmount)
      );
      setBorrowDialogOpen(false);
      setBorrowAmount("");
      setCollateralAmount("");
      
      toast({
        title: "Empréstimo obtido",
        description: `Você tomou emprestado ${borrowAmount} ${selectedBorrowAsset} usando ${collateralAmount} ${selectedCollateralAsset} como colateral.`,
      });
    } catch (error) {
      toast({
        title: "Erro ao tomar empréstimo",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao obter o empréstimo",
        variant: "destructive",
      });
    }
  };
  
  const handleWithdraw = () => {
    if (!selectedWithdrawPosition || !withdrawAmount || 
        isNaN(Number(withdrawAmount)) || Number(withdrawAmount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, selecione uma posição e insira um valor válido para retirar.",
        variant: "destructive",
      });
      return;
    }
    
    const position = lendingPositions.find(p => p.id === selectedWithdrawPosition);
    if (!position) {
      toast({
        title: "Posição não encontrada",
        description: "A posição selecionada não foi encontrada.",
        variant: "destructive",
      });
      return;
    }
    
    if (Number(withdrawAmount) > position.amount) {
      toast({
        title: "Saldo insuficiente",
        description: `Você tem apenas ${position.amount} ${position.asset} disponíveis para retirada.`,
        variant: "destructive",
      });
      return;
    }
    
    try {
      withdrawLending(selectedWithdrawPosition, Number(withdrawAmount));
      setWithdrawDialogOpen(false);
      setWithdrawAmount("");
      setSelectedWithdrawPosition(null);
      
      toast({
        title: "Retirada realizada",
        description: `Você retirou ${withdrawAmount} ${position.asset} do seu empréstimo.`,
      });
    } catch (error) {
      toast({
        title: "Erro ao retirar",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar a retirada",
        variant: "destructive",
      });
    }
  };
  
  const handleRepay = () => {
    if (!selectedRepayPosition || !repayAmount || 
        isNaN(Number(repayAmount)) || Number(repayAmount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, selecione uma posição e insira um valor válido para pagar.",
        variant: "destructive",
      });
      return;
    }
    
    const position = borrowingPositions.find(p => p.id === selectedRepayPosition);
    if (!position) {
      toast({
        title: "Posição não encontrada",
        description: "A posição selecionada não foi encontrada.",
        variant: "destructive",
      });
      return;
    }
    
    if (Number(repayAmount) > position.amount) {
      toast({
        title: "Valor excessivo",
        description: `Você deve apenas ${position.amount} ${position.asset} nesta posição.`,
        variant: "destructive",
      });
      return;
    }
    
    try {
      repayBorrowing(selectedRepayPosition, Number(repayAmount));
      setRepayDialogOpen(false);
      setRepayAmount("");
      setSelectedRepayPosition(null);
      
      toast({
        title: "Pagamento realizado",
        description: `Você pagou ${repayAmount} ${position.asset} do seu empréstimo.`,
      });
    } catch (error) {
      toast({
        title: "Erro ao pagar",
        description: error instanceof Error ? error.message : "Ocorreu um erro ao realizar o pagamento",
        variant: "destructive",
      });
    }
  };
  
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Lending & Borrowing</h1>
        <p className="text-muted-foreground">
          Empreste seus ativos para ganhar juros ou tome empréstimos usando colateral
        </p>
      </div>
      
      {/* Dashboard Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Emprestado</CardTitle>
            <Lock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.totalSupplied.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Rendendo aproximadamente {summary.netApy.toFixed(2)}% APY
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tomado Emprestado</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${summary.totalBorrowed.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Taxa de utilização: {summary.totalBorrowed > 0 && summary.totalSupplied > 0 
                ? ((summary.totalBorrowed / summary.totalSupplied) * 100).toFixed(2) 
                : '0'}%
            </p>
          </CardContent>
        </Card>
        
        <Card className={summary.healthWarning ? "border-red-400" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status do Colateral</CardTitle>
            {summary.healthWarning ? (
              <AlertTriangle className="h-4 w-4 text-red-500" />
            ) : (
              <Shield className="h-4 w-4 text-green-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${summary.healthWarning ? "text-red-500" : "text-green-500"}`}>
              {summary.healthWarning ? "Atenção Necessária" : "Saudável"}
            </div>
            <p className="text-xs text-muted-foreground">
              {summary.healthWarning 
                ? "Algumas posições estão próximas do limite de liquidação" 
                : "Todas as posições estão seguras"}
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Avisos de Liquidação */}
      {liquidationWarnings.length > 0 && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Risco de Liquidação</AlertTitle>
          <AlertDescription>
            Você tem {liquidationWarnings.length} posição(ões) em risco de liquidação. 
            Adicione mais colateral ou pague parte do empréstimo para evitar liquidação.
          </AlertDescription>
        </Alert>
      )}
      
      <Tabs defaultValue="markets">
        <TabsList className="grid grid-cols-3 w-full max-w-md mx-auto mb-8">
          <TabsTrigger value="markets">Mercados</TabsTrigger>
          <TabsTrigger value="mySupply">Meus Empréstimos</TabsTrigger>
          <TabsTrigger value="myBorrow">Meus Débitos</TabsTrigger>
        </TabsList>
        
        {/* Tab de Mercados */}
        <TabsContent value="markets">
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Mercados de Empréstimo</CardTitle>
                <CardDescription>Empreste seus ativos e ganhe juros</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-5 text-sm font-medium text-muted-foreground mb-2">
                    <div>Ativo</div>
                    <div>APY</div>
                    <div>Liquidez Total</div>
                    <div>Utilização</div>
                    <div></div>
                  </div>
                  {lendingMarkets.map((market) => (
                    <div key={market.asset} className="grid grid-cols-5 items-center py-2 border-t">
                      <div className="font-medium flex items-center">
                        <Coins className="mr-2 h-4 w-4" />
                        {market.asset}
                      </div>
                      <div className="text-green-500 flex items-center">
                        <TrendingUp className="mr-1 h-4 w-4" />
                        {market.apy.toFixed(2)}%
                      </div>
                      <div>${market.liquidity.toLocaleString()}</div>
                      <div>
                        <div className="flex items-center">
                          <Progress 
                            value={market.utilized} 
                            max={100} 
                            className="h-2 mr-2" 
                          />
                          {market.utilized.toFixed(0)}%
                        </div>
                      </div>
                      <div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            setSelectedLendAsset(market.asset);
                            setLendDialogOpen(true);
                          }}
                        >
                          <ArrowUp className="mr-1 h-4 w-4" />
                          Emprestar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Mercados de Tomada de Empréstimo</CardTitle>
                <CardDescription>Tome empréstimos usando colateral</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-4 text-sm font-medium text-muted-foreground mb-2">
                    <div>Ativo</div>
                    <div>APR</div>
                    <div>Disponível</div>
                    <div></div>
                  </div>
                  {borrowingMarkets.map((market) => (
                    <div key={market.asset} className="grid grid-cols-4 items-center py-2 border-t">
                      <div className="font-medium flex items-center">
                        <Coins className="mr-2 h-4 w-4" />
                        {market.asset}
                      </div>
                      <div className="text-orange-500 flex items-center">
                        <BarChart className="mr-1 h-4 w-4" />
                        {market.apr.toFixed(2)}%
                      </div>
                      <div>${market.available.toLocaleString()}</div>
                      <div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            setSelectedBorrowAsset(market.asset);
                            setBorrowDialogOpen(true);
                          }}
                        >
                          <ArrowDown className="mr-1 h-4 w-4" />
                          Tomar Empréstimo
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        {/* Tab de Meus Empréstimos */}
        <TabsContent value="mySupply">
          <Card>
            <CardHeader>
              <CardTitle>Meus Empréstimos Ativos</CardTitle>
              <CardDescription>Ativos que você está emprestando para ganhar juros</CardDescription>
            </CardHeader>
            <CardContent>
              {lendingPositions.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-5 text-sm font-medium text-muted-foreground mb-2">
                    <div>Ativo</div>
                    <div>Quantidade</div>
                    <div>APY</div>
                    <div>Juros Ganhos</div>
                    <div></div>
                  </div>
                  {lendingPositions.map((position) => {
                    const assetPrice = prices.find(p => p.symbol === position.asset)?.price || 0;
                    const totalValue = (position.amount + position.interest) * assetPrice;
                    
                    return (
                      <div key={position.id} className="grid grid-cols-5 items-center py-2 border-t">
                        <div className="font-medium flex items-center">
                          <Coins className="mr-2 h-4 w-4" />
                          {position.asset}
                        </div>
                        <div>
                          {position.amount.toFixed(6)} 
                          <span className="text-xs text-muted-foreground ml-1">
                            (${(position.amount * assetPrice).toFixed(2)})
                          </span>
                        </div>
                        <div className="text-green-500">{position.apy.toFixed(2)}%</div>
                        <div>
                          {position.interest.toFixed(6)} {position.asset}
                          <span className="text-xs text-muted-foreground ml-1">
                            (${(position.interest * assetPrice).toFixed(2)})
                          </span>
                        </div>
                        <div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              setSelectedWithdrawPosition(position.id);
                              setWithdrawAmount(position.amount.toString());
                              setWithdrawDialogOpen(true);
                            }}
                          >
                            <ArrowDown className="mr-1 h-4 w-4" />
                            Retirar
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Coins className="mx-auto h-12 w-12 mb-3 opacity-20" />
                  <p>Você ainda não tem empréstimos ativos.</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => setLendDialogOpen(true)}
                  >
                    <ArrowUp className="mr-1 h-4 w-4" />
                    Emprestar Ativos
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Tab de Meus Empréstimos Tomados */}
        <TabsContent value="myBorrow">
          <Card>
            <CardHeader>
              <CardTitle>Meus Empréstimos Tomados</CardTitle>
              <CardDescription>Ativos que você tomou emprestado usando colateral</CardDescription>
            </CardHeader>
            <CardContent>
              {borrowingPositions.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-6 text-sm font-medium text-muted-foreground mb-2">
                    <div>Ativo</div>
                    <div>Quantidade</div>
                    <div>APR</div>
                    <div>Colateral</div>
                    <div>Status</div>
                    <div></div>
                  </div>
                  {borrowingPositions.map((position) => {
                    const healthFactor = healthFactors.find(h => h.id === position.id);
                    const assetPrice = prices.find(p => p.symbol === position.asset)?.price || 0;
                    const collateralAssetPrice = prices.find(p => p.symbol === position.collateral.asset)?.price || 0;
                    
                    return (
                      <div key={position.id} className="grid grid-cols-6 items-center py-2 border-t">
                        <div className="font-medium flex items-center">
                          <Coins className="mr-2 h-4 w-4" />
                          {position.asset}
                        </div>
                        <div>
                          {position.amount.toFixed(6)} 
                          <span className="text-xs text-muted-foreground ml-1">
                            (${(position.amount * assetPrice).toFixed(2)})
                          </span>
                        </div>
                        <div className="text-orange-500">{position.apr.toFixed(2)}%</div>
                        <div>
                          {position.collateral.amount.toFixed(6)} {position.collateral.asset}
                          <span className="text-xs text-muted-foreground ml-1">
                            (${(position.collateral.amount * collateralAssetPrice).toFixed(2)})
                          </span>
                        </div>
                        <div>
                          {healthFactor && (
                            <div className={`
                              flex items-center
                              ${healthFactor.status === 'safe' ? 'text-green-500' : ''}
                              ${healthFactor.status === 'warning' ? 'text-yellow-500' : ''}
                              ${healthFactor.status === 'danger' ? 'text-red-500' : ''}
                            `}>
                              {healthFactor.status === 'safe' && <Shield className="mr-1 h-4 w-4" />}
                              {healthFactor.status === 'warning' && <AlertTriangle className="mr-1 h-4 w-4" />}
                              {healthFactor.status === 'danger' && <AlertTriangle className="mr-1 h-4 w-4" />}
                              {healthFactor.healthFactor.toFixed(2)}
                            </div>
                          )}
                        </div>
                        <div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              setSelectedRepayPosition(position.id);
                              setRepayAmount(position.amount.toString());
                              setRepayDialogOpen(true);
                            }}
                          >
                            <DollarSign className="mr-1 h-4 w-4" />
                            Pagar
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Wallet className="mx-auto h-12 w-12 mb-3 opacity-20" />
                  <p>Você ainda não tem empréstimos tomados.</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-4"
                    onClick={() => setBorrowDialogOpen(true)}
                  >
                    <ArrowDown className="mr-1 h-4 w-4" />
                    Tomar Empréstimo
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Diálogo de Empréstimo (Lending) */}
      <Dialog open={lendDialogOpen} onOpenChange={setLendDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Emprestar Ativos</DialogTitle>
            <DialogDescription>
              Empreste seus ativos e comece a ganhar juros instantaneamente
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Selecione o Ativo</label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedLendAsset}
                onChange={(e) => setSelectedLendAsset(e.target.value)}
              >
                {lendingMarkets.map(market => (
                  <option key={market.asset} value={market.asset}>
                    {market.asset} - {market.apy.toFixed(2)}% APY
                  </option>
                ))}
              </select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantidade a Emprestar</label>
              <Input
                type="number"
                placeholder="0.00"
                value={lendAmount}
                onChange={(e) => setLendAmount(e.target.value)}
              />
              
              {selectedLendAsset && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    Saldo: {assets.find(a => a.symbol === selectedLendAsset)?.amount.toFixed(6) || 0} {selectedLendAsset}
                  </span>
                  <button 
                    type="button" 
                    className="text-primary"
                    onClick={() => {
                      const asset = assets.find(a => a.symbol === selectedLendAsset);
                      if (asset) {
                        setLendAmount(asset.amount.toString());
                      }
                    }}
                  >
                    Máx
                  </button>
                </div>
              )}
            </div>
            
            <div className="rounded-md bg-muted p-4">
              <div className="flex justify-between text-sm">
                <span>APY Estimado:</span>
                <span className="font-medium text-green-500">
                  {selectedLendMarket?.apy.toFixed(2) || '0.00'}%
                </span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setLendDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleLend}>Emprestar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Diálogo de Tomada de Empréstimo (Borrowing) */}
      <Dialog open={borrowDialogOpen} onOpenChange={setBorrowDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Tomar Empréstimo</DialogTitle>
            <DialogDescription>
              Tome empréstimo usando seus ativos como colateral
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Colateral</label>
              <div className="grid grid-cols-2 gap-3">
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={selectedCollateralAsset}
                  onChange={(e) => setSelectedCollateralAsset(e.target.value)}
                >
                  {assets.map(asset => (
                    <option key={asset.symbol} value={asset.symbol}>
                      {asset.symbol}
                    </option>
                  ))}
                </select>
                
                <Input
                  type="number"
                  placeholder="0.00"
                  value={collateralAmount}
                  onChange={(e) => setCollateralAmount(e.target.value)}
                />
              </div>
              
              {selectedCollateralAsset && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    Saldo: {assets.find(a => a.symbol === selectedCollateralAsset)?.amount.toFixed(6) || 0} {selectedCollateralAsset}
                  </span>
                  <button 
                    type="button" 
                    className="text-primary"
                    onClick={() => {
                      const asset = assets.find(a => a.symbol === selectedCollateralAsset);
                      if (asset) {
                        setCollateralAmount(asset.amount.toString());
                      }
                    }}
                  >
                    Máx
                  </button>
                </div>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Ativo a Tomar Emprestado</label>
              <div className="grid grid-cols-2 gap-3">
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={selectedBorrowAsset}
                  onChange={(e) => setSelectedBorrowAsset(e.target.value)}
                >
                  {borrowingMarkets.map(market => (
                    <option key={market.asset} value={market.asset}>
                      {market.asset} - {market.apr.toFixed(2)}% APR
                    </option>
                  ))}
                </select>
                
                <Input
                  type="number"
                  placeholder="0.00"
                  value={borrowAmount}
                  onChange={(e) => setBorrowAmount(e.target.value)}
                />
              </div>
              
              {maxBorrowAmount > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    Máximo disponível: {maxBorrowAmount.toFixed(6)} {selectedBorrowAsset}
                  </span>
                  <button 
                    type="button" 
                    className="text-primary"
                    onClick={() => setBorrowAmount(maxBorrowAmount.toString())}
                  >
                    Máx
                  </button>
                </div>
              )}
            </div>
            
            <div className="rounded-md bg-muted p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>APR Estimado:</span>
                <span className="font-medium text-orange-500">
                  {selectedBorrowMarket?.apr.toFixed(2) || '0.00'}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>LTV Estimado:</span>
                <span className={`font-medium ${estimatedLtv > 70 ? 'text-orange-500' : 'text-green-500'}`}>
                  {estimatedLtv.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Máximo LTV permitido:</span>
                <span className="font-medium">
                  {(getAssetRiskFactor(selectedCollateralAsset) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setBorrowDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleBorrow}>Tomar Empréstimo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Diálogo de Retirada (Withdraw) */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Retirar Empréstimo</DialogTitle>
            <DialogDescription>
              Retire seus ativos emprestados junto com os juros ganhos
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Selecione a Posição</label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedWithdrawPosition || ''}
                onChange={(e) => setSelectedWithdrawPosition(e.target.value)}
              >
                <option value="">Selecione uma posição</option>
                {lendingPositions.map(position => (
                  <option key={position.id} value={position.id}>
                    {position.amount.toFixed(6)} {position.asset} a {position.apy.toFixed(2)}% APY
                  </option>
                ))}
              </select>
            </div>
            
            {selectedWithdrawPosition && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade a Retirar</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                />
                
                {selectedWithdrawPosition && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      Saldo Emprestado: {
                        lendingPositions.find(p => p.id === selectedWithdrawPosition)?.amount.toFixed(6) || 0
                      } {
                        lendingPositions.find(p => p.id === selectedWithdrawPosition)?.asset
                      }
                    </span>
                    <button 
                      type="button" 
                      className="text-primary"
                      onClick={() => {
                        const position = lendingPositions.find(p => p.id === selectedWithdrawPosition);
                        if (position) {
                          setWithdrawAmount(position.amount.toString());
                        }
                      }}
                    >
                      Máx
                    </button>
                  </div>
                )}
              </div>
            )}
            
            {selectedWithdrawPosition && (
              <div className="rounded-md bg-muted p-4">
                <div className="flex justify-between text-sm">
                  <span>Juros Ganhos:</span>
                  <span className="font-medium text-green-500">
                    {lendingPositions.find(p => p.id === selectedWithdrawPosition)?.interest.toFixed(6) || 0} {
                      lendingPositions.find(p => p.id === selectedWithdrawPosition)?.asset
                    }
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleWithdraw}>Retirar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Diálogo de Pagamento (Repay) */}
      <Dialog open={repayDialogOpen} onOpenChange={setRepayDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pagar Empréstimo</DialogTitle>
            <DialogDescription>
              Pague seu empréstimo para liberar o colateral
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Selecione a Posição</label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedRepayPosition || ''}
                onChange={(e) => setSelectedRepayPosition(e.target.value)}
              >
                <option value="">Selecione uma posição</option>
                {borrowingPositions.map(position => (
                  <option key={position.id} value={position.id}>
                    {position.amount.toFixed(6)} {position.asset} usando {position.collateral.amount.toFixed(6)} {position.collateral.asset}
                  </option>
                ))}
              </select>
            </div>
            
            {selectedRepayPosition && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Quantidade a Pagar</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={repayAmount}
                  onChange={(e) => setRepayAmount(e.target.value)}
                />
                
                {selectedRepayPosition && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      Dívida Total: {
                        borrowingPositions.find(p => p.id === selectedRepayPosition)?.amount.toFixed(6) || 0
                      } {
                        borrowingPositions.find(p => p.id === selectedRepayPosition)?.asset
                      }
                    </span>
                    <button 
                      type="button" 
                      className="text-primary"
                      onClick={() => {
                        const position = borrowingPositions.find(p => p.id === selectedRepayPosition);
                        if (position) {
                          setRepayAmount(position.amount.toString());
                        }
                      }}
                    >
                      Pagar Tudo
                    </button>
                  </div>
                )}
              </div>
            )}
            
            {selectedRepayPosition && (
              <div className="rounded-md bg-muted p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Juros Acumulados:</span>
                  <span className="font-medium text-red-500">
                    {borrowingPositions.find(p => p.id === selectedRepayPosition)?.interest.toFixed(6) || 0} {
                      borrowingPositions.find(p => p.id === selectedRepayPosition)?.asset
                    }
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Colateral a Liberar:</span>
                  <span className="font-medium">
                    {borrowingPositions.find(p => p.id === selectedRepayPosition)?.collateral.amount.toFixed(6) || 0} {
                      borrowingPositions.find(p => p.id === selectedRepayPosition)?.collateral.asset
                    }
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setRepayDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleRepay}>Pagar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
