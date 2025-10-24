import { useState, useEffect } from "react";
import { UserData } from "../types";
import { useAuth } from "@/contexts/AuthContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { hexToHslConverter } from "@/utils/themeUtils";

export const useUserProfile = () => {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { disconnect } = useWalletConnection();
  
  // Simplified dialog states
  const [showSecurityDialog, setShowSecurityDialog] = useState(false);
  const [showThemeDialog, setShowThemeDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Simplified handlers that use the existing pattern
  const [nameInput, setNameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [newTrustedAddress, setNewTrustedAddress] = useState("");
  
  // Transform profile data to UserData format - recalculated when profile changes
  const userData: UserData = {
    name: profile?.display_name || "Usuário Anônimo",
    email: profile?.email || "",
    avatar: profile?.avatar_url || null,
    emoji: profile?.preferences?.emoji || "👤",
    theme: profile?.preferences?.theme || "dark",
    customThemeColor: profile?.preferences?.customThemeColor || "#3B82F6",
    bio: profile?.bio || "",
    useBiometrics: profile?.preferences?.useBiometrics || false,
    usePin: profile?.preferences?.usePin || false,
    use2FA: profile?.two_factor_enabled || false,
    trustedAddresses: profile?.trusted_devices || [],
    visibility: {
      profile: profile?.preferences?.visibility?.profile ?? true,
      activity: profile?.preferences?.visibility?.activity ?? false
    }
  };
  
  // Phase 1: Force reactive update when profile changes
  useEffect(() => {
    console.log('🔍 [USER PROFILE HOOK] Profile changed:', {
      displayName: profile?.display_name,
      emoji: profile?.preferences?.emoji,
      updatedAt: profile?.updated_at,
      _renderKey: profile?._renderKey
    });
    
    if (profile) {
      setNameInput(profile?.display_name || "Usuário Anônimo");
      setBioInput(profile?.bio || "");
      console.log('✅ [USER PROFILE HOOK] Local states updated');
    }
  }, [profile?.display_name, profile?.bio, profile?.updated_at, profile?._renderKey]);

  const handleNameSubmit = async () => {
    if (!nameInput.trim() || !user?.id) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: nameInput })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Refresh profile to get updated data
      await refreshProfile();
      toast.success('Nome atualizado!');
    } catch (error) {
      console.error('Error updating name:', error);
      toast.error('Erro ao atualizar nome');
    }
  };

  const handleBioSubmit = async () => {
    if (!user?.id) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ bio: bioInput })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Refresh profile to get updated data
      await refreshProfile();
      toast.success('Bio atualizada!');
    } catch (error) {
      console.error('Error updating bio:', error);
      toast.error('Erro ao atualizar bio');
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!user?.id) return;
    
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
      
      // Refresh profile to get updated data
      await refreshProfile();
      setShowEmojiPicker(false);
      toast.success('Emoji atualizado!');
    } catch (error) {
      console.error('Error updating emoji:', error);
      toast.error('Erro ao atualizar emoji');
    }
  };

  const handleThemeChange = async (theme: "light" | "dark" | "system" | "custom") => {
    if (!user?.id) return;
    
    try {
      const currentPrefs = profile?.preferences || {};
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            theme
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Refresh profile to get updated data
      await refreshProfile();
      toast.success('Tema atualizado!');
    } catch (error) {
      console.error('Error updating theme:', error);
      toast.error('Erro ao atualizar tema');
    }
  };

  const handleColorChange = async (color: string) => {
    if (!user?.id) return;
    
    try {
      const currentPrefs = profile?.preferences || {};
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            customThemeColor: color,
            theme: 'custom'
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Apply theme immediately
      const hslColor = hexToHslConverter(color);
      document.documentElement.style.setProperty('--primary', hslColor);
      document.documentElement.style.setProperty('--accent', hslColor);
      document.documentElement.style.setProperty('--ring', hslColor);
      document.documentElement.setAttribute('data-theme', 'custom');
      
      // Refresh profile to get updated data
      await refreshProfile();
      toast.success('Cor atualizada!');
    } catch (error) {
      console.error('Error updating color:', error);
      toast.error('Erro ao atualizar cor');
    }
  };

  // Simplified security handlers (mock for now)
  const handleBiometricsToggle = () => {
    toast.info('Configuração de biometria em desenvolvimento');
  };

  const handlePinToggle = () => {
    toast.info('Configuração de PIN em desenvolvimento');
  };

  const handleTwoFAToggle = () => {
    toast.info('Configuração de 2FA em desenvolvimento');
  };

  const handleAddTrustedAddress = () => {
    toast.info('Gestão de endereços confiáveis em desenvolvimento');
  };

  const handleRemoveTrustedAddress = () => {
    toast.info('Gestão de endereços confiáveis em desenvolvimento');
  };

  const handleVisibilityToggle = async (field: 'profile' | 'activity') => {
    if (!user?.id) return;
    
    try {
      const currentPrefs = profile?.preferences || {};
      const currentVisibility = currentPrefs.visibility || { profile: true, activity: false };
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...currentPrefs,
            visibility: {
              ...currentVisibility,
              [field]: !currentVisibility[field]
            }
          }
        })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Refresh profile to get updated data
      await refreshProfile();
      toast.success('Visibilidade atualizada!');
    } catch (error) {
      console.error('Error updating visibility:', error);
      toast.error('Erro ao atualizar visibilidade');
    }
  };

  const handleDisconnect = async () => {
    await signOut();
    disconnect();
  };

  return {
    userData,
    showSecurityDialog,
    setShowSecurityDialog,
    showThemeDialog,
    setShowThemeDialog,
    showProfileDialog,
    setShowProfileDialog,
    showEmojiPicker,
    setShowEmojiPicker,
    nameInput,
    setNameInput,
    bioInput,
    setBioInput,
    newTrustedAddress,
    setNewTrustedAddress,
    handleNameSubmit,
    handleBioSubmit,
    handleEmojiSelect,
    handleThemeChange,
    handleColorChange,
    handleBiometricsToggle,
    handlePinToggle,
    handleTwoFAToggle,
    handleAddTrustedAddress,
    handleRemoveTrustedAddress,
    handleVisibilityToggle,
    disconnect: handleDisconnect
  };
};