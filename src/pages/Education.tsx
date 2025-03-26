
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, BookOpen, Film, Lightbulb, Clock, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const EducationPage = () => {
  const navigate = useNavigate();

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
        <h1 className="text-3xl font-bold mb-6">Centro Educacional</h1>
        
        <Tabs defaultValue="courses">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="courses">Cursos</TabsTrigger>
            <TabsTrigger value="articles">Artigos</TabsTrigger>
            <TabsTrigger value="videos">Vídeos</TabsTrigger>
          </TabsList>
          
          <TabsContent value="courses" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {courses.map((course) => (
                <Card key={course.id} className="overflow-hidden">
                  <div className="h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <BookOpen className="h-12 w-12 text-primary" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold mb-1">{course.title}</h3>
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
          </TabsContent>
          
          <TabsContent value="articles" className="space-y-6">
            <div className="grid gap-4">
              {articles.map((article) => (
                <Card key={article.id} className="p-4">
                  <div className="flex gap-4">
                    <div className="h-12 w-12 bg-accent rounded-md flex items-center justify-center flex-shrink-0">
                      <Lightbulb className="h-6 w-6 text-accent-foreground" />
                    </div>
                    <div>
                      <h3 className="font-bold mb-1">{article.title}</h3>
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
          </TabsContent>
          
          <TabsContent value="videos" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {videos.map((video) => (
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
                    <h3 className="font-bold mb-1">{video.title}</h3>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                      <Clock className="h-3 w-3" />
                      <span>{video.duration}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{video.description}</p>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

const courses = [
  {
    id: 1,
    title: "Blockchain para Iniciantes",
    duration: "2 horas",
    description: "Aprenda os conceitos básicos de blockchain, criptomoedas e tecnologia descentralizada.",
    link: "https://example.com/course1"
  },
  {
    id: 2,
    title: "DeFi: Finanças Descentralizadas",
    duration: "3 horas",
    description: "Entenda como funcionam os protocolos DeFi e as oportunidades no ecossistema financeiro descentralizado.",
    link: "https://example.com/course2"
  },
  {
    id: 3,
    title: "Segurança em Criptomoedas",
    duration: "1.5 horas",
    description: "Proteja seus ativos digitais com as melhores práticas de segurança para carteiras e transações.",
    link: "https://example.com/course3"
  },
  {
    id: 4,
    title: "NFTs: Arte e Colecionáveis Digitais",
    duration: "2.5 horas",
    description: "Descubra o universo dos tokens não-fungíveis e seu impacto no mercado de arte digital.",
    link: "https://example.com/course4"
  }
];

const articles = [
  {
    id: 1,
    title: "Como escolher a melhor carteira para suas criptomoedas",
    excerpt: "Um guia completo sobre os diferentes tipos de carteiras e suas características de segurança.",
    link: "https://example.com/article1"
  },
  {
    id: 2,
    title: "Análise Técnica para Trading de Criptomoedas",
    excerpt: "Aprenda a identificar padrões e utilizar indicadores técnicos para tomar melhores decisões de trading.",
    link: "https://example.com/article2"
  },
  {
    id: 3,
    title: "Estratégias de Staking para Maximizar Rendimentos",
    excerpt: "Descubra como selecionar os melhores protocolos e tokens para staking com base no risco e recompensa.",
    link: "https://example.com/article3"
  },
  {
    id: 4,
    title: "Impactos Fiscais de Investimentos em Criptomoedas",
    excerpt: "Entenda as implicações tributárias e como declarar corretamente seus ativos digitais.",
    link: "https://example.com/article4"
  },
  {
    id: 5,
    title: "Layer 2: Soluções de Escalabilidade para Ethereum",
    excerpt: "Um panorama das principais soluções Layer 2 e seu papel na redução de taxas e aumento de throughput.",
    link: "https://example.com/article5"
  }
];

const videos = [
  {
    id: 1,
    title: "Tutorial: Como criar sua primeira carteira",
    duration: "12 min",
    description: "Aprenda passo a passo como configurar uma carteira segura para suas criptomoedas.",
    link: "https://example.com/video1"
  },
  {
    id: 2,
    title: "Análise de Mercado: Tendências Atuais",
    duration: "18 min",
    description: "Uma análise detalhada das principais tendências no mercado de criptomoedas atual.",
    link: "https://example.com/video2"
  },
  {
    id: 3,
    title: "DeFi: Empréstimos e Borrowing",
    duration: "15 min",
    description: "Como utilizar protocolos de empréstimo descentralizados para otimizar seus investimentos.",
    link: "https://example.com/video3"
  },
  {
    id: 4,
    title: "NFTs: Como criar e vender sua arte digital",
    duration: "20 min",
    description: "Tutorial completo sobre como transformar sua arte em NFTs e vendê-los em marketplaces.",
    link: "https://example.com/video4"
  }
];

export default EducationPage;
