import { useState, useEffect } from "react";

interface CustomToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  chainId: number;
  visible: boolean;
}

const STORAGE_KEY = "whaile_custom_tokens";

export function useCustomTokens() {
  const [tokens, setTokens] = useState<CustomToken[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setTokens(JSON.parse(stored));
      } catch (error) {
        console.error("Error loading custom tokens:", error);
      }
    }
  }, []);

  const saveToStorage = (data: CustomToken[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setTokens(data);
  };

  const addToken = (token: CustomToken) => {
    const exists = tokens.find(
      (t) => t.address.toLowerCase() === token.address.toLowerCase() && t.chainId === token.chainId
    );
    if (!exists) {
      saveToStorage([...tokens, token]);
    }
  };

  const removeToken = (address: string) => {
    saveToStorage(tokens.filter((t) => t.address.toLowerCase() !== address.toLowerCase()));
  };

  const toggleTokenVisibility = (address: string) => {
    saveToStorage(
      tokens.map((t) =>
        t.address.toLowerCase() === address.toLowerCase()
          ? { ...t, visible: !t.visible }
          : t
      )
    );
  };

  return {
    tokens,
    addToken,
    removeToken,
    toggleTokenVisibility,
  };
}
