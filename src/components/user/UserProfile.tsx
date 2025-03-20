
import React, { useState, useEffect } from "react";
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
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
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
  ChevronRight,
  Wallet,
  Shield,
  Star,
  List,
  PanelLeft,
  Bell,
  Key,
  Fingerprint,
  MessageCircle,
  FileText,
  Activity,
  Check,
  X,
  Pin,
  PanelTop,
  Share2,
  BarChart3
} from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";

export type UserData = {
  name: string;
  emoji: string;
  theme: "light" | "dark" | "system" | "custom";
  proBulder: boolean;
  useBiometrics: boolean;
  usePin: boolean;
  use2FA: boolean;
  favoriteWallets: string[];
  trustedAddresses: string[];
  customThemeColor: string;
  enableAnimations: boolean;
  visibility: {
    profile: boolean;
    activity: boolean;
  };
  bio: string;
  layout: "minimal" | "detailed";
  fontSize: number;
  customShortcuts: any[];
  marketAlerts: any[];
  connectedApps: string[];
  socialAccounts: {
    twitter: string | null;
  };
};

const defaultUserData: UserData = {
  name: "Trader",
  emoji: "🐳",
  theme: "dark",
  proBulder: false,
  useBiometrics: false,
  usePin: false,
  use2FA: false,
  favoriteWallets: [],
  trustedAddresses: [],
  customThemeColor: "#9b87f5", // Default primary purple
  enableAnimations: true,
  visibility: {
    profile: true,
    activity: false,
  },
  bio: "",
  layout: "minimal",
  fontSize: 100, // Percentage of base size
  customShortcuts: [],
  marketAlerts: [],
  connectedApps: [],
  socialAccounts: {
    twitter: null
  }
};

// Available emojis for profile selection
const availableEmojis = ["🐳", "🦊", "🐙", "🦁", "🐯", "🐼", "🐻", "🦄", "🦍", "🐺", "🦈", "🦧", "🦚"];

// Supported wallet types
const walletTypes = [
  { id: "metamask", name: "MetaMask", icon: "🦊" },
  { id: "walletconnect", name: "WalletConnect", icon: "🔗" },
  { id: "coinbase", name: "Coinbase Wallet", icon: "📱" },
  { id: "trustwallet", name: "Trust Wallet", icon: "🔐" },
];

export const UserProfile: React.FC = () => {
  // Load user data from localStorage on component mount
  const loadUserData = (): UserData => {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      return JSON.parse(savedData);
    }
    return defaultUserData;
  };

  const [userData, setUserData] = useState<UserData>(loadUserData());
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [editName, setEditName] = useState(false);
  const [nameInput, setNameInput] = useState(userData.name);
  const [bioInput, setBioInput] = useState(userData.bio);
  const [editBio, setEditBio] = useState(false);
  const [newTrustedAddress, setNewTrustedAddress] = useState("");
  const [showSecurityDialog, setShowSecurityDialog] = useState(false);
  const [showThemeDialog, setShowThemeDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showLayoutDialog, setShowLayoutDialog] = useState(false);
  const [showProModeDialog, setShowProModeDialog] = useState(false);
  const [showSocialDialog, setShowSocialDialog] = useState(false);
  const [twitterHandle, setTwitterHandle] = useState(userData.socialAccounts.twitter || "");
  
  const { isConnected, disconnect } = useWalletConnection();
  const { toast } = useToast();
  
  // Save user data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('whAileUserData', JSON.stringify(userData));
  }, [userData]);

  const handleThemeChange = (theme: "light" | "dark" | "system" | "custom") => {
    setUserData(prev => ({ ...prev, theme }));
    toast({
      title: "Theme Updated",
      description: `Theme set to ${theme} mode`,
    });
    // Here you would actually change the theme in your app
  };

  const handleColorChange = (color: string) => {
    setUserData(prev => ({ ...prev, customThemeColor: color }));
    toast({
      title: "Theme Color Updated",
      description: "Custom theme color applied",
    });
    // Implement actual theme color change logic here
  };

  const handleAnimationsToggle = () => {
    setUserData(prev => ({ 
      ...prev, 
      enableAnimations: !prev.enableAnimations 
    }));
    toast({
      title: `Animations ${userData.enableAnimations ? "Disabled" : "Enabled"}`,
      description: `UI animations have been ${userData.enableAnimations ? "turned off" : "turned on"}`,
    });
  };

  const handleLayoutChange = (layout: "minimal" | "detailed") => {
    setUserData(prev => ({ ...prev, layout }));
    toast({
      title: "Layout Updated",
      description: `Using ${layout} layout mode`,
    });
  };

  const handleFontSizeChange = (value: number[]) => {
    setUserData(prev => ({ ...prev, fontSize: value[0] }));
  };

  const handleProBuilderToggle = () => {
    setUserData(prev => ({ ...prev, proBulder: !prev.proBulder }));
    toast({
      title: userData.proBulder ? "Standard Mode Activated" : "PRO Mode Activated",
      description: userData.proBulder 
        ? "Switched to standard interface" 
        : "Advanced trading features unlocked",
    });
  };

  const handleBiometricsToggle = () => {
    setUserData(prev => ({ ...prev, useBiometrics: !prev.useBiometrics }));
    toast({
      title: userData.useBiometrics ? "Biometrics Disabled" : "Biometrics Enabled",
      description: userData.useBiometrics 
        ? "Biometric authentication turned off" 
        : "Biometric authentication activated",
    });
  };

  const handlePinToggle = () => {
    setUserData(prev => ({ ...prev, usePin: !prev.usePin }));
    toast({
      title: userData.usePin ? "PIN Disabled" : "PIN Enabled",
      description: userData.usePin 
        ? "PIN authentication turned off" 
        : "PIN authentication activated",
    });
  };

  const handleTwoFAToggle = () => {
    setUserData(prev => ({ ...prev, use2FA: !prev.use2FA }));
    toast({
      title: userData.use2FA ? "2FA Disabled" : "2FA Enabled",
      description: userData.use2FA 
        ? "Two-factor authentication deactivated" 
        : "Two-factor authentication activated",
    });
  };

  const handleVisibilityToggle = (key: 'profile' | 'activity') => {
    setUserData(prev => ({
      ...prev,
      visibility: {
        ...prev.visibility,
        [key]: !prev.visibility[key]
      }
    }));
    toast({
      title: `Visibility Updated`,
      description: `Your ${key} is now ${userData.visibility[key] ? "private" : "public"}`,
    });
  };

  const handleAddTrustedAddress = () => {
    if (!newTrustedAddress.trim()) return;
    
    if (userData.trustedAddresses.includes(newTrustedAddress)) {
      toast({
        title: "Address Already Added",
        description: "This address is already in your trusted list",
        variant: "destructive",
      });
      return;
    }
    
    setUserData(prev => ({
      ...prev,
      trustedAddresses: [...prev.trustedAddresses, newTrustedAddress]
    }));
    setNewTrustedAddress("");
    toast({
      title: "Address Added",
      description: "New trusted address has been added",
    });
  };

  const handleRemoveTrustedAddress = (address: string) => {
    setUserData(prev => ({
      ...prev,
      trustedAddresses: prev.trustedAddresses.filter(a => a !== address)
    }));
    toast({
      title: "Address Removed",
      description: "Trusted address has been removed",
    });
  };

  const handleEmojiSelect = (emoji: string) => {
    setUserData(prev => ({ ...prev, emoji }));
    setShowEmojiPicker(false);
    toast({
      title: "Profile Updated",
      description: "Your profile emoji has been changed",
    });
  };

  const handleNameSubmit = () => {
    if (nameInput.trim()) {
      setUserData(prev => ({ ...prev, name: nameInput }));
      toast({
        title: "Profile Updated",
        description: "Your username has been changed",
      });
    }
    setEditName(false);
  };

  const handleBioSubmit = () => {
    setUserData(prev => ({ ...prev, bio: bioInput }));
    setEditBio(false);
    toast({
      title: "Bio Updated",
      description: "Your profile bio has been updated",
    });
  };

  const handleTwitterConnect = () => {
    if (!twitterHandle.trim()) {
      toast({
        title: "Please Enter a Username",
        description: "Please enter your Twitter/X username",
        variant: "destructive",
      });
      return;
    }
    
    setUserData(prev => ({
      ...prev,
      socialAccounts: {
        ...prev.socialAccounts,
        twitter: twitterHandle
      }
    }));
    toast({
      title: "Account Connected",
      description: "Your Twitter/X account has been connected",
    });
    setShowSocialDialog(false);
  };

  const handleTwitterDisconnect = () => {
    setUserData(prev => ({
      ...prev,
      socialAccounts: {
        ...prev.socialAccounts,
        twitter: null
      }
    }));
    setTwitterHandle("");
    toast({
      title: "Account Disconnected",
      description: "Your Twitter/X account has been disconnected",
    });
  };

  const openFAQs = () => {
    toast({
      title: "FAQs & Help",
      description: "Opening help center and tutorials",
    });
    // Implement navigation to FAQs page
  };

  const openSupportTicket = () => {
    toast({
      title: "Support Ticket",
      description: "Opening support ticket form",
    });
    // Implement support ticket form
  };

  const openAIChat = () => {
    toast({
      title: "AI Assistant",
      description: "Opening AI chat helper",
    });
    // Trigger AI chat
  };

  const ProfileOption = ({ 
    icon, 
    label, 
    onClick, 
    color = "text-primary",
    endIcon,
    border = false
  }: { 
    icon: React.ReactNode, 
    label: string, 
    onClick?: () => void,
    color?: string,
    endIcon?: React.ReactNode,
    border?: boolean
  }) => (
    <Button 
      variant="ghost" 
      className={`w-full justify-between py-6 px-3 h-auto group ${border ? 'border-t border-border/50' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className={`${color} flex-shrink-0`}>{icon}</div>
        <span>{label}</span>
      </div>
      {endIcon || <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />}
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
              {/* Wallet Settings Section */}
              <ProfileOption 
                icon={<Wallet className="h-5 w-5" />}
                label="Wallet Settings"
                onClick={() => {
                  toast({
                    title: "Wallet Settings",
                    description: "Opening wallet configuration panel",
                  });
                  // Navigation or dialog trigger would go here
                }}
              />
              
              {/* Security and Authentication */}
              <Dialog open={showSecurityDialog} onOpenChange={setShowSecurityDialog}>
                <DialogTrigger asChild>
                  <div>
                    <ProfileOption 
                      icon={<Lock className="h-5 w-5" />}
                      label="Security & Authentication"
                    />
                  </div>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Security & Authentication</DialogTitle>
                    <DialogDescription>
                      Configure your security preferences
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="flex justify-between items-center">
                      <div className="flex gap-3 items-center">
                        <Fingerprint className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">Biometric Authentication</p>
                          <p className="text-sm text-muted-foreground">Use fingerprint or face recognition</p>
                        </div>
                      </div>
                      <Button 
                        variant={userData.useBiometrics ? "default" : "outline"}
                        size="sm"
                        onClick={handleBiometricsToggle}
                      >
                        {userData.useBiometrics ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                      </Button>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex gap-3 items-center">
                        <Pin className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">PIN Protection</p>
                          <p className="text-sm text-muted-foreground">Secure access with a PIN code</p>
                        </div>
                      </div>
                      <Button 
                        variant={userData.usePin ? "default" : "outline"}
                        size="sm"
                        onClick={handlePinToggle}
                      >
                        {userData.usePin ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                      </Button>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex gap-3 items-center">
                        <Key className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">Two-Factor Authentication</p>
                          <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                        </div>
                      </div>
                      <Button 
                        variant={userData.use2FA ? "default" : "outline"}
                        size="sm"
                        onClick={handleTwoFAToggle}
                      >
                        {userData.use2FA ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                      </Button>
                    </div>
                    
                    <div className="pt-2 border-t">
                      <p className="font-medium mb-2">Trusted Addresses</p>
                      <div className="space-y-2">
                        {userData.trustedAddresses.map((address, idx) => (
                          <div key={idx} className="flex justify-between items-center p-2 bg-background/50 rounded-md">
                            <p className="text-sm truncate max-w-[200px]">{address}</p>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => handleRemoveTrustedAddress(address)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        <div className="flex gap-2">
                          <Input 
                            placeholder="Enter wallet address" 
                            value={newTrustedAddress}
                            onChange={(e) => setNewTrustedAddress(e.target.value)}
                          />
                          <Button onClick={handleAddTrustedAddress}>Add</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Theme Customization */}
              <Dialog open={showThemeDialog} onOpenChange={setShowThemeDialog}>
                <DialogTrigger asChild>
                  <div>
                    <ProfileOption 
                      icon={userData.theme === 'dark' ? 
                        <Sun className="h-5 w-5" /> : 
                        <Moon className="h-5 w-5" />
                      }
                      label="Theme Customization"
                    />
                  </div>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Theme Customization</DialogTitle>
                    <DialogDescription>
                      Personalize your app appearance
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-2">
                      <Button 
                        variant={userData.theme === "light" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleThemeChange("light")}
                      >
                        <Sun className="h-5 w-5" />
                        <span>Light Mode</span>
                      </Button>
                      <Button 
                        variant={userData.theme === "dark" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleThemeChange("dark")}
                      >
                        <Moon className="h-5 w-5" />
                        <span>Dark Mode</span>
                      </Button>
                      <Button 
                        variant={userData.theme === "system" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleThemeChange("system")}
                      >
                        <Settings className="h-5 w-5" />
                        <span>System Default</span>
                      </Button>
                      <Button 
                        variant={userData.theme === "custom" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleThemeChange("custom")}
                      >
                        <div className="h-5 w-5 rounded-full" style={{backgroundColor: userData.customThemeColor}}></div>
                        <span>Custom</span>
                      </Button>
                    </div>
                    
                    {userData.theme === "custom" && (
                      <div className="pt-2">
                        <p className="text-sm font-medium mb-2">Accent Color</p>
                        <div className="grid grid-cols-6 gap-2">
                          {["#9b87f5", "#f97316", "#0ea5e9", "#d946ef", "#8b5cf6", "#22c55e"].map(color => (
                            <button
                              key={color}
                              className={`h-8 w-8 rounded-full hover:scale-110 transition-transform ${
                                userData.customThemeColor === color ? 'ring-2 ring-offset-2 ring-ring' : ''
                              }`}
                              style={{ backgroundColor: color }}
                              onClick={() => handleColorChange(color)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center pt-4 border-t">
                      <div>
                        <p className="font-medium">UI Animations</p>
                        <p className="text-sm text-muted-foreground">Enable smooth transitions</p>
                      </div>
                      <Button 
                        variant={userData.enableAnimations ? "default" : "outline"}
                        size="sm"
                        onClick={handleAnimationsToggle}
                      >
                        {userData.enableAnimations ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Support & Help */}
              <ProfileOption 
                icon={<HelpCircle className="h-5 w-5" />}
                label="Support & Help"
                onClick={() => {
                  // Here we would navigate to the support page or open a support dialog
                  openFAQs();
                }}
              />
              
              {/* Edit Profile */}
              <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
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
                          <Button onClick={handleBioSubmit}>Save Bio</Button>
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
                      <p className="font-medium mb-3">Profile Visibility</p>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm font-medium">Public Profile</p>
                            <p className="text-xs text-muted-foreground">Show your profile in community</p>
                          </div>
                          <Button 
                            variant={userData.visibility.profile ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleVisibilityToggle('profile')}
                          >
                            {userData.visibility.profile ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                          </Button>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm font-medium">Activity Sharing</p>
                            <p className="text-xs text-muted-foreground">Let others see your trading activity</p>
                          </div>
                          <Button 
                            variant={userData.visibility.activity ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleVisibilityToggle('activity')}
                          >
                            {userData.visibility.activity ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Layout Settings */}
              <Dialog open={showLayoutDialog} onOpenChange={setShowLayoutDialog}>
                <DialogTrigger asChild>
                  <div>
                    <ProfileOption 
                      icon={<Layout className="h-5 w-5" />}
                      label="Layout Settings"
                    />
                  </div>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Layout Settings</DialogTitle>
                    <DialogDescription>
                      Customize your app interface
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <p className="font-medium mb-2">Interface Style</p>
                    <div className="grid grid-cols-2 gap-3">
                      <Button 
                        variant={userData.layout === "minimal" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleLayoutChange("minimal")}
                      >
                        <PanelLeft className="h-5 w-5" />
                        <span>Minimal</span>
                        <p className="text-xs text-muted-foreground">Clean, simplified UI</p>
                      </Button>
                      
                      <Button 
                        variant={userData.layout === "detailed" ? "default" : "outline"}
                        className="flex flex-col h-auto p-4 gap-2"
                        onClick={() => handleLayoutChange("detailed")}
                      >
                        <PanelTop className="h-5 w-5" />
                        <span>Detailed</span>
                        <p className="text-xs text-muted-foreground">More metrics & info</p>
                      </Button>
                    </div>
                    
                    <div className="space-y-2 pt-4 border-t">
                      <div className="flex justify-between">
                        <p className="font-medium">Text Size</p>
                        <p className="text-sm">{userData.fontSize}%</p>
                      </div>
                      <Slider
                        defaultValue={[userData.fontSize]}
                        min={80}
                        max={120}
                        step={5}
                        onValueChange={handleFontSizeChange}
                      />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Smaller</span>
                        <span>Larger</span>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* PRO Investor Mode */}
              <Dialog open={showProModeDialog} onOpenChange={setShowProModeDialog}>
                <DialogTrigger asChild>
                  <div>
                    <ProfileOption 
                      icon={<TrendingUp className="h-5 w-5" />}
                      label={userData.proBulder ? "Disable PRO Mode" : "Enable PRO Investor Mode"}
                    />
                  </div>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>PRO Investor Mode</DialogTitle>
                    <DialogDescription>
                      Access advanced trading features and analytics
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="flex items-center gap-4">
                      <Activity className="h-16 w-16 text-primary" />
                      <div>
                        <h3 className="text-lg font-semibold mb-1">
                          {userData.proBulder ? "Currently using PRO Mode" : "Upgrade to PRO Mode"}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {userData.proBulder 
                            ? "You have access to advanced trading features" 
                            : "Unlock detailed market analytics and advanced tools"}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex gap-4 flex-col pt-2">
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        <p className="text-sm">Advanced market analytics</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        <p className="text-sm">Custom price alerts and notifications</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        <p className="text-sm">Advanced trading charts and indicators</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary" />
                        <p className="text-sm">Real-time market data and insights</p>
                      </div>
                    </div>
                    
                    <Button 
                      className="w-full mt-2"
                      onClick={handleProBuilderToggle}
                    >
                      {userData.proBulder ? "Disable PRO Mode" : "Enable PRO Mode"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Social Integration */}
              <Dialog open={showSocialDialog} onOpenChange={setShowSocialDialog}>
                <DialogTrigger asChild>
                  <div>
                    <ProfileOption 
                      icon={<Twitter className="h-5 w-5" />}
                      label="Social Integration"
                    />
                  </div>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Social Integration</DialogTitle>
                    <DialogDescription>
                      Connect your social accounts
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg border">
                      <div className="flex gap-3 items-center">
                        <Twitter className="h-5 w-5 text-[#1DA1F2]" />
                        <div>
                          <p className="font-medium">Twitter/X</p>
                          {userData.socialAccounts.twitter ? (
                            <p className="text-sm text-muted-foreground">Connected as @{userData.socialAccounts.twitter}</p>
                          ) : (
                            <p className="text-sm text-muted-foreground">Share trading milestones</p>
                          )}
                        </div>
                      </div>
                      {userData.socialAccounts.twitter ? (
                        <Button 
                          variant="outline"
                          size="sm"
                          onClick={handleTwitterDisconnect}
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <div className="flex gap-2">
                            <Input
                              placeholder="Your Twitter/X username"
                              value={twitterHandle}
                              onChange={(e) => setTwitterHandle(e.target.value)}
                              className="w-40 h-8"
                            />
                            <Button 
                              size="sm"
                              onClick={handleTwitterConnect}
                            >
                              Connect
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="pt-4">
                      <h3 className="font-medium mb-2">Share Settings</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        Choose what to share automatically:
                      </p>
                      <div className="space-y-1">
                        <Button variant="outline" className="w-full justify-between" onClick={() => {
                          toast({
                            title: "Trading Milestones",
                            description: "Now sharing your major trading achievements",
                          });
                        }}>
                          <span>Trading Milestones</span>
                          <Share2 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" className="w-full justify-between" onClick={() => {
                          toast({
                            title: "Portfolio Performance",
                            description: "Now sharing your weekly portfolio summary",
                          });
                        }}>
                          <span>Portfolio Performance</span>
                          <BarChart3 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Community */}
              <ProfileOption 
                icon={<Users className="h-5 w-5" />}
                label="Community"
                onClick={() => {
                  toast({
                    title: "Community",
                    description: "Opening community page",
                  });
                  // Navigate to community page
                }}
              />
              
              {/* Support Options */}
              <ProfileOption 
                icon={<MessageCircle className="h-5 w-5" />}
                label="Open Support Ticket"
                onClick={openSupportTicket}
                border={true}
              />
              
              <ProfileOption 
                icon={<FileText className="h-5 w-5" />}
                label="FAQs & Tutorials"
                onClick={openFAQs}
              />
              
              <ProfileOption 
                icon={<HelpCircle className="h-5 w-5" />}
                label="AI Assistant Chat"
                onClick={openAIChat}
              />
            </TabsContent>
            
            <TabsContent value="settings" className="space-y-1 pt-2">
              <ProfileOption 
                icon={<Settings className="h-5 w-5" />}
                label="Wallet Settings"
                onClick={() => {
                  toast({
                    title: "Wallet Settings",
                    description: "Opening wallet configuration panel",
                  });
                }}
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
                onClick={() => setShowLayoutDialog(true)}
              />
              
              <ProfileOption 
                icon={<Lock className="h-5 w-5" />}
                label="Security & Authentication"
                onClick={() => setShowSecurityDialog(true)}
              />
              
              <ProfileOption 
                icon={<TrendingUp className="h-5 w-5" />}
                label={userData.proBulder ? "Disable PRO Mode" : "Enable PRO Investor Mode"}
                onClick={handleProBuilderToggle}
              />
              
              <ProfileOption 
                icon={<HelpCircle className="h-5 w-5" />}
                label="Support"
                onClick={() => {
                  toast({
                    title: "Support",
                    description: "Opening support options",
                  });
                }}
              />
              
              <ProfileOption 
                icon={<Smartphone className="h-5 w-5" />}
                label="Mobile App Settings"
                onClick={() => {
                  toast({
                    title: "Mobile Settings",
                    description: "Opening mobile configuration options",
                  });
                }}
              />

              <ProfileOption 
                icon={<Bell className="h-5 w-5" />}
                label="Notification Settings"
                onClick={() => {
                  toast({
                    title: "Notifications",
                    description: "Opening notification preferences",
                  });
                }}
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
