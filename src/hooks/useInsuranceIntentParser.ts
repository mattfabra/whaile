import { useState, useEffect } from 'react';
import { Asset } from "@/types/wallet";

interface InsuranceIntent {
  coverageAmount: number;
  riskType: string;
  duration?: number; // in days
  paymentToken?: string;
  insuranceType: 'blockchain' | 'p2p';
  validationResult?: {
    canProceed: boolean;
    message?: string;
  };
}

export const useInsuranceIntentParser = (inputValue: string, userAssets?: Asset[]): InsuranceIntent | null => {
  const [intent, setIntent] = useState<InsuranceIntent | null>(null);

  useEffect(() => {
    const parseIntent = (text: string): InsuranceIntent | null => {
      const lowerText = text.toLowerCase().trim();
      
      // Check if it's an insurance intent
      const isInsurance = lowerText.includes('seguro') || 
                         lowerText.includes('insurance') || 
                         lowerText.includes('proteção') || 
                         lowerText.includes('cobertura') ||
                         lowerText.includes('ativar seguro') || 
                         lowerText.includes('comprar seguro') ||
                         lowerText.includes('contratar seguro') ||
                         lowerText.includes('fazer seguro');
      
      if (!isInsurance) return null;

      // Risk type mapping
      const riskTypes = {
        'smart contract': ['smart contract', 'contrato inteligente', 'falha de código', 'bug de contrato', 'falha de protocolo', 'hack de smart contract', 'contrato'],
        'flight': ['voo atrasado', 'atraso de voo', 'voos atrasados', 'flight delay', 'cancelamento de voo', 'voo cancelado', 'problema de voo', 'voos', 'voo'],
        'private key': ['chave perdida', 'perda de chave', 'private key', 'chaves privadas', 'senha perdida', 'wallet perdida', 'acesso perdido', 'chave', 'chaves'],
        'oracle': ['falha de oracle', 'oracle failure', 'dados incorretos', 'price feed', 'falha de dados', 'erro de preço', 'oracle']
      };

      // Extract coverage amount (supports USD, USDT, etc.)
      const amountPatterns = [
        /(\d+(?:[.,]\d+)?)\s*(?:mil\s+)?(?:usd|usdt|dólares?|dollars?)/i,
        /(\d+(?:[.,]\d+)?)\s*(?:mil\s+)?\$?/i,
        /\$\s*(\d+(?:[.,]\d+)?)/i
      ];

      let coverageAmount = 0;
      for (const pattern of amountPatterns) {
        const match = text.match(pattern);
        if (match) {
          let amount = parseFloat(match[1].replace(',', '.'));
          // Handle "mil" multiplier
          if (text.toLowerCase().includes('mil')) {
            amount *= 1000;
          }
          coverageAmount = amount;
          break;
        }
      }

      if (coverageAmount <= 0) return null;

      // Extract risk type
      let detectedRiskType = '';
      let insuranceType: 'blockchain' | 'p2p' = 'blockchain';
      
      for (const [riskKey, synonyms] of Object.entries(riskTypes)) {
        if (synonyms.some(synonym => lowerText.includes(synonym))) {
          detectedRiskType = riskKey;
          // Flight delays typically use P2P insurance
          if (riskKey === 'flight') {
            insuranceType = 'p2p';
          }
          break;
        }
      }

      if (!detectedRiskType) return null;

      // Extract duration in days
      let duration: number | undefined;
      const durationPatterns = [
        /(?:por|durante|prazo\s+de|período\s+de)\s+(\d+)\s+dias?/i,
        /(\d+)\s+dias?/i,
        /(\d+)\s+meses?/i,
        /(\d+)\s+anos?/i
      ];

      for (const pattern of durationPatterns) {
        const match = text.match(pattern);
        if (match) {
          let days = parseInt(match[1]);
          if (text.toLowerCase().includes('mês') || text.toLowerCase().includes('mes')) {
            days *= 30;
          } else if (text.toLowerCase().includes('ano')) {
            days *= 365;
          }
          duration = days;
          break;
        }
      }

      // Extract payment token
      let paymentToken: string | undefined;
      const tokenPatterns = [
        /(?:pagar\s+)?(?:em|com|usando)\s+(btc|eth|usdt|usdc|sol|ada|dot|avax)/i,
        /(?:payment\s+in|paid\s+with)\s+(btc|eth|usdt|usdc|sol|ada|dot|avax)/i,
        /seguro.*?(\d+(?:[.,]\d+)?)\s*(usd|usdt)\s+em\s+(btc|eth|sol|ada)/i
      ];

      for (const pattern of tokenPatterns) {
        const match = text.match(pattern);
        if (match) {
          // For the third pattern, payment token is in match[3]
          paymentToken = (match[3] || match[1]).toUpperCase();
          break;
        }
      }

      const result: InsuranceIntent = {
        coverageAmount,
        riskType: detectedRiskType,
        duration,
        paymentToken,
        insuranceType
      };

      // Basic validation if user assets are available
      if (userAssets && paymentToken) {
        const hasPaymentAsset = userAssets.some(asset => 
          asset.symbol.toUpperCase() === paymentToken && asset.amount > 0
        );
        
        if (!hasPaymentAsset) {
          result.validationResult = {
            canProceed: false,
            message: `Você não possui ${paymentToken} em sua carteira para pagamento.`
          };
        } else {
          result.validationResult = {
            canProceed: true
          };
        }
      }

      return result;
    };

    const newIntent = parseIntent(inputValue);
    setIntent(newIntent);
  }, [inputValue, userAssets]);

  return intent;
};