import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Info, Gift, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [userProfile, setUserProfile] = useState<User>({
    id: 99,
    name: "Matt Fabra",
    avatar: "",
    points: 126,
    contributions: 7,
    tier: "expert" as Tier,
    rank: 42,
    rankingChange: 3
  });

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };
  
  const navigateToRewards = () => {
    navigate('/rewards');
  };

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
        if (post.author.id !== userProfile.id) {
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
        
        setUserProfile({
          ...userProfile,
          points: userProfile.points + 2,
          contributions: userProfile.contributions + 1
        });
        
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
              setUserProfile({
                ...userProfile,
                points: userProfile.points + 2,
                contributions: userProfile.contributions + 1
              });
              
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
    toast({
      title: "Post reportado",
      description: "Obrigado por ajudar a manter a comunidade. Nossa equipe irá analisar o conteúdo.",
    });
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const filteredPosts = posts.filter(post => 
    post.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
    post.author.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (post.tags && post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const filteredQuestions = questions.filter(question => 
    question.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
    question.author.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (question.tags && question.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 pb-20 max-w-full overflow-x-hidden">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-4 sm:mb-6 min-h-[44px]"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3">
          <div className="text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-bold">Comunidade</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Compartilhe, aprenda e conecte-se com outros entusiastas de cripto.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button 
              variant="outline"
              onClick={() => setShowHowItWorks(true)}
              className="flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto"
            >
              <Info className="h-4 w-4" />
              <span className="sm:hidden">Como Funciona</span>
              <span className="hidden sm:inline">Como Funciona?</span>
            </Button>
            <Button 
              variant="default"
              onClick={navigateToRewards}
              className="flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto"
            >
              <Gift className="h-4 w-4" />
              <span className="sm:hidden">Vantagens</span>
              <span className="hidden sm:inline">Clube de Vantagens</span>
            </Button>
          </div>
        </div>
        
        <Card className="mb-4 sm:mb-6 p-3 sm:p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 overflow-hidden">
          <div className="flex items-start gap-3">
            <Users className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-sm sm:text-base">Faça parte da nossa comunidade</h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Compartilhe conhecimento, faça perguntas e conecte-se com outros entusiastas de crypto.
                <span className="hidden sm:inline"> Ganhe pontos e desbloqueie benefícios exclusivos.</span>
              </p>
            </div>
          </div>
        </Card>
        
        <div className="relative mb-4 sm:mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={handleSearch}
            placeholder="Buscar por temas, hashtags..."
            className="pl-10 min-h-[44px]"
          />
        </div>
        
        <Tabs defaultValue="feed" className="mb-4 sm:mb-6">
          <TabsList className="grid w-full grid-cols-2 mb-4 sm:mb-6 h-auto">
            <TabsTrigger value="feed" className="min-h-[44px] text-sm">Feed</TabsTrigger>
            <TabsTrigger value="questions" className="min-h-[44px] text-sm">Dúvidas & Respostas</TabsTrigger>
          </TabsList>
          
          <TabsContent value="feed">
            <CommunityFeed 
              posts={filteredPosts}
              onAddPost={handleAddPost}
              onLikePost={handleLikePost}
              onAddComment={handleAddComment}
              onLikeComment={handleLikeComment}
              onReplyToComment={handleReplyToComment}
              onReportPost={handleReportPost}
              userInitials="MF"
            />
          </TabsContent>
          
          <TabsContent value="questions">
            <CommunityFeed 
              posts={filteredQuestions}
              onAddPost={handleAddPost}
              onLikePost={handleLikePost}
              onAddComment={handleAddComment}
              onLikeComment={handleLikeComment}
              onReplyToComment={handleReplyToComment}
              onReportPost={handleReportPost}
              userInitials="MF"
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
