
import React, { useState } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Edit,
  Eye,
  EyeOff
} from "lucide-react";
import { ProfileOption } from "../profile/ProfileOption";
import { useUserProfile } from "../hooks/useUserProfile";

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
    setShowEmojiPicker,
    handleNameSubmit,
    handleBioSubmit,
    handleVisibilityToggle
  } = useUserProfile();
  const [editBio, setEditBio] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <div>
          <ProfileOption 
            icon={<Edit className="h-5 w-5" />}
            label="Edit Profile"
          />
        </div>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Your Profile</DialogTitle>
          <DialogDescription>
            Customize how others see you in the community
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Display Name</p>
            <div className="flex gap-2">
              <Input 
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name"
              />
              <Button onClick={handleNameSubmit}>Save</Button>
            </div>
          </div>
          
          <div className="space-y-2 pt-2">
            <p className="text-sm font-medium">Profile Avatar</p>
            <Button 
              variant="outline" 
              onClick={() => setShowEmojiPicker(true)}
              className="w-full flex gap-2"
            >
              <span className="text-xl">{userData.emoji}</span>
              <span>Change Avatar</span>
            </Button>
          </div>
          
          <div className="space-y-2 pt-2">
            <p className="text-sm font-medium">Bio</p>
            {editBio ? (
              <div className="flex flex-col gap-2">
                <Input 
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Tell the community about yourself"
                />
                <Button onClick={() => {
                  handleBioSubmit();
                  setEditBio(false);
                }}>Save Bio</Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-sm bg-secondary/50 p-2 rounded min-h-[60px]">
                  {userData.bio || "No bio yet. Add one to tell others about yourself!"}
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setBioInput(userData.bio);
                    setEditBio(true);
                  }}
                >
                  {userData.bio ? "Edit Bio" : "Add Bio"}
                </Button>
              </div>
            )}
          </div>
          
          <div className="pt-4 border-t">
            <p className="text-sm font-medium mb-2">Profile Visibility</p>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <div className="flex-shrink-0">
                    {userData.visibility.profile ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="font-medium">Show Profile</p>
                    <p className="text-xs text-muted-foreground">
                      {userData.visibility.profile ? 
                        "Your profile is visible to others" : 
                        "Your profile is hidden from others"}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleVisibilityToggle('profile')}
                >
                  {userData.visibility.profile ? "Hide" : "Show"}
                </Button>
              </div>
              
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <div className="flex-shrink-0">
                    {userData.visibility.activity ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                  </div>
                  <div>
                    <p className="font-medium">Show Activity</p>
                    <p className="text-xs text-muted-foreground">
                      {userData.visibility.activity ? 
                        "Your activity is visible to others" : 
                        "Your activity is hidden from others"}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleVisibilityToggle('activity')}
                >
                  {userData.visibility.activity ? "Hide" : "Show"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
