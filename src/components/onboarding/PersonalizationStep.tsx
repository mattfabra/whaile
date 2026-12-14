import React, { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, CheckCircle, XCircle, Loader2 } from "lucide-react";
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

type UsernameStatus = "idle" | "valid" | "invalid";

export const PersonalizationStep: React.FC<PersonalizationStepProps> = ({
  onComplete,
  isLoading,
  suggestedName,
}) => {
  const { t } = useLanguage();
  const [username, setUsername] = useState(
    (suggestedName || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .slice(0, 20),
  );
  const [selectedEmoji] = useState("🐳");
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>("idle");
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

  useEffect(() => {
    const error = validateUsername(username);
    setValidationError(error);
    if (!username) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus(error ? "invalid" : "valid");
  }, [username, validateUsername]);

  const handleContinue = () => {
    if (username.trim() && usernameStatus === "valid") {
      onComplete(username.trim().toLowerCase(), selectedEmoji);
    }
  };

  const canSubmit = username.trim().length >= MIN_LENGTH && usernameStatus === "valid" && !isLoading;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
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

        <div className="space-y-6 bg-card p-8 rounded-2xl border shadow-lg">
          <div className="space-y-3">
            <Label htmlFor="username" className="text-sm font-medium">
              {t("onboarding.username")}
            </Label>
            <div className="relative">
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
                placeholder="ex: crypto_whale"
                className={`text-lg pr-10 ${
                  usernameStatus === "valid"
                    ? "border-success focus-visible:ring-green-500"
                    : usernameStatus === "invalid"
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                }`}
                maxLength={MAX_LENGTH}
                onKeyDown={(e) => e.key === "Enter" && canSubmit && handleContinue()}
                autoFocus
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === "valid" && <CheckCircle className="h-4 w-4 text-success" />}
                {usernameStatus === "invalid" && <XCircle className="h-4 w-4 text-destructive" />}
              </div>
            </div>
            <div className="min-h-[20px]">
              {validationError && (
                <p className="text-xs text-destructive">{validationError}</p>
              )}
              {!validationError && username.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("onboarding.usernameHint")}</p>
              )}
            </div>
          </div>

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

        <p className="text-center text-sm text-muted-foreground">
          {t("onboarding.changeLater")}
        </p>
      </div>
    </div>
  );
};
