
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Users, MessageSquare, Trophy, Settings, BookOpen, Plus, ArrowRight, ThumbsUp, MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const Community = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showNewPost, setShowNewPost] = useState(false);

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Post criado",
      description: "Seu post foi enviado para aprovação e logo estará visível",
    });
    setShowNewPost(false);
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

      <main className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Comunidade</h1>
          <Button 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowNewPost(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Post
          </Button>
        </div>
        
        <Card className="mb-6 p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Faça parte da nossa comunidade</h2>
          </div>
          <p className="text-sm text-muted-foreground ml-8 mt-1">
            Compartilhe conhecimento, faça perguntas e conecte-se com outros entusiastas de crypto.
          </p>
        </Card>
        
        <Tabs defaultValue="feed">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="feed">Feed</TabsTrigger>
            <TabsTrigger value="questions">Perguntas</TabsTrigger>
            <TabsTrigger value="leaderboard">Ranking</TabsTrigger>
          </TabsList>
          
          <TabsContent value="feed" className="space-y-4">
            {communityPosts.map((post) => (
              <Card key={post.id} className="p-4">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar>
                    <AvatarImage src={post.author.avatar} alt={post.author.name} />
                    <AvatarFallback>{post.author.name.substring(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{post.author.name}</h3>
                      {post.author.verified && (
                        <Badge variant="outline" className="text-xs px-1 py-0 h-5 bg-primary/10 text-primary">Verificado</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{post.date}</p>
                  </div>
                </div>
                
                <h4 className="font-semibold mb-2">{post.title}</h4>
                <p className="text-sm text-muted-foreground mb-3">{post.content}</p>
                
                {post.tags && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                
                <Separator className="my-3" />
                
                <div className="flex justify-between">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs flex items-center gap-1 text-muted-foreground"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Curtido!",
                        description: `Você curtiu o post de ${post.author.name}`,
                      });
                    }}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {post.likes}
                  </Button>
                  
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs flex items-center gap-1 text-muted-foreground"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Funcionalidade em desenvolvimento",
                        description: "Os comentários serão implementados em breve",
                      });
                    }}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {post.comments}
                  </Button>
                </div>
              </Card>
            ))}
            
            <div className="text-center">
              <Button 
                variant="outline"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toast({
                    title: "Carregando mais posts",
                    description: "Buscando posts adicionais da comunidade",
                  });
                }}
              >
                Carregar Mais
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </TabsContent>
          
          <TabsContent value="questions" className="space-y-4">
            {communityQuestions.map((question) => (
              <Card key={question.id} className="p-4">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar>
                    <AvatarImage src={question.author.avatar} alt={question.author.name} />
                    <AvatarFallback>{question.author.name.substring(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{question.author.name}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground">{question.date}</p>
                  </div>
                </div>
                
                <h4 className="font-semibold mb-2">{question.title}</h4>
                <p className="text-sm text-muted-foreground mb-3">{question.content}</p>
                
                <div className="flex flex-wrap gap-2 mb-3">
                  {question.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
                
                <div className="bg-muted p-3 rounded-md mb-3">
                  <div className="flex items-start gap-2 mb-2">
                    <Badge className="mt-0.5">Resposta</Badge>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm">{question.answer.author}</h4>
                        <Badge variant="outline" className="text-xs px-1 py-0 h-5 bg-primary/10 text-primary">Especialista</Badge>
                      </div>
                      <p className="text-sm">{question.answer.content}</p>
                    </div>
                  </div>
                </div>
                
                <Separator className="my-3" />
                
                <div className="flex justify-between">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs flex items-center gap-1 text-muted-foreground"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Curtido!",
                        description: `Você curtiu a resposta de ${question.answer.author}`,
                      });
                    }}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {question.likes}
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-xs"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Funcionalidade em desenvolvimento",
                        description: "Comentários adicionais serão implementados em breve",
                      });
                    }}
                  >
                    Adicionar comentário
                  </Button>
                </div>
              </Card>
            ))}
          </TabsContent>
          
          <TabsContent value="leaderboard" className="space-y-4">
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                Top Contribuidores
              </h3>
              
              <div className="space-y-4">
                {leaderboard.map((user, index) => (
                  <div key={user.id} className="flex items-center gap-3">
                    <div className="font-bold text-lg w-6 text-center">{index + 1}</div>
                    <Avatar>
                      <AvatarImage src={user.avatar} alt={user.name} />
                      <AvatarFallback>{user.name.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h4 className="font-medium">{user.name}</h4>
                      <p className="text-xs text-muted-foreground">{user.contributions} contribuições</p>
                    </div>
                    <Badge className="bg-gradient-to-r from-amber-400 to-amber-500">
                      {user.points} pts
                    </Badge>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 pt-4 border-t">
                <h4 className="font-medium mb-3">Sua Posição</h4>
                <div className="flex items-center gap-3">
                  <div className="font-bold text-lg w-6 text-center">42</div>
                  <Avatar>
                    <AvatarFallback>US</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h4 className="font-medium">Você</h4>
                    <p className="text-xs text-muted-foreground">7 contribuições</p>
                  </div>
                  <Badge variant="outline">
                    126 pts
                  </Badge>
                </div>
                
                <div className="mt-4 text-center">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Dicas para subir no ranking",
                        description: "Compartilhe conhecimento, responda perguntas e participe ativamente na comunidade",
                      });
                    }}
                  >
                    <BookOpen className="mr-2 h-4 w-4" />
                    Como subir no ranking
                  </Button>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Configurações da Comunidade
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Notificações de respostas</h4>
                    <p className="text-xs text-muted-foreground">Receba alertas quando suas perguntas forem respondidas</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Configurações atualizadas",
                        description: "Suas preferências de notificação foram salvas",
                      });
                    }}
                  >
                    Configurar
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">Visibilidade do perfil</h4>
                    <p className="text-xs text-muted-foreground">Controle quem pode ver sua atividade na comunidade</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toast({
                        title: "Visibilidade atualizada",
                        description: "Suas configurações de privacidade foram salvas",
                      });
                    }}
                  >
                    Configurar
                  </Button>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      
      <Dialog open={showNewPost} onOpenChange={setShowNewPost}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Criar Novo Post</DialogTitle>
            <DialogDescription>
              Compartilhe conhecimento ou faça uma pergunta para a comunidade
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePost}>
            <div className="grid gap-4 py-4">
              <div>
                <Input placeholder="Título do post" className="mb-2" />
              </div>
              <div>
                <Textarea 
                  placeholder="O que você gostaria de compartilhar?"
                  className="resize-none"
                  rows={5}
                />
              </div>
              <div>
                <Input placeholder="Tags (separadas por vírgula)" />
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => setShowNewPost(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">Publicar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const communityPosts = [
  {
    id: 1,
    author: {
      name: "Carlos Almeida",
      avatar: "",
      verified: true
    },
    title: "Análise: O Futuro do Bitcoin após o Halving",
    content: "Compartilho minha análise sobre o impacto do último halving no preço do Bitcoin e as projeções para os próximos meses. Historicamente, vemos um ciclo de alta 12-18 meses após cada halving...",
    date: "Hoje, 14:35",
    likes: 42,
    comments: 15,
    tags: ["Bitcoin", "Halving", "Análise"]
  },
  {
    id: 2,
    author: {
      name: "Mariana Silva",
      avatar: "",
      verified: false
    },
    title: "Tutorial: Como configurar sua carteira Metamask com segurança",
    content: "Preparei um passo a passo completo para configurar a Metamask, incluindo dicas de segurança que aprendi nos últimos 3 anos trabalhando com cripto. Não esqueçam de ativar a autenticação de dois fatores!",
    date: "Ontem, 18:22",
    likes: 38,
    comments: 7,
    tags: ["Tutorial", "Metamask", "Segurança"]
  },
  {
    id: 3,
    author: {
      name: "Paulo Mendes",
      avatar: "",
      verified: true
    },
    title: "Novidades em DeFi: Protocolos que vale a pena conhecer",
    content: "Depois de testar vários protocolos DeFi recentes, selecionei 5 que se destacam pela inovação e que podem trazer boas oportunidades. Compartilho análise de riscos e potencial de cada um.",
    date: "2 dias atrás",
    likes: 76,
    comments: 23,
    tags: ["DeFi", "Yield Farming", "Novidades"]
  }
];

const communityQuestions = [
  {
    id: 1,
    author: {
      name: "Rafael Costa",
      avatar: ""
    },
    title: "Como funciona o staking em proof-of-stake?",
    content: "Sou novo no mundo das criptomoedas e gostaria de entender melhor como funciona o staking em blockchains que usam proof-of-stake. Qual a diferença para mineração? Existe algum risco?",
    date: "3 dias atrás",
    likes: 18,
    tags: ["Staking", "PoS", "Dúvida"],
    answer: {
      author: "Ana Luiza",
      content: "O staking em PoS é diferente da mineração porque você não precisa de hardware especializado. Basicamente você bloqueia seus tokens como garantia para ajudar a validar transações. Os riscos incluem slashing (perda de parte dos tokens se o validador violar regras) e período de desbloqueio (não poder acessar os tokens por um tempo). Recomendo começar com pequenas quantias em exchanges confiáveis."
    }
  },
  {
    id: 2,
    author: {
      name: "Júlia Martins",
      avatar: ""
    },
    title: "Imposto de renda sobre staking - como declarar?",
    content: "Alguém sabe como declarar no imposto de renda os ganhos de staking? São considerados rendimentos? Devo declarar mensalmente ou só quando sacar?",
    date: "1 semana atrás",
    likes: 32,
    tags: ["Impostos", "Staking", "Declaração"],
    answer: {
      author: "Ricardo Gomes",
      content: "No Brasil, os rendimentos de staking são considerados rendimentos de capital e devem ser declarados. Você deve declarar os tokens recebidos como rendimento no mês em que foram creditados, usando o valor em reais na data do recebimento. Importante consultar um contador especializado para detalhes específicos do seu caso."
    }
  }
];

const leaderboard = [
  {
    id: 1,
    name: "Paulo Mendes",
    avatar: "",
    points: 3820,
    contributions: 87
  },
  {
    id: 2,
    name: "Ana Luiza",
    avatar: "",
    points: 3462,
    contributions: 73
  },
  {
    id: 3,
    name: "Ricardo Gomes",
    avatar: "",
    points: 2955,
    contributions: 64
  },
  {
    id: 4,
    name: "Carlos Almeida",
    avatar: "",
    points: 2840,
    contributions: 59
  },
  {
    id: 5,
    name: "Mariana Silva",
    avatar: "",
    points: 2310,
    contributions: 48
  }
];

export default Community;
