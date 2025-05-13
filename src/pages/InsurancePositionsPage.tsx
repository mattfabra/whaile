
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Package, Users } from "lucide-react";
import { MyInsurancePositions } from "@/components/insurance/MyInsurancePositions";
import { P2PPoolStatus } from "@/components/insurance/P2PPoolStatus";
import { useInsurance } from "@/hooks/useInsurance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const InsurancePositionsPage = () => {
  const navigate = useNavigate();
  const { insurancePositions, totals } = useInsurance();
  
  // Calculate insurance statistics
  const totalCoverage = insurancePositions.reduce((sum, pos) => sum + pos.coverageAmount, 0);
  const totalPremiums = insurancePositions.reduce((sum, pos) => sum + pos.premium, 0);
  const activePositions = insurancePositions.filter(pos => pos.status === "active").length;

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
            <div className="text-2xl font-bold">${totalPremiums.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Total de prêmios pagos
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Posições Ativas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePositions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Número de posições ativas
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <MyInsurancePositions />
        
        <P2PPoolStatus />
      </div>
    </div>
  );
};

export default InsurancePositionsPage;
