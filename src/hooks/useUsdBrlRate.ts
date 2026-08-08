import { useState, useEffect } from 'react';

export const useUsdBrlRate = () => {
  const [rate, setRate] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchRate = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
        const data = await res.json();
        if (!cancelled && data?.USDBRL?.bid) {
          setRate(parseFloat(data.USDBRL.bid));
        }
      } catch (err) {
        console.warn('[USD-BRL] Failed to fetch rate:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchRate();
    // Enquanto ainda não há cotação, tenta novamente rapidamente. Depois de
    // carregar, mantém a atualização normal a cada cinco minutos.
    const retry = setInterval(() => {
      if (!cancelled && rate === null) void fetchRate();
    }, 4000);
    const interval = setInterval(fetchRate, 5 * 60 * 1000);
    return () => { cancelled = true; clearInterval(retry); clearInterval(interval); };
  }, [rate]);

  return { rate, isLoading };
};
