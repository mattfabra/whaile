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
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Edit,
  User,
  MessageSquare,
  Eye,
  EyeOff
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";
import { availableEmojis } from "../types";

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditProfileDialog: React.FC<EditProfileDialogProps> = ({ open, onOpenChange }) => {
  const { 
    userData,
    nameInput, 
    setNameInput,
    bioInput,
    setBioInput,
    handleNameSubmit,
    handleBioSubmit,
    handleEmojiSelect,
    handleVisibilityToggle
  } = useUserProfile();

  // Local state for real-time editing
  const [localName, setLocalName] = useState(nameInput);
  const [localBio, setLocalBio] = useState(userData.bio);
  const [selectedEmoji, setSelectedEmoji] = useState(userData.emoji);

  // Update local state when userData changes
  useEffect(() => {
    setLocalName(userData.name);
    setLocalBio(userData.bio);
    setSelectedEmoji(userData.emoji);
  }, [userData.name, userData.bio, userData.emoji]);

  const handleSaveName = async () => {
    setNameInput(localName);
    await handleNameSubmit();
  };

  const handleSaveBio = async () => {
    setBioInput(localBio);
    await handleBioSubmit();
  };

  const handleSelectEmoji = async (emoji: string) => {
    setSelectedEmoji(emoji);
    await handleEmojiSelect(emoji);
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
                    onClick={() => handleSelectEmoji(emoji)}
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
            <div className="flex gap-2">
              <Input
                id="name"
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                onBlur={handleSaveName}
                placeholder="Seu nome"
                className="flex-1"
              />
            </div>
          </div>

          {/* Bio Input */}
          <div className="space-y-3">
            <Label htmlFor="bio" className="text-sm font-medium">Bio</Label>
            <Textarea
              id="bio"
              value={localBio}
              onChange={(e) => setLocalBio(e.target.value)}
              onBlur={handleSaveBio}
              placeholder="Conte algo sobre você..."
              className="min-h-[80px] resize-none"
            />
          </div>

          {/* Visibility Settings */}
          <div className="space-y-3 pt-4 border-t">
            <Label className="text-sm font-medium">Privacidade</Label>
            
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                {userData.visibility.profile ? (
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
                checked={userData.visibility.profile}
                onCheckedChange={() => handleVisibilityToggle('profile')}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                {userData.visibility.activity ? (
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
                checked={userData.visibility.activity}
                onCheckedChange={() => handleVisibilityToggle('activity')}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};