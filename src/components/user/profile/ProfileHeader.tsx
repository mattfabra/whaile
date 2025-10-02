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
import { UserData, availableEmojis } from "../types";
import { useUserProfile } from "../hooks/useUserProfile";

interface ProfileHeaderProps {
  userData: UserData;
  isConnected: boolean;
  showEmojiPicker: boolean;
  setShowEmojiPicker: (show: boolean) => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ 
  userData, 
  isConnected,
  showEmojiPicker,
  setShowEmojiPicker
}) => {
  const { nameInput, setNameInput, handleNameSubmit, handleEmojiSelect } = useUserProfile();
  const [editName, setEditName] = useState(false);
  const [localName, setLocalName] = useState(userData.name);

  useEffect(() => {
    setLocalName(userData.name);
    setNameInput(userData.name);
  }, [userData.name, setNameInput]);

  const handleSaveName = async () => {
    await handleNameSubmit();
    setEditName(false);
  };

  const handleCancelEdit = () => {
    setLocalName(userData.name);
    setEditName(false);
  };

  return (
    <div className="text-center space-y-4">
      {/* Avatar with Emoji Picker */}
      <Dialog open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <button onClick={() => setShowEmojiPicker(true)}>
          <Avatar className="h-24 w-24 mx-auto border-2 border-primary/30 cursor-pointer hover:border-primary transition-all hover:scale-105">
            <AvatarFallback className="text-5xl bg-gradient-to-br from-primary/10 to-primary/5">
              {userData.emoji}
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
                className="h-14 w-14 text-3xl rounded-xl hover:bg-primary/10 transition-all hover:scale-110 flex items-center justify-center"
                onClick={() => handleEmojiSelect(emoji)}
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
              value={localName}
              onChange={(e) => {
                setLocalName(e.target.value);
                setNameInput(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') handleCancelEdit();
              }}
              className="text-center font-bold max-w-[200px]"
              autoFocus
            />
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleSaveName}>
              <Check className="h-4 w-4 text-green-600" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleCancelEdit}>
              <X className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 group">
            <h2 className="text-2xl font-bold">{userData.name}</h2>
            <Button 
              variant="ghost" 
              size="icon"
              className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" 
              onClick={() => setEditName(true)}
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
        {userData.bio && (
          <p className="text-sm text-muted-foreground px-4 line-clamp-2">
            {userData.bio}
          </p>
        )}
      </div>
    </div>
  );
};