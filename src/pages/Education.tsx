
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ArrowLeft, BookOpen, Film, Lightbulb, Clock, ExternalLink, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger
} from "@/components/ui/navigation-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const EducationPage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("all");

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const openExternalLink = (url: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Filtragem de conteúdo baseada na pesquisa e nível de experiência
  const filterContent = (items: any[], type: string) => {
    let filtered = items;
    
    // Filtragem por termo de pesquisa
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item => 
        item.title.toLowerCase().includes(query) || 
        item.description?.toLowerCase().includes(query) ||
        item.excerpt?.toLowerCase().includes(query)
      );
    }
    
    // Filtragem por nível de experiência
    if (experienceLevel !== "all") {
      filtered = filtered.filter(item => 
        item.level === experienceLevel
      );
    }
    
    return filtered;
  };

  const filteredCourses = filterContent(courses, "course");
  const filteredArticles = filterContent(articles, "article");
  const filteredVideos = filterContent(videos, "video");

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
        <h1 className="text-3xl font-bold mb-2">Centro Educacional</h1>
        <p className="text-muted-foreground mb-6">Aprenda sobre blockchain, criptomoedas e finanças descentralizadas</p>
        
        {/* Barra de Pesquisa */}
        <div className="flex items-center gap-2 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              type="search"
              placeholder="Pesquisar tópicos..." 
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Menu de Filtro por Experiência */}
        <div className="mb-6">
          <NavigationMenu>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Filtrar por nível: {experienceLevelLabels[experienceLevel]}</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="w-48 p-2">
                    <Button 
                      variant={experienceLevel === "all" ? "default" : "ghost"} 
                      className="w-full justify-start mb-1" 
                      onClick={() => setExperienceLevel("all")}
                    >
                      Todos os níveis
                    </Button>
                    <Button 
                      variant={experienceLevel === "beginner" ? "default" : "ghost"} 
                      className="w-full justify-start mb-1" 
                      onClick={() => setExperienceLevel("beginner")}
                    >
                      Iniciante
                    </Button>
                    <Button 
                      variant={experienceLevel === "intermediate" ? "default" : "ghost"} 
                      className="w-full justify-start mb-1" 
                      onClick={() => setExperienceLevel("intermediate")}
                    >
                      Intermediário
                    </Button>
                    <Button 
                      variant={experienceLevel === "advanced" ? "default" : "ghost"} 
                      className="w-full justify-start" 
                      onClick={() => setExperienceLevel("advanced")}
                    >
                      Avançado
                    </Button>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        
        <Tabs defaultValue="courses">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="courses">Cursos</TabsTrigger>
            <TabsTrigger value="articles">Artigos</TabsTrigger>
            <TabsTrigger value="videos">Vídeos</TabsTrigger>
          </TabsList>
          
          <TabsContent value="courses" className="space-y-6">
            {filteredCourses.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredCourses.map((course) => (
                  <Card key={course.id} className="overflow-hidden">
                    <div className="h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <BookOpen className="h-12 w-12 text-primary" />
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold">{course.title}</h3>
                        <span className={`text-xs px-2 py-1 rounded ${getLevelBadgeClass(course.level)}`}>
                          {experienceLevelLabels[course.level]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <Clock className="h-3 w-3" />
                        <span>{course.duration}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">{course.description}</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        onClick={openExternalLink(course.link)}
                      >
                        Acessar Curso
                        <ExternalLink className="ml-1 h-3 w-3" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhum curso encontrado para sua pesquisa</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="articles" className="space-y-6">
            {filteredArticles.length > 0 ? (
              <div className="grid gap-4">
                {filteredArticles.map((article) => (
                  <Card key={article.id} className="p-4">
                    <div className="flex gap-4">
                      <div className="h-12 w-12 bg-accent rounded-md flex items-center justify-center flex-shrink-0">
                        <Lightbulb className="h-6 w-6 text-accent-foreground" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="font-bold">{article.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded ${getLevelBadgeClass(article.level)}`}>
                            {experienceLevelLabels[article.level]}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{article.excerpt}</p>
                        <Button 
                          variant="link" 
                          size="sm" 
                          className="p-0 h-auto text-primary"
                          onClick={openExternalLink(article.link)}
                        >
                          Ler artigo completo
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhum artigo encontrado para sua pesquisa</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="videos" className="space-y-6">
            {filteredVideos.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredVideos.map((video) => (
                  <Card key={video.id} className="overflow-hidden">
                    <div className="h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center relative">
                      <Film className="h-12 w-12 text-primary" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="rounded-full bg-background/80 backdrop-blur-sm h-12 w-12"
                          onClick={openExternalLink(video.link)}
                        >
                          <span className="sr-only">Play</span>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6"
                          >
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        </Button>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-bold">{video.title}</h3>
                        <span className={`text-xs px-2 py-1 rounded ${getLevelBadgeClass(video.level)}`}>
                          {experienceLevelLabels[video.level]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <Clock className="h-3 w-3" />
                        <span>{video.duration}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{video.description}</p>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhum vídeo encontrado para sua pesquisa</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-8 p-4 bg-primary/5 rounded-lg">
          <h3 className="font-bold mb-2">Precisa de ajuda personalizada?</h3>
          <p className="text-sm text-muted-foreground mb-3">
            O Alfred AI está disponível para responder suas dúvidas. Basta minimizar esta janela e perguntar a ele!
          </p>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              // Esta função será usada para chamar o chat do Alfred quando minimizado
              const chat = document.querySelector('[style*="max-height: 50px"]');
              if (chat) {
                chat.dispatchEvent(new MouseEvent('click', {
                  bubbles: true,
                  cancelable: true,
                  view: window
                }));
              }
            }}
          >
            Perguntar ao Alfred
          </Button>
        </div>
      </main>
    </div>
  );
};

// Função para definir a classe do badge baseado no nível de experiência
const getLevelBadgeClass = (level: string) => {
  switch (level) {
    case 'beginner':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    case 'intermediate':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    case 'advanced':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
  }
};

// Rótulos dos níveis de experiência
const experienceLevelLabels: Record<string, string> = {
  all: 'Todos os níveis',
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado'
};

// Dados simulados com níveis de experiência adicionados
const courses = [
  {
    id: 1,
    title: "Blockchain para Iniciantes",
    duration: "2 horas",
    description: "Aprenda os conceitos básicos de blockchain, criptomoedas e tecnologia descentralizada.",
    link: "https://example.com/course1",
    level: "beginner"
  },
  {
    id: 2,
    title: "DeFi: Finanças Descentralizadas",
    duration: "3 horas",
    description: "Entenda como funcionam os protocolos DeFi e as oportunidades no ecossistema financeiro descentralizado.",
    link: "https://example.com/course2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "Segurança em Criptomoedas",
    duration: "1.5 horas",
    description: "Proteja seus ativos digitais com as melhores práticas de segurança para carteiras e transações.",
    link: "https://example.com/course3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "NFTs: Arte e Colecionáveis Digitais",
    duration: "2.5 horas",
    description: "Descubra o universo dos tokens não-fungíveis e seu impacto no mercado de arte digital.",
    link: "https://example.com/course4",
    level: "beginner"
  },
  {
    id: 5,
    title: "Trading Avançado de Criptomoedas",
    duration: "4 horas",
    description: "Estratégias avançadas de trading, análise técnica e gerenciamento de riscos para traders experientes.",
    link: "https://example.com/course5",
    level: "advanced"
  },
  {
    id: 6,
    title: "Governança em DAOs",
    duration: "2 horas",
    description: "Entenda o funcionamento de Organizações Autônomas Descentralizadas e mecanismos de governança on-chain.",
    link: "https://example.com/course6",
    level: "advanced"
  },
  {
    id: 7,
    title: "Criptoeconomia e Tokenomics",
    duration: "3 horas",
    description: "Aprenda sobre design econômico de tokens, modelos de incentivo e sustentabilidade de projetos blockchain.",
    link: "https://example.com/course7",
    level: "intermediate"
  },
  {
    id: 8,
    title: "Primeiros Passos com Carteiras Cripto",
    duration: "1 hora",
    description: "Um guia completo para iniciantes sobre como criar e usar carteiras de criptomoedas de forma segura.",
    link: "https://example.com/course8",
    level: "beginner"
  }
];

const articles = [
  {
    id: 1,
    title: "Como escolher a melhor carteira para suas criptomoedas",
    excerpt: "Um guia completo sobre os diferentes tipos de carteiras e suas características de segurança.",
    link: "https://example.com/article1",
    level: "beginner"
  },
  {
    id: 2,
    title: "Análise Técnica para Trading de Criptomoedas",
    excerpt: "Aprenda a identificar padrões e utilizar indicadores técnicos para tomar melhores decisões de trading.",
    link: "https://example.com/article2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "Estratégias de Staking para Maximizar Rendimentos",
    excerpt: "Descubra como selecionar os melhores protocolos e tokens para staking com base no risco e recompensa.",
    link: "https://example.com/article3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "Impactos Fiscais de Investimentos em Criptomoedas",
    excerpt: "Entenda as implicações tributárias e como declarar corretamente seus ativos digitais.",
    link: "https://example.com/article4",
    level: "intermediate"
  },
  {
    id: 5,
    title: "Layer 2: Soluções de Escalabilidade para Ethereum",
    excerpt: "Um panorama das principais soluções Layer 2 e seu papel na redução de taxas e aumento de throughput.",
    link: "https://example.com/article5",
    level: "advanced"
  },
  {
    id: 6,
    title: "O que são Criptomoedas? Guia para Completos Iniciantes",
    excerpt: "Explicação simples e direta sobre o que são criptomoedas, como funcionam e por que são importantes.",
    link: "https://example.com/article6",
    level: "beginner"
  },
  {
    id: 7,
    title: "Entendendo os Smart Contracts e suas Aplicações",
    excerpt: "Como os contratos inteligentes estão revolucionando diversos setores e criando novas possibilidades.",
    link: "https://example.com/article7",
    level: "beginner"
  },
  {
    id: 8,
    title: "Programação em Solidity: Criando DApps no Ethereum",
    excerpt: "Um guia técnico para desenvolvedores interessados em criar aplicações descentralizadas no Ethereum.",
    link: "https://example.com/article8",
    level: "advanced"
  }
];

const videos = [
  {
    id: 1,
    title: "Tutorial: Como criar sua primeira carteira",
    duration: "12 min",
    description: "Aprenda passo a passo como configurar uma carteira segura para suas criptomoedas.",
    link: "https://example.com/video1",
    level: "beginner"
  },
  {
    id: 2,
    title: "Análise de Mercado: Tendências Atuais",
    duration: "18 min",
    description: "Uma análise detalhada das principais tendências no mercado de criptomoedas atual.",
    link: "https://example.com/video2",
    level: "intermediate"
  },
  {
    id: 3,
    title: "DeFi: Empréstimos e Borrowing",
    duration: "15 min",
    description: "Como utilizar protocolos de empréstimo descentralizados para otimizar seus investimentos.",
    link: "https://example.com/video3",
    level: "intermediate"
  },
  {
    id: 4,
    title: "NFTs: Como criar e vender sua arte digital",
    duration: "20 min",
    description: "Tutorial completo sobre como transformar sua arte em NFTs e vendê-los em marketplaces.",
    link: "https://example.com/video4",
    level: "beginner"
  },
  {
    id: 5,
    title: "Bitcoin: A História da Primeira Criptomoeda",
    duration: "22 min",
    description: "Conheça a origem do Bitcoin, o paper de Satoshi Nakamoto e o impacto dessa invenção no mundo.",
    link: "https://example.com/video5",
    level: "beginner"
  },
  {
    id: 6,
    title: "Contratos de Derivativos em DeFi",
    duration: "25 min",
    description: "Exploração aprofundada de contratos futuros, opções e swaps em plataformas DeFi.",
    link: "https://example.com/video6",
    level: "advanced"
  },
  {
    id: 7,
    title: "Segurança em DeFi: Protegendo seus Investimentos",
    duration: "17 min",
    description: "Aprenda a identificar riscos e se proteger de exploits e vulnerabilidades em protocolos DeFi.",
    link: "https://example.com/video7",
    level: "intermediate"
  },
  {
    id: 8,
    title: "ZK-Rollups Explicados: O Futuro da Escalabilidade",
    duration: "30 min",
    description: "Uma explicação técnica sobre Zero-Knowledge Rollups e seu papel na escalabilidade de blockchains.",
    link: "https://example.com/video8",
    level: "advanced"
  }
];

export default EducationPage;
