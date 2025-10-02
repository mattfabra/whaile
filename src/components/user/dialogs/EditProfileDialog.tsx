import React, { useState, useEffect } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Edit,
  User,
  Eye,
  EyeOff
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { availableEmojis } from "../types";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditProfileDialog: React.FC<EditProfileDialogProps> = ({ open, onOpenChange }) => {
  const { user, profile, refreshProfile } = useAuth();
  
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [emoji, setEmoji] = useState("👤");
  const [isSaving, setIsSaving] = useState(false);

  // Sync with profile when it changes
  useEffect(() => {
    if (profile) {
      setName(profile.display_name || "");
      setBio(profile.bio || "");
      setEmoji(profile.preferences?.emoji || "👤");
    }
  }, [profile]);

  const updateProfile = async (updates: any) => {
    if (!user?.id || isSaving) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('user_id', user.id);

      if (error) throw error;
      
      await refreshProfile();
      toast.success('Perfil atualizado!');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Erro ao atualizar perfil');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNameSave = async () => {
    if (!name.trim()) {
      toast.error('Nome não pode ser vazio');
      return;
    }
    await updateProfile({ display_name: name });
  };

  const handleBioSave = async () => {
    await updateProfile({ bio: bio });
  };

  const handleEmojiClick = async (newEmoji: string) => {
    setEmoji(newEmoji);
    const currentPrefs = profile?.preferences || {};
    await updateProfile({
      preferences: {
        ...currentPrefs,
        emoji: newEmoji
      }
    });
  };

  const handleVisibilityToggle = async (field: 'profile' | 'activity') => {
    const currentPrefs = profile?.preferences || {};
    const currentVisibility = currentPrefs.visibility || { profile: true, activity: false };
    
    await updateProfile({
      preferences: {
        ...currentPrefs,
        visibility: {
          ...currentVisibility,
          [field]: !currentVisibility[field]
        }
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<Edit className="h-5 w-5" />}
            label="Editar Perfil"
          />
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Editar Perfil
          </DialogTitle>
          <DialogDescription>
            Personalize seu perfil público
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Avatar Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Avatar</Label>
            <div className="flex items-center gap-3">
              <div className="text-4xl">{emoji}</div>
              <div className="grid grid-cols-6 gap-2 flex-1">
                {availableEmojis.slice(0, 12).map(e => (
                  <button
                    key={e}
                    onClick={() => handleEmojiClick(e)}
                    disabled={isSaving}
                    className={`h-10 w-10 rounded-lg flex items-center justify-center text-xl transition-all hover:scale-110 ${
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
            <Label htmlFor="name" className="text-sm font-medium">Nome</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleNameSave}
              placeholder="Seu nome"
              disabled={isSaving}
            />
          </div>

          {/* Bio Input */}
          <div className="space-y-3">
            <Label htmlFor="bio" className="text-sm font-medium">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              onBlur={handleBioSave}
              placeholder="Conte algo sobre você..."
              className="min-h-[80px] resize-none"
              disabled={isSaving}
            />
          </div>

          {/* Visibility Settings */}
          <div className="space-y-3 pt-4 border-t">
            <Label className="text-sm font-medium">Privacidade</Label>
            
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                {profile?.preferences?.visibility?.profile ? (
                  <Eye className="h-4 w-4 text-primary" />
                ) : (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium">Perfil Público</p>
                  <p className="text-xs text-muted-foreground">
                    Outros usuários podem ver seu perfil
                  </p>
                </div>
              </div>
              <Switch
                checked={profile?.preferences?.visibility?.profile ?? true}
                onCheckedChange={() => handleVisibilityToggle('profile')}
                disabled={isSaving}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                {profile?.preferences?.visibility?.activity ? (
                  <Eye className="h-4 w-4 text-primary" />
                ) : (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium">Atividade Pública</p>
                  <p className="text-xs text-muted-foreground">
                    Outros usuários podem ver sua atividade
                  </p>
                </div>
              </div>
              <Switch
                checked={profile?.preferences?.visibility?.activity ?? false}
                onCheckedChange={() => handleVisibilityToggle('activity')}
                disabled={isSaving}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};