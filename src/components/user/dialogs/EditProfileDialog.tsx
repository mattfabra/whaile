import React, { useState, useEffect } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, User, Loader2 } from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { availableEmojis } from "../types";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

const withTimeout = async <T,>(
  promise: PromiseLike<T>,
  label: string,
  timeoutTemplate: string,
  timeoutMs = 12000,
): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(timeoutTemplate.replace("{label}", label))), timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeout]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditProfileDialog: React.FC<EditProfileDialogProps> = ({ open, onOpenChange }) => {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("👤");
  const [isSaving, setIsSaving] = useState(false);

  // Load from profile - Phase 1: Reactive update
  useEffect(() => {
    if (profile) {
      setName(profile.display_name || "");
      setEmoji(profile.preferences?.emoji || "👤");
    }
  }, [profile?.display_name, profile?.preferences?.emoji, profile?.updated_at]);

  // FASE 1: Optimistic update with custom event
  const handleSave = async () => {
    if (!user?.id) {
      toast.error(t("toast.notAuthenticated"));
      return;
    }
    
    if (!name.trim()) {
      toast.error(t("profile.nameEmpty"));
      return;
    }

    setIsSaving(true);
    
    // 1. OPTIMISTIC UPDATE: Update UI immediately
    const optimisticProfile = {
      ...profile,
      display_name: name.trim(),
      preferences: {
        ...(profile?.preferences || {}),
        emoji: emoji
      },
      _renderKey: Date.now()
    };
    
    // Dispatch custom event for immediate UI update
    window.dispatchEvent(new CustomEvent('profile-updated', { 
      detail: optimisticProfile 
    }));
    
    console.log('⚡ [EDIT PROFILE] Optimistic update dispatched');
    
    try {
      // 2. SAVE TO DATABASE
      const { data, error } = await withTimeout(
        supabase
          .from('profiles')
          .update({ 
            display_name: name.trim(),
            avatar_url: emoji,
            preferences: {
              ...(profile?.preferences || {}),
              emoji: emoji
            },
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .select()
          .maybeSingle(),
        t("settings.saveProfileLabel"),
        t("settings.timeoutError"),
      );

      if (error) {
        console.error('❌ [EDIT PROFILE] Supabase error:', {
          message: error.message,
          code: (error as any).code,
          details: (error as any).details,
          hint: (error as any).hint,
        });
        throw error;
      }
      
      if (!data) {
        throw new Error(t("settings.profileNotUpdated"));
      }

      window.dispatchEvent(new CustomEvent('profile-updated', { 
        detail: { ...data, _renderKey: Date.now() } 
      }));

      console.log('✅ [EDIT PROFILE] Dados salvos no banco');
      
      // 3. REFRESH FROM DATABASE (ensures sync)
      void withTimeout(
        refreshProfile(),
        t("settings.refreshScreenLabel"),
        t("settings.timeoutError"),
        8000,
      ).catch((refreshError) => {
        console.warn('⚠️ [EDIT PROFILE] Refresh pós-save falhou, mantendo atualização local:', refreshError);
      });
      
      toast.success(t("profile.updateSuccess"));
      onOpenChange(false);
    } catch (error) {
      console.error('❌ [EDIT PROFILE] Erro ao atualizar perfil:', error);
      toast.error(t("profile.updateError"));
      
      // Rollback optimistic update on error
      await refreshProfile();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<Edit className="h-5 w-5" />}
            label={t("profile.editTitle")}
          />
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {t("profile.editTitle")}
          </DialogTitle>
          <DialogDescription>
            {t("profile.editDesc")}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Emoji Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">{t("profile.avatar")}</Label>
            <div className="flex flex-col gap-4">
              <div className="text-6xl text-center">{emoji}</div>
              <div className="grid grid-cols-6 gap-2">
                {availableEmojis.map(e => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className={`h-12 w-12 rounded-lg flex items-center justify-center text-2xl transition-all hover:scale-110 ${
                      emoji === e 
                        ? 'bg-primary/20 ring-2 ring-primary' 
                        : 'bg-secondary/50 hover:bg-secondary'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Name Input */}
          <div className="space-y-3">
            <Label htmlFor="name" className="text-sm font-medium">{t("profile.name")}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("settings.yourName")}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
          </div>

          <Button 
            onClick={handleSave} 
            className="w-full"
            disabled={isSaving || !name.trim()}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("common.saving")}
              </>
            ) : (
              t("common.save")
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
