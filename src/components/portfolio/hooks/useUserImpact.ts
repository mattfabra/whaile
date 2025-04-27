
import { useState, useEffect } from 'react';

interface UserImpact {
  co2Neutralized: number;
  treesContribution: number;
  energyContribution: number;
  hasEcoMode: boolean;
  rank: number;
  totalUsers: number;
}

export const useUserImpact = () => {
  const [userImpact, setUserImpact] = useState<UserImpact>({
    co2Neutralized: 1.2,
    treesContribution: 0.05,
    energyContribution: 3.5,
    hasEcoMode: false,
    rank: 246,
    totalUsers: 1240
  });

  useEffect(() => {
    const simulatedDelay = setTimeout(() => {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        if (userData.ecoMode) {
          setUserImpact(prev => ({
            ...prev,
            hasEcoMode: true,
            co2Neutralized: prev.co2Neutralized * 1.5,
            treesContribution: prev.treesContribution * 1.5,
            energyContribution: prev.energyContribution * 1.5,
            rank: Math.max(prev.rank - 50, 1)
          }));
        }
      }
    }, 500);
    
    return () => clearTimeout(simulatedDelay);
  }, []);

  return userImpact;
};
