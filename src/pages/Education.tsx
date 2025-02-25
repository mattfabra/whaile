
import { AIChat } from "@/components/chat/AIChat";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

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
          
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Introduction to Cryptocurrency</h2>
            <div className="aspect-video bg-muted rounded-lg mb-4">
              {/* Video placeholder */}
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                Video: What is Cryptocurrency?
              </div>
            </div>
            <p className="text-muted-foreground">
              Learn the basics of cryptocurrency, blockchain technology, and how digital assets work.
            </p>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-3">Understanding DEX</h3>
              <p className="text-muted-foreground mb-4">
                Discover how decentralized exchanges work and why they're important.
              </p>
              <Button className="w-full">Learn More</Button>
            </Card>

            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-3">Trading Basics</h3>
              <p className="text-muted-foreground mb-4">
                Get started with cryptocurrency trading fundamentals.
              </p>
              <Button className="w-full">Start Learning</Button>
            </Card>
          </div>

          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Featured Topics</h2>
            <div className="space-y-4">
              {[
                "What is Bitcoin?",
                "Understanding Blockchain",
                "How to Trade Safely",
                "Wallet Security",
                "DeFi Explained",
              ].map((topic, i) => (
                <Card key={i} className="p-4 hover:bg-accent cursor-pointer">
                  <h3 className="font-medium">{topic}</h3>
                </Card>
              ))}
            </div>
          </Card>
        </div>
      </div>
      
      <AIChat />
    </div>
  );
};

export default EducationPage;
