import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from './UnifiedWalletContext';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: any | null;
  isLoading: boolean;
  signInWithWallet: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: (userId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [autoLoginAttempts, setAutoLoginAttempts] = useState(0);
  const [lastAutoLoginAttempt, setLastAutoLoginAttempt] = useState<number>(0);
  const [hasExplicitlyLoggedOut, setHasExplicitlyLoggedOut] = useState(false);
  
  const MAX_AUTO_LOGIN_ATTEMPTS = 3;
  const AUTO_LOGIN_COOLDOWN = 5000; // 5 seconds
  
  const { address, isConnected, signer } = useUnifiedWallet();
  const account = address;

  // Auto-create user profile when wallet connects
  const createUserProfile = async (walletAddress: string, displayName?: string) => {
    try {
      // Check if profile already exists
      const { data: existingProfile } = await supabase
        .rpc('get_public_profile_by_wallet', { p_wallet_address: walletAddress })
        .maybeSingle();

      if (existingProfile) {
        setProfile(existingProfile);
        return existingProfile;
      }

      // Create anonymous user
      const { data: authData, error: authError } = await supabase.auth.signInAnonymously();
      
      if (authError) throw authError;

      // Use provided display name or temporary placeholder
      const profileDisplayName = displayName || `User${walletAddress.slice(0, 6)}`;

      // Create profile WITHOUT wallet fields (these will be set by the verification function)
      const { data: newProfile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          user_id: authData.user.id,
          display_name: profileDisplayName,
          auth_method: 'wallet',
          preferences: {
            theme: 'system',
            notifications: true,
            autoSync: true,
            emoji: '🦈'
          }
        })
        .select()
        .single();

      if (profileError) throw profileError;

      setProfile(newProfile);
      // Don't show success toast here - will be shown after personalization
      return newProfile;
    } catch (error) {
      console.error('Erro ao criar perfil:', error);
      toast.error('Erro ao criar perfil do usuário');
      return null;
    }
  };

  // Sign in with wallet (requires signature verification)
  const signInWithWallet = async () => {
    if (!account) {
      toast.error('Conecte sua carteira primeiro');
      return;
    }
    if (!signer) {
      toast.error('Assinador da carteira indisponível');
      return;
    }

    setIsLoading(true);
    try {
      // Check if user is already connected with this wallet
      const { data: existingProfile } = await supabase
        .rpc('get_public_profile_by_wallet', { p_wallet_address: account })
        .maybeSingle();

      if (existingProfile && user) {
        toast.success('Carteira já conectada!');
        return;
      }

      // Get a secure nonce from the server
      const { data: nonceData, error: nonceError } = await supabase.functions.invoke('wallet-verify', {
        method: 'GET'
      });

      if (nonceError || !nonceData.nonce) {
        throw new Error('Falha ao obter nonce de autenticação');
      }

      const nonce = nonceData.nonce;
      
      // Build signed message with nonce
      const timestamp = new Date().toISOString();
      const message = `Whaile DEX — Login com carteira\n\nEndereço: ${account}\nNonce: ${nonce}\nTimestamp: ${timestamp}`;

      // Request wallet signature
      const signature = await signer.signMessage(message);

      let userId: string;

      if (existingProfile) {
        // User exists
        userId = existingProfile.user_id;
      } else {
        // Create new user profile first
        const newProfile = await createUserProfile(account);
        if (!newProfile) {
          throw new Error('Falha ao criar perfil');
        }
        userId = newProfile.user_id;
      }

      // Verify signature server-side (this will update wallet verification securely)
      const { data: verifyData, error: verifyError } = await supabase.functions.invoke('wallet-verify', {
        body: { 
          walletAddress: account, 
          message, 
          signature, 
          nonce,
          userId 
        }
      });

      if (verifyError || !verifyData?.valid) {
        throw new Error(verifyError?.message || 'Falha na verificação da carteira');
      }

      // Refresh profile to get updated wallet verification
      await refreshProfile();
      toast.success('Login com carteira realizado com sucesso!');
    } catch (error) {
      console.error('Erro no login com carteira:', error);
      toast.error((error as Error)?.message || 'Erro ao fazer login com carteira');
    } finally {
      setIsLoading(false);
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      setHasExplicitlyLoggedOut(true);
      await supabase.auth.signOut();
      setProfile(null);
      toast.success('Logout realizado com sucesso!');
    } catch (error) {
      console.error('Erro no logout:', error);
      toast.error('Erro ao fazer logout');
    }
  };

  // Phase 6: Optimized refreshProfile with wallet-based recovery.
  // Falls back to wallet lookup if no row exists for the current user_id,
  // and re-links the prior profile (display_name/avatar_url/preferences) to
  // the current Supabase anonymous user. This is what keeps the onboarding
  // flag + name + emoji persistent across Supabase anonymous-session rotations
  // (which happen on new device, cleared storage, expired token, etc.).
  const refreshProfile = async (userId?: string) => {
    const targetUserId = userId ?? user?.id;
    if (!targetUserId) return;

    console.log('🔄 [AUTH] Refreshing profile for user:', targetUserId);

    try {
      let { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', targetUserId)
        .maybeSingle();

      if (error) throw error;

      if (!data && address) {
        console.log('🪪 [AUTH] No profile for user_id — trying wallet relink:', address);
        const { data: priorProfile } = await supabase
          .rpc('get_public_profile_by_wallet', { p_wallet_address: address })
          .maybeSingle();

        if (priorProfile?.display_name) {
          console.log('♻️ [AUTH] Relinking prior profile to new user_id');
          const { data: relinked, error: upsertError } = await supabase
            .from('profiles')
            .upsert({
              user_id: targetUserId,
              username: priorProfile.display_name,
              display_name: priorProfile.display_name,
              avatar_url: priorProfile.avatar_url,
              auth_method: 'privy',
              wallet_address: address,
              preferences: {
                emoji: priorProfile.avatar_url,
                onboardingCompleted: true,
              },
            } as any, { onConflict: 'user_id' })
            .select()
            .single();

          if (upsertError) {
            console.warn('[AUTH] Relink upsert failed:', upsertError);
          } else {
            data = relinked;
          }
        }
      }

      if (!data) {
        console.log('ℹ️ [AUTH] No profile found yet for user_id');
        setProfile(null);
        return;
      }

      const preferences = data.preferences as any;
      console.log('✅ [AUTH] Profile fetched:', {
        displayName: data.display_name,
        emoji: preferences?.emoji,
        onboardingCompleted: preferences?.onboardingCompleted,
      });

      setProfile({ ...data, _renderKey: Date.now() });
    } catch (error) {
      console.error('❌ [AUTH] Error refreshing profile:', error);
    }
  };

  // Initialize auth state
  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);

        // Supabase auth callbacks must not await Supabase queries directly.
        // Doing so can deadlock auth calls like signInAnonymously(), which was
        // leaving Settings stuck forever on "Salvando...".
        setTimeout(() => {
          if (session?.user) {
            void refreshProfile(session.user.id);
          } else {
            setProfile(null);
          }
        }, 0);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        void refreshProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Auto-sign in when wallet connects (but only if no user is logged in)
  useEffect(() => {
    const now = Date.now();
    const canAttempt = 
      isConnected && 
      account && 
      !user && 
      !isLoading &&
      !hasExplicitlyLoggedOut &&
      autoLoginAttempts < MAX_AUTO_LOGIN_ATTEMPTS &&
      (now - lastAutoLoginAttempt) > AUTO_LOGIN_COOLDOWN;

    if (canAttempt) {
      console.log(`Auto-signing in with wallet (attempt ${autoLoginAttempts + 1}/${MAX_AUTO_LOGIN_ATTEMPTS}):`, account);
      setLastAutoLoginAttempt(now);
      setAutoLoginAttempts(prev => prev + 1);
      signInWithWallet();
    } else if (autoLoginAttempts >= MAX_AUTO_LOGIN_ATTEMPTS) {
      console.warn('Maximum auto-login attempts reached. Please try manually.');
    }
  }, [isConnected, account, user, isLoading, autoLoginAttempts, lastAutoLoginAttempt, hasExplicitlyLoggedOut]);

  // Reset auto-login counter when user logs out
  useEffect(() => {
    if (!user) {
      setAutoLoginAttempts(0);
      setLastAutoLoginAttempt(0);
    }
  }, [user]);

  // Reset logout flag when user logs in
  useEffect(() => {
    if (user) {
      setHasExplicitlyLoggedOut(false);
    }
  }, [user]);

  // FASE 1: Listen for optimistic profile updates
  useEffect(() => {
    const handleProfileUpdate = (event: CustomEvent) => {
      console.log('⚡ [AUTH] Received optimistic profile update:', event.detail);
      setProfile(event.detail);
    };

    window.addEventListener('profile-updated', handleProfileUpdate as EventListener);
    
    return () => {
      window.removeEventListener('profile-updated', handleProfileUpdate as EventListener);
    };
  }, []);

  // When the Privy wallet address arrives after the Supabase session is already
  // loaded (or current user_id has no profile yet), retry the profile load so
  // the wallet-based relink in refreshProfile can run. This is the key bit that
  // restores name/emoji/onboarding flag on new device or after session reset.
  useEffect(() => {
    if (user?.id && address && !profile) {
      void refreshProfile(user.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, user?.id]);

  const value = {
    user,
    session,
    profile,
    isLoading,
    signInWithWallet,
    signOut,
    refreshProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};