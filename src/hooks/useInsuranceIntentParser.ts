// Insurance intent parsing hook for natural language processing
import { useEffect, useState } from 'react';
import { Asset } from '@/types/wallet';
import { RiskType } from '@/services/insurance/types';

interface InsuranceIntent {
  coverageAmount?: number;
  riskType?: RiskType;
  duration?: number; // in days
  paymentToken?: string;
  insuranceType?: 'blockchain' | 'p2p';
  validationResult?: {
    hasAmount: boolean;
    hasRiskType: boolean;
    hasDuration: boolean;
    hasPaymentToken: boolean;
    isComplete: boolean;
  };
  isGenericCommand?: boolean; // true for "seguro blockchain" or "seguro p2p"
}

// Helper function to detect if input is a question vs a command
const isQuestion = (text: string): boolean => {
  const lowerText = text.toLowerCase().trim();
  
  // Strong question indicators that should always be treated as questions
  const strongQuestionWords = ['como', 'o que', 'quando', 'por que', 'por quê', 'qual', 'onde', 'what', 'how', 'when', 'why', 'where', 'which'];
  const hasStrongQuestionWord = strongQuestionWords.some(word => lowerText.includes(word));
  
  // Question patterns that indicate informational requests
  const questionPatterns = [
    'como funciona',
    'o que é',
    'o que significa',
    'serve para',
    'explica',
    'explicar',
    'pode explicar',
    'me explica',
    'queria saber',
    'gostaria de saber',
    'posso saber',
    'consegue explicar'
  ];
  
  const hasQuestionPattern = questionPatterns.some(pattern => lowerText.includes(pattern));
  
  // Check for question mark
  const hasQuestionMark = text.includes('?');
  
  // Enhanced detection: if it has a strong question word OR a clear question pattern OR question mark
  const isDefinitelyQuestion = hasStrongQuestionWord || hasQuestionPattern || hasQuestionMark;
  
  // Additional check: if text contains question words with informational context
  const informationalContext = lowerText.includes('funciona') || lowerText.includes('significa') || lowerText.includes('serve');
  const hasQuestionContext = hasStrongQuestionWord && informationalContext;
  
  return isDefinitelyQuestion || hasQuestionContext;
};

export const useInsuranceIntentParser = (inputValue: string, userAssets?: Asset[]): InsuranceIntent | null => {
  const [parsedIntent, setParsedIntent] = useState<InsuranceIntent | null>(null);

  useEffect(() => {
    const parseIntent = (): InsuranceIntent | null => {
      if (!inputValue || inputValue.trim().length === 0) {
        return null;
      }

      const text = inputValue.toLowerCase().trim();
      
      // Return null early if it's a question
      if (isQuestion(inputValue)) {
        console.log('❓ Question detected, skipping insurance parsing');
        return null;
      }
      
      console.log('🛡️ Parsing insurance intent for:', text);

      // Check for generic insurance commands first
      const genericBlockchainMatch = /seguro\s+blockchain/i.test(text);
      const genericP2PMatch = /seguro\s+p2p/i.test(text);
      
      if (genericBlockchainMatch) {
        console.log('🎯 Generic blockchain insurance command detected');
        return {
          insuranceType: 'blockchain',
          isGenericCommand: true,
          validationResult: {
            hasAmount: false,
            hasRiskType: false,
            hasDuration: false,
            hasPaymentToken: false,
            isComplete: false
          }
        };
      }

      if (genericP2PMatch) {
        console.log('🎯 Generic P2P insurance command detected');
        return {
          insuranceType: 'p2p',
          isGenericCommand: true,
          validationResult: {
            hasAmount: false,
            hasRiskType: false,
            hasDuration: false,
            hasPaymentToken: false,
            isComplete: false
          }
        };
      }

      // Check if text contains insurance-related keywords
      const insuranceKeywords = ['seguro', 'proteção', 'protecao', 'cobertura', 'insurance', 'coverage'];
      const hasInsuranceKeyword = insuranceKeywords.some(keyword => text.includes(keyword));
      
      if (!hasInsuranceKeyword) {
        console.log('❌ No insurance keywords found');
        return null;
      }

      console.log('✅ Insurance keywords detected');

      // Initialize intent object
      let intent: InsuranceIntent = {};

      // Determine insurance type based on context
      const blockchainKeywords = ['blockchain', 'defi', 'smart contract', 'oracle', 'chave privada'];
      const p2pKeywords = ['p2p', 'peer', 'pool', 'contribui'];
      
      // Specific risk types that should always go to blockchain insurance
      const blockchainRiskTypes = ['voo', 'flight', 'atraso', 'delay', 'cancelamento', 'aereo', 'smart contract', 'contrato inteligente', 'hack', 'oracle', 'preço', 'price', 'feed', 'dados', 'chave', 'key', 'senha', 'acesso', 'wallet', 'perdida'];
      
      const hasBlockchainKeyword = blockchainKeywords.some(keyword => text.includes(keyword));
      const hasP2PKeyword = p2pKeywords.some(keyword => text.includes(keyword));
      const hasBlockchainRiskType = blockchainRiskTypes.some(keyword => text.includes(keyword));
      
      if (hasBlockchainKeyword || (hasBlockchainRiskType && !hasP2PKeyword)) {
        intent.insuranceType = 'blockchain';
        console.log('🔗 Blockchain insurance type detected (keyword or risk type match)');
      } else if (hasP2PKeyword && !hasBlockchainKeyword && !hasBlockchainRiskType) {
        intent.insuranceType = 'p2p';
        console.log('👥 P2P insurance type detected');
      } else {
        // Default to blockchain if ambiguous
        intent.insuranceType = 'blockchain';
        console.log('❓ Ambiguous type, defaulting to blockchain');
      }

      // Extract coverage amount
      const amountMatches = text.match(/(\d+(?:[.,]\d+)?)\s*(?:usd[tc]?|dólares?|reais?|r\$|\$)/i);
      if (amountMatches) {
        intent.coverageAmount = parseFloat(amountMatches[1].replace(',', '.'));
        console.log('💰 Coverage amount found:', intent.coverageAmount);
      }

      // Extract risk type synonyms
      const riskTypeMappings = {
        smartContract: ['smart contract', 'contrato inteligente', 'defi', 'protocolo', 'hack'],
        flightDelay: ['voo', 'flight', 'atraso', 'delay', 'cancelamento', 'aereo'],
        privateKeyLoss: ['chave', 'key', 'senha', 'acesso', 'wallet', 'perdida'],
        oracleFailure: ['oracle', 'preço', 'price', 'feed', 'dados']
      };

      for (const [riskType, keywords] of Object.entries(riskTypeMappings)) {
        if (keywords.some(keyword => text.includes(keyword))) {
          intent.riskType = riskType as RiskType;
          console.log(`🎯 Risk type detected: ${riskType}`);
          break;
        }
      }

      // Extract duration
      const durationPatterns = [
        /(\d+)\s*(?:dias?|days?)/i,
        /(\d+)\s*(?:meses?|months?)/i,
        /(\d+)\s*(?:anos?|years?)/i
      ];

      for (const pattern of durationPatterns) {
        const match = text.match(pattern);
        if (match) {
          let days = parseInt(match[1]);
          if (text.includes('mes') || text.includes('month')) {
            days *= 30;
          } else if (text.includes('ano') || text.includes('year')) {
            days *= 365;
          }
          intent.duration = days;
          console.log('📅 Duration found:', days, 'days');
          break;
        }
      }

      // Extract payment token
      const tokenPatterns = [
        /(?:em|com|usando|pagar.*?com|pay.*?with)\s+(usdt|usdc|dai|btc|eth|bnb|avax|sol|ada|xrp|dot|matic)/i,
        /(\d+(?:[.,]\d+)?)\s+(usdt|usdc|dai|btc|eth|bnb)/i
      ];

      for (const pattern of tokenPatterns) {
        const match = text.match(pattern);
        if (match) {
          const tokenIndex = match[2] ? 2 : 1;
          intent.paymentToken = match[tokenIndex].toUpperCase();
          console.log('💳 Payment token found:', intent.paymentToken);
          break;
        }
      }

      // Validation result
      const hasAmount = !!intent.coverageAmount && intent.coverageAmount > 0;
      const hasRiskType = !!intent.riskType;
      const hasDuration = !!intent.duration && intent.duration > 0;
      const hasPaymentToken = !!intent.paymentToken;

      intent.validationResult = {
        hasAmount,
        hasRiskType,
        hasDuration,
        hasPaymentToken,
        isComplete: hasAmount && hasRiskType && hasDuration && hasPaymentToken
      };

      console.log('🔍 Intent validation:', intent.validationResult);

      // Basic validation against user assets if available
      if (userAssets && intent.paymentToken) {
        const hasPaymentAsset = userAssets.some(asset => 
          asset.symbol.toUpperCase() === intent.paymentToken && asset.amount > 0
        );
        
        if (!hasPaymentAsset) {
          console.log(`❌ User doesn't have ${intent.paymentToken} for payment`);
        }
      }

      return intent;
    };

    const newIntent = parseIntent();
    setParsedIntent(newIntent);
  }, [inputValue, userAssets]);

  return parsedIntent;
};