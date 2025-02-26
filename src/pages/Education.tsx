
import { AIChat } from "@/components/chat/AIChat";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Play, Book, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EducationPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="max-w-4xl mx-auto space-y-6">
          <h1 className="text-3xl font-bold mb-4">Crypto Education</h1>
          
          <Tabs defaultValue="basics" className="space-y-4">
            <TabsList className="w-full">
              <TabsTrigger value="basics">
                <Book className="mr-2 h-4 w-4" />
                Basics
              </TabsTrigger>
              <TabsTrigger value="trading">
                <Play className="mr-2 h-4 w-4" />
                Trading
              </TabsTrigger>
              <TabsTrigger value="security">
                <Shield className="mr-2 h-4 w-4" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="basics">
              <div className="space-y-6">
                <Card className="p-6">
                  <h2 className="text-2xl font-semibold mb-4">What is Cryptocurrency?</h2>
                  <div className="aspect-video bg-muted rounded-lg mb-4">
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      Introduction to Cryptocurrency Video
                    </div>
                  </div>
                  <p className="text-muted-foreground mb-4">
                    Learn the fundamentals of cryptocurrency, blockchain technology, and how digital assets work. 
                    Understand the basics of decentralized finance and its potential impact on traditional banking.
                  </p>
                  <div className="space-y-4">
                    <h3 className="font-semibold">Key Concepts:</h3>
                    <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                      <li>Blockchain Technology</li>
                      <li>Decentralization</li>
                      <li>Digital Wallets</li>
                      <li>Public & Private Keys</li>
                    </ul>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="trading">
              <div className="space-y-6">
                <Card className="p-6">
                  <h2 className="text-2xl font-semibold mb-4">Trading Fundamentals</h2>
                  <div className="aspect-video bg-muted rounded-lg mb-4">
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      Trading Basics Video
                    </div>
                  </div>
                  <p className="text-muted-foreground mb-4">
                    Master the basics of cryptocurrency trading, including market analysis, order types, and risk management strategies.
                  </p>
                  <div className="space-y-4">
                    <h3 className="font-semibold">Trading Topics:</h3>
                    <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                      <li>Market Orders vs Limit Orders</li>
                      <li>Understanding Trading Pairs</li>
                      <li>Reading Price Charts</li>
                      <li>Risk Management</li>
                    </ul>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="security">
              <div className="space-y-6">
                <Card className="p-6">
                  <h2 className="text-2xl font-semibold mb-4">Security Best Practices</h2>
                  <div className="aspect-video bg-muted rounded-lg mb-4">
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      Security Guidelines Video
                    </div>
                  </div>
                  <p className="text-muted-foreground mb-4">
                    Learn essential security practices to protect your cryptocurrency investments and maintain control of your digital assets.
                  </p>
                  <div className="space-y-4">
                    <h3 className="font-semibold">Security Checklist:</h3>
                    <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                      <li>Two-Factor Authentication (2FA)</li>
                      <li>Hardware Wallets</li>
                      <li>Secure Backup Practices</li>
                      <li>Common Scams to Avoid</li>
                    </ul>
                  </div>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="max-w-4xl mx-auto mt-8">
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Have Questions?</h2>
            <p className="text-muted-foreground mb-4">
              Our AI assistant is here to help you understand any concept or answer your questions about cryptocurrency, trading, and security.
            </p>
          </Card>
        </div>
      </div>

      <AIChat />
    </div>
  );
};

export default EducationPage;
