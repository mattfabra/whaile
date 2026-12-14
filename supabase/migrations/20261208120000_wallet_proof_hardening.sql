-- Hardening de identidade e carteira (prova de posse por assinatura).
--
-- IMPORTANTE: esta migração NÃO muda o comportamento atual. O modo estrito fica
-- desligado (security_flags.require_wallet_proof = false) até você testar o
-- fluxo de assinatura no app. Para ligar:
--   update public.security_flags set enabled = true, updated_at = now()
--   where key = 'require_wallet_proof';
-- Para voltar ao comportamento anterior, basta definir enabled = false.

-- 1) Chaves de segurança (acesso somente por funções do servidor)
create table if not exists public.security_flags (
  key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.security_flags enable row level security;
revoke all on public.security_flags from anon, authenticated;
grant all on public.security_flags to service_role;

insert into public.security_flags (key, enabled)
values ('require_wallet_proof', false)
on conflict (key) do nothing;

-- 2) Desafios e provas de posse de carteira (escritos só pela função wallet-proof)
create table if not exists public.wallet_ownership_proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  wallet_address text not null,
  nonce text not null unique,
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists wallet_ownership_proofs_user_wallet_idx
  on public.wallet_ownership_proofs (user_id, wallet_address);
alter table public.wallet_ownership_proofs enable row level security;
revoke all on public.wallet_ownership_proofs from anon, authenticated;
grant all on public.wallet_ownership_proofs to service_role;

-- 3) Existe uma prova válida (últimos 10 minutos) da carteira para o usuário atual?
create or replace function public.has_wallet_proof(_wallet text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.wallet_ownership_proofs p
    where p.user_id = auth.uid()
      and p.wallet_address = _wallet
      and p.verified_at is not null
      and p.verified_at > now() - interval '10 minutes'
  );
$$;
revoke execute on function public.has_wallet_proof(text) from anon, public;
grant execute on function public.has_wallet_proof(text) to authenticated, service_role;

-- 4) link_active_wallet: no modo estrito, assumir/registrar uma carteira exige prova.
--    Com o modo desligado, o comportamento é o mesmo de antes.
create or replace function public.link_active_wallet(_wallet text, _source text default 'external')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _require boolean;
  _owner uuid;
begin
  if _uid is null or _wallet is null or length(trim(_wallet)) = 0 then
    return false;
  end if;

  select user_id into _owner from public.user_wallets where wallet_address = _wallet;
  if _owner = _uid then
    return true;
  end if;

  select coalesce(enabled, false) into _require
  from public.security_flags where key = 'require_wallet_proof';

  if coalesce(_require, false) and not public.has_wallet_proof(_wallet) then
    return false;
  end if;

  insert into public.user_wallets (user_id, wallet_address, source)
  values (_uid, _wallet, coalesce(_source, 'external'))
  on conflict (wallet_address)
  do update set user_id = _uid, source = coalesce(excluded.source, public.user_wallets.source);

  return true;
end;
$$;

-- 5) claim_identity: no modo estrito, só reaproveita o perfil de quem já provou
--    ser dono da carteira (ou do e-mail da sessão). Com o modo desligado, igual a antes.
create or replace function public.claim_identity(_email text, _wallet text)
returns table (
  display_name text,
  username text,
  avatar_url text,
  whatsapp_number text,
  preferences jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  src public.profiles%rowtype;
  _strict boolean;
begin
  if auth.uid() is null then
    return;
  end if;

  select coalesce(enabled, false) into _strict
  from public.security_flags where key = 'require_wallet_proof';
  _strict := coalesce(_strict, false);

  select * into src
  from public.profiles p
  where p.user_id <> auth.uid()
    and p.display_name is not null
    and (
      (
        _email is not null and p.email is not null and lower(p.email) = lower(_email)
        and (not _strict or lower(coalesce(auth.jwt() ->> 'email', '')) = lower(_email))
      )
      or (
        _wallet is not null and p.wallet_address is not null and lower(p.wallet_address) = lower(_wallet)
        and (
          not _strict
          or exists (
            select 1 from public.user_wallets w
            where w.user_id = auth.uid() and w.wallet_address = _wallet
          )
        )
      )
    )
  order by p.updated_at desc nulls last
  limit 1;

  if src.id is null then
    return;
  end if;

  update public.profiles t
  set display_name = coalesce(t.display_name, src.display_name),
      username = coalesce(t.username, src.username),
      avatar_url = coalesce(t.avatar_url, src.avatar_url),
      whatsapp_number = coalesce(t.whatsapp_number, src.whatsapp_number),
      email = coalesce(t.email, src.email),
      preferences = coalesce(t.preferences, '{}'::jsonb) || coalesce(src.preferences, '{}'::jsonb),
      updated_at = now()
  where t.user_id = auth.uid();

  return query
  select p.display_name, p.username, p.avatar_url, p.whatsapp_number, p.preferences
  from public.profiles p
  where p.user_id = auth.uid();
end;
$$;

-- 6) Limite de chamadas persistente (compartilhado entre instâncias das funções)
create table if not exists public.edge_rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
alter table public.edge_rate_limits enable row level security;
revoke all on public.edge_rate_limits from anon, authenticated;
grant all on public.edge_rate_limits to service_role;

create or replace function public.edge_rate_limit_hit(_key text, _limit integer, _window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  _hits integer;
begin
  insert into public.edge_rate_limits as r (key, window_start, hits)
  values (_key, now(), 1)
  on conflict (key) do update set
    window_start = case
      when r.window_start < now() - make_interval(secs => _window_seconds) then now()
      else r.window_start end,
    hits = case
      when r.window_start < now() - make_interval(secs => _window_seconds) then 1
      else r.hits + 1 end
  returning r.hits into _hits;

  return _hits <= _limit;
end;
$$;
revoke execute on function public.edge_rate_limit_hit(text, integer, integer) from anon, authenticated, public;
grant execute on function public.edge_rate_limit_hit(text, integer, integer) to service_role;
