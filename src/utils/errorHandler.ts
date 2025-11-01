import { toast } from 'sonner';
import { analyticsService } from '@/services/monitoring/analyticsService';

export class AppError extends Error {
  constructor(
    message: string,
    public code?: string,
    public context?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const handleError = (
  error: unknown,
  context?: string,
  showToast: boolean = true
): void => {
  let errorMessage = 'An unexpected error occurred';
  let errorStack: string | undefined;

  if (error instanceof AppError) {
    errorMessage = error.message;
    errorStack = error.stack;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorStack = error.stack;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  console.error(`[Error${context ? ` - ${context}` : ''}]:`, errorMessage, errorStack);

  // Track error
  analyticsService.trackError(errorMessage, errorStack, context);

  // Show user-friendly toast
  if (showToast) {
    const userMessage = getUserFriendlyErrorMessage(errorMessage);
    toast.error(userMessage);
  }
};

const getUserFriendlyErrorMessage = (error: string): string => {
  const errorMap: Record<string, string> = {
    'Pool not found': 'This trading pair is not available. Please try different tokens.',
    'Insufficient liquidity': 'There is not enough liquidity for this trade. Try a smaller amount.',
    'Slippage tolerance exceeded': 'Price moved too much. Please increase slippage tolerance or try again.',
    'Rate limit exceeded': 'Too many requests. Please wait a moment and try again.',
    'User not authenticated': 'Please log in to continue.',
    'Authorization header required': 'Session expired. Please log in again.',
    'Invalid amount': 'Please enter a valid amount.',
    'Network error': 'Connection problem. Please check your internet and try again.',
  };

  for (const [key, message] of Object.entries(errorMap)) {
    if (error.toLowerCase().includes(key.toLowerCase())) {
      return message;
    }
  }

  return 'Something went wrong. Please try again.';
};

export const withErrorHandling = <T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: string
): T => {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      handleError(error, context);
      throw error;
    }
  }) as T;
};
