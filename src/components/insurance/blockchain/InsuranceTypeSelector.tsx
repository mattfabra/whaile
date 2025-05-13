
import { Shield, Plane, Calendar, Truck, Building } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { InsuranceType, InsuranceTypeOption } from "./types";
import { cn } from "@/lib/utils";

export const insuranceTypes: InsuranceTypeOption[] = [
  {
    id: "smart-contract",
    name: "Smart Contract",
    description: "Proteção contra falhas em contratos inteligentes, hacks e exploits",
    icon: <Shield className="h-4 w-4" />,
  },
  {
    id: "flight",
    name: "Atrasos de Voo",
    description: "Cobertura para voos atrasados ou cancelados",
    icon: <Plane className="h-4 w-4" />,
  },
  {
    id: "event",
    name: "Cancelamento de Evento",
    description: "Proteção para eventos cancelados ou adiados",
    icon: <Calendar className="h-4 w-4" />,
  },
  {
    id: "delivery",
    name: "Entregas",
    description: "Cobertura para atrasos ou perdas em entregas",
    icon: <Truck className="h-4 w-4" />,
  },
  {
    id: "exchange",
    name: "Insolvência de Exchange",
    description: "Proteção contra falência ou insolvência de exchanges",
    icon: <Building className="h-4 w-4" />,
  },
];

interface InsuranceTypeSelectorProps {
  selectedType: InsuranceType | "";
  onTypeSelect: (type: InsuranceType) => void;
}

export const InsuranceTypeSelector = ({ 
  selectedType, 
  onTypeSelect 
}: InsuranceTypeSelectorProps) => {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">Selecionar tipo de risco</label>
      <div className="grid grid-cols-1 gap-2">
        {insuranceTypes.map((type) => (
          <Card 
            key={type.id}
            className={cn(
              "cursor-pointer transition-colors hover:border-primary",
              selectedType === type.id ? "border-primary bg-primary/5" : ""
            )}
            onClick={() => onTypeSelect(type.id)}
          >
            <CardContent className="p-3 flex items-center gap-3">
              <div className={cn(
                "p-1.5 rounded-md flex-shrink-0",
                selectedType === type.id ? "bg-primary text-white" : "bg-muted"
              )}>
                {type.icon}
              </div>
              <div>
                <h4 className="font-medium">{type.name}</h4>
                <p className="text-xs text-muted-foreground">{type.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
