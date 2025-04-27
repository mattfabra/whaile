
export const useSwapEvents = () => {
  const dispatchSwapEvents = (
    source: string,
    details: {
      fromCrypto: string;
      toCrypto: string;
      fromAmount: number;
      toAmount: number;
      usdValue: number;
      fullSwap: boolean;
      timestamp?: number;
    }
  ) => {
    const portfolioUpdateEvent = new CustomEvent('portfolio-updated', {
      detail: { 
        source: source,
        ...details,
        timestamp: details.timestamp || Date.now()
      }
    });
    window.dispatchEvent(portfolioUpdateEvent);
  };

  return { dispatchSwapEvents };
};
