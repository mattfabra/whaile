
import React from 'react';
import { Code, Plane, Package, Building, Ticket } from "lucide-react";
import { InsuranceType, InsuranceTypeOption } from './types';

export const insuranceTypes: InsuranceTypeOption[] = [
  {
    id: "smart-contract",
    name: "Falhas de Smart Contracts",
    icon: <Code className="h-5 w-5" />,
    description: "Proteção contra vulnerabilidades e exploits em smart contracts"
  },
  {
    id: "flight",
    name: "Atrasos de Voo",
    icon: <Plane className="h-5 w-5" />,
    description: "Compensação para atrasos e cancelamentos de voo"
  },
  {
    id: "event",
    name: "Cancelamento de Eventos",
    icon: <Ticket className="h-5 w-5" />,
    description: "Proteção contra cancelamentos de eventos"
  },
  {
    id: "delivery",
    name: "Problemas em Entregas",
    icon: <Package className="h-5 w-5" />,
    description: "Proteção para pacotes e mercadorias não entregues"
  },
  {
    id: "exchange",
    name: "Insolvência de Exchanges",
    icon: <Building className="h-5 w-5" />,
    description: "Proteção contra insolvência de exchanges"
  }
];

interface InsuranceTypeSelectorProps {
  selectedType: InsuranceType | "";
  onTypeSelect: (type: InsuranceType) => void;
}

export const InsuranceTypeSelector: React.FC<InsuranceTypeSelectorProps> = ({ 
  selectedType, 
  onTypeSelect 
}) => {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">Tipo de Proteção</label>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {insuranceTypes.map((type) => (
          <button
            key={type.id}
            onClick={() => onTypeSelect(type.id)}
            className={`p-3 rounded-lg border flex flex-col items-center gap-2 transition-colors ${
              selectedType === type.id 
                ? "border-primary bg-primary/10" 
                : "border-input hover:bg-accent"
            }`}
          >
            <div className={`p-2 rounded-full ${
              selectedType === type.id ? "bg-primary/20" : "bg-muted"
            }`}>
              {type.icon}
            </div>
            <span className="text-xs font-medium text-center">{type.name}</span>
          </button>
        ))}
      </div>
      
      {/* Description of selected type */}
      {selectedType && (
        <div className="mt-2 text-sm text-muted-foreground">
          {insuranceTypes.find(t => t.id === selectedType)?.description}
        </div>
      )}
    </div>
  );
};
