import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Sparkles } from "lucide-react";
import { availableEmojis } from "../user/types";

interface PersonalizationStepProps {
  onComplete: (displayName: string, emoji: string) => void;
  isLoading?: boolean;
}

export const PersonalizationStep: React.FC<PersonalizationStepProps> = ({ 
  onComplete, 
  isLoading 
}) => {
  const [displayName, setDisplayName] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("👤");

  const handleContinue = () => {
    if (displayName.trim()) {
      onComplete(displayName.trim(), selectedEmoji);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Personalize seu Perfil
          </h1>
          <p className="text-muted-foreground text-lg">
            Como você gostaria de ser chamado?
          </p>
        </div>

        {/* Form */}
        <div className="space-y-6 bg-card p-8 rounded-2xl border shadow-lg">
          {/* Emoji Selection */}
          <div className="space-y-4">
            <Label className="text-sm font-medium flex items-center gap-2">
              <User className="h-4 w-4" />
              Escolha seu Avatar
            </Label>
            <div className="flex flex-col gap-4">
              <div className="text-6xl text-center animate-bounce-subtle">
                {selectedEmoji}
              </div>
              <div className="grid grid-cols-6 gap-2">
                {availableEmojis.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`h-12 w-12 rounded-lg flex items-center justify-center text-2xl transition-all hover:scale-110 ${
                      selectedEmoji === emoji 
                        ? 'bg-primary/20 ring-2 ring-primary' 
                        : 'bg-secondary/50 hover:bg-secondary'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Name Input */}
          <div className="space-y-3">
            <Label htmlFor="displayName" className="text-sm font-medium">
              Nome de Exibição
            </Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Digite seu nome"
              className="text-lg"
              onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
              autoFocus
            />
          </div>

          {/* Continue Button */}
          <Button 
            onClick={handleContinue}
            disabled={!displayName.trim() || isLoading}
            className="w-full h-12 text-lg"
            size="lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                Criando perfil...
              </>
            ) : (
              <>
                Continuar
                <Sparkles className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          Você poderá alterar essas informações depois
        </p>
      </div>
    </div>
  );
};
