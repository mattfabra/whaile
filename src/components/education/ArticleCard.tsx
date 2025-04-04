
import { Lightbulb, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface ArticleCardProps {
  article: {
    id: number;
    title: string;
    excerpt: string;
    link: string;
    level: string;
  };
  getLevelBadgeClass: (level: string) => string;
  experienceLevelLabels: Record<string, string>;
  openExternalLink: (url: string) => (e: React.MouseEvent) => void;
}

export const ArticleCard = ({ 
  article, 
  getLevelBadgeClass, 
  experienceLevelLabels, 
  openExternalLink 
}: ArticleCardProps) => {
  return (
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
  );
};
