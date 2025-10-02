import React, { useState, useEffect } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Edit, Check, X } from "lucide-react";
import { availableEmojis } from "../types";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ProfileHeaderProps {
  isConnected: boolean;
  showEmojiPicker: boolean;
  setShowEmojiPicker: (show: boolean) => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ 
  isConnected,
  showEmojiPicker,
  setShowEmojiPicker
}) => {
  const { user, profile, refreshProfile } = useAuth();
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Sync name with profile
  useEffect(() => {
    setName(profile?.display_name || "");
  }, [profile?.display_name]);

  const handleSaveName = async () => {
    if (!name.trim() || !user?.id || isSaving) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: name })
        .eq('user_id', user.id);

      if (error) throw error;
      
      await refreshProfile();
      toast.success('Nome atualizado!');
      setEditName(false);
    } catch (error) {
      console.error('Error updating name:', error);
      toast.error('Erro ao atualizar nome');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setName(profile?.display_name || "");
    setEditName(false);
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!user?.id || isSaving) return;
    
    setIsSaving(true);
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
      setShowEmojiPicker(false);
      toast.success('Emoji atualizado!');
    } catch (error) {
      console.error('Error updating emoji:', error);
      toast.error('Erro ao atualizar emoji');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="text-center space-y-4">
      {/* Avatar with Emoji Picker */}
      <Dialog open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <button onClick={() => setShowEmojiPicker(true)} disabled={isSaving}>
          <Avatar className="h-24 w-24 mx-auto border-2 border-primary/30 cursor-pointer hover:border-primary transition-all hover:scale-105">
            <AvatarFallback className="text-5xl bg-gradient-to-br from-primary/10 to-primary/5">
              {profile?.preferences?.emoji || "👤"}
            </AvatarFallback>
          </Avatar>
        </button>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Escolha seu Avatar</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-5 gap-3 py-4">
            {availableEmojis.map(emoji => (
              <button 
                key={emoji}
                className="h-14 w-14 text-3xl rounded-xl hover:bg-primary/10 transition-all hover:scale-110 flex items-center justify-center disabled:opacity-50"
                onClick={() => handleEmojiSelect(emoji)}
                disabled={isSaving}
              >
                {emoji}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Name with Inline Edit */}
      <div className="space-y-2">
        {editName ? (
          <div className="flex items-center justify-center gap-2 px-4">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') handleCancelEdit();
              }}
              className="text-center font-bold max-w-[200px]"
              autoFocus
              disabled={isSaving}
            />
            <Button 
              size="icon" 
              variant="ghost" 
              className="h-8 w-8" 
              onClick={handleSaveName}
              disabled={isSaving}
            >
              <Check className="h-4 w-4 text-green-600" />
            </Button>
            <Button 
              size="icon" 
              variant="ghost" 
              className="h-8 w-8" 
              onClick={handleCancelEdit}
              disabled={isSaving}
            >
              <X className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 group">
            <h2 className="text-2xl font-bold">{profile?.display_name || "Usuário Anônimo"}</h2>
            <Button 
              variant="ghost" 
              size="icon"
              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" 
              onClick={() => setEditName(true)}
              disabled={isSaving}
            >
              <Edit className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
        
        {/* Connection Status */}
        <div className="flex items-center justify-center gap-2">
          <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-muted-foreground'}`} />
          <p className="text-sm text-muted-foreground">
            {isConnected ? "Carteira Conectada" : "Carteira Desconectada"}
          </p>
        </div>
        
        {/* Bio Preview */}
        {profile?.bio && (
          <p className="text-sm text-muted-foreground px-4 line-clamp-2">
            {profile.bio}
          </p>
        )}
      </div>
    </div>
  );
};