
import { AIChat } from "@/components/chat/AIChat";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Book, Video, Shield, BookOpen, GraduationCap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EducationPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <GraduationCap className="h-8 w-8" />
            Crypto Education Hub
          </h1>
          <p className="text-muted-foreground mt-2">Your comprehensive guide to understanding cryptocurrency and blockchain technology</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <Tabs defaultValue="basics" className="space-y-4">
            <TabsList className="w-full">
              <TabsTrigger value="basics">
                <Book className="mr-2 h-4 w-4" />
                Basics
              </TabsTrigger>
              <TabsTrigger value="trading">
                <Video className="mr-2 h-4 w-4" />
                Trading
              </TabsTrigger>
              <TabsTrigger value="security">
                <Shield className="mr-2 h-4 w-4" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basics" className="space-y-6">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Introduction to Cryptocurrency</h2>
                <div className="aspect-video bg-muted rounded-lg mb-6">
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    Video: Understanding Blockchain Technology
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-medium mb-2">What is Cryptocurrency?</h3>
                    <p className="text-muted-foreground">
                      Cryptocurrency is a digital or virtual form of currency that uses cryptography for security. Unlike traditional currencies, cryptocurrencies are decentralized systems based on blockchain technology.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Key Concepts</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Blockchain Technology</li>
                        <li>• Decentralization</li>
                        <li>• Digital Wallets</li>
                        <li>• Mining & Consensus</li>
                      </ul>
                    </Card>
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Getting Started</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Setting up a Wallet</li>
                        <li>• Buying Your First Crypto</li>
                        <li>• Security Best Practices</li>
                        <li>• Understanding Market Basics</li>
                      </ul>
                    </Card>
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="trading" className="space-y-6">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Trading Fundamentals</h2>
                <div className="aspect-video bg-muted rounded-lg mb-6">
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    Video: Crypto Trading Basics
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-medium mb-2">Understanding Markets</h3>
                    <p className="text-muted-foreground">
                      Learn the fundamentals of cryptocurrency trading, including market analysis, order types, and risk management strategies.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Trading Concepts</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Market vs Limit Orders</li>
                        <li>• Understanding Charts</li>
                        <li>• Technical Analysis</li>
                        <li>• Risk Management</li>
                      </ul>
                    </Card>
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Advanced Topics</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Margin Trading</li>
                        <li>• Trading Strategies</li>
                        <li>• Portfolio Management</li>
                        <li>• Market Psychology</li>
                      </ul>
                    </Card>
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Security Best Practices</h2>
                <div className="aspect-video bg-muted rounded-lg mb-6">
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    Video: Crypto Security Essentials
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-medium mb-2">Keeping Your Assets Safe</h3>
                    <p className="text-muted-foreground">
                      Learn essential security practices to protect your cryptocurrency investments and maintain control of your digital assets.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Security Essentials</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Two-Factor Authentication</li>
                        <li>• Hardware Wallets</li>
                        <li>• Backup Strategies</li>
                        <li>• Password Management</li>
                      </ul>
                    </Card>
                    <Card className="p-4">
                      <h4 className="font-medium mb-2">Threat Protection</h4>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li>• Common Scams</li>
                        <li>• Phishing Prevention</li>
                        <li>• Safe Trading Practices</li>
                        <li>• Recovery Options</li>
                      </ul>
                    </Card>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>

          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5" />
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
