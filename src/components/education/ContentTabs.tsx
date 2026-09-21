
import { CourseCard } from "./CourseCard";
import { ArticleCard } from "./ArticleCard";
import { VideoCard } from "./VideoCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ContentTabsProps {
  filteredCourses: any[];
  filteredArticles: any[];
  filteredVideos: any[];
  getLevelBadgeClass: (level: string) => string;
  experienceLevelLabels: Record<string, string>;
  openExternalLink: (url: string) => (e: React.MouseEvent) => void;
}

export const ContentTabs = ({
  filteredCourses,
  filteredArticles,
  filteredVideos,
  getLevelBadgeClass,
  experienceLevelLabels,
  openExternalLink
}: ContentTabsProps) => {
  return (
    <Tabs defaultValue="courses">
      <TabsList className="grid w-full grid-cols-3 mb-6">
        <TabsTrigger value="courses">Cursos</TabsTrigger>
        <TabsTrigger value="articles">Artigos</TabsTrigger>
        <TabsTrigger value="videos">Vídeos</TabsTrigger>
      </TabsList>
      
      <TabsContent value="courses" className="space-y-6">
        {filteredCourses.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                getLevelBadgeClass={getLevelBadgeClass}
                experienceLevelLabels={experienceLevelLabels}
                openExternalLink={openExternalLink}
              />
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
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredArticles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                getLevelBadgeClass={getLevelBadgeClass}
                experienceLevelLabels={experienceLevelLabels}
                openExternalLink={openExternalLink}
              />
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                getLevelBadgeClass={getLevelBadgeClass}
                experienceLevelLabels={experienceLevelLabels}
                openExternalLink={openExternalLink}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Nenhum vídeo encontrado para sua pesquisa</p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
};
