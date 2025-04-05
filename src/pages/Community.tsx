
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Info, Gift } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { AlfredHelpSection } from "@/components/education/AlfredHelpSection";
import { CommunityFeed } from "@/components/community/CommunityFeed";
import { HowItWorksModal } from "@/components/community/HowItWorksModal";
import { communityPosts, communityQuestions, getUserTier, getNextTierInfo } from "@/components/community/data";
import { Post, Comment, User, Tier } from "@/components/community/types";

const Community = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>(communityPosts);
  const [questions, setQuestions] = useState<Post[]>(communityQuestions);
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [userProfile, setUserProfile] = useState<User>({
    id: 99,
    name: "Você",
    avatar: "",
    points: 126,
    contributions: 7,
    tier: "expert" as Tier,
    rank: 42,
    rankingChange: 3
  });

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };
  
  const navigateToRewards = () => {
    navigate('/rewards');
  };

  // Post actions
  const handleAddPost = (content: string) => {
    const newPost: Post = {
      id: posts.length + 1,
      author: userProfile,
      content,
      date: new Date().toISOString(),
      likes: 0,
      comments: []
    };
    
    setPosts([newPost, ...posts]);
    
    // Update user points (+3 for creating a post)
    setUserProfile({
      ...userProfile,
      points: userProfile.points + 3,
      contributions: userProfile.contributions + 1
    });
    
    toast({
      title: "Post publicado!",
      description: "Sua publicação foi enviada com sucesso.",
    });
  };
  
  const handleLikePost = (postId: number) => {
    setPosts(posts.map(post => {
      if (post.id === postId) {
        // Check if post author is not the current user
        if (post.author.id !== userProfile.id) {
          // Update other user's points (+1 for receiving a like)
          // In a real app, this would update via API
          toast({
            title: "Você deu like no post",
            description: `${post.author.name} recebeu +1 ponto pela curtida`,
          });
        }
        return { ...post, likes: post.likes + 1 };
      }
      return post;
    }));
  };
  
  const handleAddComment = (postId: number, content: string) => {
    setPosts(posts.map(post => {
      if (post.id === postId) {
        const newComment: Comment = {
          id: (post.comments?.length || 0) + 1,
          author: userProfile,
          content,
          date: new Date().toISOString(),
          likes: 0
        };
        
        // Update user points (+2 for commenting)
        setUserProfile({
          ...userProfile,
          points: userProfile.points + 2,
          contributions: userProfile.contributions + 1
        });
        
        // If post author is not current user, they get +2 points for receiving a comment
        if (post.author.id !== userProfile.id) {
          toast({
            title: "Comentário adicionado",
            description: `${post.author.name} recebeu +2 pontos pelo seu comentário`,
          });
        }
        
        return { 
          ...post, 
          comments: [...(post.comments || []), newComment]
        };
      }
      return post;
    }));
  };
  
  const handleLikeComment = (postId: number, commentId: number) => {
    setPosts(posts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          comments: post.comments?.map(comment => {
            if (comment.id === commentId) {
              // If comment author is not current user, they get +1 point
              if (comment.author.id !== userProfile.id) {
                toast({
                  title: "Você deu like no comentário",
                  description: `${comment.author.name} recebeu +1 ponto pela curtida`,
                });
              }
              return { ...comment, likes: comment.likes + 1 };
            }
            return comment;
          })
        };
      }
      return post;
    }));
  };
  
  const handleReplyToComment = (postId: number, commentId: number, content: string) => {
    setPosts(posts.map(post => {
      if (post.id === postId) {
        return {
          ...post,
          comments: post.comments?.map(comment => {
            if (comment.id === commentId) {
              // Update user points (+2 for replying)
              setUserProfile({
                ...userProfile,
                points: userProfile.points + 2,
                contributions: userProfile.contributions + 1
              });
              
              // If comment author is not current user, they get +2 points for receiving a reply
              if (comment.author.id !== userProfile.id) {
                toast({
                  title: "Resposta adicionada",
                  description: `${comment.author.name} recebeu +2 pontos pela sua resposta`,
                });
              }
              
              return {
                ...comment,
                replies: [
                  ...(comment.replies || []),
                  {
                    id: (comment.replies?.length || 0) + 1,
                    author: userProfile,
                    content,
                    date: new Date().toISOString()
                  }
                ]
              };
            }
            return comment;
          })
        };
      }
      return post;
    }));
  };
  
  const handleReportPost = (postId: number) => {
    // In a real app, this would submit a report to the backend
    toast({
      title: "Post reportado",
      description: "Obrigado por ajudar a manter a comunidade. Nossa equipe irá analisar o conteúdo.",
    });
  };

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold">Comunidade</h1>
            <p className="text-muted-foreground">Compartilhe, aprenda e conecte-se com outros entusiastas de cripto.</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline"
              onClick={() => setShowHowItWorks(true)}
              className="flex items-center gap-2"
            >
              <Info className="h-4 w-4" />
              Como Funciona?
            </Button>
            <Button 
              variant="default"
              onClick={navigateToRewards}
              className="flex items-center gap-2"
            >
              <Gift className="h-4 w-4" />
              Seus Benefícios
            </Button>
          </div>
        </div>
        
        <Card className="mb-6 p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" />
            <div>
              <h2 className="font-semibold">Faça parte da nossa comunidade</h2>
              <p className="text-sm text-muted-foreground">
                Compartilhe conhecimento, faça perguntas e conecte-se com outros entusiastas de crypto.
                <span className="hidden sm:inline"> Ganhe pontos e desbloqueie benefícios exclusivos.</span>
              </p>
            </div>
          </div>
        </Card>
        
        <Tabs defaultValue="feed" className="mb-6">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="questions">Dúvidas & Respostas</TabsTrigger>
          </TabsList>
          
          <TabsContent value="feed">
            <CommunityFeed 
              posts={posts}
              onAddPost={handleAddPost}
              onLikePost={handleLikePost}
              onAddComment={handleAddComment}
              onLikeComment={handleLikeComment}
              onReplyToComment={handleReplyToComment}
              onReportPost={handleReportPost}
            />
          </TabsContent>
          
          <TabsContent value="questions">
            <CommunityFeed 
              posts={questions}
              onAddPost={handleAddPost}
              onLikePost={handleLikePost}
              onAddComment={handleAddComment}
              onLikeComment={handleLikeComment}
              onReplyToComment={handleReplyToComment}
              onReportPost={handleReportPost}
            />
          </TabsContent>
        </Tabs>
      </main>
      
      <HowItWorksModal 
        open={showHowItWorks}
        onOpenChange={setShowHowItWorks}
      />
      
      <AlfredHelpSection />
    </div>
  );
};

export default Community;
