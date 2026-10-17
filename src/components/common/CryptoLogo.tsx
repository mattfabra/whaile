
import React, { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveToken, resolveTokenAsync, subscribeTokenCache, getTokenCacheVersion } from '@/services/solana/jupiterTokenCache';
import { getLogoForSymbol } from "@/config/tokenLogos";
import { XSTOCKS } from "@/config/xstocks";

interface CryptoLogoProps {
  symbol: string;
  image?: string;
  logoURI?: string;
  mint?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

// Cache de imagens global para evitar re-downloads
const imageCache: Record<string, boolean> = {};

export const CryptoLogo: React.FC<CryptoLogoProps> = ({
  symbol,
  image: imageProp,
  logoURI,
  mint,
  size = "md",
  className = "",
}) => {
  const version = useSyncExternalStore(subscribeTokenCache, getTokenCacheVersion);
  useEffect(() => { if (mint) void resolveTokenAsync(mint); }, [mint]);
  // Ordem de tentativa: para xStocks, a imagem oficial cadastrada no
  // catálogo vem primeiro (a lista da Jupiter traz links quebrados para
  // várias ações). Depois a imagem recebida e o mapa de logos conhecidos.
  const candidates = useMemo(() => {
    const up = (symbol || "").toUpperCase();
    const xstockLogo = XSTOCKS.find((s) => s.symbol.toUpperCase() === up)?.logoURI;
    const cachedLogo = mint ? resolveToken(mint).logoURI : undefined;
    const list = [logoURI, cachedLogo, xstockLogo, imageProp, getLogoForSymbol(symbol)].filter(
      (u): u is string => !!u && /^(https?:\/\/|\/)/i.test(u),
    );
    return Array.from(new Set(list));
  }, [symbol, imageProp, logoURI, mint, version]);

  const [index, setIndex] = useState(0);
  const image = candidates[index];
  const [loading, setLoading] = useState(!imageCache[image || ""]);
  const error = !image;

  // Cada troca de moeda reinicia a busca pela primeira imagem disponível.
  useEffect(() => {
    setIndex(Math.max(0, candidates.findIndex(url => imageCache[url] !== false)));
  }, [candidates]);

  useEffect(() => {
    setLoading(!!image && imageCache[image] !== true);
  }, [image]);

  const getSize = () => {
    switch (size) {
      case "sm": return "w-5 h-5";
      case "lg": return "w-8 h-8";
      case "md":
      default: return "w-6 h-6";
    }
  };

  const handleLoad = () => {
    setLoading(false);
    if (image) imageCache[image] = true;
  };

  // Em caso de falha, passa para a próxima imagem da lista.
  const handleError = () => {
    if (image) imageCache[image] = false;
    setIndex((i) => i + 1);
  };

  // Timeout de 8s por imagem: se não carregar, tenta a próxima.
  useEffect(() => {
    if (!image || !loading) return;
    const timer = setTimeout(handleError, 8000);
    return () => clearTimeout(timer);
  }, [image, loading]);

  const sizeClasses = getSize();

  return (
    <div className={`relative ${sizeClasses} ${className}`}>
      {loading && !error && (
        <div className="absolute inset-0">
          <Skeleton className={`${sizeClasses} rounded-full`} />
        </div>
      )}

      {error ? (
        <div className={`${sizeClasses} bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold`}>
          <span className="text-foreground">{(symbol || '?').slice(0, 1).toUpperCase()}</span>
        </div>
      ) : (
        <img
          key={image}
          src={image}
          alt={symbol}
          className={`${sizeClasses} rounded-full object-contain`}
          style={{ opacity: loading ? 0 : 1 }}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      )}
    </div>
  );
};
