
import React, { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Coins } from "lucide-react";
import { getLogoForSymbol } from "@/config/tokenLogos";

interface CryptoLogoProps {
  symbol: string;
  image?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

// Cache de imagens global para evitar re-downloads
const imageCache: Record<string, boolean> = {};

export const CryptoLogo: React.FC<CryptoLogoProps> = ({
  symbol,
  image: imageProp,
  size = "md",
  className = "",
}) => {
  // Fallback para logos conhecidos (cripto + ações tokenizadas) quando
  // a API de preços não devolve o campo `image`.
  const image = imageProp || getLogoForSymbol(symbol);
  const [loading, setLoading] = useState(!imageCache[image || ""]);
  const [error, setError] = useState(!image || imageCache[image] === false);

  // Cada troca de moeda precisa reavaliar a imagem. Sem isso, um erro da
  // moeda anterior permanecia no componente e escondia o logo seguinte.
  useEffect(() => {
    if (!image) {
      setLoading(false);
      setError(true);
      return;
    }
    const cached = imageCache[image];
    setLoading(cached !== true);
    setError(cached === false);
  }, [image]);

  // Determinar tamanhos com base no prop size
  const getSize = () => {
    switch (size) {
      case "sm": return "w-5 h-5";
      case "lg": return "w-8 h-8";
      case "md":
      default: return "w-6 h-6";
    }
  };

  // Função para lidar com o carregamento bem-sucedido da imagem
  const handleLoad = () => {
    setLoading(false);
    if (image) {
      imageCache[image] = true;
    }
  };

  // Função para lidar com erros de carregamento da imagem
  const handleError = () => {
    setLoading(false);
    setError(true);
    if (image) {
      imageCache[image] = false;
    }
  };

  // Verificar cache ao montar + timeout de 5s
  useEffect(() => {
    if (image && imageCache[image] === true) {
      setLoading(false);
      setError(false);
      return;
    }
    if (!image) return;
    const timer = setTimeout(() => {
      if (loading) {
        setLoading(false);
        setError(true);
        imageCache[image] = false;
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [image, loading]);

  const sizeClasses = getSize();
  
  return (
    <div className={`relative ${sizeClasses} ${className}`}>
      {loading && (
        <div className="absolute inset-0">
          <Skeleton className={`${sizeClasses} rounded-full`} />
        </div>
      )}
      
      {error ? (
        <div className={`${sizeClasses} bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold`}>
          <Coins className="w-3/5 h-3/5 text-muted-foreground" />
        </div>
      ) : (
        image && (
          <img
            src={image}
            alt={symbol}
            className={`${sizeClasses} rounded-full object-contain`}
            style={{ opacity: loading ? 0 : 1 }}
            onLoad={handleLoad}
            onError={handleError}
            loading="lazy"
          />
        )
      )}
    </div>
  );
};
