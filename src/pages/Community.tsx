
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, ArrowUpRight, MessageSquare, ThumbsUp, Users, 
  TrendingUp, Bookmark, MessagesSquare, Globe, Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { AIChat } from "@/components/chat/AIChat";
import { Separator } from "@/components/ui/separator";

// Community Discussion data
const discussionTopics = [
  {
    id: 1,
    title: "What's your take on Ethereum's latest update?",
    author: "cryptoenthusiast",
    avatar: "🧑‍💻",
    time: "2 hours ago",
    replies: 24,
    likes: 67,
    tags: ["Ethereum", "Tech", "Updates"],
    trending: true,
    content: "The latest Ethereum update brings significant improvements to transaction throughput and gas fees. I've noticed my transactions are much faster now. Has anyone else experienced this?"
  },
  {
    id: 2,
    title: "Tax implications of yield farming - advice needed",
    author: "defifarmer",
    avatar: "👨‍🌾",
    time: "5 hours ago",
    replies: 18,
    likes: 42,
    tags: ["DeFi", "Taxes", "Yield Farming"],
    trending: false,
    content: "I've been yield farming for a few months now and tax season is approaching. How are you all handling the reporting of these earnings? Any recommended tools?"
  },
  {
    id: 3,
    title: "Best security practices for self-custody",
    author: "securityfirst",
    avatar: "🔒",
    time: "1 day ago",
    replies: 36,
    likes: 89,
    tags: ["Security", "Self-Custody", "Hardware Wallets"],
    trending: true,
    content: "After the recent exchange hacks, I've decided to move completely to self-custody. What hardware wallets and security practices do you all recommend?"
  },
  {
    id: 4,
    title: "Bitcoin's role in an inflationary environment",
    author: "macroinvestor",
    avatar: "📊",
    time: "2 days ago",
    replies: 42,
    likes: 105,
    tags: ["Bitcoin", "Economics", "Inflation"],
    trending: true,
    content: "With inflation continuing to rise globally, how has Bitcoin performed as a hedge in your portfolio? Has it met your expectations as 'digital gold'?"
  },
  {
    id: 5,
    title: "Thoughts on new layer-2 scaling solutions",
    author: "scalingup",
    avatar: "⚡",
    time: "3 days ago",
    replies: 16,
    likes: 38,
    tags: ["Layer-2", "Scaling", "Technology"],
    trending: false,
    content: "There are so many L2 solutions now - Arbitrum, Optimism, zkSync, etc. Which ones are you actually using and why? I'd love to hear about real experiences."
  }
];

const DiscussionPost = ({ post, expanded = false }) => {
  const [isExpanded, setIsExpanded] = useState(expanded);
  
  return (
    <Card className="mb-4 hover:border-primary/50 transition-all">
      <div className="p-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
              {post.avatar}
            </div>
            <div>
              <span className="font-medium">{post.author}</span>
              <span className="text-xs text-muted-foreground block">{post.time}</span>
            </div>
          </div>
          {post.trending && (
            <div className="flex items-center text-xs text-primary font-medium">
              <TrendingUp className="h-3.5 w-3.5 mr-1" />
              Trending
            </div>
          )}
        </div>
        
        <h3 className="font-semibold mb-2 hover:text-primary cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
          {post.title}
        </h3>
        
        {isExpanded && (
          <p className="text-sm text-muted-foreground mb-3">{post.content}</p>
        )}
        
        <div className="flex flex-wrap gap-2 mb-3">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs px-2 py-0.5 bg-muted rounded-full">
              #{tag}
            </span>
          ))}
        </div>
        
        <div className="flex justify-between items-center">
          <div className="flex gap-4">
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              <MessageSquare className="h-3.5 w-3.5 mr-1" />
              {post.replies} Replies
            </Button>
            <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
              <ThumbsUp className="h-3.5 w-3.5 mr-1" />
              {post.likes} Likes
            </Button>
          </div>
          <Button variant="outline" size="sm" className="text-xs h-7 px-2" onClick={() => setIsExpanded(!isExpanded)}>
            {isExpanded ? "Show Less" : "Read More"}
          </Button>
        </div>
      </div>
    </Card>
  );
};

const Community = () => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 py-3">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/')}
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1 text-center">
              <h1 className="font-semibold">Community</h1>
            </div>
            <div className="w-8"></div>
          </div>
        </div>
      </header>
      
      <main className="px-4 py-3">
        <div className="max-w-md mx-auto">
          <div className="mb-6">
            <h2 className="text-xl font-bold mb-4">Community Discussions</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Join conversations with fellow crypto enthusiasts, share insights, ask questions, and learn from the community.
            </p>
            
            <Tabs defaultValue="trending">
              <div className="flex justify-between items-center mb-4">
                <TabsList>
                  <TabsTrigger value="trending" className="text-xs">
                    <TrendingUp className="w-3.5 h-3.5 mr-1" />
                    Trending
                  </TabsTrigger>
                  <TabsTrigger value="recent" className="text-xs">
                    <Clock className="w-3.5 h-3.5 mr-1" />
                    Recent
                  </TabsTrigger>
                  <TabsTrigger value="following" className="text-xs">
                    <Bookmark className="w-3.5 h-3.5 mr-1" />
                    Following
                  </TabsTrigger>
                </TabsList>
                <Button variant="outline" size="sm" className="text-xs gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  New Post
                </Button>
              </div>
              
              <TabsContent value="trending">
                {discussionTopics.filter(topic => topic.trending).map(topic => (
                  <DiscussionPost key={topic.id} post={topic} expanded={topic.id === 1} />
                ))}
              </TabsContent>
              
              <TabsContent value="recent">
                {discussionTopics.sort((a, b) => a.time.localeCompare(b.time)).map(topic => (
                  <DiscussionPost key={topic.id} post={topic} />
                ))}
              </TabsContent>
              
              <TabsContent value="following">
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Users className="w-10 h-10 text-muted-foreground mb-3" />
                  <h3 className="font-medium mb-1">No followed topics yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">Follow topics you're interested in to see them here</p>
                  <Button variant="outline" size="sm">Browse Topics</Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
          
          <Separator className="my-6" />
          
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Active Communities</h2>
              <Button variant="ghost" size="sm" className="text-xs">View All</Button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {[
                { name: "Crypto Basics", members: "4.2K members", icon: "📚" },
                { name: "DeFi Explorers", members: "2.8K members", icon: "🔍" },
                { name: "NFT Collectors", members: "1.9K members", icon: "🖼️" },
                { name: "Trading Strategies", members: "3.6K members", icon: "📈" }
              ].map((community, index) => (
                <Card key={index} className="p-3 cursor-pointer hover:border-primary/50 transition-all">
                  <div className="text-2xl mb-2">{community.icon}</div>
                  <h3 className="font-medium text-sm mb-1">{community.name}</h3>
                  <p className="text-xs text-muted-foreground">{community.members}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </main>
      
      <AIChat />
    </div>
  );
};

export default Community;
