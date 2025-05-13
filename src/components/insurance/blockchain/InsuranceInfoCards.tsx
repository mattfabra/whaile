
import { Card } from "@/components/ui/card";
import { Shield, Check, File, Clock } from "lucide-react";

export const InsuranceInfoCards = () => {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">Como funciona</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h4 className="font-medium">Proteção Descentralizada</h4>
          </div>
          <p className="text-xs text-muted-foreground">
            Seguros baseados em blockchain com verificação automática por oracles confiáveis.
            Os pagamentos são automatizados quando o evento coberto é confirmado.
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Check className="h-5 w-5 text-green-500" />
            <h4 className="font-medium">Pagamento Imediato</h4>
          </div>
          <p className="text-xs text-muted-foreground">
            Verificação em 24 horas e pagamento em até 48 horas após confirmação,
            sem processos burocráticos de análise manual.
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <File className="h-5 w-5 text-blue-500" />
            <h4 className="font-medium">NFT como Apólice</h4>
          </div>
          <p className="text-xs text-muted-foreground">
            Cada política gera um NFT único que serve como comprovante imutável
            da sua cobertura e pode ser verificado na blockchain.
          </p>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-500" />
            <h4 className="font-medium">Cobertura Flexível</h4>
          </div>
          <p className="text-xs text-muted-foreground">
            Escolha a duração da cobertura e o valor protegido. Cancele a qualquer
            momento após 7 dias com reembolso proporcional.
          </p>
        </Card>
      </div>
    </div>
  );
};
