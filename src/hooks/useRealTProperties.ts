import { useState, useEffect } from 'react';

export interface RealTProperty {
  id: string;
  name: string;
  fullName: string;
  imageUrl: string;
  location: string;
  tokenPrice: number;
  annualYieldPercent: number;
  dailyYieldPerToken: number;
  totalTokens: number;
  availableTokens: number;
  contractAddress: string;
}

const FALLBACK_PROPERTIES: RealTProperty[] = [
  {
    id: 'realt-1',
    name: 'Casa em Detroit',
    fullName: 'Casa residencial em Detroit, Michigan',
    imageUrl: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=400&h=250&fit=crop',
    location: 'Detroit, Michigan',
    tokenPrice: 52.50,
    annualYieldPercent: 10.2,
    dailyYieldPerToken: 0.0147,
    totalTokens: 1000,
    availableTokens: 342,
    contractAddress: '',
  },
  {
    id: 'realt-2',
    name: 'Apartamento em Chicago',
    fullName: 'Apartamento residencial em Chicago, Illinois',
    imageUrl: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=250&fit=crop',
    location: 'Chicago, Illinois',
    tokenPrice: 65.00,
    annualYieldPercent: 9.5,
    dailyYieldPerToken: 0.0169,
    totalTokens: 800,
    availableTokens: 215,
    contractAddress: '',
  },
  {
    id: 'realt-3',
    name: 'Duplex em Toledo',
    fullName: 'Duplex residencial em Toledo, Ohio',
    imageUrl: 'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=400&h=250&fit=crop',
    location: 'Toledo, Ohio',
    tokenPrice: 10.50,
    annualYieldPercent: 11.8,
    dailyYieldPerToken: 0.0034,
    totalTokens: 2000,
    availableTokens: 890,
    contractAddress: '',
  },
];

export const useRealTProperties = () => {
  const [properties, setProperties] = useState<RealTProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchProperties = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch('https://api.realt.community/v1/token', {
          headers: { 'Accept': 'application/json' },
        });

        if (!res.ok) throw new Error(`API returned ${res.status}`);

        const data = await res.json();

        if (!cancelled && Array.isArray(data) && data.length > 0) {
          const mapped: RealTProperty[] = data
            .filter((t: any) => t.tokenPrice > 0 && t.annualPercentageYield > 0)
            .slice(0, 6)
            .map((t: any, idx: number) => ({
              id: t.uuid || `realt-api-${idx}`,
              name: t.shortName || t.fullName?.split(',')[0] || `Imóvel ${idx + 1}`,
              fullName: t.fullName || t.shortName || '',
              imageUrl: t.imageLink?.[0] || FALLBACK_PROPERTIES[0].imageUrl,
              location: [t.city, t.state].filter(Boolean).join(', ') || 'Estados Unidos',
              tokenPrice: t.tokenPrice,
              annualYieldPercent: t.annualPercentageYield,
              dailyYieldPerToken: (t.tokenPrice * (t.annualPercentageYield / 100)) / 365,
              totalTokens: t.totalTokens || 0,
              availableTokens: t.totalTokens || 0,
              contractAddress: t.xDaiContract || t.gnosisContract || '',
            }));

          setProperties(mapped);
        } else {
          throw new Error('No valid data');
        }
      } catch (err) {
        console.warn('[RealT] API unavailable, using fallback data:', err);
        if (!cancelled) {
          setProperties(FALLBACK_PROPERTIES);
          setError('Dados de exemplo — API temporariamente indisponível');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchProperties();
    return () => { cancelled = true; };
  }, []);

  return { properties, isLoading, error };
};
