import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WalletConnectButton } from '@/components/blockchain/WalletConnectButton';
import { useAuth } from '@/contexts/AuthContext';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useOnboarding } from '@/hooks/useOnboarding';
import { toast } from 'sonner';
import { Mail, Lock, User, ArrowLeft } from 'lucide-react';

export default function Auth() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  const { user, signInWithWallet, signOut, profile } = useAuth();
  const { isConnected, account } = useWalletConnection();
  const { needsOnboarding } = useOnboarding();
  const navigate = useNavigate();
  const location = useLocation();

  // Check if coming from onboarding
  const fromOnboarding = location.state?.fromOnboarding;

  // Redirect if already authenticated and onboarding is complete
  useEffect(() => {
    if (user && profile) {
      const stillNeedsOnboarding = needsOnboarding();
      console.log('Auth page check:', { 
        hasUser: !!user, 
        hasProfile: !!profile, 
        stillNeedsOnboarding 
      });
      
      // Only redirect if onboarding is truly complete
      if (!stillNeedsOnboarding) {
        console.log('Redirecting to dashboard - onboarding complete');
        navigate('/', { replace: true });
      }
    }
  }, [user, profile, navigate, needsOnboarding]);

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Por favor, preencha todos os campos');
      return;
    }

    setIsLoading(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Login realizado com sucesso!');
        // Wait a bit for the session to be established before redirecting
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 500);
      }
    } catch (error) {
      toast.error('Erro inesperado durante o login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword || !displayName) {
      toast.error('Por favor, preencha todos os campos');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    if (password.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    setIsLoading(true);
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            display_name: displayName,
          }
        }
      });

      if (error) {
        if (error.message.includes('already registered')) {
          toast.error('Este email já está cadastrado. Tente fazer login.');
        } else {
          toast.error(error.message);
        }
      } else {
        toast.success('Conta criada com sucesso! Você já pode fazer login.');
        // Clear form
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setDisplayName('');
      }
    } catch (error) {
      toast.error('Erro inesperado durante o cadastro');
    } finally {
      setIsLoading(false);
    }
  };

  const handleWalletAuth = async () => {
    if (!isConnected || !account) {
      toast.error('Por favor, conecte sua carteira primeiro');
      return;
    }

    setIsLoading(true);
    try {
      await signInWithWallet();
      toast.success('Autenticação com carteira realizada!');
      // Wait a bit for the session to be established before redirecting
      setTimeout(() => {
        navigate('/', { replace: true });
      }, 500);
    } catch (error) {
      toast.error('Erro ao autenticar com carteira');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          {!fromOnboarding && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/')}
              className="absolute top-4 left-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          )}
          
          <h1 className="text-2xl font-bold">WhAiLe DEX</h1>
          <p className="text-muted-foreground">
            {fromOnboarding 
              ? 'Agora vamos criar sua conta para acessar a plataforma 🚀'
              : 'Entre ou crie sua conta para acessar a plataforma'
            }
          </p>
        </div>

        {/* Wallet Authentication */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center">Conectar com Carteira</CardTitle>
            <CardDescription className="text-center">
              Método recomendado para usar o DEX
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <WalletConnectButton 
              variant="default" 
              className="w-full"
            />
            {isConnected && account && (
              <Button 
                onClick={handleWalletAuth} 
                className="w-full"
                disabled={isLoading}
              >
                Autenticar com Carteira
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Email Authentication */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center">Autenticação por Email</CardTitle>
            <CardDescription className="text-center">
              Para usuários que preferem email e senha
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="signin" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signin">Entrar</TabsTrigger>
                <TabsTrigger value="signup">Cadastrar</TabsTrigger>
              </TabsList>
              
              <TabsContent value="signin" className="space-y-4">
                <form onSubmit={handleEmailSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signin-email"
                        type="email"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signin-password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Entrando...' : 'Entrar'}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup" className="space-y-4">
                <form onSubmit={handleEmailSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Nome de Exibição</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="Seu Nome"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="seu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10"
                        required
                        minLength={6}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-confirm">Confirmar Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-confirm"
                        type="password"
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pl-10"
                        required
                        minLength={6}
                      />
                    </div>
                  </div>
                  
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Criando Conta...' : 'Criar Conta'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="text-center text-sm text-muted-foreground">
          <p>
            Ao continuar, você concorda com nossos{' '}
            <a href="#" className="underline hover:text-primary">
              Termos de Serviço
            </a>{' '}
            e{' '}
            <a href="#" className="underline hover:text-primary">
              Política de Privacidade
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}