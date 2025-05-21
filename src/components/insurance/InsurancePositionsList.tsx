
import React from "react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Shield, Calendar, AlertCircle, Laptop } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { riskTypeNames } from "@/services/insurance/types";
import { Badge } from "@/components/ui/badge";

export const InsurancePositionsList = () => {
  const { policies, loadingPolicies, cancelPolicy, isDemoMode } = useInsurance();
  
  const handleCancelPolicy = async (policyId: string) => {
    await cancelPolicy(policyId);
  };
  
  const isPolicyCancelable = (startDate: string, endDate: string) => {
    const now = new Date();
    const policyStartDate = new Date(startDate);
    const policyEndDate = new Date(endDate);
    
    // Policy can be canceled before it starts
    if (now < policyStartDate) return true;
    
    // Or after 7 days from start date
    const sevenDaysAfterStart = new Date(policyStartDate);
    sevenDaysAfterStart.setDate(sevenDaysAfterStart.getDate() + 7);
    
    return now >= sevenDaysAfterStart && now < policyEndDate;
  };
  
  const getTimeRemaining = (endDate: string) => {
    const now = new Date();
    const end = new Date(endDate);
    
    if (now > end) return "Expirada";
    
    return formatDistanceToNow(end, {
      addSuffix: true,
      locale: ptBR
    });
  };
  
  const getPolicyTypeName = (type: string) => {
    switch (type) {
      case 'blockchain': return 'Blockchain Insurance';
      case 'p2p': return 'P2P Insurance';
      case 'fullCoverage': return 'Full Coverage Pack';
      default: return type;
    }
  };
  
  if (loadingPolicies) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Minhas Posições de Seguro
          </CardTitle>
        </CardHeader>
        <CardContent className="h-40 flex justify-center items-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }
  
  if (!policies || policies.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Minhas Posições de Seguro
            {isDemoMode && (
              <Badge variant="outline" className="ml-2 text-xs bg-yellow-100 text-yellow-800">
                Modo Demo
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Você ainda não possui nenhuma posição de seguro ativa.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-40 flex flex-col justify-center items-center text-center p-6">
          <AlertCircle className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
          <p className="text-muted-foreground">
            Proteja seus ativos adquirindo um seguro para suas operações em blockchain.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Minhas Posições de Seguro
          {isDemoMode && (
            <Badge variant="outline" className="ml-2 text-xs bg-yellow-100 text-yellow-800">
              <Laptop className="h-3 w-3 mr-1" />
              Modo Demo
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Total de {policies.length} {policies.length === 1 ? 'apólice ativa' : 'apólices ativas'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Cobertura</TableHead>
                <TableHead>Detalhes</TableHead>
                <TableHead>Expira</TableHead>
                <TableHead className="w-[100px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map((policy) => (
                <TableRow key={policy.id}>
                  <TableCell className="font-medium">
                    {getPolicyTypeName(policy.type)}
                  </TableCell>
                  <TableCell>${policy.coverageAmount.toLocaleString()}</TableCell>
                  <TableCell>
                    {policy.type === 'blockchain' ? (
                      <>Risco: {riskTypeNames[policy.riskType]}</>
                    ) : policy.type === 'fullCoverage' ? (
                      <>Cobertura completa</>
                    ) : (
                      <>P2P Insurance</>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{getTimeRemaining(policy.endDate)}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {isPolicyCancelable(policy.startDate, policy.endDate) && policy.active ? (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleCancelPolicy(policy.id)}
                      >
                        Cancelar
                      </Button>
                    ) : policy.active ? (
                      <span className="text-xs text-muted-foreground">Não cancelável</span>
                    ) : (
                      <span className="text-xs text-red-500">Inativa</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        <div className="text-xs text-muted-foreground mt-4">
          <p>
            <strong>Nota:</strong> Apólices só podem ser canceladas antes do início ou após 7 dias de ativação. 
            O reembolso é proporcional ao tempo restante.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
