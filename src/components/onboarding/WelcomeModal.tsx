import React, { useState, useEffect, useMemo } from 'react';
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
  ArrowRight,
  CheckCircle,
  User,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { availableEmojis } from "../user/types";
import type { MessageKey } from "@/lib/i18n/messages";

type WelcomeStep = {
  id: number;
  titleKey: MessageKey;
  descriptionKey: MessageKey;
  icon: React.ReactNode;
  isPersonalization?: boolean;
  featureKeys?: MessageKey[];
};

export const WelcomeModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🦈');
  const [isSaving, setIsSaving] = useState(false);

  const welcomeSteps: WelcomeStep[] = useMemo(
    () => [
      {
        id: 0,
        titleKey: "welcome.personalizeTitle",
        descriptionKey: "welcome.personalizeDesc",
        icon: <User className="h-12 w-12 text-primary" />,
        isPersonalization: true,
      },
      {
        id: 1,
        titleKey: "welcome.step1Title",
        descriptionKey: "welcome.step1Desc",
        icon: <Wallet className="h-12 w-12 text-primary" />,
        featureKeys: ["welcome.step1f1", "welcome.step1f2", "welcome.step1f3", "welcome.step1f4"],
      },
      {
        id: 2,
        titleKey: "welcome.step2Title",
        descriptionKey: "welcome.step2Desc",
        icon: <Shield className="h-12 w-12 text-primary" />,
        featureKeys: ["welcome.step2f1", "welcome.step2f2", "welcome.step2f3", "welcome.step2f4"],
      },
      {
        id: 3,
        titleKey: "welcome.step3Title",
        descriptionKey: "welcome.step3Desc",
        icon: <TrendingUp className="h-12 w-12 text-primary" />,
        featureKeys: ["welcome.step3f1", "welcome.step3f2", "welcome.step3f3", "welcome.step3f4"],
      },
    ],
    [],
  );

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
      toast.error(t('welcome.needName'));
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
      toast.success(t('welcome.profileSaved'));
      setCurrentStep(currentStep + 1);
    } catch (error) {
      console.error('Error saving personalization:', error);
      toast.error(t('welcome.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleNext = () => {
    if (currentStep < welcomeSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleFinish = () => {
    localStorage.setItem('hasSeenWelcome', 'true');
    setIsOpen(false);
  };

  const currentStepData = welcomeSteps[currentStep];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            {currentStepData.icon}
          </div>
          <DialogTitle className="text-xl">
            {t(currentStepData.titleKey)}
          </DialogTitle>
          <DialogDescription className="text-base">
            {t(currentStepData.descriptionKey)}
          </DialogDescription>
        </DialogHeader>

        {currentStepData.isPersonalization ? (
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="displayName">{t("welcome.displayName")}</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("welcome.namePlaceholder")}
                className="text-center"
              />
            </div>

            <div className="space-y-2">
              <Label>{t("welcome.chooseAvatar")}</Label>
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
            {currentStepData.featureKeys?.map((featureKey) => (
              <div key={featureKey} className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <span className="text-sm">{t(featureKey)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-between items-center pt-4">
          <div className="flex gap-1">
            {welcomeSteps.map((_, index) => (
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
                {isSaving ? t('common.saving') : t('common.continue')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : currentStep < welcomeSteps.length - 1 ? (
              <Button onClick={handleNext} className="gap-2">
                {t("welcome.next")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleFinish} className="gap-2">
                {t("welcome.start")}
                <CheckCircle className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {user && profile && (
          <div className="text-center pt-2 border-t">
            <Badge variant="secondary" className="text-xs">
              {t("welcome.loggedInAs")}: {profile.display_name}
            </Badge>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
