
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const LendingPage = () => {
  const navigate = useNavigate();
  
  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>
      
      <h1 className="text-3xl font-bold mb-6">Empréstimos e Financiamentos</h1>
      
      <div className="p-8 text-center rounded-lg border-2 border-dashed">
        <p className="text-muted-foreground">
          Página em construção. Empréstimos e financiamentos serão implementados aqui.
        </p>
      </div>
    </div>
  );
};

export default LendingPage;
