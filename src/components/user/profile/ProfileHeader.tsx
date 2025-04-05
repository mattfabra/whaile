
import React, { useState } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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
  const { toast } = useToast();

  return (
    <div className="text-center mb-6">
      <Dialog open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
        <DialogTrigger asChild>
          <Avatar className="h-20 w-20 mx-auto mb-3 border-2 border-primary/30 cursor-pointer hover:border-primary transition-colors">
            <AvatarFallback className="text-4xl bg-primary/10">
              {userData.emoji}
            </AvatarFallback>
          </Avatar>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Choose Your Avatar</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-3 py-3">
            {availableEmojis.map(emoji => (
              <Button 
                key={emoji} 
                variant="outline" 
                className="h-12 text-2xl"
                onClick={() => handleEmojiSelect(emoji)}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {editName ? (
        <div className="flex items-center justify-center gap-2 mb-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="text-xl font-bold px-2 py-1 border rounded bg-background"
            autoFocus
          />
          <Button size="sm" onClick={() => {
            handleNameSubmit();
            setEditName(false);
          }}>Save</Button>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 mb-2">
          <h2 className="text-xl font-bold">{userData.name}</h2>
          <Button 
            variant="ghost" 
            size="icon"
            className="h-6 w-6" 
            onClick={() => {
              setNameInput(userData.name);
              setEditName(true);
            }}
          >
            <Edit className="h-3 w-3" />
          </Button>
        </div>
      )}
      
      <p className="text-sm text-muted-foreground">
        {isConnected ? "Wallet Connected" : "Wallet Disconnected"}
      </p>
    </div>
  );
};
