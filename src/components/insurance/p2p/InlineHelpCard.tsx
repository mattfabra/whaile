
import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Users, 
  Shield, 
  TrendingUp, 
  ChevronRight,
  CheckCircle,
  ArrowDown
} from "lucide-react";

export const InlineHelpCard: React.FC = () => {
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const steps = [
    {
      icon: <Users className="h-5 w-5 text-blue-500" />,
      title: "1. Contribua para o Pool",
      description: "Deposite seus tokens para participar do seguro coletivo",
      details: "Escolha o valor e o token que deseja contribuir. Quanto maior a contribuição, maior sua proteção e rendimentos."
    },
    {
      icon: <Shield className="h-5 w-5 text-green-500" />,
      title: "2. Ganhe Proteção Automática",
      description: "Seus ativos ficam protegidos contra hacks e exploits",
      details: "Se algo der errado em protocolos DeFi, o pool compensará suas perdas automaticamente através de votação da comunidade."
    },
    {
      icon: <TrendingUp className="h-5 w-5 text-purple-500" />,
      title: "3. Receba Rendimentos Passivos",
      description: "Ganhe até 8.6% ao ano em rendimentos",
      details: "Seus tokens geram rendimentos através de prêmios de seguro pagos por outros usuários DeFi que querem proteção."
    }
  ];

  return (
    <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/10">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-4 w-4 text-blue-600" />
          <h3 className="font-medium text-blue-800 dark:text-blue-400">
            Como funciona em 3 passos simples
          </h3>
        </div>

        <div className="space-y-3">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <div 
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  expandedStep === index 
                    ? 'border-blue-300 bg-blue-100/50 dark:bg-blue-900/20' 
                    : 'border-border hover:border-blue-200 bg-background/50'
                }`}
                onClick={() => setExpandedStep(expandedStep === index ? null : index)}
              >
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0">
                    {step.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-sm mb-1">{step.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {expandedStep === index && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                    <ChevronRight 
                      className={`h-4 w-4 text-muted-foreground transition-transform ${
                        expandedStep === index ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                </div>
                
                {expandedStep === index && (
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <p className="text-xs text-blue-700 dark:text-blue-400 bg-blue-100/50 dark:bg-blue-900/30 p-2 rounded">
                      💡 {step.details}
                    </p>
                  </div>
                )}
              </div>
              
              {index < steps.length - 1 && (
                <div className="flex justify-center py-1">
                  <ArrowDown className="h-3 w-3 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-blue-200">
          <div className="bg-blue-100/50 dark:bg-blue-900/20 p-3 rounded text-xs">
            <p className="text-blue-800 dark:text-blue-300 font-medium mb-2">
              ⭐ Principais benefícios:
            </p>
            <ul className="text-blue-700 dark:text-blue-400 space-y-1">
              <li>✅ 100% descentralizado - sem intermediários</li>
              <li>✅ Proteção automática e transparente</li>
              <li>✅ Rendimentos passivos garantidos</li>
              <li>✅ Liquidez flexível após período de lock</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
