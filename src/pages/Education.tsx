
import { AIChat } from "@/components/chat/AIChat";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Book, 
  Video, 
  Shield, 
  BookOpen, 
  GraduationCap, 
  Globe, 
  Landmark, 
  UserCheck, 
  PiggyBank, 
  Lock, 
  LucideIcon, 
  BarChart4, 
  Wallet,
  Coins,
  ArrowDownToLine,
  Network
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { useState } from "react";

interface Topic {
  icon: LucideIcon;
  title: string;
  description: string;
  subtopics: string[];
}

const EducationPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  
  const topics: Record<string, Topic[]> = {
    basics: [
      {
        icon: Book,
        title: "What is Cryptocurrency?",
        description: "Digital or virtual currencies that use cryptography for security, operating on decentralized networks based on blockchain technology.",
        subtopics: ["Blockchain Fundamentals", "Decentralization Explained", "Types of Cryptocurrencies", "History of Bitcoin"]
      },
      {
        icon: Wallet,
        title: "Cryptocurrency Wallets",
        description: "Software programs that store private and public keys and interface with various blockchain networks to enable users to send and receive digital currency.",
        subtopics: ["Hot vs Cold Wallets", "Hardware Wallets", "Software Wallets", "Paper Wallets", "Security Best Practices"]
      },
      {
        icon: Network,
        title: "Blockchain Networks",
        description: "Learn about different blockchain networks like Ethereum, Solana, and Binance Smart Chain, their unique features, and use cases.",
        subtopics: ["Ethereum Network", "Solana Network", "Binance Smart Chain", "Layer 1 vs Layer 2 Solutions", "Cross-Chain Technologies"]
      }
    ],
    trading: [
      {
        icon: BarChart4,
        title: "Trading Fundamentals",
        description: "Understanding cryptocurrency markets, technical analysis, order types, and developing trading strategies.",
        subtopics: ["Market vs Limit Orders", "Reading Charts", "Technical Indicators", "Risk Management", "Trading Psychology"]
      },
      {
        icon: ArrowDownToLine,
        title: "How to Deposit Properly",
        description: "Learn the correct procedures for depositing fiat currency and cryptocurrency to exchanges and wallets safely.",
        subtopics: ["Fiat On-Ramps", "Cryptocurrency Transfers", "Network Fees", "Confirmation Times", "Common Deposit Mistakes"]
      },
      {
        icon: Globe,
        title: "Exchange Selection",
        description: "Criteria for choosing crypto exchanges, understanding differences between centralized and decentralized exchanges.",
        subtopics: ["Centralized vs DEX", "KYC Requirements", "Trading Fees", "Security Features", "Liquidity Considerations"]
      }
    ],
    security: [
      {
        icon: Shield,
        title: "Security Best Practices",
        description: "Protecting your cryptocurrency holdings through proper security measures and awareness of common threats.",
        subtopics: ["Two-Factor Authentication", "Secure Storage Solutions", "Phishing Prevention", "Malware Protection", "Recovery Planning"]
      },
      {
        icon: Lock,
        title: "Secure Transaction Methods",
        description: "Understanding wallet security, transaction verification, and protecting yourself when trading.",
        subtopics: ["Address Verification", "Transaction Confirmation", "Multi-Signature Wallets", "Whitelisting Addresses", "Hardware Security Keys"]
      },
      {
        icon: UserCheck,
        title: "Identity Protection",
        description: "Safeguarding your personal information and identity while interacting with cryptocurrency platforms.",
        subtopics: ["Privacy Coins", "VPN Usage", "Metadata Protection", "Social Engineering Defense", "Digital Footprint Minimization"]
      }
    ],
    defi: [
      {
        icon: PiggyBank,
        title: "Staking & Farming",
        description: "Learn how to earn passive income by staking your crypto assets or providing liquidity to decentralized exchanges.",
        subtopics: ["Proof of Stake", "Liquidity Mining", "Yield Farming", "Staking Pools", "Validator Nodes"]
      },
      {
        icon: Landmark,
        title: "Lending & Borrowing",
        description: "Understanding decentralized lending platforms, interest rates, collateral requirements, and loan management.",
        subtopics: ["Overcollateralization", "Variable vs Fixed Rates", "Liquidation Risks", "Lending Platforms", "Flash Loans"]
      },
      {
        icon: Shield,
        title: "Insurance in DeFi",
        description: "Protecting your DeFi investments with crypto insurance protocols and risk management strategies.",
        subtopics: ["Smart Contract Insurance", "Protocol Coverage", "P2P Insurance", "Premium Calculations", "Claims Processing"]
      }
    ],
    networks: [
      {
        icon: Globe,
        title: "Ethereum Network",
        description: "The foundation of decentralized applications, smart contracts, and the second-largest cryptocurrency by market cap.",
        subtopics: ["ERC-20 Tokens", "Gas Fees", "Ethereum 2.0", "Smart Contracts", "dApp Development"]
      },
      {
        icon: Globe,
        title: "Solana Network",
        description: "High-performance blockchain supporting builders around the world creating crypto apps that scale.",
        subtopics: ["Proof of History", "Solana Programs", "SPL Tokens", "Solana Ecosystem", "Network Performance"]
      },
      {
        icon: Globe,
        title: "Binance Smart Chain",
        description: "A blockchain network built for running smart contract-based applications with lower transaction fees.",
        subtopics: ["BEP-20 Tokens", "Validator System", "Binance Ecosystem", "Cross-Chain Compatibility", "Development Tools"]
      }
    ]
  };

  const allTopics = Object.values(topics).flat();
  const filteredTopics = searchQuery
    ? allTopics.filter(topic =>
        topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.subtopics.some(subtopic => 
          subtopic.toLowerCase().includes(searchQuery.toLowerCase())
        )
      )
    : [];

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <GraduationCap className="h-6 w-6 md:h-8 md:w-8 flex-shrink-0" />
            <span>Crypto Education Hub</span>
          </h1>
          <p className="text-muted-foreground mt-2 text-sm md:text-base">Your comprehensive guide to understanding cryptocurrency and blockchain technology</p>
          
          <div className="mt-4 mb-2 relative">
            <Input
              placeholder="Search for topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
            {searchQuery && (
              <div className="absolute z-10 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
                {filteredTopics.length > 0 ? (
                  filteredTopics.map((topic, i) => (
                    <div key={i} className="p-3 hover:bg-muted cursor-pointer border-b">
                      <div className="flex items-start gap-2">
                        <topic.icon className="h-5 w-5 text-primary mt-1 flex-shrink-0" />
                        <div>
                          <h3 className="font-medium">{topic.title}</h3>
                          <p className="text-sm text-muted-foreground">{topic.description}</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-3 text-center text-muted-foreground">No topics found</div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <Tabs defaultValue="basics" className="space-y-4">
            <div className="overflow-x-auto pb-2 no-scrollbar">
              <TabsList className="flex space-x-2 w-auto min-w-max">
                <TabsTrigger value="basics" className="flex items-center gap-1">
                  <Book className="h-4 w-4 flex-shrink-0" />
                  <span>Basics</span>
                </TabsTrigger>
                <TabsTrigger value="trading" className="flex items-center gap-1">
                  <BarChart4 className="h-4 w-4 flex-shrink-0" />
                  <span>Trading</span>
                </TabsTrigger>
                <TabsTrigger value="security" className="flex items-center gap-1">
                  <Shield className="h-4 w-4 flex-shrink-0" />
                  <span>Security</span>
                </TabsTrigger>
                <TabsTrigger value="defi" className="flex items-center gap-1">
                  <Coins className="h-4 w-4 flex-shrink-0" />
                  <span>DeFi</span>
                </TabsTrigger>
                <TabsTrigger value="networks" className="flex items-center gap-1">
                  <Network className="h-4 w-4 flex-shrink-0" />
                  <span>Networks</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {Object.entries(topics).map(([category, topicList]) => (
              <TabsContent key={category} value={category} className="space-y-6">
                {topicList.map((topic, i) => (
                  <Card key={i} className="p-4 md:p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <topic.icon className="h-5 w-5 md:h-6 md:w-6 text-primary flex-shrink-0" />
                      <h2 className="text-xl md:text-2xl font-semibold">{topic.title}</h2>
                    </div>
                    
                    <div className="aspect-video bg-muted rounded-lg mb-6">
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        Video: {topic.title}
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm md:text-base text-muted-foreground">
                          {topic.description}
                        </p>
                      </div>
                      
                      <div className="grid gap-4 md:grid-cols-2">
                        <Card className="p-4">
                          <h4 className="font-medium mb-2 text-sm md:text-base">Key Topics</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            {topic.subtopics.slice(0, Math.ceil(topic.subtopics.length / 2)).map((subtopic, j) => (
                              <li key={j} className="flex items-start gap-1">
                                <span className="flex-shrink-0">•</span>
                                <span>{subtopic}</span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                        <Card className="p-4">
                          <h4 className="font-medium mb-2 text-sm md:text-base">Related Concepts</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            {topic.subtopics.slice(Math.ceil(topic.subtopics.length / 2)).map((subtopic, j) => (
                              <li key={j} className="flex items-start gap-1">
                                <span className="flex-shrink-0">•</span>
                                <span>{subtopic}</span>
                              </li>
                            ))}
                          </ul>
                        </Card>
                      </div>
                    </div>
                  </Card>
                ))}
              </TabsContent>
            ))}
          </Tabs>

          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 flex-shrink-0" />
              <h2 className="text-xl font-semibold">Have Questions?</h2>
            </div>
            <p className="text-muted-foreground mb-4">
              Our AI assistant is here to help you understand any concept or answer your questions about cryptocurrency, trading, and security.
            </p>
          </Card>
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default EducationPage;
