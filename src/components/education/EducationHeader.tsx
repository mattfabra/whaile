
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EducationHeaderProps {
  handleBack: (e: React.MouseEvent) => void;
}

export const EducationHeader = ({ handleBack }: EducationHeaderProps) => {
  return (
    <>
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <h1 className="text-3xl font-bold mb-2">Centro Educacional</h1>
      <p className="text-muted-foreground mb-6">Aprenda sobre blockchain, criptomoedas e finanças descentralizadas</p>
    </>
  );
};
