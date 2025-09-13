import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { ExternalLink, Calendar, TrendingUp } from "lucide-react";

interface NewsCarouselProps {
  cryptoSymbol: string;
  cryptoName: string;
}

// Mock news data
const mockNews = [
  {
    id: 1,
    title: "Atualização importante do protocolo",
    summary: "Nova atualização traz melhorias significativas de performance e segurança.",
    imageUrl: "https://images.unsplash.com/photo-1642790106117-e829e14a795f?w=300&h=160&fit=crop",
    source: "CryptoNews",
    date: "2024-01-15",
    sentiment: "positive",
    url: "#"
  },
  {
    id: 2,
    title: "Análise técnica indica potencial de alta",
    summary: "Especialistas apontam formação de padrões bullish nos gráficos recentes.",
    imageUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=300&h=160&fit=crop",
    source: "Market Analysis",
    date: "2024-01-14",
    sentiment: "positive",
    url: "#"
  },
  {
    id: 3,
    title: "Nova parceria estratégica anunciada",
    summary: "Colaboração promete expandir casos de uso e adoção da rede.",
    imageUrl: "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=300&h=160&fit=crop",
    source: "Blockchain Today",
    date: "2024-01-13",
    sentiment: "positive",
    url: "#"
  },
  {
    id: 4,
    title: "Volumes de trading atingem novo recorde",
    summary: "Crescimento expressivo no interesse de investidores institucionais.",
    imageUrl: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?w=300&h=160&fit=crop",
    source: "DeFi Report",
    date: "2024-01-12",
    sentiment: "positive",
    url: "#"
  }
];

export const NewsCarousel: React.FC<NewsCarouselProps> = ({
  cryptoSymbol,
  cryptoName
}) => {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'text-success';
      case 'negative':
        return 'text-destructive';
      default:
        return 'text-muted-foreground';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return <TrendingUp className="h-3 w-3" />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Notícias Recentes</h3>
        <Badge variant="secondary" className="text-xs">
          {cryptoSymbol}
        </Badge>
      </div>
      
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex space-x-4 pb-4">
          {mockNews.map((article) => (
            <Card 
              key={article.id} 
              className="w-80 flex-none hover:shadow-lg transition-shadow cursor-pointer group"
            >
              <div className="aspect-video w-full overflow-hidden rounded-t-lg">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
              </div>
              
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>{new Date(article.date).toLocaleDateString('pt-BR')}</span>
                  </div>
                  <div className={`flex items-center space-x-1 ${getSentimentColor(article.sentiment)}`}>
                    {getSentimentIcon(article.sentiment)}
                    <span className="capitalize">{article.sentiment}</span>
                  </div>
                </div>
                
                <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
                  {article.title}
                </h4>
                
                <p className="text-xs text-muted-foreground line-clamp-3">
                  {article.summary}
                </p>
                
                <div className="flex items-center justify-between pt-2">
                  <Badge variant="outline" className="text-xs">
                    {article.source}
                  </Badge>
                  
                  <Button size="sm" variant="ghost" className="h-8 px-2">
                    <ExternalLink className="h-3 w-3 mr-1" />
                    <span className="text-xs">Ler mais</span>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
      
      {mockNews.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">Nenhuma notícia disponível para {cryptoName}</p>
        </div>
      )}
    </div>
  );
};