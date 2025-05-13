import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useInsurance } from "@/hooks/useInsurance";
import { InsuranceRow } from "@/components/insurance/InsuranceRow";
import { InsuranceTypeIcon } from "@/components/insurance/components/InsuranceTypeIcon";
import { EmptyInsuranceState } from "@/components/insurance/components/EmptyInsuranceState";
import { ArrowLeft, Shield, Package, Users, Plus, ArrowRight, LineChart } from "lucide-react";

const InsuranceDashboard = () => {
  const navigate = useNavigate();
  const { insurancePositions, renewInsurancePosition, withdrawFromP2PPool, loading } = useInsurance();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");

  // Helper function to filter positions by type
  const filteredPositions = () => {
    if (activeTab === "all") return insurancePositions;
    return insurancePositions.filter(position => position.type === activeTab);
  };
  
  // Calculate totals
  const totalCoverage = insurancePositions.reduce((sum, position) => sum + position.coverageAmount, 0);
  const totalPremium = insurancePositions.reduce((sum, position) => sum + position.premium, 0);
  const p2pPositions = insurancePositions.filter(pos => pos.type === "p2p");
  const totalYield = p2pPositions.reduce((sum, position) => sum + (position.yield || 0), 0);
  
  // Handle renew
  const handleRenew = async (id: string) => {
    try {
      const success = await renewInsurancePosition(id);
      if (success) {
        toast({
          title: "Renovação concluída",
          description: `Posição ${id} renovada com sucesso`
        });
      }
    } catch (error) {
      console.error("Error renewing position:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao renovar a posição",
        variant: "destructive"
      });
    }
  };
  
  // Handle withdraw
  const handleWithdraw = async (id: string) => {
    try {
      const success = await withdrawFromP2PPool(id);
      if (success) {
        toast({
          title: "Resgate concluído",
          description: "Seu resgate foi processado com sucesso"
        });
      }
    } catch (error) {
      console.error("Error withdrawing from position:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar seu resgate",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Minhas Posições de Seguro</h1>
            <p className="text-muted-foreground">
              Gerencie suas posições de seguro e proteção de ativos digitais
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => navigate("/blockchain-insurance")}
              className="text-xs"
            >
              <Shield className="mr-1 h-3.5 w-3.5 text-primary" />
              Blockchain Insurance
            </Button>
            
            <Button
              variant="outline"
              onClick={() => navigate("/p2p-insurance")}
              className="text-xs"
            >
              <Users className="mr-1 h-3.5 w-3.5 text-indigo-500" />
              P2P Insurance
            </Button>
            
            <Button
              variant="outline"
              onClick={() => navigate("/full-coverage-pack")}
              className="text-xs"
            >
              <Package className="mr-1 h-3.5 w-3.5 text-amber-500" />
              Full Coverage Pack
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Cobertura Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalCoverage.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Valor total protegido
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Prêmios Pagos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalPremium.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Total de prêmios pagos
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Rendimentos P2P
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">+${totalYield.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Rendimentos acumulados nos pools P2P
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Minhas Posições</h2>
              <Button 
                variant="outline" 
                onClick={() => navigate("/insurance-positions")}
                className="text-xs"
              >
                Ver todas as posições
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
            
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">Todas</TabsTrigger>
                <TabsTrigger value="blockchain">Blockchain</TabsTrigger>
                <TabsTrigger value="p2p">P2P</TabsTrigger>
                <TabsTrigger value="full">Full Pack</TabsTrigger>
              </TabsList>
              
              <div>
                {insurancePositions.length === 0 ? (
                  <EmptyInsuranceState />
                ) : filteredPositions().length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-muted-foreground">Nenhuma posição de seguro {activeTab} encontrada</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={() => setActiveTab("all")}
                    >
                      Mostrar todas as posições
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tipo</TableHead>
                          <TableHead>ID</TableHead>
                          <TableHead>Cobertura</TableHead>
                          <TableHead>Prêmio</TableHead>
                          <TableHead>Período</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredPositions().map((position) => (
                          <InsuranceRow
                            key={position.id}
                            position={position}
                            onRenew={handleRenew}
                            onWithdraw={handleWithdraw}
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </Tabs>
          </CardContent>
        </Card>
        
        {/* Call to action cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="overflow-hidden">
            <div className="border-l-4 border-primary h-full relative">
              <CardContent className="p-4">
                <div className="mb-3">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-medium">Blockchain Insurance</h3>
                <p className="text-sm text-muted-foreground mt-1 mb-4">
                  Proteção baseada em smart contracts com verificação automática de oracles
                </p>
                <Button 
                  size="sm" 
                  className="mt-2"
                  onClick={() => navigate("/blockchain-insurance")}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Adicionar
                </Button>
              </CardContent>
            </div>
          </Card>
          
          <Card className="overflow-hidden">
            <div className="border-l-4 border-indigo-500 h-full relative">
              <CardContent className="p-4">
                <div className="mb-3">
                  <Users className="h-8 w-8 text-indigo-500" />
                </div>
                <h3 className="font-medium">P2P Insurance Pool</h3>
                <p className="text-sm text-muted-foreground mt-1 mb-4">
                  Pools descentralizados com rendimentos e cobertura peer-to-peer
                </p>
                <Button 
                  size="sm" 
                  className="mt-2"
                  onClick={() => navigate("/p2p-insurance")}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Contribuir
                </Button>
              </CardContent>
            </div>
          </Card>
          
          <Card className="overflow-hidden">
            <div className="border-l-4 border-amber-500 h-full relative">
              <CardContent className="p-4">
                <div className="mb-3">
                  <Package className="h-8 w-8 text-amber-500" />
                </div>
                <h3 className="font-medium">Full Coverage Pack</h3>
                <p className="text-sm text-muted-foreground mt-1 mb-4">
                  Proteção completa com desconto, combinando todas as coberturas
                </p>
                <Button 
                  size="sm" 
                  className="mt-2"
                  onClick={() => navigate("/full-coverage-pack")}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Contratar
                </Button>
              </CardContent>
            </div>
          </Card>
        </div>

        {p2pPositions.length > 0 && (
          <div className="flex justify-end">
            <Button 
              variant="outline" 
              className="text-xs"
              onClick={() => navigate("/p2p-insurance-dashboard")}
            >
              Ver estatísticas detalhadas dos Pools P2P
              <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default InsuranceDashboard;
