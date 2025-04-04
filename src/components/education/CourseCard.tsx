
import { BookOpen, Clock, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface CourseCardProps {
  course: {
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

export const CourseCard = ({ 
  course, 
  getLevelBadgeClass, 
  experienceLevelLabels, 
  openExternalLink 
}: CourseCardProps) => {
  return (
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
  );
};
