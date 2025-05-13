
import { Shield, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export const EmptyInsuranceState = () => {
  const navigate = useNavigate();
  
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="bg-muted/50 rounded-full p-4 mb-4">
        <Shield className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium">Nenhuma posição de seguro encontrada</h3>
      <p className="text-sm text-muted-foreground mt-1 mb-6 text-center max-w-sm">
        Proteja seus ativos digitais adicionando uma cobertura blockchain, 
        contribuindo para um pool P2P ou ativando um pacote completo.
      </p>
      <div className="flex flex-wrap gap-2 justify-center">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => navigate('/blockchain-insurance')}
        >
          <Plus className="h-4 w-4 mr-1" /> Blockchain Insurance
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => navigate('/p2p-insurance')}
        >
          <Plus className="h-4 w-4 mr-1" /> P2P Pool
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => navigate('/full-coverage-pack')}
        >
          <Plus className="h-4 w-4 mr-1" /> Full Coverage
        </Button>
      </div>
    </div>
  );
};
