
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Shield, Users, Package, Info } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export const InsuranceOptions = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [coverageAmount, setCoverageAmount] = useState("10000"); // Default value

  const calculatePremium = (amount: string) => {
    if (!amount || isNaN(Number(amount))) return { blockchain: "0.00", p2p: "0.00", total: "0.00", discount: "0.00" };
    
    const numAmount = Number(amount);
    const blockchainRate = 0.05; // 5%
    const p2pRate = 0.03; // 3%
    const combinedRate = 0.07; // 7% (with discount)
    
    const blockchainPremium = numAmount * blockchainRate;
    const p2pPremium = numAmount * p2pRate;
    const combinedPremium = numAmount * combinedRate;
    const discount = (blockchainPremium + p2pPremium) - combinedPremium;
    
    return {
      blockchain: blockchainPremium.toFixed(2),
      p2p: p2pPremium.toFixed(2),
      combined: combinedPremium.toFixed(2),
      discount: discount.toFixed(2),
      total: combinedPremium.toFixed(2)
    };
  };

  const handleFullCoverage = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent default click behavior
    e.stopPropagation(); // Stop event propagation
    navigate(`/full-coverage-pack?amount=${coverageAmount}`);
  };

  const handleNavigate = (path: string) => (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent default click behavior
    e.stopPropagation(); // Stop event propagation
    navigate(path);
  };

  const { blockchain, p2p, combined, discount } = calculatePremium(coverageAmount);

  return (
    <Card className="p-6 bg-background border border-border">
      <h2 className="mb-4 text-2xl font-semibold text-foreground flex items-center">
        <Shield className="h-6 w-6 mr-2 text-primary" />
        Opções de Seguro
      </h2>
      
      <div className="mb-6 text-sm text-muted-foreground bg-muted p-4 rounded-md">
        <p className="mb-2">Proteja seus ativos digitais contra riscos com nossas soluções de seguro baseadas em blockchain:</p>
        <ul className="space-y-2">
          <li className="flex items-start gap-2">
            <Shield className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <span><strong>Blockchain Insurance:</strong> Seguro descentralizado com verificação por oracle e pagamentos automáticos para smart contracts, voos, entregas e eventos.</span>
          </li>
          <li className="flex items-start gap-2">
            <Users className="h-5 w-5 text-indigo-500 mt-0.5 flex-shrink-0" />
            <span><strong>P2P Insurance:</strong> Proteção mutual entre usuários com recompensas por fornecer liquidez ao pool de seguros coletivo.</span>
          </li>
        </ul>
      </div>
      
      <div className="space-y-4 mb-6">
        <div>
          <Label htmlFor="coverage-amount" className="block mb-2">Simulação de Cobertura (USD)</Label>
          <Input
            id="coverage-amount"
            type="number"
            placeholder="Digite o valor desejado"
            value={coverageAmount}
            onChange={(e) => setCoverageAmount(e.target.value)}
            className="mb-2"
          />
        </div>
        
        {coverageAmount && Number(coverageAmount) > 0 && (
          <div className="bg-muted p-4 rounded-md space-y-3">
            <h3 className="font-medium text-sm mb-2">Custos Estimados:</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>Blockchain Premium (5%)</span>
                </div>
                <span>${blockchain}</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-500" />
                  <span>P2P Premium (3%)</span>
                </div>
                <span>${p2p}</span>
              </div>
              <div className="flex justify-between items-center text-success">
                <span>Economia em Full Coverage Pack</span>
                <span>-${discount}</span>
              </div>
              <div className="border-t pt-2 mt-1">
                <div className="flex justify-between font-medium">
                  <span>Full Coverage Pack</span>
                  <span>${combined}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <div className="grid gap-4 grid-cols-1 md:grid-cols-3">
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-gradient-to-r from-primary/10 to-primary/5 hover:from-primary/20 hover:to-primary/10 border border-primary/20"
          variant="outline"
          onClick={handleNavigate("/blockchain-insurance")}
        >
          <Shield className="h-6 w-6 text-primary" />
          <span className="font-semibold">Seguro Blockchain</span>
          <span className="text-xs text-muted-foreground">Proteção contra terceiros</span>
        </Button>
        
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-gradient-to-r from-indigo-500/10 to-indigo-500/5 hover:from-indigo-500/20 hover:to-indigo-500/10 border border-indigo-500/20"
          variant="outline"
          onClick={handleNavigate("/p2p-insurance")}
        >
          <Users className="h-6 w-6 text-indigo-500" />
          <span className="font-semibold">Seguro P2P</span>
          <span className="text-xs text-muted-foreground">Proteção coletiva</span>
        </Button>
        
        <Button 
          className="h-auto py-6 whitespace-normal text-sm flex flex-col items-center gap-3 bg-gradient-to-r from-amber-500/10 to-amber-500/5 hover:from-amber-500/20 hover:to-amber-500/10 border border-amber-500/20"
          variant="outline"
          onClick={handleFullCoverage}
        >
          <Package className="h-6 w-6 text-amber-500" />
          <span className="font-semibold">Full Coverage Pack</span>
          <span className="text-xs text-success">Economize até 15%</span>
        </Button>
      </div>
      
      <div className="mt-6 flex justify-center">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs flex items-center gap-1 text-muted-foreground"
          onClick={handleNavigate("/insurance-dashboard")}
        >
          <Shield className="h-3.5 w-3.5" />
          Ver meus seguros ativos
        </Button>
      </div>
    </Card>
  );
};
