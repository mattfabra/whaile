
// Chave para armazenamento no localStorage
const FAVORITES_STORAGE_KEY = 'whale_favorite_cryptos';

// Carregar favoritos do localStorage
export const loadFavorites = (): string[] => {
  try {
    const storedFavorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (storedFavorites) {
      return JSON.parse(storedFavorites);
    }
  } catch (error) {
    console.error("Error loading favorite cryptos:", error);
  }
  return [];
};

// Salvar favoritos no localStorage
export const saveFavorites = (favorites: string[]): void => {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch (error) {
    console.error("Error saving favorite cryptos:", error);
  }
};

// Adicionar uma criptomoeda aos favoritos
export const addFavorite = (symbol: string): string[] => {
  const currentFavorites = loadFavorites();
  if (!currentFavorites.includes(symbol)) {
    const newFavorites = [...currentFavorites, symbol];
    saveFavorites(newFavorites);
    return newFavorites;
  }
  return currentFavorites;
};

// Remover uma criptomoeda dos favoritos
export const removeFavorite = (symbol: string): string[] => {
  const currentFavorites = loadFavorites();
  const newFavorites = currentFavorites.filter(fav => fav !== symbol);
  saveFavorites(newFavorites);
  return newFavorites;
};

// Verificar se uma criptomoeda está nos favoritos
export const isFavorite = (symbol: string): boolean => {
  const currentFavorites = loadFavorites();
  return currentFavorites.includes(symbol);
};

// Alternar o status de favorito de uma criptomoeda
export const toggleFavorite = (symbol: string): boolean => {
  const isCurrentlyFavorite = isFavorite(symbol);
  if (isCurrentlyFavorite) {
    removeFavorite(symbol);
    return false;
  } else {
    addFavorite(symbol);
    return true;
  }
};
