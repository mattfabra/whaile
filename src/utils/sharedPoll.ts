/**
 * sharedPoll — agendador único de polling.
 *
 * Problema que resolve: vários componentes montando o mesmo hook criavam
 * um `setInterval` + fetch cada um. Aqui existe UM fetch e UM timer por
 * chave, com o resultado compartilhado entre todos os assinantes.
 *
 * Extras:
 *  - pausa quando a aba está oculta (retoma e revalida ao voltar);
 *  - entrega imediata do último valor conhecido (render otimista);
 *  - dedupe de chamadas concorrentes.
 *
 * Não altera nenhuma lógica de operação — só transporte/agendamento.
 */
import { useEffect, useState } from 'react';

type Listener<T> = (value: T) => void;

interface Poll<T> {
  value: T | null;
  at: number;
  timer: number | null;
  inflight: Promise<T | null> | null;
  listeners: Set<Listener<T | null>>;
  fetcher: () => Promise<T | null>;
  intervalMs: number;
}

const polls = new Map<string, Poll<any>>();

function tick<T>(poll: Poll<T>): Promise<T | null> {
  if (poll.inflight) return poll.inflight;
  poll.inflight = (async () => {
    try {
      const next = await poll.fetcher();
      if (next !== null && next !== undefined) {
        poll.value = next;
        poll.at = Date.now();
        poll.listeners.forEach((l) => l(next));
      }
      return poll.value;
    } catch {
      return poll.value;
    } finally {
      poll.inflight = null;
    }
  })();
  return poll.inflight;
}

function ensureTimer<T>(poll: Poll<T>) {
  if (poll.timer !== null) return;
  poll.timer = window.setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    void tick(poll);
  }, poll.intervalMs);
}

function stopTimer<T>(poll: Poll<T>) {
  if (poll.timer !== null) {
    window.clearInterval(poll.timer);
    poll.timer = null;
  }
}

/** Último valor conhecido, sem disparar fetch. */
export function peekShared<T>(key: string): T | null {
  return (polls.get(key)?.value ?? null) as T | null;
}

/** Força uma revalidação imediata da chave (ex.: após uma operação). */
export function refreshShared(key: string): void {
  const poll = polls.get(key);
  if (poll) void tick(poll);
}

export function useSharedPoll<T>(
  key: string,
  fetcher: () => Promise<T | null>,
  intervalMs: number,
): T | null {
  const existing = polls.get(key) as Poll<T> | undefined;
  const [value, setValue] = useState<T | null>(existing?.value ?? null);

  useEffect(() => {
    let poll = polls.get(key) as Poll<T> | undefined;
    if (!poll) {
      poll = {
        value: null,
        at: 0,
        timer: null,
        inflight: null,
        listeners: new Set(),
        fetcher,
        intervalMs,
      };
      polls.set(key, poll);
    } else {
      // mantém o fetcher mais recente sem recriar o estado compartilhado
      poll.fetcher = fetcher;
    }

    const listener: Listener<T | null> = (v) => setValue(v);
    poll.listeners.add(listener);

    if (poll.value !== null) setValue(poll.value);
    if (poll.value === null || Date.now() - poll.at > intervalMs) void tick(poll);
    ensureTimer(poll);

    const onVisible = () => {
      const p = polls.get(key) as Poll<T> | undefined;
      if (!p) return;
      if (!document.hidden && Date.now() - p.at > intervalMs) void tick(p);
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      const p = polls.get(key) as Poll<T> | undefined;
      if (!p) return;
      p.listeners.delete(listener);
      if (p.listeners.size === 0) stopTimer(p);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, intervalMs]);

  return value;
}
