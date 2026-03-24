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
    const interval = setInterval(fetchRate, 5 * 60 * 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  return { rate, isLoading };
};
