
import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";
import { Shield, Users, Package, FileText, Check, Clock } from "lucide-react";
import { formatCurrency } from "@/components/trading/utils/formatters";
import { useInsurance } from "@/hooks/useInsurance";

type InsurancePosition = {
  id: string;
  type: "blockchain" | "p2p" | "full";
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  status: "active" | "expired" | "pending" | "paid";
  service?: string;
  apy?: number;
  yield?: number;
};

// Mock data for demonstration
const mockPositions: InsurancePosition[] = [
  {
    id: "POL-5432-9876",
    type: "blockchain",
    coverageAmount: 5000,
    premium: 250,
    startDate: "2024-05-01",
    endDate: "2024-11-01",
    status: "active",
    service: "Smart Contract Protection"
  },
  {
    id: "P2P-1234-5678",
    type: "p2p",
    coverageAmount: 3000,
    premium: 90,
    startDate: "2024-04-15",
    endDate: "2025-04-15",
    status: "active",
    apy: 8.5,
    yield: 255
  },
  {
    id: "FULL-9876-5432",
    type: "full",
    coverageAmount: 10000,
    premium: 720,
    startDate: "2024-05-10",
    endDate: "2024-11-10",
    status: "active",
    service: "Full Coverage"
  }
];

export function InsurancePositions() {
  const [positions, setPositions] = useState<InsurancePosition[]>([]);
  const { toast } = useToast();
  const insurance = useInsurance();
  
  // Load positions on component mount
  useEffect(() => {
    // In a real app, we would fetch positions from the blockchain or API
    // For now, we'll use mock data
    setPositions(mockPositions);
  }, []);
  
  // Format date string
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR");
  };
  
  // Get icon for insurance type
  const getTypeIcon = (type: string) => {
    switch (type) {
      case "blockchain":
        return <Shield className="h-4 w-4 text-primary" />;
      case "p2p":
        return <Users className="h-4 w-4 text-indigo-500" />;
      case "full":
        return <Package className="h-4 w-4 text-amber-500" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };
  
  // Get icon for status
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Check className="h-4 w-4 text-green-500" />;
      case "pending":
        return <Clock className="h-4 w-4 text-amber-500" />;
      default:
        return null;
    }
  };
  
  // Handle renewal
  const handleRenew = (id: string) => {
    toast({
      title: "Renovação iniciada",
      description: "Processando a renovação da apólice " + id
    });
  };
  
  // Handle withdrawal
  const handleWithdraw = (id: string) => {
    toast({
      title: "Resgate iniciado",
      description: "Processando o resgate da posição " + id
    });
  };
  
  return (
    <div className="space-y-6">
      {positions.length === 0 ? (
        <Card className="p-6 text-center">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-lg font-medium mb-2">Nenhuma posição encontrada</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Você ainda não possui nenhuma posição de seguro ativa.
          </p>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Tipo</TableHead>
                <TableHead className="min-w-[120px]">ID</TableHead>
                <TableHead>Cobertura</TableHead>
                <TableHead>Prêmio</TableHead>
                <TableHead className="min-w-[100px]">Vigência</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {positions.map((position) => (
                <TableRow key={position.id}>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {getTypeIcon(position.type)}
                      <span className="text-xs capitalize hidden sm:inline">
                        {position.type === "p2p" ? "P2P" : 
                         position.type === "blockchain" ? "Blockchain" : 
                         "Full Pack"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{position.id}</TableCell>
                  <TableCell>{formatCurrency(position.coverageAmount, 2, "USD")}</TableCell>
                  <TableCell>
                    <div>
                      {formatCurrency(position.premium, 2, "USD")}
                      {position.type === "p2p" && (
                        <div className="text-xs text-green-500 mt-1">
                          APY: {position.apy}% 
                          <span className="ml-1">
                            (+{formatCurrency(position.yield || 0, 2, "USD")})
                          </span>
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDate(position.startDate)} - {formatDate(position.endDate)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(position.status)}
                      <span className="text-xs capitalize">
                        {position.status}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="space-x-1 text-right">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-xs"
                      onClick={() => handleRenew(position.id)}
                    >
                      Renovar
                    </Button>
                    {position.type === "p2p" && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-xs"
                        onClick={() => handleWithdraw(position.id)}
                      >
                        Resgatar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
