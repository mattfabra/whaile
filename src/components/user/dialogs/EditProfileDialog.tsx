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
import { Edit, User } from "lucide-react";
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
  const [emoji, setEmoji] = useState("👤");

  // Load from profile
  useEffect(() => {
    if (profile) {
      setName(profile.display_name || "");
      setEmoji(profile.preferences?.emoji || "👤");
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user?.id) return;
    
    if (!name.trim()) {
      toast.error('Nome não pode ser vazio');
      return;
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          display_name: name,
          preferences: {
            ...(profile?.preferences || {}),
            emoji: emoji
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      
      await refreshProfile();
      toast.success('Perfil atualizado!');
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Erro ao atualizar perfil');
    }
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
            Altere seu nome e avatar
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Emoji Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Avatar</Label>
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
            <Label htmlFor="name" className="text-sm font-medium">Nome</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome"
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            Salvar Alterações
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};