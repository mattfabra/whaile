
import React, { useState } from "react";
import { 
  Sheet, 
  SheetContent, 
  SheetTrigger,
} from "@/components/ui/sheet";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Settings, 
  Sun, 
  Moon, 
  HelpCircle, 
  Edit, 
  Layout, 
  TrendingUp,
  LogOut,
  Lock,
  Twitter,
  Smartphone,
  ChevronRight
} from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type UserData = {
  name: string;
  emoji: string;
  theme: "light" | "dark" | "system";
  proBulder: boolean;
};

const defaultUserData: UserData = {
  name: "Trader",
  emoji: "🐳",
  theme: "dark",
  proBulder: false
};

// Available emojis for profile selection
const availableEmojis = ["🐳", "🦊", "🐙", "🦁", "🐯", "🐼", "🐻", "🦄", "🦍", "🐺", "🦈", "🦧", "🦚"];

export const UserProfile: React.FC = () => {
  const [userData, setUserData] = useState<UserData>(defaultUserData);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editName, setEditName] = useState(false);
  const [nameInput, setNameInput] = useState(userData.name);
  const { isConnected, disconnect } = useWalletConnection();
  
  const handleThemeChange = (theme: "light" | "dark" | "system") => {
    setUserData(prev => ({ ...prev, theme }));
    // Here you would actually change the theme in your app
  };

  const handleProBuilderToggle = () => {
    setUserData(prev => ({ ...prev, proBulder: !prev.proBulder }));
  };

  const handleEmojiSelect = (emoji: string) => {
    setUserData(prev => ({ ...prev, emoji }));
    setShowEmojiPicker(false);
  };

  const handleNameSubmit = () => {
    if (nameInput.trim()) {
      setUserData(prev => ({ ...prev, name: nameInput }));
    }
    setEditName(false);
  };

  const ProfileOption = ({ icon, label, onClick, color = "text-primary" }: { 
    icon: React.ReactNode, 
    label: string, 
    onClick?: () => void,
    color?: string
  }) => (
    <Button 
      variant="ghost" 
      className="w-full justify-between py-6 px-3 h-auto group"
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className={`${color} flex-shrink-0`}>{icon}</div>
        <span>{label}</span>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </Button>
  );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <div className="flex flex-col items-center cursor-pointer">
          <Avatar className="h-10 w-10 border-2 border-primary/30">
            <AvatarFallback className="text-lg bg-primary/10">
              {userData.emoji}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium mt-1">{userData.name}</span>
        </div>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] sm:max-w-md">
        <div className="space-y-6 py-3">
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
                <Button size="sm" onClick={handleNameSubmit}>Save</Button>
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

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            
            <TabsContent value="profile" className="space-y-1 pt-2">
              <ProfileOption 
                icon={<Edit className="h-5 w-5" />}
                label="Edit Profile"
                onClick={() => {
                  setNameInput(userData.name);
                  setEditName(true);
                }}
              />
              
              <ProfileOption 
                icon={<Users className="h-5 w-5" />}
                label="Community"
              />
              
              <ProfileOption 
                icon={<Twitter className="h-5 w-5" />}
                label="Social Integration"
              />
            </TabsContent>
            
            <TabsContent value="settings" className="space-y-1 pt-2">
              <ProfileOption 
                icon={<Settings className="h-5 w-5" />}
                label="Wallet Settings"
              />
              
              <ProfileOption 
                icon={userData.theme === 'dark' ? 
                  <Sun className="h-5 w-5" /> : 
                  <Moon className="h-5 w-5" />
                }
                label={userData.theme === 'dark' ? "Light Theme" : "Dark Theme"}
                onClick={() => handleThemeChange(userData.theme === 'dark' ? 'light' : 'dark')}
              />
              
              <ProfileOption 
                icon={<Layout className="h-5 w-5" />}
                label="Layout Settings"
              />
              
              <ProfileOption 
                icon={<Lock className="h-5 w-5" />}
                label="Security & Authentication"
              />
              
              <ProfileOption 
                icon={<TrendingUp className="h-5 w-5" />}
                label={userData.proBulder ? "Disable PRO Mode" : "Enable PRO Investor Mode"}
                onClick={handleProBuilderToggle}
              />
              
              <ProfileOption 
                icon={<HelpCircle className="h-5 w-5" />}
                label="Support"
              />
              
              <ProfileOption 
                icon={<Smartphone className="h-5 w-5" />}
                label="Mobile App Settings"
              />

              {isConnected && (
                <ProfileOption 
                  icon={<LogOut className="h-5 w-5" />}
                  label="Disconnect Wallet"
                  onClick={disconnect}
                  color="text-destructive"
                />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
};
