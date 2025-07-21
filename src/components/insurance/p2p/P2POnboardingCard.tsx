
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen, 
  Users, 
  Shield, 
  TrendingUp, 
  ArrowRight, 
  CheckCircle,
  Play
} from "lucide-react";

interface P2POnboardingCardProps {
  onGetStarted: () => void;
  userMode: 'beginner' | 'advanced';
  onModeChange: (mode: 'beginner' | 'advanced') => void;
}

export const P2POnboardingCard: React.FC<P2POnboardingCardProps> = ({
  onGetStarted,
  userMode,
  onModeChange
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      icon: <Users className="h-8 w-8 text-blue-500" />,
      title: "O que é P2P Insurance?",
      description: "Uma forma de seguro onde a comunidade se protege mutuamente, sem intermediários tradicionais.",
      details: "Você contribui para um fundo coletivo que cobre perdas de todos os participantes."
    },
    {
      icon: <Shield className="h-8 w-8 text-green-500" />,
      title: "Como funciona a proteção?",
      description: "Sua contribuição gera cobertura contra riscos específicos em DeFi.",
      details: "Se algo der errado (hack, exploit), o fundo paga sua compensação automaticamente."
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-purple-500" />,
      title: "Ganhe enquanto protege",
      description: "Suas contribuições geram rendimentos passivos através de prêmios de seguro.",
      details: "Quanto mais tempo no pool, maiores os rendimentos e menor o risco."
    }
  ];

  const benefits = [
    "✅ Sem intermediários - 100% descentralizado",
    "✅ Rendimentos de 8-12% ao ano",
    "✅ Cobertura automática e transparente",
    "✅ Governança comunitária",
    "✅ Liquidez flexível"
  ];

  return (
    <Card className="w-full border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl mb-2">
              👋 Bem-vindo ao P2P Insurance
            </CardTitle>
            <p className="text-muted-foreground">
              Proteja seus ativos DeFi e ganhe rendimentos com a comunidade
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={userMode === 'beginner' ? "default" : "outline"}
              size="sm"
              onClick={() => onModeChange('beginner')}
            >
              Iniciante
            </Button>
            <Button
              variant={userMode === 'advanced' ? "default" : "outline"}
              size="sm"
              onClick={() => onModeChange('advanced')}
            >
              Avançado
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {userMode === 'beginner' && (
          <>
            <div className="space-y-4">
              <h3 className="font-medium flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Como funciona em 3 passos simples:
              </h3>
              
              <div className="grid gap-4">
                {steps.map((step, index) => (
                  <div 
                    key={index}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      currentStep === index 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setCurrentStep(index)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {step.icon}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium mb-1">{step.title}</h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {step.description}
                        </p>
                        {currentStep === index && (
                          <p className="text-xs text-primary bg-primary/10 p-2 rounded">
                            💡 {step.details}
                          </p>
                        )}
                      </div>
                      {currentStep === index && (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-medium mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Principais benefícios:
              </h4>
              <div className="grid gap-1 text-sm">
                {benefits.map((benefit, index) => (
                  <div key={index} className="text-muted-foreground">
                    {benefit}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button onClick={onGetStarted} className="flex-1">
                <Play className="h-4 w-4 mr-2" />
                Começar Agora
              </Button>
              <Button variant="outline">
                <BookOpen className="h-4 w-4 mr-2" />
                Ler Mais
              </Button>
            </div>
          </>
        )}

        {userMode === 'advanced' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border rounded-lg">
                <div className="text-lg font-bold text-green-600">8.6%</div>
                <div className="text-sm text-muted-foreground">APY Médio</div>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="text-lg font-bold text-blue-600">$4.5M</div>
                <div className="text-sm text-muted-foreground">TVL Total</div>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="text-lg font-bold text-purple-600">285%</div>
                <div className="text-sm text-muted-foreground">Taxa Cobertura</div>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="text-lg font-bold text-orange-600">483</div>
                <div className="text-sm text-muted-foreground">Participantes</div>
              </div>
            </div>
            
            <Button onClick={onGetStarted} className="w-full">
              Acessar Interface Completa
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
