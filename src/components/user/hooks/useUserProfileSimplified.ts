import { useState, useEffect } from "react";
import { UserData } from "../types";
import { useAuth } from "@/contexts/AuthContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useUserProfile = () => {
  const { profile, refreshProfile, signOut } = useAuth();
  const { disconnect } = useWalletConnection();
  
  // Transform profile data to UserData format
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

  // Simplified dialog states
  const [showSecurityDialog, setShowSecurityDialog] = useState(false);
  const [showThemeDialog, setShowThemeDialog] = useState(false);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Simplified handlers that use the existing pattern
  const [nameInput, setNameInput] = useState(userData.name);
  const [bioInput, setBioInput] = useState(userData.bio);
  const [newTrustedAddress, setNewTrustedAddress] = useState("");

  // Sync inputs when profile changes
  useEffect(() => {
    setNameInput(userData.name);
    setBioInput(userData.bio);
  }, [userData.name, userData.bio]);

  const handleNameSubmit = async () => {
    if (!nameInput.trim()) return;
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      console.log('Updating name to:', nameInput, 'for user:', profile.user_id);
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: nameInput })
        .eq('user_id', profile.user_id);

      if (error) {
        console.error('Error updating name:', error);
        throw error;
      }
      
      await refreshProfile();
      toast.success('Nome atualizado!');
    } catch (error) {
      console.error('Error updating name:', error);
      toast.error('Erro ao atualizar nome');
    }
  };

  const handleBioSubmit = async () => {
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      console.log('Updating bio to:', bioInput, 'for user:', profile.user_id);
      const { error } = await supabase
        .from('profiles')
        .update({ bio: bioInput })
        .eq('user_id', profile.user_id);

      if (error) {
        console.error('Error updating bio:', error);
        throw error;
      }
      
      await refreshProfile();
      toast.success('Bio atualizada!');
    } catch (error) {
      console.error('Error updating bio:', error);
      toast.error('Erro ao atualizar bio');
    }
  };

  const handleEmojiSelect = async (emoji: string) => {
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      console.log('Updating emoji to:', emoji, 'for user:', profile.user_id);
      const updatedPreferences = {
        ...profile.preferences,
        emoji
      };
      console.log('Updated preferences:', updatedPreferences);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: updatedPreferences
        })
        .eq('user_id', profile.user_id);

      if (error) {
        console.error('Error updating emoji:', error);
        throw error;
      }
      
      await refreshProfile();
      setShowEmojiPicker(false);
      toast.success('Emoji atualizado!');
    } catch (error) {
      console.error('Error updating emoji:', error);
      toast.error('Erro ao atualizar emoji');
    }
  };

  const handleThemeChange = async (theme: "light" | "dark" | "system" | "custom") => {
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: {
            ...profile.preferences,
            theme
          }
        })
        .eq('user_id', profile.user_id);

      if (error) throw error;
      await refreshProfile();
      toast.success('Tema atualizado!');
    } catch (error) {
      console.error('Error updating theme:', error);
      toast.error('Erro ao atualizar tema');
    }
  };

  const handleColorChange = async (color: string) => {
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      console.log('Updating color to:', color, 'for user:', profile.user_id);
      const updatedPreferences = {
        ...profile.preferences,
        customThemeColor: color,
        theme: 'custom'
      };
      console.log('Updated preferences:', updatedPreferences);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: updatedPreferences
        })
        .eq('user_id', profile.user_id);

      if (error) {
        console.error('Error updating color:', error);
        throw error;
      }
      
      await refreshProfile();
      toast.success('Cor do tema atualizada!');
    } catch (error) {
      console.error('Error updating color:', error);
      toast.error('Erro ao atualizar cor do tema');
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
    if (!profile?.user_id) {
      toast.error('Usuário não autenticado');
      return;
    }
    
    try {
      const currentVisibility = profile.preferences?.visibility || { profile: true, activity: false };
      const newVisibility = {
        ...currentVisibility,
        [field]: !currentVisibility[field]
      };
      
      console.log('Updating visibility:', field, 'to:', newVisibility[field], 'for user:', profile.user_id);
      const updatedPreferences = {
        ...profile.preferences,
        visibility: newVisibility
      };
      console.log('Updated preferences:', updatedPreferences);
      
      const { error } = await supabase
        .from('profiles')
        .update({
          preferences: updatedPreferences
        })
        .eq('user_id', profile.user_id);

      if (error) {
        console.error('Error updating visibility:', error);
        throw error;
      }
      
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