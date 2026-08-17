import { useSharedPoll } from '@/utils/sharedPoll';

const KEY = 'usd-brl-rate';
const INTERVAL_MS = 5 * 60 * 1000;

async function fetchUsdBrl(): Promise<number | null> {
  try {
    const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
    const data = await res.json();
    const bid = data?.USDBRL?.bid ? parseFloat(data.USDBRL.bid) : null;
    return bid && bid > 0 ? bid : null;
  } catch {
    return null;
  }
}

/**
 * Cotação USD-BRL compartilhada: um único fetch e um único timer para toda a
 * aplicação, independentemente de quantos componentes usarem o hook.
 */
export const useUsdBrlRate = () => {
  const rate = useSharedPoll<number>(KEY, fetchUsdBrl, INTERVAL_MS);
  return { rate, isLoading: rate === null };
};
