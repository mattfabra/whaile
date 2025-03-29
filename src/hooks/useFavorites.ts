
import { useState, useEffect, useCallback } from 'react';
import { 
  loadFavorites, 
  saveFavorites, 
  toggleFavorite as toggleFavoriteService,
  isFavorite as isFavoriteService
} from '@/services/crypto/favoritesService';

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<string[]>([]);
  
  // Carregar favoritos ao inicializar o componente
  useEffect(() => {
    setFavorites(loadFavorites());
  }, []);
  
  // Verificar se uma criptomoeda está nos favoritos
  const isFavorite = useCallback((symbol: string) => {
    return favorites.includes(symbol);
  }, [favorites]);
  
  // Alternar o status de favorito de uma criptomoeda
  const toggleFavorite = useCallback((symbol: string) => {
    const isFav = isFavoriteService(symbol);
    const newValue = toggleFavoriteService(symbol);
    setFavorites(loadFavorites());
    return newValue;
  }, []);
  
  return {
    favorites,
    isFavorite,
    toggleFavorite,
  };
};
