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
  
  // Local state synced with profile
  const [localName, setLocalName] = useState(profile?.display_name || "");
  const [localBio, setLocalBio] = useState(profile?.bio || "");
  const [selectedEmoji, setSelectedEmoji] = useState(profile?.preferences?.emoji || "👤");

  // Update local state when profile changes
  useEffect(() => {
    if (profile) {
      setLocalName(profile.display_name || "");
      setLocalBio(profile.bio || "");
      setSelectedEmoji(profile.preferences?.emoji || "👤");
    }
  }, [profile]);

  const saveName = async (newName: string) => {
    if (!newName.trim() || !user?.id) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: newName })
        .eq('user_id', user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success('Nome atualizado!');
    } catch (error) {
      console.error('Error updating name:', error);
      toast.error('Erro ao atualizar nome');
    }
  };

  const saveBio = async (newBio: string) => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ bio: newBio })
        .eq('user_id', user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success('Bio atualizada!');
    } catch (error) {
      console.error('Error updating bio:', error);
      toast.error('Erro ao atualizar bio');
    }
  };

  const saveEmoji = async (emoji: string) => {
    if (!user?.id) return;
    
    try {
      const currentPrefs = profile?.preferences || {};
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            emoji
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success('Emoji atualizado!');
    } catch (error) {
      console.error('Error updating emoji:', error);
      toast.error('Erro ao atualizar emoji');
    }
  };

  const toggleVisibility = async (field: 'profile' | 'activity') => {
    if (!user?.id) return;
    
    try {
      const currentPrefs = profile?.preferences || {};
      const currentVisibility = currentPrefs.visibility || { profile: true, activity: false };
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            visibility: {
              ...currentVisibility,
              [field]: !currentVisibility[field]
            }
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success('Visibilidade atualizada!');
    } catch (error) {
      console.error('Error updating visibility:', error);
      toast.error('Erro ao atualizar visibilidade');
    }
  };

  const handleNameChange = (value: string) => {
    setLocalName(value);
  };

  const handleNameBlur = () => {
    if (localName !== profile?.display_name) {
      saveName(localName);
    }
  };

  const handleBioChange = (value: string) => {
    setLocalBio(value);
  };

  const handleBioBlur = () => {
    if (localBio !== profile?.bio) {
      saveBio(localBio);
    }
  };

  const handleEmojiClick = (emoji: string) => {
    setSelectedEmoji(emoji);
    saveEmoji(emoji);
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
              <div className="text-4xl">{selectedEmoji}</div>
              <div className="grid grid-cols-6 gap-2 flex-1">
                {availableEmojis.slice(0, 12).map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => handleEmojiClick(emoji)}
                    className={`h-10 w-10 rounded-lg flex items-center justify-center text-xl transition-all hover:scale-110 ${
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
            <Label htmlFor="name" className="text-sm font-medium">Nome</Label>
            <Input
              id="name"
              value={localName}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={handleNameBlur}
              placeholder="Seu nome"
            />
          </div>

          {/* Bio Input */}
          <div className="space-y-3">
            <Label htmlFor="bio" className="text-sm font-medium">Bio</Label>
            <Textarea
              id="bio"
              value={localBio}
              onChange={(e) => handleBioChange(e.target.value)}
              onBlur={handleBioBlur}
              placeholder="Conte algo sobre você..."
              className="min-h-[80px] resize-none"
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
                onCheckedChange={() => toggleVisibility('profile')}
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
                onCheckedChange={() => toggleVisibility('activity')}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};