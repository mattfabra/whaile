
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const InsuranceDashboard = () => {
  const navigate = useNavigate();
  
  return (
    <div className="container mx-auto p-4 pb-20">
      <Button 
        variant="ghost" 
        onClick={() => navigate("/")} 
        className="mb-6" 
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div>
        <h1 className="text-3xl font-bold">Dashboard de Seguros</h1>
        <p className="text-muted-foreground mb-6">
          Esta página está sendo reconstruída.
        </p>
      </div>
      
      <Card className="p-6 mb-6">
        <CardHeader>
          <CardTitle>Reconstrução em Progresso</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4">
            Estamos trabalhando em uma nova versão da plataforma de seguros. Por favor, volte em breve.
          </p>
          <div className="flex justify-center">
            <Button onClick={() => navigate("/")}>Voltar para Home</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InsuranceDashboard;
