
import { Film, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface VideoCardProps {
  video: {
    id: number;
    title: string;
    duration: string;
    description: string;
    link: string;
    level: string;
  };
  getLevelBadgeClass: (level: string) => string;
  experienceLevelLabels: Record<string, string>;
  openExternalLink: (url: string) => (e: React.MouseEvent) => void;
}

export const VideoCard = ({ 
  video, 
  getLevelBadgeClass, 
  experienceLevelLabels, 
  openExternalLink 
}: VideoCardProps) => {
  return (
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
  );
};
