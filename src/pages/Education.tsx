
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SearchBar } from "@/components/education/SearchBar";
import { ExperienceLevelFilter } from "@/components/education/ExperienceLevelFilter";
import { ContentTabs } from "@/components/education/ContentTabs";
import { AlfredHelpSection } from "@/components/education/AlfredHelpSection";
import { EducationHeader } from "@/components/education/EducationHeader";
import { 
  courses, 
  articles, 
  videos, 
  getLevelBadgeClass,
  experienceLevelLabels 
} from "@/components/education/educationData";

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
      <main className="max-w-3xl mx-auto">
        <EducationHeader handleBack={handleBack} />
        
        <SearchBar 
          searchQuery={searchQuery} 
          setSearchQuery={setSearchQuery} 
        />

        <ExperienceLevelFilter
          experienceLevel={experienceLevel}
          setExperienceLevel={setExperienceLevel}
          experienceLevelLabels={experienceLevelLabels}
        />
        
        <ContentTabs
          filteredCourses={filteredCourses}
          filteredArticles={filteredArticles}
          filteredVideos={filteredVideos}
          getLevelBadgeClass={getLevelBadgeClass}
          experienceLevelLabels={experienceLevelLabels}
          openExternalLink={openExternalLink}
        />
        
        {/* O botão flutuante do Alfred substitui a seção estática */}
      </main>
      
      {/* Botão flutuante do Alfred que acompanha a rolagem */}
      <AlfredHelpSection />
    </div>
  );
};

export default EducationPage;
