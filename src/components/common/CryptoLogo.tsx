
import React, { useState, useEffect, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getLogoForSymbol } from "@/config/tokenLogos";
import { XSTOCKS, getXStockBySymbol } from "@/config/xstocks";
import { resolveToken } from "@/services/solana/jupiterTokenCache";
import { Coins } from "lucide-react";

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
  // Ordem de tentativa: para xStocks, a imagem oficial cadastrada no
  // catálogo vem primeiro (a lista da Jupiter traz links quebrados para
  // várias ações). Depois a imagem recebida e o mapa de logos conhecidos.
  const candidates = useMemo(() => {
    const up = (symbol || "").toUpperCase();
    // Ação: logo oficial da empresa, pelo símbolo do token, pelo ticker original ou pelo endereço.
    const xstockLogo = (getXStockBySymbol(up) || (mint ? XSTOCKS.find((s) => s.mint === mint) : undefined))?.logoURI;
    const mintLogo = mint ? resolveToken(mint).logoURI : undefined;
    // Logo cadastrado em alta resolução vem antes das imagens recebidas de listas externas.
    const preferredLogo = getLogoForSymbol(up);
    const list = [xstockLogo, preferredLogo, logoURI, imageProp, mintLogo, getLogoForSymbol(symbol)].filter(
      (u): u is string => !!u,
    );
    return Array.from(new Set(list)).filter((u) => imageCache[u] !== false);
  }, [symbol, imageProp, logoURI, mint]);

  const [index, setIndex] = useState(0);
  const image = candidates[index];
  const [loading, setLoading] = useState(!imageCache[image || ""]);
  const error = !image;

  // Cada troca de moeda reinicia a busca pela primeira imagem disponível.
  useEffect(() => {
    setIndex(0);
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
    const timer = setTimeout(() => setIndex((i) => i + 1), 8000);
    return () => clearTimeout(timer);
  }, [image, loading]);

  const sizeClasses = getSize();

  return (
    <div className={`relative aspect-square shrink-0 ${sizeClasses} ${className} !rounded-full overflow-hidden`}>
      {loading && !error && (
        <div className="absolute inset-0">
          <Skeleton className={`${sizeClasses} rounded-full`} />
        </div>
      )}

      {error ? (
        <div className={`${sizeClasses} flex items-center justify-center text-xs font-bold`}>
          {symbol ? (
            <span className="text-[0.55rem] leading-none text-primary">{symbol.replace(/^\$/, "").charAt(0).toUpperCase()}</span>
          ) : (
            <Coins className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
      ) : (
        <img
          key={image}
          src={image}
          alt={symbol}
          className={`${sizeClasses} aspect-square shrink-0 rounded-full overflow-hidden object-contain`}
          style={{ opacity: loading ? 0 : 1 }}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      )}
    </div>
  );
};
