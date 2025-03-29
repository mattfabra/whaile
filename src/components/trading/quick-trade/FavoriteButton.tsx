
import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/useFavorites";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface FavoriteButtonProps {
  symbol: string;
  className?: string;
}

export const FavoriteButton: React.FC<FavoriteButtonProps> = ({ 
  symbol,
  className = ""
}) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [isFav, setIsFav] = useState(false);
  
  // Inicializar o estado com o valor atual
  useEffect(() => {
    if (symbol) {
      setIsFav(isFavorite(symbol));
    }
  }, [symbol, isFavorite]);
  
  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation(); // Evitar a propagação do evento para os elementos pai
    
    if (symbol) {
      const newStatus = toggleFavorite(symbol);
      setIsFav(newStatus);
    }
  };
  
  if (!symbol) return null;
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={`p-0 h-6 w-6 ${className}`}
            onClick={handleToggleFavorite}
          >
            <Star 
              className={`h-4 w-4 transition-all duration-300 ${
                isFav 
                  ? 'fill-yellow-400 text-yellow-400' 
                  : 'text-muted-foreground hover:text-foreground'
              }`} 
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right">
          <p>{isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
