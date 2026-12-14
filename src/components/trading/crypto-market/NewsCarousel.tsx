import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, Calendar, TrendingUp, TrendingDown, AlertCircle, RefreshCw } from "lucide-react";
import { fetchCryptoNews, ProcessedNewsArticle } from "@/services/crypto/cryptoNewsApi";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

interface NewsCarouselProps {
  cryptoSymbol: string;
  cryptoName: string;
}


export const NewsCarousel: React.FC<NewsCarouselProps> = ({
  cryptoSymbol,
  cryptoName
}) => {
  const { locale, t } = useLanguage();
  const dateLocale = intlLocale(locale);
  const [news, setNews] = useState<ProcessedNewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch news data
  const loadNews = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const newsData = await fetchCryptoNews(cryptoSymbol, locale === "en" ? "en" : "pt");
      setNews(newsData);
    } catch (err) {
      console.error('Error loading news:', err);
      setError(t("news.loadError"));
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load and auto-refresh
  useEffect(() => {
    loadNews();
    
    // Auto-refresh every 10 minutes
    const interval = setInterval(loadNews, 10 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [cryptoSymbol, locale]);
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
      case 'negative':
        return <TrendingDown className="h-3 w-3" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-5 w-12" />
        </div>
        
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex space-x-4 pb-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="w-80 flex-none">
                <Skeleton className="aspect-video w-full" />
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                  <div className="flex items-center justify-between pt-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t("news.recentTitle")}</h3>
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" className="text-xs">
            {cryptoSymbol}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadNews}
            disabled={isLoading}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-center py-8 text-center">
          <div className="space-y-2">
            <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={loadNews}>
              {t("news.retry")}
            </Button>
          </div>
        </div>
      )}

      {!error && (
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex space-x-4 pb-4">
            {news.map((article) => (
              <Card 
                key={article.id} 
                className="w-80 flex-none hover:shadow-lg transition-shadow cursor-pointer group"
              >
                <div className="aspect-video w-full overflow-hidden rounded-t-lg">
                  <img
                    src={article.imageUrl}
                    alt={article.title}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?w=300&h=160&fit=crop';
                    }}
                  />
                </div>
                
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(article.date).toLocaleDateString(dateLocale)}</span>
                    </div>
                    <div className={`flex items-center space-x-1 ${getSentimentColor(article.sentiment)}`}>
                      {getSentimentIcon(article.sentiment)}
                      <span className="capitalize">{article.sentiment === 'positive' ? t("news.sentimentPositive") : article.sentiment === 'negative' ? t("news.sentimentNegative") : t("news.sentimentNeutral")}</span>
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
                    
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-8 px-2"
                      onClick={() => article.url !== '#' && window.open(article.url, '_blank')}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      <span className="text-xs">{t("news.readMore")}</span>
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      )}
      
      {!isLoading && !error && news.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">{t("news.emptyFor")} {cryptoName}</p>
        </div>
      )}
    </div>
  );
};