import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  Book, 
  Code, 
  Lightbulb, 
  Rocket, 
  Search, 
  Shield,
  Wallet,
  TrendingUp,
  Users,
  FileText,
  Terminal,
  Zap,
  Globe,
  Lock,
  CheckCircle
} from 'lucide-react';

interface DocSection {
  id: string;
  title: string;
  icon: any;
  description: string;
  content: React.ReactNode;
}

const Documentation = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('getting-started');

  const sections: DocSection[] = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      icon: Rocket,
      description: 'Quick start guide for new users',
      content: (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Welcome to WhAiLe DeFi Platform</h2>
            <p className="text-muted-foreground mb-4">
              WhAiLe is a comprehensive DeFi platform that provides staking, lending, swapping, 
              liquidity provision, and advanced portfolio management tools.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                1. Connect Your Wallet
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Start by connecting your Solana wallet (Phantom, Solflare, etc.) or create a WhAiLe Wallet
              </p>
              <div className="bg-muted p-4 rounded-lg">
                <code className="text-sm">
                  Click "Connect Wallet" → Select Provider → Approve Connection
                </code>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                2. Complete KYC (Optional)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                For higher transaction limits and additional features, complete KYC verification
              </p>
              <div className="bg-muted p-4 rounded-lg">
                <code className="text-sm">
                  Navigate to Settings → Security → KYC Verification
                </code>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                3. Start Using DeFi Features
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <Badge>Staking</Badge>
                  <span>Earn passive income by staking your crypto</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge>Lending</Badge>
                  <span>Lend assets and earn interest</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge>DEX</Badge>
                  <span>Swap tokens and provide liquidity</span>
                </li>
                <li className="flex items-center gap-2">
                  <Badge>Farming</Badge>
                  <span>Maximize yields through liquidity mining</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'features',
      title: 'Features Guide',
      icon: Lightbulb,
      description: 'Comprehensive guide to all platform features',
      content: (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold mb-4">Platform Features</h2>

          <Card>
            <CardHeader>
              <CardTitle>Staking</CardTitle>
              <CardDescription>Lock your assets to earn rewards</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">How to Stake:</h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                  <li>Navigate to Staking page</li>
                  <li>Select the asset you want to stake</li>
                  <li>Choose staking period (flexible or locked)</li>
                  <li>Enter amount and confirm transaction</li>
                  <li>Receive staking rewards automatically</li>
                </ol>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <p className="text-sm font-semibold mb-2">APY Rates:</p>
                <ul className="text-sm space-y-1">
                  <li>• Flexible: 5-8% APY</li>
                  <li>• 30 days: 8-12% APY</li>
                  <li>• 90 days: 12-18% APY</li>
                  <li>• 365 days: 18-25% APY</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lending & Borrowing</CardTitle>
              <CardDescription>Lend assets or borrow with collateral</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Lending:</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Lend your crypto assets to earn interest. Your funds are used by borrowers 
                  and you receive competitive APY rates.
                </p>
                <div className="bg-muted p-3 rounded-lg text-sm">
                  <code>Interest Rate = Base Rate + Utilization Rate × Slope</code>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Borrowing:</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Borrow assets by providing collateral. Maintain healthy collateral ratio 
                  to avoid liquidation.
                </p>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-sm font-semibold mb-1">Key Metrics:</p>
                  <ul className="text-sm space-y-1">
                    <li>• LTV Ratio: Up to 75%</li>
                    <li>• Liquidation Threshold: 80%</li>
                    <li>• Liquidation Penalty: 5-10%</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>DEX (Decentralized Exchange)</CardTitle>
              <CardDescription>Swap tokens and provide liquidity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Token Swapping:</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Swap between any supported tokens with low slippage and competitive fees.
                </p>
                <div className="bg-muted p-3 rounded-lg text-sm">
                  <p className="mb-1">Fee Structure:</p>
                  <ul className="space-y-1">
                    <li>• Trading Fee: 0.3%</li>
                    <li>• LP Share: 0.25%</li>
                    <li>• Protocol Fee: 0.05%</li>
                  </ul>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Liquidity Provision:</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Add liquidity to pools and earn trading fees plus additional rewards.
                </p>
                <div className="bg-muted p-3 rounded-lg text-sm">
                  <code>LP Rewards = Trading Fees + Mining Rewards + Boosts</code>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Governance</CardTitle>
              <CardDescription>Participate in platform decisions</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Token holders can create proposals and vote on platform upgrades, 
                fee changes, and new feature implementations.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <Badge>1</Badge>
                  <div>
                    <p className="font-semibold">Proposal Creation</p>
                    <p className="text-muted-foreground">Requires minimum token balance</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Badge>2</Badge>
                  <div>
                    <p className="font-semibold">Voting Period</p>
                    <p className="text-muted-foreground">7 days for community voting</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Badge>3</Badge>
                  <div>
                    <p className="font-semibold">Execution</p>
                    <p className="text-muted-foreground">Automatic execution if passed</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'api',
      title: 'API Reference',
      icon: Code,
      description: 'Developer API documentation',
      content: (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">API Reference</h2>
            <p className="text-muted-foreground mb-4">
              Complete API documentation for developers integrating with WhAiLe platform.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Wallet Connection</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`import { useWallet } from '@/contexts/WalletContext';

function Component() {
  const { connectWallet, currentAddress } = useWallet();
  
  const handleConnect = async () => {
    try {
      await connectWallet();
      console.log('Connected:', currentAddress);
    } catch (error) {
      console.error('Connection failed:', error);
    }
  };
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Staking API</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Create Staking Position</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`import { supabase } from '@/integrations/supabase/client';

async function createStakingPosition(
  userId: string,
  asset: string,
  amount: number,
  duration: number
) {
  const { data, error } = await supabase
    .from('positions')
    .insert({
      user_id: userId,
      position_type: 'staking',
      asset_symbol: asset,
      amount: amount,
      initial_value: amount,
      apy: calculateAPY(duration)
    })
    .select()
    .single();
    
  return { data, error };
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>DEX API</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Execute Swap</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`import { executeSwap } from '@/services/crypto/dex/swapService';

async function swap(
  fromToken: string,
  toToken: string,
  amount: number,
  slippage: number = 0.5
) {
  try {
    const result = await executeSwap({
      fromToken,
      toToken,
      amount,
      slippage,
      userAddress: currentAddress
    });
    
    return result;
  } catch (error) {
    console.error('Swap failed:', error);
    throw error;
  }
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Analytics API</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Get Portfolio Analytics</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`import { AdvancedAnalyticsService } from '@/services/analytics/advancedAnalytics';

const analytics = new AdvancedAnalyticsService();

async function getAnalytics(userId: string) {
  const metrics = await analytics.calculateAdvancedMetrics(userId);
  const risk = await analytics.calculateRiskMetrics(userId);
  const benchmark = await analytics.compareToBenchmarks(userId);
  
  return { metrics, risk, benchmark };
}`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'security',
      title: 'Security',
      icon: Shield,
      description: 'Security best practices and guidelines',
      content: (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Security Guidelines</h2>
            <p className="text-muted-foreground mb-4">
              Best practices for keeping your account and assets secure.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Account Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Enable 2FA</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Two-factor authentication adds an extra layer of security to your account.
                </p>
                <div className="bg-muted p-3 rounded-lg text-sm">
                  Settings → Security → Two-Factor Authentication → Enable
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Use Strong Passwords</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Minimum 12 characters</li>
                  <li>• Mix of uppercase, lowercase, numbers, symbols</li>
                  <li>• Avoid common words or personal information</li>
                  <li>• Use a password manager</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5" />
                Wallet Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Hardware Wallets</h4>
                <p className="text-sm text-muted-foreground">
                  For large amounts, consider using hardware wallets like Ledger or Trezor.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Backup Your Keys</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Store your recovery phrase securely:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>✅ Write on paper, store in safe</li>
                  <li>✅ Use metal backup plates</li>
                  <li>❌ Never store digitally</li>
                  <li>❌ Never share with anyone</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Transaction Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Verify Addresses</h4>
                <p className="text-sm text-muted-foreground">
                  Always double-check recipient addresses before sending transactions.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Test Transactions</h4>
                <p className="text-sm text-muted-foreground">
                  For large amounts, send a small test transaction first.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Review Permissions</h4>
                <p className="text-sm text-muted-foreground">
                  Regularly review and revoke unnecessary token approvals.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Security Audit</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Use our automated security scanner to check for vulnerabilities:
              </p>
              <div className="bg-muted p-3 rounded-lg text-sm">
                Navigate to: /security-audit
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'faq',
      title: 'FAQ',
      icon: FileText,
      description: 'Frequently asked questions',
      content: (
        <div className="space-y-6">
          <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>

          <Card>
            <CardHeader>
              <CardTitle>General Questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">What is WhAiLe?</h4>
                <p className="text-sm text-muted-foreground">
                  WhAiLe is a comprehensive DeFi platform offering staking, lending, 
                  swapping, and advanced portfolio management tools.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Which blockchains are supported?</h4>
                <p className="text-sm text-muted-foreground">
                  Currently supporting Ethereum, BSC, Polygon, and Arbitrum. More chains 
                  coming soon.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">What are the fees?</h4>
                <p className="text-sm text-muted-foreground mb-2">
                  Fee structure:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Trading: 0.3%</li>
                  <li>• Staking: No fees</li>
                  <li>• Lending: 0.1% origination</li>
                  <li>• Gas fees: Network dependent</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Staking Questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">How do I unstake my assets?</h4>
                <p className="text-sm text-muted-foreground">
                  Navigate to your staking positions, select the position, and click 
                  "Unstake". Locked positions can only be unstaked after the lock period.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">When do I receive rewards?</h4>
                <p className="text-sm text-muted-foreground">
                  Rewards are calculated continuously and distributed automatically 
                  every 24 hours.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical Questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">My transaction is pending</h4>
                <p className="text-sm text-muted-foreground">
                  Check the transaction status on the blockchain explorer. If stuck, 
                  you may need to speed up or cancel the transaction from your wallet.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Can I cancel a transaction?</h4>
                <p className="text-sm text-muted-foreground">
                  Once submitted to the blockchain, transactions cannot be cancelled 
                  from our platform. You can attempt to cancel from your wallet before 
                  confirmation.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'developer',
      title: 'Developer Guide',
      icon: Terminal,
      description: 'Technical documentation for developers',
      content: (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Developer Guide</h2>
            <p className="text-muted-foreground mb-4">
              Technical documentation for developers building on or integrating with WhAiLe.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Architecture Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Frontend</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• React 18 + TypeScript</li>
                  <li>• Vite for build tooling</li>
                  <li>• Tailwind CSS for styling</li>
                  <li>• Shadcn/ui components</li>
                  <li>• React Query for data fetching</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Backend</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Supabase for database</li>
                  <li>• Edge Functions for serverless logic</li>
                  <li>• PostgreSQL with RLS</li>
                  <li>• Real-time subscriptions</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Web3</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Ethers.js for blockchain interaction</li>
                  <li>• WalletConnect for multi-wallet support</li>
                  <li>• Smart contracts on EVM chains</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Setup Development Environment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted p-4 rounded-lg">
                <pre className="text-sm overflow-x-auto">
{`# Clone repository
git clone https://github.com/yourusername/whaile-defi.git

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env

# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build`}
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Project Structure</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted p-4 rounded-lg">
                <pre className="text-sm overflow-x-auto">
{`src/
├── components/        # React components
│   ├── auth/         # Authentication components
│   ├── dex/          # DEX components
│   ├── staking/      # Staking components
│   └── ui/           # UI components (shadcn)
├── contexts/         # React contexts
├── hooks/            # Custom hooks
├── pages/            # Page components
├── services/         # Business logic
│   ├── crypto/       # Crypto services
│   ├── analytics/    # Analytics services
│   └── security/     # Security services
├── lib/              # Utilities
└── integrations/     # Third-party integrations`}
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Testing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Unit Tests</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`npm test                    # Run all tests
npm test -- --watch         # Watch mode
npm run test:coverage       # Coverage report`}
                  </pre>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-2">E2E Tests</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm overflow-x-auto">
{`npm run test:e2e           # Run E2E tests
npm run test:e2e:ui        # Run with UI`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contributing</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 text-sm">
                <li>1. Fork the repository</li>
                <li>2. Create a feature branch</li>
                <li>3. Make your changes</li>
                <li>4. Write/update tests</li>
                <li>5. Submit a pull request</li>
              </ol>
              <div className="mt-4 p-3 bg-muted rounded-lg text-sm">
                <p className="font-semibold mb-1">Code Style:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• Use TypeScript for type safety</li>
                  <li>• Follow ESLint configuration</li>
                  <li>• Write descriptive commit messages</li>
                  <li>• Add tests for new features</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
  ];

  const filteredSections = sections.filter(section =>
    section.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    section.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Book className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold">Documentation</h1>
          </div>
          <p className="text-lg text-muted-foreground mb-6">
            Complete guide to using and developing with WhAiLe DeFi Platform
          </p>

          {/* Search */}
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search documentation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Quick Links */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
          {filteredSections.map((section) => {
            const Icon = section.icon;
            return (
              <Card
                key={section.id}
                className="cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={() => setActiveTab(section.id)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="h-5 w-5" />
                    {section.title}
                  </CardTitle>
                  <CardDescription>{section.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
            {sections.map((section) => (
              <TabsTrigger key={section.id} value={section.id}>
                {section.title}
              </TabsTrigger>
            ))}
          </TabsList>

          {sections.map((section) => (
            <TabsContent key={section.id} value={section.id}>
              <Card>
                <CardContent className="pt-6">
                  <ScrollArea className="h-[600px] pr-4">
                    {section.content}
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Footer Links */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Users className="h-5 w-5" />
                Community
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Join our community for support and discussions
              </p>
              <a href="/community" className="text-sm text-primary hover:underline">
                Visit Community →
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Globe className="h-5 w-5" />
                API Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Check real-time API and service status
              </p>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm">All Systems Operational</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Zap className="h-5 w-5" />
                Quick Links
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <a href="/security-audit" className="text-sm text-primary hover:underline block">
                Security Audit →
              </a>
              <a href="/compliance" className="text-sm text-primary hover:underline block">
                Compliance →
              </a>
              <a href="/analytics" className="text-sm text-primary hover:underline block">
                Analytics →
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Documentation;
