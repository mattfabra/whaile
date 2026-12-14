import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TwoFactorVerification } from '@/components/auth/TwoFactorVerification';
import { toast } from 'sonner';
import { Wallet, Mail, Lock, User, Shield, AlertCircle, ArrowLeft } from 'lucide-react';

export default function Auth() {
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpUsername, setSignUpUsername] = useState('');
  const [signUpDisplayName, setSignUpDisplayName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [needs2FA, setNeeds2FA] = useState(false);
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, message: '' });
  const { user } = useAuth();
  const { address, isConnected } = useUnifiedWallet();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (signUpPassword) {
      const hasUpperCase = /[A-Z]/.test(signUpPassword);
      const hasLowerCase = /[a-z]/.test(signUpPassword);
      const hasNumbers = /\d/.test(signUpPassword);
      const hasSymbols = /[!@#$%^&*(),.?":{}|<>]/.test(signUpPassword);
      const isLongEnough = signUpPassword.length >= 8;
      let score = 0;
      if (hasUpperCase) score++;
      if (hasLowerCase) score++;
      if (hasNumbers) score++;
      if (hasSymbols) score++;
      if (isLongEnough) score++;
      const messages = [
        t('auth.pwVeryWeak'),
        t('auth.pwWeak'),
        t('auth.pwMedium'),
        t('auth.pwGood'),
        t('auth.pwStrong'),
        t('auth.pwVeryStrong'),
      ];
      setPasswordStrength({ score, message: messages[score] || t('auth.pwVeryWeak') });
    }
  }, [signUpPassword, t]);

  useEffect(() => {
    if (user) {
      const from = (location.state as any)?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [user, navigate, location]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted || !privacyAccepted) {
      toast.error(t('auth.acceptTermsError'));
      return;
    }
    if (passwordStrength.score < 3) {
      toast.error(t('auth.passwordStronger'));
      return;
    }
    if (!signUpUsername || signUpUsername.length < 3) {
      toast.error(t('auth.usernameMin'));
      return;
    }
    setIsLoading(true);
    try {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', signUpUsername)
        .maybeSingle();
      if (existingUser) {
        toast.error(t('auth.usernameTaken'));
        setIsLoading(false);
        return;
      }
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: signUpEmail,
        password: signUpPassword,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            display_name: signUpDisplayName,
            username: signUpUsername,
          }
        }
      });
      if (authError) throw authError;
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            user_id: authData.user.id,
            email: signUpEmail,
            display_name: signUpDisplayName,
            username: signUpUsername,
            terms_accepted_at: new Date().toISOString(),
            privacy_accepted_at: new Date().toISOString(),
            email_verified: false,
          });
        if (profileError) {
          console.error('Profile creation error:', profileError);
        }
        try {
          await supabase.functions.invoke('email-verification', {
            body: {
              action: 'send_verification',
              email: signUpEmail,
              userId: authData.user.id,
              userName: signUpDisplayName,
            },
          });
          console.log('Verification email sent to:', signUpEmail);
        } catch (emailError) {
          console.error('Error sending verification email:', emailError);
        }
      }
      toast.success(t('auth.accountCreated'));
      setSignUpEmail('');
      setSignUpPassword('');
      setSignUpUsername('');
      setSignUpDisplayName('');
      setTermsAccepted(false);
      setPrivacyAccepted(false);
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error(error.message || t('auth.signUpError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      console.log('🔐 [AUTH] Attempting login for:', loginEmail);
      try {
        const { data: gate } = await supabase.functions.invoke('login-guard', {
          body: { action: 'check', email: loginEmail },
        });
        if (gate && gate.allowed === false) {
          toast.error(t('auth.tooManyAttempts15'));
          return;
        }
      } catch (gateErr) {
        console.warn('[AUTH] login-guard indisponível:', gateErr);
      }
      const { error, data } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      });
      if (error) {
        console.error('🔐 [AUTH] Login error:', error.message, error.status);
        void supabase.functions.invoke('login-guard', {
          body: { action: 'record', email: loginEmail, success: false, reason: error.message },
        });
        if (error.message.includes('Invalid login credentials')) {
          toast.error(t('auth.invalidCredentials'));
          return;
        }
        if (error.message.includes('Email not confirmed')) {
          toast.error(t('auth.confirmEmailFirst'));
          return;
        }
        if (error.message.includes('Invalid email')) {
          toast.error(t('auth.invalidEmail'));
          return;
        }
        if (error.status === 429) {
          toast.error(t('auth.tooManyAttempts'));
          return;
        }
        toast.error(error.message || t('auth.loginError'));
        return;
      }
      console.log('🔐 [AUTH] Login successful for user:', data.user?.id);
      void supabase.functions.invoke('login-guard', {
        body: { action: 'record', email: loginEmail, success: true },
      });
      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('two_factor_enabled')
          .eq('user_id', data.user.id)
          .single();
        if (profile?.two_factor_enabled) {
          setNeeds2FA(true);
          setShow2FADialog(true);
          toast.info(t('auth.enter2fa'));
          return;
        }
      }
      toast.success(t('auth.loginSuccess'));
    } catch (error: any) {
      console.error('🔐 [AUTH] Unexpected login error:', error);
      toast.error(t('auth.loginUnexpected'));
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASuccess = () => {
    setShow2FADialog(false);
    setNeeds2FA(false);
    toast.success(t('auth.loginSuccess'));
  };

  const handleWalletAuth = async () => {
    toast.info(t('auth.walletLocalHint'));
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength.score <= 1) return 'bg-destructive';
    if (passwordStrength.score === 2) return 'bg-warning';
    if (passwordStrength.score === 3) return 'bg-primary';
    return 'bg-success';
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('common.back')}
        </Button>
        <Card className="border-2 border-primary/20 shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="flex items-center justify-center mb-2">
              <Shield className="h-8 w-8 text-primary mr-2" />
              <CardTitle className="text-3xl font-bold">whaile</CardTitle>
            </div>
            <CardDescription className="text-base">
              {t('auth.tagline')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Button 
              onClick={handleWalletAuth} 
              variant="outline" 
              size="lg"
              className="w-full"
              disabled={isConnected || isLoading}
            >
              <Wallet className="mr-2 h-5 w-5" />
              {isConnected ? t('auth.walletConnected') : t('auth.connectWallet')}
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  {t('auth.orSignUpEmail')}
                </span>
              </div>
            </div>
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="username">{t('auth.usernameLabel')}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="username"
                      type="text"
                      placeholder="usuario123"
                      value={signUpUsername}
                      onChange={(e) => setSignUpUsername(e.target.value)}
                      className="pl-9"
                      required
                      minLength={3}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="displayName">{t('auth.displayNameLabel')}</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="displayName"
                      type="text"
                      placeholder={t('auth.displayNamePlaceholder')}
                      value={signUpDisplayName}
                      onChange={(e) => setSignUpDisplayName(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="signUpEmail">{t('auth.emailLabelRequired')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signUpEmail"
                    type="email"
                    placeholder={t('auth.emailPlaceholder')}
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="signUpPassword">{t('auth.passwordLabelRequired')}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signUpPassword"
                    type="password"
                    placeholder="••••••••"
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    className="pl-9"
                    required
                    minLength={8}
                  />
                </div>
                {signUpPassword && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${getPasswordStrengthColor()}`}
                          style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{passwordStrength.message}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('auth.passwordHint')}
                    </p>
                  </div>
                )}
              </div>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  <strong>{t('auth.securityLabel')}</strong> {t('auth.securityBody')}
                </AlertDescription>
              </Alert>
              <div className="space-y-3">
                <div className="flex items-start space-x-2">
                  <Checkbox 
                    id="terms" 
                    checked={termsAccepted}
                    onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
                  />
                  <label
                    htmlFor="terms"
                    className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {t('auth.acceptTermsPrefix')}{' '}
                    <a href="/terms" className="text-primary hover:underline" target="_blank">
                      {t('settings.terms')}
                    </a>
                    {' '}*
                  </label>
                </div>
                <div className="flex items-start space-x-2">
                  <Checkbox 
                    id="privacy" 
                    checked={privacyAccepted}
                    onCheckedChange={(checked) => setPrivacyAccepted(checked as boolean)}
                  />
                  <label
                    htmlFor="privacy"
                    className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    {t('auth.acceptPrivacyPrefix')}{' '}
                    <a href="/privacy" className="text-primary hover:underline" target="_blank">
                      {t('settings.privacy')}
                    </a>
                    {' '}*
                  </label>
                </div>
              </div>
              <Button 
                type="submit" 
                size="lg"
                className="w-full"
                disabled={isLoading || !termsAccepted || !privacyAccepted}
              >
                {isLoading ? t('auth.creatingAccount') : t('auth.createAccount')}
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl">{t('auth.haveAccount')}</CardTitle>
            <CardDescription>
              {t('auth.loginToAccess')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="loginEmail">{t('auth.emailLabel')}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="loginEmail"
                    type="email"
                    placeholder={t('auth.emailPlaceholder')}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="loginPassword">{t('auth.passwordLabel')}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="loginPassword"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <Button 
                type="submit" 
                variant="secondary"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? t('auth.loggingIn') : t('auth.login')}
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="text-center text-sm text-muted-foreground">
          {t('auth.footerTerms')}
        </p>
      </div>
      <TwoFactorVerification
        open={show2FADialog}
        onOpenChange={setShow2FADialog}
        onSuccess={handle2FASuccess}
      />
    </div>
  );
}
