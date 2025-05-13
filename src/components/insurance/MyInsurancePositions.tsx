
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { InsuranceTable } from "./components/InsuranceTable";
import { EmptyInsuranceState } from "./components/EmptyInsuranceState";
import { useInsurancePositions } from "@/hooks/insurance/useInsurancePositions";
import { InsurancePosition } from "@/hooks/insurance/types/insuranceTypes";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export function MyInsurancePositions() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [cancelPosition, setCancelPosition] = useState<InsurancePosition | null>(null);
  const { 
    insurancePositions, 
    renewInsurancePosition, 
    loading,
    removeInsurancePosition 
  } = useInsurancePositions();

  // Helper function to filter positions by type
  const filteredPositions = () => {
    if (activeTab === "all") return insurancePositions;
    return insurancePositions.filter(position => position.type === activeTab);
  };
  
  // Handle renew insurance position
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
  
  // Handle withdraw from P2P pool
  const handleWithdraw = (id: string) => {
    const position = insurancePositions.find(p => p.id === id);
    if (!position) return;
    
    setCancelPosition(position);
  };
  
  // Handle cancel insurance
  const handleCancelInsurance = async () => {
    if (!cancelPosition) return;
    
    try {
      // Verificar se a posição pode ser cancelada
      const startDate = new Date(cancelPosition.startDate);
      const now = new Date();
      const daysSinceStart = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Só permite cancelamento antes do início OU após período mínimo (7 dias)
      const canCancel = daysSinceStart >= 7 || daysSinceStart < 0;
      
      if (!canCancel) {
        toast({
          title: "Não é possível cancelar",
          description: "Esta posição só pode ser cancelada após 7 dias do início ou antes de começar",
          variant: "destructive"
        });
        return;
      }
      
      // Processar cancelamento
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Remover a posição
      removeInsurancePosition(cancelPosition.id);
      
      // Calcular reembolso (proporcional ao tempo restante)
      const endDate = new Date(cancelPosition.endDate);
      const totalDays = Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const remainingDays = Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const refundRatio = Math.max(0, remainingDays / totalDays);
      const refundAmount = cancelPosition.premium * refundRatio * 0.7; // 70% do valor proporcional
      
      toast({
        title: "Cobertura cancelada",
        description: `Sua cobertura foi cancelada. Reembolso de $${refundAmount.toFixed(2)} processado.`
      });
      
      setCancelPosition(null);
    } catch (error) {
      console.error("Error cancelling insurance:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao cancelar a cobertura",
        variant: "destructive"
      });
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Minhas Posições de Seguro</CardTitle>
        </CardHeader>
        <CardContent>
          {insurancePositions.length === 0 ? (
            <EmptyInsuranceState />
          ) : (
            <>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="all">Todas</TabsTrigger>
                  <TabsTrigger value="blockchain">Blockchain</TabsTrigger>
                  <TabsTrigger value="p2p">P2P</TabsTrigger>
                  <TabsTrigger value="full">Full Pack</TabsTrigger>
                </TabsList>
                
                <TabsContent value={activeTab} className="mt-0">
                  {filteredPositions().length === 0 ? (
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
                    <InsuranceTable 
                      positions={filteredPositions()} 
                      onRenew={handleRenew}
                      onWithdraw={handleWithdraw}
                    />
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </CardContent>
      </Card>
      
      <AlertDialog open={!!cancelPosition} onOpenChange={(open) => !open && setCancelPosition(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar Cobertura</AlertDialogTitle>
            <AlertDialogDescription>
              Cancelar a cobertura encerrará imediatamente a proteção e pode implicar em perda parcial do valor pago.
              {cancelPosition && (
                <div className="mt-4 p-4 bg-muted rounded-md">
                  <p><strong>ID:</strong> {cancelPosition.id}</p>
                  <p><strong>Tipo:</strong> {cancelPosition.type === 'blockchain' ? 'Blockchain' : 
                                         cancelPosition.type === 'p2p' ? 'P2P' : 'Full Coverage'}</p>
                  <p><strong>Valor Protegido:</strong> ${cancelPosition.coverageAmount}</p>
                  <p><strong>Prêmio Pago:</strong> ${cancelPosition.premium}</p>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleCancelInsurance}
              className="bg-destructive hover:bg-destructive/90"
            >
              Confirmar Cancelamento
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
