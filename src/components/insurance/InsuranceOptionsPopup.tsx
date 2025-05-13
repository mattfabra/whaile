
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Shield, Users, Package, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface InsuranceOptionsPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const InsuranceOptionsPopup = ({ 
  open, 
  onOpenChange 
}: InsuranceOptionsPopupProps) => {
  const navigate = useNavigate();
  const [coverageAmount, setCoverageAmount] = useState("");

  const handleNavigate = (path: string) => {
    onOpenChange(false);
    // Add coverage amount as query param if provided
    const queryParam = coverageAmount ? `?amount=${coverageAmount}` : '';
    navigate(`${path}${queryParam}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" /> 
            Proteção de Ativos Digitais
          </DialogTitle>
          <DialogDescription>
            Escolha a proteção ideal para seus criptoativos com nossas opções de seguro descentralizado
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Coverage amount input */}
          <div className="space-y-2">
            <label htmlFor="coverage-amount" className="text-sm font-medium block">
              Simulação de Cobertura (USD)
            </label>
            <Input
              id="coverage-amount"
              type="number"
              placeholder="Digite o valor que deseja proteger (USD)"
              value={coverageAmount}
              onChange={(e) => setCoverageAmount(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Insurance options */}
          <div className="grid gap-4 pt-2">
            <Card className="overflow-hidden border-primary/10">
              <CardContent className="p-0">
                <div className="p-4 flex items-start gap-4">
                  <div className="bg-primary-foreground p-2 rounded-md">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">Blockchain Insurance</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Proteção contra falhas de smart contracts, atrasos de voo, cancelamentos de eventos e outros serviços verificáveis por oracle.
                    </p>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="mt-2 text-primary"
                      onClick={() => handleNavigate('/blockchain-insurance')}
                    >
                      Selecionar <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-indigo-500/10">
              <CardContent className="p-0">
                <div className="p-4 flex items-start gap-4">
                  <div className="bg-indigo-50 dark:bg-indigo-950/20 p-2 rounded-md">
                    <Users className="h-6 w-6 text-indigo-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">P2P Insurance Pool</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Proteção mútua entre usuários. Forneça liquidez, ganhe rendimento e proteja seus ativos contra insolvência de exchanges e riscos de mercado.
                    </p>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="mt-2 text-indigo-500"
                      onClick={() => handleNavigate('/p2p-insurance')}
                    >
                      Selecionar <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-amber-500/10">
              <CardContent className="p-0">
                <div className="p-4 flex items-start gap-4">
                  <div className="bg-amber-50 dark:bg-amber-950/20 p-2 rounded-md">
                    <Package className="h-6 w-6 text-amber-500" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">Full Coverage Pack</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Proteção completa com desconto. Combina cobertura blockchain e P2P para garantir máxima segurança a seus ativos digitais.
                    </p>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="mt-2 text-amber-500"
                      onClick={() => handleNavigate('/full-coverage-pack')}
                    >
                      Selecionar <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="pt-2">
            <Button 
              onClick={() => handleNavigate('/insurance-dashboard')}
              variant="outline" 
              className="w-full"
            >
              Ver Minhas Posições de Seguro
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
