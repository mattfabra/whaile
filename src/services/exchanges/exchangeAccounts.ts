import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
export type ExchangeProvider = "coinbase" | "binance";
export type ExchangeBalance = { currency: string; available: string; held: string };
export type ExchangeAccount = { provider: ExchangeProvider; balances: ExchangeBalance[]; at?: string; error?: string };
export type ExchangeReview = { id: string; provider: ExchangeProvider; asset: string; product: string; quote: string; amount: string; estimatedQuantity: string; estimatedFee: string; expiresAt: string; status: string };
export async function exchangeRequest<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("exchange-accounts", { body });
  if (error) {
    let message = "Não foi possível consultar a corretora. Tente novamente.";
    if (error instanceof FunctionsHttpError) {
      const response = await error.context.json().catch(() => null);
      if (typeof response?.error === "string") message = response.error;
    }
    throw new Error(message);
  }
  return data as T;
}
export const notifyExchangeChange = () => window.dispatchEvent(new Event("whaile:exchange-connections"));