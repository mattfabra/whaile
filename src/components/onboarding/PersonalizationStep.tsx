import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Sparkles, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { availableEmojis } from "../user/types";
import { supabase } from "@/integrations/supabase/client";

interface PersonalizationStepProps {
  onComplete: (username: string, emoji: string) => void;
  isLoading?: boolean;
}

const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
const MIN_LENGTH = 3;
const MAX_LENGTH = 20;

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export const PersonalizationStep: React.FC<PersonalizationStepProps> = ({ 
  onComplete, 
  isLoading 
}) => {
  const [username, setUsername] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🐳");
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateUsername = useCallback((value: string): string | null => {
    if (value.length === 0) return null;
    if (value.length < MIN_LENGTH) return `Mínimo de ${MIN_LENGTH} caracteres`;
    if (value.length > MAX_LENGTH) return `Máximo de ${MAX_LENGTH} caracteres`;
    if (!USERNAME_REGEX.test(value)) return "Apenas letras, números e underline (_)";
    return null;
  }, []);

  // Debounced uniqueness check
  useEffect(() => {
    const error = validateUsername(username);
    setValidationError(error);

    if (error || username.length < MIN_LENGTH) {
      setUsernameStatus(username.length > 0 && username.length < MIN_LENGTH ? 'invalid' : 'idle');
      return;
    }

    setUsernameStatus('checking');
    const timeout = setTimeout(async () => {
      try {
        const { data, error: dbError } = await supabase
          .from('profiles')
          .select('username')
          .eq('username', username.toLowerCase())
          .maybeSingle();

        if (dbError) {
          console.error('Error checking username:', dbError);
          setUsernameStatus('idle');
          return;
        }

        setUsernameStatus(data ? 'taken' : 'available');
      } catch {
        setUsernameStatus('idle');
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [username, validateUsername]);

  const handleContinue = () => {
    if (username.trim() && usernameStatus === 'available') {
      onComplete(username.trim().toLowerCase(), selectedEmoji);
    }
  };

  const canSubmit = username.trim().length >= MIN_LENGTH && usernameStatus === 'available' && !isLoading;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Configure seu Perfil
          </h1>
          <p className="text-muted-foreground text-lg">
            Escolha seu nome de usuário e avatar para a comunidade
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
              <div className="grid grid-cols-7 gap-2">
                {availableEmojis.map((emoji, index) => (
                  <button
                    key={`${emoji}-${index}`}
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`h-11 w-11 rounded-lg flex items-center justify-center text-2xl transition-all hover:scale-110 ${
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

          {/* Username Input */}
          <div className="space-y-3">
            <Label htmlFor="username" className="text-sm font-medium">
              Nome de Usuário
            </Label>
            <div className="relative">
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                placeholder="ex: crypto_whale"
                className={`text-lg pr-10 ${
                  usernameStatus === 'available' ? 'border-green-500 focus-visible:ring-green-500' :
                  usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'border-destructive focus-visible:ring-destructive' : ''
                }`}
                maxLength={MAX_LENGTH}
                onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleContinue()}
                autoFocus
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                {usernameStatus === 'available' && <CheckCircle className="h-4 w-4 text-green-500" />}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <XCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
            <div className="min-h-[20px]">
              {validationError && (
                <p className="text-xs text-destructive">{validationError}</p>
              )}
              {usernameStatus === 'taken' && (
                <p className="text-xs text-destructive">Este nome de usuário já está em uso</p>
              )}
              {usernameStatus === 'available' && (
                <p className="text-xs text-green-500">Nome de usuário disponível!</p>
              )}
              {usernameStatus === 'idle' && username.length === 0 && (
                <p className="text-xs text-muted-foreground">Letras, números e underline (_). 3-20 caracteres.</p>
              )}
            </div>
          </div>

          {/* Continue Button */}
          <Button 
            onClick={handleContinue}
            disabled={!canSubmit}
            className="w-full h-12 text-lg"
            size="lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin h-5 w-5 mr-2" />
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
