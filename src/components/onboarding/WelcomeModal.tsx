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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Wallet, 
  Shield, 
  TrendingUp, 
  Users, 
  ArrowRight,
  CheckCircle,
  User,
  Smile
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { availableEmojis } from "../user/types";

const WELCOME_STEPS = [
  {
    id: 0,
    title: "Personalize Seu Perfil 🎨",
    description: "Como você gostaria de ser chamado?",
    icon: <User className="h-12 w-12 text-primary" />,
    isPersonalization: true
  },
  {
    id: 1,
    title: "Bem-vindo ao WhAiLe! 🐳",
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
    title: "AI Assistant 🤖",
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
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🦈');
  const [isSaving, setIsSaving] = useState(false);

  // Show welcome modal for new users
  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
    
    if (user && profile && !hasSeenWelcome) {
      // Set initial values from profile
      setDisplayName(profile.display_name || '');
      setSelectedEmoji(profile.preferences?.emoji || '🦈');
      setIsOpen(true);
    }
  }, [user, profile]);

  const handleSavePersonalization = async () => {
    if (!displayName.trim()) {
      toast.error('Por favor, escolha um nome');
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim(),
          preferences: {
            ...profile?.preferences,
            emoji: selectedEmoji
          }
        })
        .eq('user_id', profile?.user_id);

      if (error) throw error;
      
      await refreshProfile();
      toast.success('Perfil personalizado!');
      setCurrentStep(currentStep + 1);
    } catch (error) {
      console.error('Error saving personalization:', error);
      toast.error('Erro ao salvar personalização');
    } finally {
      setIsSaving(false);
    }
  };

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

        {currentStepData.isPersonalization ? (
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="displayName">Nome de Exibição</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Digite seu nome"
                className="text-center"
              />
            </div>

            <div className="space-y-2">
              <Label>Escolha seu Avatar</Label>
              <div className="grid grid-cols-7 gap-2">
                {availableEmojis.map((emoji) => (
                  <Button
                    key={emoji}
                    variant={selectedEmoji === emoji ? "default" : "outline"}
                    className="h-12 text-2xl p-0"
                    onClick={() => setSelectedEmoji(emoji)}
                  >
                    {emoji}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {currentStepData.features?.map((feature, index) => (
              <div key={index} className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">{feature}</span>
              </div>
            ))}
          </div>
        )}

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
            {currentStepData.isPersonalization ? (
              <Button 
                onClick={handleSavePersonalization} 
                className="gap-2"
                disabled={isSaving || !displayName.trim()}
              >
                {isSaving ? 'Salvando...' : 'Continuar'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : currentStep < WELCOME_STEPS.length - 1 ? (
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