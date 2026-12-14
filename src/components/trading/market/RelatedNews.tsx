import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchCryptoNews, type ProcessedNewsArticle } from "@/services/crypto/cryptoNewsApi";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { intlLocale } from "@/lib/i18n/messages";

const NewsItem = ({ article }: { article: ProcessedNewsArticle }) => {
  const { locale, t } = useLanguage();
  return (
    <div className="w-[220px] flex-shrink-0 rounded-lg bg-muted/50 p-4">
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span>{article.source}</span>
        <span>•</span>
        <time dateTime={article.date}>{new Date(article.date).toLocaleDateString(intlLocale(locale))}</time>
      </div>
      <p className="mb-3 text-sm font-semibold leading-snug text-card-foreground">{article.title}</p>
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center text-xs font-semibold text-primary hover:underline"
      >
        {t("relatedNews.readArticle")} <ArrowRight className="ml-1 h-3 w-3" />
      </a>
    </div>
  );
};

export const RelatedNews = ({ symbol }: { symbol: string }) => {
  const { t, locale } = useLanguage();
  const [news, setNews] = useState<ProcessedNewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setNews([]);
    fetchCryptoNews(symbol, locale === "en" ? "en" : "pt")
      .then((items) => {
        if (!cancelled) setNews(items.slice(0, 8));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, locale]);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{t("relatedNews.title")}</h3>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon"
            type="button"
            aria-label={t("relatedNews.prev")}
            onClick={() => scrollBy(-240)}
            className="rounded-full border bg-background p-1 hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon"
            type="button"
            aria-label={t("relatedNews.next")}
            onClick={() => scrollBy(240)}
            className="rounded-full border bg-background p-1 hover:bg-muted"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div ref={scrollRef} className="flex gap-4 overflow-x-auto pb-2">
        {isLoading && news.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">{t("relatedNews.loading")}</p>
        ) : news.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">{t("relatedNews.empty")}</p>
        ) : (
          news.map((article) => <NewsItem key={article.id} article={article} />)
        )}
      </div>
    </motion.div>
  );
};

export default RelatedNews;
