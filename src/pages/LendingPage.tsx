
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { LendingDialog } from "@/components/lending/LendingDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const LendingPage = () => {
  const navigate = useNavigate();
  
  // Mock data to replace what was coming from useInsurance
  const mockData = {
    totals: {
      totalLent: 5000,
      totalBorrowed: 2500
    },
    lendingPositions: [
      {
        id: "lend-1",
        asset: "USDC",
        amount: 3000,
        apy: 5.2,
        interest: 156,
        startDate: new Date().toISOString()
      },
      {
        id: "lend-2",
        asset: "ETH",
        amount: 2,
        apy: 3.8,
        interest: 0.076,
        startDate: new Date().toISOString()
      }
    ],
    borrowingPositions: [
      {
        id: "borr-1",
        asset: "USDT",
        amount: 2500,
        apr: 7.5,
        interest: 187.5,
        collateral: { asset: "ETH", amount: 3 }
      }
    ]
  };
  
  const { totals, lendingPositions, borrowingPositions } = mockData;
  
  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>
      
      <h1 className="text-3xl font-bold mb-6">📦 Empréstimos e Financiamentos 💸</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Total Lent Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Total Fornecido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">${totals.totalLent.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {lendingPositions.length} posições ativas
            </p>
          </CardContent>
        </Card>
        
        {/* Total Borrowed Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Total Emprestado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">${totals.totalBorrowed.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {borrowingPositions.length} posições ativas
            </p>
          </CardContent>
        </Card>
      </div>
      
      <Dialog>
        <DialogTrigger asChild>
          <Button size="lg" className="mb-8">
            Gerenciar Empréstimos
          </Button>
        </DialogTrigger>
        <LendingDialog />
      </Dialog>
      
      <div className="space-y-8">
        {/* Lending Positions */}
        <div>
          <h2 className="text-2xl font-semibold mb-4">Seus Empréstimos</h2>
          {lendingPositions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lendingPositions.map((position) => (
                <Card key={position.id} className="border-primary/40">
                  <CardContent className="pt-4">
                    <div className="flex items-center mb-2">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold mr-2">
                        {position.asset.substring(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium">{position.asset}</p>
                        <p className="text-xs text-muted-foreground">{position.apy}% APY</p>
                      </div>
                    </div>
                    <div className="space-y-1 mt-4">
                      <div className="flex justify-between">
                        <span className="text-sm">Valor</span>
                        <span className="font-medium">{position.amount.toLocaleString()} {position.asset}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Juros acumulados</span>
                        <span className="font-medium">{position.interest.toLocaleString()} {position.asset}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Data de início</span>
                        <span className="font-medium">{new Date(position.startDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-muted">
              <CardContent className="py-6 text-center">
                <p className="text-muted-foreground">
                  Você ainda não possui posições de empréstimo ativas.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="default" className="mt-4">
                      Emprestar tokens
                    </Button>
                  </DialogTrigger>
                  <LendingDialog />
                </Dialog>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Borrowing Positions */}
        <div>
          <h2 className="text-2xl font-semibold mb-4">Seus Financiamentos</h2>
          {borrowingPositions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {borrowingPositions.map((position) => (
                <Card key={position.id} className="border-primary/40">
                  <CardContent className="pt-4">
                    <div className="flex items-center mb-2">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold mr-2">
                        {position.asset.substring(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium">{position.asset}</p>
                        <p className="text-xs text-muted-foreground">{position.apr}% APR</p>
                      </div>
                    </div>
                    <div className="space-y-1 mt-4">
                      <div className="flex justify-between">
                        <span className="text-sm">Valor tomado</span>
                        <span className="font-medium">{position.amount.toLocaleString()} {position.asset}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Juros acumulados</span>
                        <span className="font-medium">{position.interest.toLocaleString()} {position.asset}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Colateral</span>
                        <span className="font-medium">
                          {position.collateral.amount.toLocaleString()} {position.collateral.asset}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-muted">
              <CardContent className="py-6 text-center">
                <p className="text-muted-foreground">
                  Você ainda não possui financiamentos ativos.
                </p>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="default" className="mt-4">
                      Tomar empréstimo
                    </Button>
                  </DialogTrigger>
                  <LendingDialog />
                </Dialog>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default LendingPage;
