import React, { useMemo } from 'react';

interface GhostTextConfig {
  type: 'swap' | 'loan' | 'staking' | 'insurance' | 'default';
  parts: string[];
}

interface IntelligentGhostTextProps {
  inputValue: string;
  className?: string;
}

const GHOST_TEXT_CONFIGS: Record<string, GhostTextConfig> = {
  swap: {
    type: 'swap',
    parts: ['quantidade', 'token de origem', 'para', 'token de destino']
  },
  loan: {
    type: 'loan', 
    parts: ['valor desejado', 'token a tomar', 'colateral']
  },
  borrow: {
    type: 'loan',
    parts: ['valor desejado', 'token a tomar', 'colateral'] 
  },
  emprestimo: {
    type: 'loan',
    parts: ['valor desejado', 'token a tomar', 'colateral']
  },
  emprestar: {
    type: 'loan',
    parts: ['valor desejado', 'token a tomar', 'colateral']
  },
  stake: {
    type: 'staking',
    parts: ['quantidade', 'token para stake']
  },
  staking: {
    type: 'staking', 
    parts: ['quantidade', 'token para stake']
  },
  seguro: {
    type: 'insurance',
    parts: ['valor da cobertura', 'token de pagamento']
  },
  insurance: {
    type: 'insurance',
    parts: ['valor da cobertura', 'token de pagamento']
  }
};

const DEFAULT_CONFIG: GhostTextConfig = {
  type: 'default',
  parts: ['swap', 'staking', 'emprestar', 'tomar emprestado', 'seguro...']
};

export function IntelligentGhostText({ inputValue, className = '' }: IntelligentGhostTextProps) {
  const ghostTextState = useMemo(() => {
    if (!inputValue.trim()) {
      return {
        config: DEFAULT_CONFIG,
        visibleParts: DEFAULT_CONFIG.parts,
        completedParts: 0
      };
    }

    // Detect intent from input
    let detectedConfig: GhostTextConfig | null = null;
    for (const [keyword, config] of Object.entries(GHOST_TEXT_CONFIGS)) {
      if (inputValue.toLowerCase().includes(keyword)) {
        detectedConfig = config;
        break;
      }
    }

    if (!detectedConfig) {
      return { config: DEFAULT_CONFIG, visibleParts: [], completedParts: 0 };
    }

    // Analyze input to determine completed parts
    const tokens = inputValue.toLowerCase().split(/\s+/);
    let completedParts = 0;

    if (detectedConfig.type === 'swap') {
      // For swap: look for number, token, "para"/"to", another token
      if (tokens.some(t => /^\d+/.test(t))) completedParts++; // quantidade
      if (tokens.some(t => t.length >= 2 && !['para', 'to', 'swap'].includes(t) && !/^\d+$/.test(t))) completedParts++; // token origem
      if (tokens.some(t => ['para', 'to'].includes(t))) completedParts++; // "para"
      if (completedParts >= 3 && tokens.length > 3) completedParts++; // token destino
    } else if (detectedConfig.type === 'loan') {
      // For loan: look for number, token, "colateral"
      if (tokens.some(t => /^\d+/.test(t))) completedParts++; // valor
      if (tokens.some(t => t.length >= 2 && !['emprestimo', 'emprestar', 'tomar', 'colateral', 'com'].includes(t) && !/^\d+$/.test(t))) completedParts++; // token
      if (tokens.some(t => ['colateral', 'com'].includes(t))) completedParts++; // colateral
    } else if (detectedConfig.type === 'staking') {
      // For staking: look for number, token
      if (tokens.some(t => /^\d+/.test(t))) completedParts++; // quantidade
      if (tokens.some(t => t.length >= 2 && !['stake', 'staking'].includes(t) && !/^\d+$/.test(t))) completedParts++; // token
    } else if (detectedConfig.type === 'insurance') {
      // For insurance: look for number, token
      if (tokens.some(t => /^\d+/.test(t))) completedParts++; // valor
      if (tokens.some(t => t.length >= 2 && !['seguro', 'insurance'].includes(t) && !/^\d+$/.test(t))) completedParts++; // token
    }

    const visibleParts = detectedConfig.parts.slice(completedParts);

    return {
      config: detectedConfig,
      visibleParts,
      completedParts
    };
  }, [inputValue]);

  if (ghostTextState.visibleParts.length === 0) {
    return null;
  }

  const ghostText = ghostTextState.visibleParts.join(' • ');

  return (
    <div 
      className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center transition-all duration-300 ease-out ${className}`}
      style={{ zIndex: 1 }}
    >
      {/* Invisible span to match the width of user input */}
      <span className="invisible whitespace-pre">{inputValue}</span>
      {/* Visible ghost text */}
      <span className="text-muted-foreground/30 whitespace-nowrap animate-fade-in">
        {ghostTextState.config.type !== 'default' && inputValue.trim() && ' • '}
        {ghostText}
      </span>
    </div>
  );
}