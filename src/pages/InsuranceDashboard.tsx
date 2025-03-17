
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Shield, Users, AlertCircle, Check, Clock, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

// Mock data for the dashboard
const activeInsurances = [
  {
    id: "POL-5432-9876",
    type: "blockchain",
    coverage: "5,000.00",
    premium: "250.00",
    service: "Smart Contract",
    startDate: "2023-10-15",
    endDate: "2024-10-15",
    status: "active"
  },
  {
    id: "P2P-1234-5678",
    type: "p2p",
    coverage: "3,000.00",
    premium: "90.00",
    service: "Exchange Insolvency",
    startDate: "2023-11-20",
    endDate: "2024-11-20",
    status: "active"
  },
  {
    id: "FULL-9876-5432",
    type: "full",
    coverage: "10,000.00",
    premium: "700.00",
    service: "Full Coverage",
    startDate: "2023-12-05",
    endDate: "2024-12-05",
    status: "active"
  }
];

const claimHistory = [
  {
    id: "CLM-1234",
    policyId: "POL-5432-9876",
    type: "blockchain",
    amount: "2,500.00",
    reason: "Smart Contract Failure",
    date: "2024-02-10",
    status: "approved",
    payoutDate: "2024-02-12"
  },
  {
    id: "CLM-5678",
    policyId: "P2P-1234-5678",
    type: "p2p",
    amount: "1,000.00",
    reason: "Exchange Downtime",
    date: "2024-03-05",
    status: "pending",
    payoutDate: null
  },
  {
    id: "CLM-9012",
    policyId: "POL-5432-9876",
    type: "blockchain",
    amount: "750.00",
    reason: "Flight Delay",
    date: "2024-01-20",
    status: "rejected",
    payoutDate: null
  }
];

const getInsuranceTypeIcon = (type: string) => {
  switch (type) {
    case "blockchain":
      return <Shield className="h-4 w-4 text-primary" />;
    case "p2p":
      return <Users className="h-4 w-4 text-indigo-500" />;
    case "full":
      return <Shield className="h-4 w-4 text-amber-500" />;
    default:
      return <Shield className="h-4 w-4" />;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case "approved":
      return <Check className="h-4 w-4 text-green-500" />;
    case "pending":
      return <Clock className="h-4 w-4 text-amber-500" />;
    case "rejected":
      return <AlertCircle className="h-4 w-4 text-red-500" />;
    case "active":
      return <Check className="h-4 w-4 text-green-500" />;
    default:
      return null;
  }
};

const formatDate = (dateString: string) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("pt-BR");
};

const InsuranceDashboard = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  // Calculate totals
  const totalCoverage = activeInsurances.reduce(
    (sum, policy) => sum + Number(policy.coverage.replace(",", "")),
    0
  ).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  
  const totalClaims = claimHistory.reduce(
    (sum, claim) => claim.status === "approved" ? sum + Number(claim.amount.replace(",", "")) : sum,
    0
  ).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-2xl sm:text-3xl font-bold">Painel de Seguros</h1>
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 mb-6">
            <Card className="p-4 bg-muted/50">
              <h3 className="text-sm text-muted-foreground mb-1">Cobertura Total</h3>
              <p className="text-2xl font-bold">${totalCoverage}</p>
            </Card>
            <Card className="p-4 bg-muted/50">
              <h3 className="text-sm text-muted-foreground mb-1">Total Reembolsado</h3>
              <p className="text-2xl font-bold">${totalClaims}</p>
            </Card>
            <Card className="p-4 bg-muted/50">
              <h3 className="text-sm text-muted-foreground mb-1">Apólices Ativas</h3>
              <p className="text-2xl font-bold">{activeInsurances.length}</p>
            </Card>
          </div>

          <Tabs defaultValue="policies" className="w-full">
            <TabsList className={`grid w-full ${isMobile ? 'grid-cols-2' : 'grid-cols-4'} mb-6`}>
              <TabsTrigger value="policies">Apólices Ativas</TabsTrigger>
              <TabsTrigger value="claims">Histórico de Sinistros</TabsTrigger>
              {!isMobile && (
                <>
                  <TabsTrigger value="blockchain">Blockchain Insurance</TabsTrigger>
                  <TabsTrigger value="p2p">P2P Insurance</TabsTrigger>
                </>
              )}
            </TabsList>

            <TabsContent value="policies" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4 mb-4 flex items-center gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Visualize todas as suas apólices ativas e gerencie suas coberturas.
                </p>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Tipo</TableHead>
                      <TableHead className="min-w-[120px]">ID da Apólice</TableHead>
                      <TableHead className="min-w-[100px]">Cobertura</TableHead>
                      <TableHead className="min-w-[100px]">Serviço</TableHead>
                      <TableHead className="min-w-[100px]">Vigência</TableHead>
                      <TableHead className="w-[80px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeInsurances.map((policy) => (
                      <TableRow key={policy.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getInsuranceTypeIcon(policy.type)}
                            <span className="text-xs capitalize hidden sm:inline">{policy.type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{policy.id}</TableCell>
                        <TableCell>${policy.coverage}</TableCell>
                        <TableCell>{policy.service}</TableCell>
                        <TableCell className="text-xs">
                          {formatDate(policy.startDate)} - {formatDate(policy.endDate)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(policy.status)}
                            <span className="text-xs capitalize hidden sm:inline">{policy.status}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => navigate("/")}>
                  Contratar novo seguro
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="claims" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4 mb-4 flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Acompanhe o status dos seus pedidos de reembolso e o histórico de sinistros.
                </p>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">Tipo</TableHead>
                      <TableHead className="min-w-[100px]">ID</TableHead>
                      <TableHead className="min-w-[100px]">Valor</TableHead>
                      <TableHead className="min-w-[120px]">Motivo</TableHead>
                      <TableHead className="min-w-[100px]">Data</TableHead>
                      <TableHead className="min-w-[100px]">Pagamento</TableHead>
                      <TableHead className="w-[80px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {claimHistory.map((claim) => (
                      <TableRow key={claim.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getInsuranceTypeIcon(claim.type)}
                            <span className="text-xs capitalize hidden sm:inline">{claim.type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{claim.id}</TableCell>
                        <TableCell>${claim.amount}</TableCell>
                        <TableCell className="text-xs">{claim.reason}</TableCell>
                        <TableCell className="text-xs">{formatDate(claim.date)}</TableCell>
                        <TableCell className="text-xs">
                          {claim.payoutDate ? formatDate(claim.payoutDate) : "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(claim.status)}
                            <span className="text-xs capitalize hidden sm:inline">{claim.status}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              <div className="flex justify-end">
                <Button size="sm" variant="outline">
                  Solicitar reembolso
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="blockchain" className="space-y-4">
              <div className="bg-primary/10 rounded-lg p-4 mb-4">
                <h3 className="font-semibold flex items-center gap-2 mb-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Blockchain Insurance
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Proteção para seus ativos digitais contra falhas de smart contracts, atrasos de voo, 
                  garantias de entrega e cancelamentos de eventos.
                </p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Total Segurado:</p>
                    <p className="font-semibold">$15,000.00</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total Reembolsado:</p>
                    <p className="font-semibold">$3,250.00</p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button onClick={() => navigate("/blockchain-insurance")}>
                  Gerenciar Seguro Blockchain
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="p2p" className="space-y-4">
              <div className="bg-indigo-500/10 rounded-lg p-4 mb-4">
                <h3 className="font-semibold flex items-center gap-2 mb-2">
                  <Users className="h-5 w-5 text-indigo-500" />
                  P2P Insurance
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Proteção coletiva onde participantes protegem uns aos outros e ganham recompensas 
                  por fornecer liquidez ao pool de seguros.
                </p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Contribuição ao Pool:</p>
                    <p className="font-semibold">$3,000.00</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Rendimento Estimado (APY):</p>
                    <p className="font-semibold text-green-500">8.5%</p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button onClick={() => navigate("/p2p-insurance")}>
                  Gerenciar Seguro P2P
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default InsuranceDashboard;
