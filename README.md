# whaile

**Your personal crypto agent on WhatsApp — simple Portuguese, real Solana balances, real CoinGecko market data, and nothing happens without your consent.**

Live product: [https://whaile.com.br](https://whaile.com.br)

## The problem

Investing in crypto, and in financial markets in general, still scares most Brazilians. Exchanges and brokers intimidate new users with dense screens, jargon and charts nobody explains. There is a wide gap between the user and the platform, and people don't feel comfortable putting money into something they don't understand.

## Our solution

whaile is built for **beginner to intermediate investors**. Its financial agent closes that gap so people can invest without fear:

- **Real tracking** of their own investments, read straight from the blockchain.
- **Ask anything** about the market in plain Portuguese and get answers grounded in real data.
- **News that matters to them:** what happened, and how it affects their wallet and their holdings.
- **Operations in plain language:** "buy R$100 of SOL" in the chat, on WhatsApp or on the website. The agent prepares the operation, but **every operation requires confirmation on WhatsApp and the user's signature**. Nothing happens without the user's consent.

We want to democratize access to crypto through a personal financial agent that lives on the user's phone, inside the app Brazilians already spend the most time in: **WhatsApp**.

**Crypto, as simple as it should be.**

## How it works

1. The user connects a Solana wallet (Privy) or uses the in-app wallet.
2. Portfolio and chat read **on-chain balances** (Solana RPC through a Helius proxy) and value holdings with **CoinGecko** (majors and catalogued assets), with Jupiter as a fallback for long-tail SPL tokens CoinGecko doesn't cover.
3. **whaile IA** (web chat + WhatsApp) answers questions with CoinGecko Pro market snapshots and news whenever an asset is mentioned.
4. When the user asks for an operation, the agent prepares it, asks for **confirmation on WhatsApp**, and the **user signs** the transaction. The agent never signs on its own.
5. Optional proactive alerts (in the app, and on WhatsApp with consent) flag big 24h moves on the user's holdings and the news behind them, using CoinGecko data.

## Where we use CoinGecko

CoinGecko is the **source of truth for market stats and asset news** for catalogued tokens.

| Area | Endpoints | Where in the code |
|------|-----------|-------------------|
| Pro helper (server-only key) | `/simple/price`, `/simple/token_price/solana`, `/coins/{id}`, `/news`, `/ping` | `supabase/functions/_shared/coingeckoPro.ts` |
| Agent chat | Market snapshot + news blocks when the user asks about an asset | `alfred-chat` |
| Proactive alerts | 24h moves for each holding (by CoinGecko id, then by Solana mint) | `banker-proactive` |
| Related / ranked news | `/news?coin_id=&language=` | `news-impact/fetchers.ts` → `market-news` |
| Charts | `/coins/{id}/market_chart` via `crypto-price-proxy` | Market and portfolio charts |
| Home / trade screens | `/coins/markets` (public) for curated majors | `src/services/crypto/coingeckoApi.ts` |

## Where we use Solana

- **Wallet:** mainnet wallet connection and signing via Privy. Transactions are always signed by the user.
- **On-chain reads:** RPC through `solana-rpc-proxy` → Helius; Helius DAS for metadata of unknown mints.
- **Balances:** SPL token balances and associated token account (ATA) derivation.
- **Swaps:** Jupiter (with Titan best-of routing) for majors and long-tail SPL mints.
- **Yield:** lending, liquid staking and xStock mints configured in the repo (`knownTokens`, `xstocks`, `swapTokenCatalog`), using Kamino, Jupiter Lend and stake pools.

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind
- **Auth / wallet:** Privy + Solana (`@solana/web3.js`, `@solana/kit`, `@solana/spl-token`)
- **Backend:** Supabase (Auth, Postgres, Edge Functions)
- **Market data:** CoinGecko API (public + Pro key on the server)
- **Execution / long-tail:** Jupiter (quotes + swaps), Titan best-of, Helius RPC/DAS
- **Lending / yield:** Kamino, Jupiter Lend, stake pools
- **Channels:** web chat + WhatsApp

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

Edge functions and CoinGecko Pro calls need a configured Supabase project, with `COINGECKO_PRO_API_KEY`, `HELIUS_API_KEY` and the other keys set as function secrets.

## Environment variables

See `.env.example`. Client variables are Vite-prefixed and public. **Never** put `COINGECKO_PRO_API_KEY`, Helius keys or service-role keys in the frontend.

## Hackathon note (Long Tail Track)

This repo is submitted to Solana's Long Tail Track with CoinGecko. Market intelligence, news and alerts rely on CoinGecko; discovery and execution of long-tail Solana tokens rely on Jupiter and on-chain reads. The agent never signs on the user's behalf.

## License

whaile is licensed under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) — see [LICENSE](./LICENSE).

Required Notice: Copyright 2026 Whaile (https://whaile.com.br)

You may use, study and modify this code for noncommercial purposes. Commercial use requires a separate license from Whaile.
