# whaile

**AI wallet companion on Solana — chat, WhatsApp alerts, swaps and portfolio context powered by CoinGecko market data.**

## The problem

Retail users hold Solana tokens (majors and long-tail SPL) but lack a single place that combines **real wallet balances**, **honest market data**, and an agent that **never signs for them**. Price history and news must come from real sources; fabricated charts or fake P&amp;L are unacceptable.

## How it works

1. User connects a Solana wallet (Privy) or uses the in-app wallet.
2. Portfolio and chat read **on-chain balances** (RPC via Helius proxy) and value holdings with CoinGecko (majors / catalog) plus Jupiter for mint-level / long-tail spots.
3. **whaile IA** (Chat + WhatsApp) answers with CoinGecko Pro market snapshots and news when an asset is mentioned; it prepares operations but the **user always confirms and signs**.
4. Optional proactive alerts (app + WhatsApp with consent) use CoinGecko 24h moves and ranked news.

Live product: [https://whaile.com.br](https://whaile.com.br)

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind
- **Auth / wallet:** Privy + Solana (`@solana/web3.js`, `@solana/kit`, `@solana/spl-token`)
- **Backend:** Supabase (Auth, Postgres, Edge Functions)
- **Market data:** CoinGecko API (public + Pro key server-side)
- **Execution / long-tail:** Jupiter (quotes + swaps), Titan best-of, Helius RPC/DAS
- **Lending / yield (Solana):** Kamino, Jupiter Lend, stake pools (separate from CoinGecko)

## Run locally

```sh
git clone https://github.com/mattfabra/whaile-crypto.git
cd whaile-crypto
cp .env.example .env
# Fill VITE_SUPABASE_* and VITE_PRIVY_APP_ID
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Useful scripts: `npm run typecheck`, `npm run test`, `npm run build`, `npm run preview`.

Edge functions and Pro CoinGecko calls need a configured Supabase project (`COINGECKO_PRO_API_KEY`, `HELIUS_API_KEY`, etc. in function secrets).

## Environment variables

See `.env.example`. Client vars are Vite-prefixed and public. **Never** put `COINGECKO_PRO_API_KEY`, Helius keys, or service-role keys in the frontend.

## How we use the CoinGecko API

| Area | Endpoints | Where |
|------|-----------|--------|
| Pro helper | `/simple/price`, `/simple/token_price/solana`, `/coins/{id}`, `/news`, `/ping` | `supabase/functions/_shared/coingeckoPro.ts` (key only on server) |
| Chat | Market snapshot + news blocks when user asks about an asset | `alfred-chat` |
| Proactive banker | 24h moves for holdings (id then Solana mint) | `banker-proactive` |
| Related / ranked news | `/news?coin_id=&language=` | `news-impact/fetchers.ts` → `market-news` |
| Charts | `/coins/{id}/market_chart` via `crypto-price-proxy` | Market / portfolio charts |
| Home / trade UI | `/coins/markets` (public) for curated majors | `src/services/crypto/coingeckoApi.ts` |

CoinGecko is the **source of truth for market stats and asset news** for catalogued symbols. Long-tail SPL spots and swaps use Jupiter when CoinGecko has no id/mint coverage.

## How we use Solana

- Mainnet wallet connect and signing (user-signed txs only).
- RPC through `solana-rpc-proxy` → Helius; DAS for unknown mint metadata.
- SPL balances, ATA derivation, Jupiter (+ Titan) swaps for majors and long-tail mints.
- Lending / liquid staking / xStock mints configured in-repo (`knownTokens`, `xstocks`, `swapTokenCatalog`).

## License

MIT — see [LICENSE](./LICENSE).

## Hackathon note (Long Tail Track)

This repo is submitted for Solana’s Long Tail Track with CoinGecko. Market intel and alerts lean on CoinGecko; discovery and execution of long-tail Solana tokens lean on Jupiter + on-chain reads. The agent never auto-signs.
