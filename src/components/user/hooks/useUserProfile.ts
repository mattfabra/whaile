
import { useState, useEffect } from "react";
import { UserData, defaultUserData } from "../types";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";
import { hexToHslConverter } from "@/utils/themeUtils";

export const useUserProfile = () => {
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
      // Apply the custom color (in HSL format for CSS variables)
      const hslColor = hexToHslConverter(userData.customThemeColor);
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

  return {
    userData,
    setUserData,
    showEmojiPicker,
    setShowEmojiPicker,
    editName,
    setEditName,
    nameInput,
    setNameInput,
    bioInput,
    setBioInput,
    editBio,
    setEditBio,
    newTrustedAddress,
    setNewTrustedAddress,
    showSecurityDialog,
    setShowSecurityDialog,
    showThemeDialog,
    setShowThemeDialog,
    showProfileDialog,
    setShowProfileDialog,
    showProModeDialog,
    setShowProModeDialog,
    handleThemeChange,
    handleColorChange,
    handleAnimationsToggle,
    handleBiometricsToggle,
    handlePinToggle,
    handleTwoFAToggle,
    handleAddTrustedAddress,
    handleRemoveTrustedAddress,
    handleVisibilityToggle,
    handleEmojiSelect,
    handleNameSubmit,
    handleBioSubmit,
    handleProBuilderToggle,
    disconnect
  };
};
