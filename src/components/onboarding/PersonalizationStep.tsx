import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Sparkles, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { availableEmojis } from "../user/types";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/contexts/LanguageContext";

interface PersonalizationStepProps {
  onComplete: (username: string, emoji: string) => void;
  isLoading?: boolean;
  /** Nome informado ao Whaile no WhatsApp (pré-preenche o campo) */
  suggestedName?: string;
}

const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
const MIN_LENGTH = 3;
const MAX_LENGTH = 20;

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export const PersonalizationStep: React.FC<PersonalizationStepProps> = ({ 
  onComplete, 
  isLoading,
  suggestedName,
}) => {
  const { t } = useLanguage();
  const [username, setUsername] = useState(
    (suggestedName || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 20)
  );
  const [selectedEmoji, setSelectedEmoji] = useState("🐳");
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateUsername = useCallback((value: string): string | null => {
    if (value.length === 0) return null;
    if (value.length < MIN_LENGTH) {
      return t("onboarding.usernameMinLen").replace("{n}", String(MIN_LENGTH));
    }
    if (value.length > MAX_LENGTH) {
      return t("onboarding.usernameMaxLen").replace("{n}", String(MAX_LENGTH));
    }
    if (!USERNAME_REGEX.test(value)) return t("onboarding.usernameCharsOnly");
    return null;
  }, [t]);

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
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Sparkles className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("onboarding.profileTitle")}
          </h1>
          <p className="text-muted-foreground text-lg">
            {t("onboarding.profileSubtitle")}
          </p>

        </div>

        {/* Form */}
        <div className="space-y-6 bg-card p-8 rounded-2xl border shadow-lg">


          {/* Username Input */}
          <div className="space-y-3">
            <Label htmlFor="username" className="text-sm font-medium">
              {t("onboarding.username")}
            </Label>
            <div className="relative">
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                placeholder="ex: crypto_whale"
                className={`text-lg pr-10 ${
                  usernameStatus === 'available' ? 'border-success focus-visible:ring-green-500' :
                  usernameStatus === 'taken' || usernameStatus === 'invalid' ? 'border-destructive focus-visible:ring-destructive' : ''
                }`}
                maxLength={MAX_LENGTH}
                onKeyDown={(e) => e.key === 'Enter' && canSubmit && handleContinue()}
                autoFocus
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                {usernameStatus === 'available' && <CheckCircle className="h-4 w-4 text-success" />}
                {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <XCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
            <div className="min-h-[20px]">
              {validationError && (
                <p className="text-xs text-destructive">{validationError}</p>
              )}
              {usernameStatus === 'taken' && (
                <p className="text-xs text-destructive">{t("onboarding.usernameTaken")}</p>
              )}
              {usernameStatus === 'available' && (
                <p className="text-xs text-success">{t("onboarding.usernameAvailable")}</p>
              )}
              {usernameStatus === 'idle' && username.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("onboarding.usernameHint")}</p>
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
                {t("onboarding.creatingProfile")}
              </>
            ) : (
              <>
                {t("common.continue")}
                <Sparkles className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          {t("onboarding.changeLater")}
        </p>
      </div>
    </div>
  );
};
