import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { WhaleMascot, type WhaleMood } from '@/components/mascot/WhaleMascot';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TwoFactorVerification } from '@/components/auth/TwoFactorVerification';
import { toast } from 'sonner';
import { Wallet, Mail, Lock, User, Shield, AlertCircle, ArrowLeft } from 'lucide-react';

export default function Auth() {
  // Sign Up fields
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpUsername, setSignUpUsername] = useState('');
  const [signUpDisplayName, setSignUpDisplayName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // 2FA state
  const [needs2FA, setNeeds2FA] = useState(false);
  const [show2FADialog, setShow2FADialog] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, message: '' });
  const [whaleMood, setWhaleMood] = useState<WhaleMood>('idle');
  
  const { user } = useAuth();
  const { address, isConnected } = useUnifiedWallet();
  const navigate = useNavigate();
  const location = useLocation();

  // Password strength validation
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
      
      const messages = ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte', 'Muito forte'];
      setPasswordStrength({ score, message: messages[score] || 'Muito fraca' });
    }
  }, [signUpPassword]);

  useEffect(() => {
    if (user) {
      const from = (location.state as any)?.from?.pathname || '/';
      navigate(from, { replace: true });
    }
  }, [user, navigate, location]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!termsAccepted || !privacyAccepted) {
      toast.error('Você deve aceitar os Termos de Uso e Política de Privacidade');
      return;
    }
    
    if (passwordStrength.score < 3) {
      toast.error('A senha precisa ser mais forte. Use letras maiúsculas, minúsculas, números e símbolos.');
      return;
    }
    
    if (!signUpUsername || signUpUsername.length < 3) {
      toast.error('Nome de usuário deve ter pelo menos 3 caracteres');
      return;
    }
    
    setIsLoading(true);
    try {
      // Check if username is already taken
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', signUpUsername)
        .maybeSingle();
      
      if (existingUser) {
        toast.error('Nome de usuário já está em uso');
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

      // Create profile with security fields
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

        // Send verification email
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
          // Don't throw - user can still resend later
        }
      }

      toast.success('Conta criada! Verifique seu email para confirmar.');
      
      // Clear form
      setSignUpEmail('');
      setSignUpPassword('');
      setSignUpUsername('');
      setSignUpDisplayName('');
      setTermsAccepted(false);
      setPrivacyAccepted(false);
    } catch (error: any) {
      console.error('Sign up error:', error);
      toast.error(error.message || 'Erro ao criar conta');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsLoading(true);
    try {
      console.log('🔐 [AUTH] Attempting login for:', loginEmail);

      // Proteção contra força bruta (5 falhas / 15 min por e-mail)
      try {
        const { data: gate } = await supabase.functions.invoke('login-guard', {
          body: { action: 'check', email: loginEmail },
        });
        if (gate && gate.allowed === false) {
          toast.error('Muitas tentativas de login. Aguarde 15 minutos e tente novamente.');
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

        // Tratamento específico de erros
        setWhaleMood('confused');
        if (error.message.includes('Invalid login credentials')) {
          toast.error('Email ou senha incorretos. Verifique suas credenciais e tente novamente.');
          return;
        }
        
        if (error.message.includes('Email not confirmed')) {
          toast.error('Por favor, confirme seu email antes de fazer login. Verifique sua caixa de entrada.');
          return;
        }
        
        if (error.message.includes('Invalid email')) {
          toast.error('Formato de email inválido.');
          return;
        }
        
        if (error.status === 429) {
          toast.error('Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente.');
          return;
        }
        
        // Erro genérico
        toast.error(error.message || 'Erro ao fazer login. Tente novamente.');
        return;
      }
      
      console.log('🔐 [AUTH] Login successful for user:', data.user?.id);
      void supabase.functions.invoke('login-guard', {
        body: { action: 'record', email: loginEmail, success: true },
      });

      
      // Check if user has 2FA enabled
      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('two_factor_enabled')
          .eq('user_id', data.user.id)
          .single();
        
        if (profile?.two_factor_enabled) {
          setNeeds2FA(true);
          setShow2FADialog(true);
          toast.info('Digite o código 2FA para completar o login');
          return;
        }
      }
      
      setWhaleMood('happy');
    toast.success('Login realizado com sucesso!');
    } catch (error: any) {
      console.error('🔐 [AUTH] Unexpected login error:', error);
      toast.error('Erro inesperado ao fazer login. Verifique sua conexão e tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASuccess = () => {
    setShow2FADialog(false);
    setNeeds2FA(false);
    toast.success('Login realizado com sucesso!');
    // User state will be updated automatically by AuthContext
  };

  const handleWalletAuth = async () => {
    toast.info('Crie ou faça login para usar sua carteira local.');
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength.score <= 1) return 'bg-destructive';
    if (passwordStrength.score === 2) return 'bg-yellow-500';
    if (passwordStrength.score === 3) return 'bg-blue-500';
    return 'bg-green-500';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Back Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>

        {/* Sign Up Card - Main Focus */}
        <Card className="border-2 border-primary/20 shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="flex items-center justify-center mb-2">
              <WhaleMascot mood={whaleMood} className="h-12 mr-2" />
              <CardTitle className="text-3xl font-bold">Whaile</CardTitle>
            </div>
            <CardDescription className="text-base">
              AI-powered DeFi platform
            </CardDescription>

          </CardHeader>
          <CardContent
            className="space-y-6"
            onFocusCapture={(e) => {
              const t = e.target as HTMLInputElement;
              if (t?.tagName === 'INPUT') setWhaleMood(t.type === 'password' ? 'shy' : 'looking');
            }}
            onBlurCapture={() => setWhaleMood('idle')}
          >
            {/* Wallet Connect */}
            <Button 
              onClick={handleWalletAuth} 
              variant="outline" 
              size="lg"
              className="w-full"
              disabled={isConnected || isLoading}
            >
              <Wallet className="mr-2 h-5 w-5" />
              {isConnected ? 'Carteira Conectada' : 'Conectar Carteira'}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Ou cadastre-se com email
                </span>
              </div>
            </div>

            {/* Sign Up Form */}
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Nome de Usuário *</Label>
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
                  <Label htmlFor="displayName">Nome de Exibição *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="displayName"
                      type="text"
                      placeholder="Seu Nome"
                      value={signUpDisplayName}
                      onChange={(e) => setSignUpDisplayName(e.target.value)}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signUpEmail">Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signUpEmail"
                    type="email"
                    placeholder="seu@email.com"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="signUpPassword">Senha *</Label>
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
                      Use letras maiúsculas, minúsculas, números e símbolos
                    </p>
                  </div>
                )}
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  <strong>Segurança:</strong> Suas chaves privadas são sempre suas. A Whaile nunca terá acesso aos seus fundos.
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
                    Aceito os{' '}
                    <a href="/terms" className="text-primary hover:underline" target="_blank">
                      Termos de Uso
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
                    Aceito a{' '}
                    <a href="/privacy" className="text-primary hover:underline" target="_blank">
                      Política de Privacidade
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
                {isLoading ? 'Criando conta...' : 'Criar Conta'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Login Card - Secondary */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl">Já tem uma conta?</CardTitle>
            <CardDescription>
              Faça login para acessar sua carteira
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="loginEmail">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="loginEmail"
                    type="email"
                    placeholder="seu@email.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginPassword">Senha</Label>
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
                {isLoading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Ao continuar, você concorda com nossos termos e políticas de segurança.
        </p>
      </div>

      {/* 2FA Verification Dialog */}
      <TwoFactorVerification
        open={show2FADialog}
        onOpenChange={setShow2FADialog}
        onSuccess={handle2FASuccess}
      />
    </div>
  );
}
