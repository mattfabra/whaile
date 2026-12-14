-- Histórico de eventos das carteiras Whaile (preenchido pelo webhook da Helius).
-- Só o servidor escreve. O usuário só lê os próprios eventos.
-- Nenhum texto de terceiros é guardado: o resumo é montado pela própria Whaile
-- a partir de números e do símbolo conhecido do token.

create table if not exists public.wallet_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  wallet_address text not null,
  signature text not null,
  kind text not null check (kind in ('receive', 'send')),
  tx_type text not null default 'UNKNOWN',
  mint text not null default '',
  symbol text not null default '',
  amount numeric not null default 0,
  counterparty text,
  summary text not null default '',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Um mesmo movimento nunca é gravado duas vezes (o webhook pode reenviar).
create unique index if not exists wallet_events_dedupe_idx
  on public.wallet_events (signature, wallet_address, kind, mint);

create index if not exists wallet_events_user_time_idx
  on public.wallet_events (user_id, occurred_at desc);

alter table public.wallet_events enable row level security;

drop policy if exists "wallet_events_select_own" on public.wallet_events;
create policy "wallet_events_select_own" on public.wallet_events
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.wallet_events from anon, authenticated;
grant select on public.wallet_events to authenticated;
grant all on public.wallet_events to service_role;
