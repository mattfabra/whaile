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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { 
  Settings, 
  Sun, 
  Moon, 
  HelpCircle, 
  Edit, 
  ChevronRight,
  Lock,
  Fingerprint,
  Key,
  Pin,
  TrendingUp,
  BarChart3,
  Activity,
  Check,
  X,
  MessageCircle,
  FileText,
  Eye,
  EyeOff,
  LifeBuoy,
} from "lucide-react";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";

export type UserData = {
  name: string,
  emoji: string,
  theme: "light" | "dark" | "system" | "custom",
  proBulder: boolean,
  useBiometrics: boolean,
  usePin: boolean,
  use2FA: boolean,
  favoriteWallets: string[],
  trustedAddresses: string[],
  customThemeColor: string,
  enableAnimations: boolean,
  visibility: {
    profile: boolean,
    activity: boolean
  },
  bio: string,
  layout: "minimal" | "detailed",
  fontSize: number,
  customShortcuts: any[],
  marketAlerts: any[],
  connectedApps: string[],
  socialAccounts: {
    twitter: string | null
  }
};

const defaultUserData: UserData = {
  name: "Trader",
  emoji: "🦈",
  theme: "system",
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
    activity: false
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
const availableEmojis = ["🦈", "🐳", "🦊", "🐙", "🦁", "🐯", "🐼", "🐻", "🦄", "🦍", "🐺", "🦈", "🦧", "🦚"];

// Available theme colors with names
const themeColors = [
  { name: "Lavender", color: "#9b87f5" },
  { name: "Orange", color: "#f97316" },
  { name: "Light Green", color: "#22c55e" },
  { name: "Pink", color: "#ec4899" },
  { name: "White", color: "#ffffff" },
];

export const UserProfile: React.FC = () => {
  // Load user data from localStorage on component mount
  const loadUserData = (): UserData => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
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
  const [showProModeDialog, setShowProModeDialog] = useState(false);
  
  const { isConnected, disconnect } = useWalletConnection();
  const { toast } = useToast();
  
  // Save user data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('whAileUserData', JSON.stringify(userData));
    
    // Apply theme color changes immediately
    if (userData.theme === "light") {
      document.documentElement.classList.remove("dark");
      // Reset custom theme colors
      document.documentElement.style.removeProperty('--primary');
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--ring');
    } else if (userData.theme === "dark") {
      document.documentElement.classList.add("dark");
      // Reset custom theme colors
      document.documentElement.style.removeProperty('--primary');
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--ring');
    } else if (userData.theme === "system") {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (prefersDark) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      // Reset custom theme colors
      document.documentElement.style.removeProperty('--primary');
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--ring');
    } else if (userData.theme === "custom") {
      // Fix: Properly apply custom theme color by converting hex to hsl
      const hexToHsl = (hex: string) => {
        // Remove the hash if it exists
        hex = hex.replace(/^#/, '');
        
        // Parse the hex values
        let r = parseInt(hex.slice(0, 2), 16) / 255;
        let g = parseInt(hex.slice(2, 4), 16) / 255;
        let b = parseInt(hex.slice(4, 6), 16) / 255;
        
        // Find the min and max values to compute the lightness
        let max = Math.max(r, g, b);
        let min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        
        if (max === min) {
          h = s = 0; // achromatic
        } else {
          let d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          
          switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
            default: h = 0;
          }
          
          h /= 6;
        }
        
        h = Math.round(h * 360);
        s = Math.round(s * 100);
        l = Math.round(l * 100);
        
        return `${h} ${s}% ${l}%`;
      };
      
      // Apply the custom color (in HSL format for CSS variables)
      const hslColor = hexToHsl(userData.customThemeColor);
      document.documentElement.style.setProperty('--primary', hslColor);
      document.documentElement.style.setProperty('--accent', hslColor);
      document.documentElement.style.setProperty('--ring', hslColor);
      
      // Add special handling for white theme to improve button text readability
      if (userData.customThemeColor === "#ffffff") {
        document.documentElement.classList.add("white-theme");
      } else {
        document.documentElement.classList.remove("white-theme");
      }
      
      console.log("Applied custom theme color:", userData.customThemeColor, "as HSL:", hslColor);
    }
    
    // Apply animation settings
    if (!userData.enableAnimations) {
      document.documentElement.classList.add("reduce-motion");
    } else {
      document.documentElement.classList.remove("reduce-motion");
    }
  }, [userData]);

  const handleThemeChange = (theme: "light" | "dark" | "system" | "custom") => {
    setUserData(prev => ({ ...prev, theme }));
    toast({
      title: "Theme Updated",
      description: `Theme set to ${theme} mode`,
    });
  };

  const handleColorChange = (color: string) => {
    setUserData(prev => ({ ...prev, customThemeColor: color, theme: "custom" }));
    toast({
      title: "Theme Color Updated",
      description: "Custom theme color applied",
    });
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

  const handleVisibilityToggle = (type: 'profile' | 'activity') => {
    setUserData(prev => ({
      ...prev,
      visibility: {
        ...prev.visibility,
        [type]: !prev.visibility[type]
      }
    }));
    
    toast({
      title: `${type === 'profile' ? 'Profile' : 'Activity'} Visibility Updated`,
      description: `Your ${type} is now ${userData.visibility[type] ? 'hidden' : 'visible'} to the community`,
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

  const handleProBuilderToggle = () => {
    setUserData(prev => ({ ...prev, proBulder: !prev.proBulder }));
    toast({
      title: userData.proBulder ? "Standard Mode Activated" : "PRO Mode Activated",
      description: userData.proBulder 
        ? "Switched to standard interface" 
        : "Advanced trading features unlocked",
    });
    
    // Refresh the page to apply PRO mode features to the dashboard
    window.location.reload();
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

          <div className="space-y-1">
            {/* Security and Authentication */}
            <Dialog open={showSecurityDialog} onOpenChange={setShowSecurityDialog}>
              <DialogTrigger asChild>
                <div>
                  <ProfileOption 
                    icon={<Lock className="h-5 w-5" />}
                    label="Security"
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
                  <div className="grid grid-cols-1 gap-2">
                    <Button 
                      variant={userData.theme === "system" ? "default" : "outline"}
                      className="flex flex-col h-auto p-4 gap-2"
                      onClick={() => handleThemeChange("system")}
                    >
                      <Settings className="h-5 w-5" />
                      <span>System Default</span>
                    </Button>
                    
                    <div className="pt-4 border-t mt-2">
                      <h3 className="text-sm font-medium mb-3">Custom Colors</h3>
                      <div className="grid grid-cols-3 gap-2">
                        {themeColors.map((themeColor) => (
                          <button
                            key={themeColor.name}
                            onClick={() => handleColorChange(themeColor.color)}
                            className={`h-20 rounded-md flex flex-col items-center justify-center gap-1 border-2 transition-all ${
                              userData.customThemeColor === themeColor.color && userData.theme === 'custom'
                                ? 'border-primary'
                                : 'border-transparent hover:border-primary/50'
                            }`}
                            style={{ 
                              backgroundColor: themeColor.color === '#000000' ? 'rgba(0,0,0,0.8)' : themeColor.color,
                              color: ['#ffffff', '#000000'].includes(themeColor.color) ? 
                                (themeColor.color === '#ffffff' ? '#000000' : '#ffffff') : 
                                undefined
                            }}
                          >
                            <span className="text-xs font-medium" style={{ 
                              color: ['#ffffff', '#000000'].includes(themeColor.color) ? 
                                (themeColor.color === '#ffffff' ? '#000000' : '#ffffff') : 
                                undefined
                            }}>
                              {themeColor.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            
            {/* Support & Help */}
            <Dialog>
              <DialogTrigger asChild>
                <div>
                  <ProfileOption 
                    icon={<HelpCircle className="h-5 w-5" />}
                    label="Support"
                  />
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Support Options</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Button 
                    variant="outline" 
                    className="w-full flex justify-start items-center gap-3"
                    onClick={openFAQs}
                  >
                    <FileText className="h-5 w-5" />
                    <div className="text-left">
                      <p className="font-medium">FAQs & Tutorials</p>
                      <p className="text-xs text-muted-foreground">Browse the knowledge base</p>
                    </div>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full flex justify-start items-center gap-3"
                    onClick={openSupportTicket}
                  >
                    <LifeBuoy className="h-5 w-5" />
                    <div className="text-left">
                      <p className="font-medium">Open Support Ticket</p>
                      <p className="text-xs text-muted-foreground">Get help from our team</p>
                    </div>
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full flex justify-start items-center gap-3"
                    onClick={openAIChat}
                  >
                    <MessageCircle className="h-5 w-5" />
                    <div className="text-left">
                      <p className="font-medium">Chat with AI Assistant</p>
                      <p className="text-xs text-muted-foreground">Get instant answers</p>
                    </div>
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            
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
              <DialogContent className="max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>PRO Investor Mode</DialogTitle>
                  <DialogDescription>
                    Access advanced trading features and analytics
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-4">
                    <div className="text-4xl">🦈</div>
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
                  
                  <div className="space-y-4 pt-4">
                    <h3 className="font-semibold text-primary">Advanced Dashboard Features</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">P/L History Analytics</p>
                          <p className="text-xs text-muted-foreground">Track profit/loss by asset and time period</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                        <Activity className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">Sector Exposure Analysis</p>
                          <p className="text-xs text-muted-foreground">View your allocation across DeFi, NFTs, and more</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">Real-time Portfolio Evolution</p>
                          <p className="text-xs text-muted-foreground">Visualize your portfolio growth over time</p>
                        </div>
                      </div>
                    </div>
                    
                    <h3 className="font-semibold text-primary pt-2">Market Intelligence</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                        <Activity className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">Whale Movement Alerts</p>
                          <p className="text-xs text-muted-foreground">Get notified about significant market movements</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 bg-muted/50 p-3 rounded-lg">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium">On-Chain Data Analysis</p>
                          <p className="text-xs text-muted-foreground">Real-time gas fees and network activity</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    className="w-full mt-4"
                    onClick={handleProBuilderToggle}
                  >
                    {userData.proBulder ? "Disable PRO Mode" : "Enable PRO Mode"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {isConnected && (
              <ProfileOption 
                icon={<X className="h-5 w-5" />}
                label="Disconnect Wallet"
                onClick={disconnect}
                color="text-destructive"
                border={true}
              />
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
