
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Shield, Users, Package, LayoutDashboard } from "lucide-react";

interface InsuranceOptionsPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InsuranceOptionsPopup({ 
  open, 
  onOpenChange 
}: InsuranceOptionsPopupProps) {
  const navigate = useNavigate();
  const [coverageAmount, setCoverageAmount] = useState("");
  
  const handleOptionClick = (path: string) => {
    onOpenChange(false);
    if (coverageAmount) {
      navigate(`${path}?amount=${coverageAmount}`);
    } else {
      navigate(path);
    }
  };
  
  const calculatePremiums = (amount: string) => {
    if (!amount || isNaN(Number(amount))) {
      return {
        blockchain: "0.00",
        p2p: "0.00",
        discount: "0.00",
        fullPack: "0.00"
      };
    }
    
    const value = Number(amount);
    const blockchainPremium = value * 0.05;
    const p2pPremium = value * 0.03;
    const combinedPremium = blockchainPremium + p2pPremium;
    const discount = combinedPremium * 0.1;
    const fullPackPremium = combinedPremium - discount;
    
    return {
      blockchain: blockchainPremium.toFixed(2),
      p2p: p2pPremium.toFixed(2),
      discount: discount.toFixed(2),
      fullPack: fullPackPremium.toFixed(2)
    };
  };
  
  const premiums = calculatePremiums(coverageAmount);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Opções de Seguro
          </DialogTitle>
          <DialogDescription>
            Proteja seus ativos digitais contra riscos com nossas soluções de seguro baseadas em blockchain.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Card 
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => handleOptionClick("/blockchain-insurance")}
            >
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div className="p-3 bg-primary/10 rounded-full mb-2">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-medium">Blockchain Insurance</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Seguro auto-executável via smart contracts
                </p>
              </CardContent>
            </Card>
            
            <Card 
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => handleOptionClick("/p2p-insurance")}
            >
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div className="p-3 bg-indigo-500/10 rounded-full mb-2">
                  <Users className="h-6 w-6 text-indigo-500" />
                </div>
                <h3 className="font-medium">P2P Insurance Pool</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Pool descentralizado com rendimentos
                </p>
              </CardContent>
            </Card>
            
            <Card 
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => handleOptionClick("/full-coverage-pack")}
            >
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div className="p-3 bg-amber-500/10 rounded-full mb-2">
                  <Package className="h-6 w-6 text-amber-500" />
                </div>
                <h3 className="font-medium">Full Coverage Pack</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Proteção completa com desconto
                </p>
              </CardContent>
            </Card>
            
            <Card 
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => handleOptionClick("/insurance-dashboard")}
            >
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div className="p-3 bg-green-500/10 rounded-full mb-2">
                  <LayoutDashboard className="h-6 w-6 text-green-500" />
                </div>
                <h3 className="font-medium">Painel de Seguros</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Gerencie suas posições de seguro
                </p>
              </CardContent>
            </Card>
          </div>
          
          <div className="mt-4">
            <div className="space-y-4">
              <label className="text-sm font-medium">
                Digite o valor que deseja proteger (USD)
              </label>
              <Input
                type="number"
                placeholder="Digite o valor que deseja proteger (USD)"
                value={coverageAmount}
                onChange={(e) => setCoverageAmount(e.target.value)}
              />
              
              {coverageAmount && !isNaN(Number(coverageAmount)) && Number(coverageAmount) > 0 && (
                <div className="border rounded-md p-3 bg-muted/50">
                  <h4 className="text-sm font-medium mb-2">Simulação de custos:</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Blockchain Insurance (5%):</span>
                      <span>${premiums.blockchain}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>P2P Insurance (3%):</span>
                      <span>${premiums.p2p}</span>
                    </div>
                    <div className="flex justify-between text-green-600">
                      <span>Desconto Full Pack (10%):</span>
                      <span>-${premiums.discount}</span>
                    </div>
                    <div className="flex justify-between font-medium border-t pt-1 mt-1">
                      <span>Full Coverage Pack Total:</span>
                      <span>${premiums.fullPack}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
