import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Wallet, 
  Shield, 
  TrendingUp, 
  Users, 
  ArrowRight,
  CheckCircle
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const WELCOME_STEPS = [
  {
    id: 1,
    title: "Bem-vindo ao WhAiLe! 🐋",
    description: "Sua plataforma completa para DeFi com IA integrada",
    icon: <Wallet className="h-12 w-12 text-primary" />,
    features: [
      "Trading inteligente com IA",
      "Lending e Borrowing automático", 
      "Staking otimizado",
      "Seguros descentralizados"
    ]
  },
  {
    id: 2,
    title: "Autenticação Híbrida 🔐",
    description: "Conecte sua carteira e tenha dados persistentes",
    icon: <Shield className="h-12 w-12 text-primary" />,
    features: [
      "Login automático via carteira",
      "Dados seguros no Supabase",
      "Sincronização em tempo real",
      "Backup automático"
    ]
  },
  {
    id: 3,
    title: "Alfred AI Assistant 🤖",
    description: "Seu assistente pessoal para DeFi",
    icon: <TrendingUp className="h-12 w-12 text-primary" />,
    features: [
      "Análise de portfolio em tempo real",
      "Sugestões de investimento",
      "Execução de operações por comando",
      "Alertas inteligentes"
    ]
  }
];

export const WelcomeModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const { user, profile } = useAuth();

  // Show welcome modal for new users
  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
    
    if (user && profile && !hasSeenWelcome) {
      setIsOpen(true);
    }
  }, [user, profile]);

  const handleNext = () => {
    if (currentStep < WELCOME_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleFinish = () => {
    localStorage.setItem('hasSeenWelcome', 'true');
    setIsOpen(false);
  };

  const currentStepData = WELCOME_STEPS[currentStep];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            {currentStepData.icon}
          </div>
          <DialogTitle className="text-xl">
            {currentStepData.title}
          </DialogTitle>
          <DialogDescription className="text-base">
            {currentStepData.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {currentStepData.features.map((feature, index) => (
            <div key={index} className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">{feature}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center pt-4">
          <div className="flex gap-1">
            {WELCOME_STEPS.map((_, index) => (
              <div
                key={index}
                className={`h-2 w-8 rounded-full transition-colors ${
                  index === currentStep ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {currentStep < WELCOME_STEPS.length - 1 ? (
              <Button onClick={handleNext} className="gap-2">
                Próximo
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleFinish} className="gap-2">
                Começar
                <CheckCircle className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {user && profile && (
          <div className="text-center pt-2 border-t">
            <Badge variant="secondary" className="text-xs">
              Logado como: {profile.display_name}
            </Badge>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};