
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { RISK_MITIGATION_RULES } from "@/services/crypto/riskMitigationService";
import { 
  AlertTriangle, 
  Percent, 
  Shield, 
  ShieldAlert, 
  TrendingDown, 
  AlertCircle, 
  BarChart, 
  Clock, 
  Bell, 
  PiggyBank,
  Info,
  ArrowRight
} from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

// Map for the icons
const iconMap: Record<string, React.ReactNode> = {
  "percent": <Percent className="h-5 w-5" />,
  "shield": <Shield className="h-5 w-5" />,
  "shield-alert": <ShieldAlert className="h-5 w-5" />,
  "trending-down": <TrendingDown className="h-5 w-5" />,
  "alert-circle": <AlertCircle className="h-5 w-5" />,
  "bar-chart": <BarChart className="h-5 w-5" />,
  "clock": <Clock className="h-5 w-5" />,
  "bell": <Bell className="h-5 w-5" />,
  "piggy-bank": <PiggyBank className="h-5 w-5" />,
  "alert-triangle": <AlertTriangle className="h-5 w-5" />,
};

export function RiskMitigationRules() {
  const [open, setOpen] = useState(false);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-1">
          <Info className="h-4 w-4" />
          <span>Regras de Proteção</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[90vw] w-full sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Regras para Mitigar Risco em Lending & Borrowing</DialogTitle>
          <DialogDescription>
            Nossa plataforma implementa diversas regras de segurança para proteger tanto os fornecedores quanto os tomadores de empréstimos.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          {RISK_MITIGATION_RULES.map((rule) => (
            <Card key={rule.id} className="overflow-hidden border-muted">
              <CardHeader className="p-4 pb-2 flex flex-row items-center gap-2">
                <div className="bg-muted p-1.5 rounded-md">
                  {iconMap[rule.icon] || <Info className="h-5 w-5" />}
                </div>
                <div>
                  <CardTitle className="text-base">{rule.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <CardDescription>{rule.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="text-sm text-muted-foreground mt-2">
          Estas regras são parte do nosso compromisso com a segurança e sustentabilidade do protocolo.
        </div>
      </DialogContent>
    </Dialog>
  );
}
