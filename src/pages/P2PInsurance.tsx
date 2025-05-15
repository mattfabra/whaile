
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const P2PInsurance = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <Card className="p-6">
        <CardHeader>
          <CardTitle className="text-center">P2P Insurance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center mb-4">
            Esta página está sendo reconstruída. Por favor, volte em breve.
          </p>
          <div className="flex justify-center">
            <Button onClick={() => navigate("/")}>Voltar para Home</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default P2PInsurance;
