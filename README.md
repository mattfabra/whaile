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

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.png" alt="whaile Home: portfolio balance, quick actions and the Ask Whaile chat" width="300" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/invest-staking.png" alt="whaile Invest: Solana staking with BlazeStake and yield info" width="300" />
</p>

<p align="center"><em>Left: Home with real wallet balance, portfolio and the whaile chat. Right: Invest, Solana staking in simple words.</em></p>

Demo video: [youtube.com/watch?v=jOuXj_CFTYQ](https://www.youtube.com/watch?v=jOuXj_CFTYQ)

## How it works

1. The user connects a Solana wallet (Privy) or uses the in-app wallet.
2. Portfolio and chat read **on-chain balances** (Solana RPC through a Helius proxy) and value holdings with **CoinGecko** (majors and catalogued assets), with Jupiter as a fallback for long-tail SPL tokens CoinGecko doesn't cover.
3. **whaile IA** (web chat + WhatsApp) answers questions with CoinGecko Pro market snapshots and news whenever an asset is mentioned.
4. When the user asks for an operation, the agent prepares it, asks for **confirmation on WhatsApp**, and the **user signs** the transaction. The agent never signs on its own.
5. Optional proactive alerts (in the app, and on WhatsApp with consent) flag big 24h moves on the user's holdings and the news behind them, using CoinGecko data.

## Built during the hackathon (since December 1, 2026)

whaile existed before the hackathon as a Solana wallet with swaps, lending and staking. Everything below was built **from December 1, 2026 on**. See the [full commit history since December 1](https://github.com/mattfabra/whaile/commits/main/?since=2026-12-01).

**Financial agent on WhatsApp**
- WhatsApp alerts for the user's holdings, with explicit consent (one WhatsApp number per user).
- Faster, shorter WhatsApp replies and a portfolio summary made for WhatsApp.
- Agent can be turned on/off by the user (Financial agent toggle), and it links to WhatsApp from the chat.

**whaile chat (web)**
- New chat available on every page, in the style of an agentic wallet.
- Operations in plain language (Portuguese or English) that always need user confirmation and signature.
- New swap confirmation screen.

**CoinGecko-powered market intelligence**
- CoinGecko Pro market snapshots and news inside the chat, theme baskets and news pages.
- Portfolio news-impact engine: ranks news by how much it affects the user's own holdings and explains it in simple words.
- whaile Banker: always-on proactive alerts in the app and on WhatsApp, using CoinGecko 24h moves.

**Solana**
- Titan best-of swap routing next to Jupiter.
- Theme baskets: buy several tokens with **one signature** (signAll + Jito bundle).
- Helius wallet event history and read tools for the agent.
- Token-2022 balance fixes and price alerts with Jupiter v3.

**Security**
- Proof of wallet ownership, protected backend functions and removal of the old EVM code.
- On-chain confirmation checks for swaps, lending, RWA and staking.

**Product**
- New Home design (light/dark, charts under the portfolio).
- Full English version of the app.

## Try it live (for judges)

No install, no seed phrase and no browser extension needed. whaile creates your account and your Solana wallet when you sign in with your email.

1. Open **[https://whaile.com.br](https://whaile.com.br)**.
2. Click to sign in and **enter your email**.
3. Confirm with the **verification code** sent to your inbox.
4. Done: your **whaile account is created** and a **Solana wallet is generated for you automatically** (embedded wallet via Privy). You land on your portfolio.
5. (Optional) Add a small amount of SOL or USDC to your wallet address to try swaps and investments. Every transaction asks for your confirmation and signature.
6. (Optional) Connect your WhatsApp in the app to chat with **whaile IA** and receive alerts. Operations requested on WhatsApp are always confirmed by you before anything is signed.

Things to try:
- Open the portfolio to see on-chain balances valued with CoinGecko prices.
- Ask the chat (web or WhatsApp) in Portuguese: *"como tá o SOL hoje?"* or *"tem alguma notícia que afeta minha carteira?"*
- Ask for an operation: *"compra R$50 de SOL"*. whaile prepares the swap, asks you to confirm and you sign.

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
- **Protocols:** every DeFi and tokenization protocol below runs on Solana mainnet, with transactions signed by the user.

## Protocols we use

Every protocol below runs on **Solana**. The agent can prepare operations on them, but the user always confirms and signs.

### Trading and execution

| Protocol | What we use it for | Where in the code |
|----------|--------------------|-------------------|
| **Jupiter** (Swap API) | Quotes and swaps for majors and long-tail SPL tokens; also the deposit/withdraw route for liquid staking, xStocks and yield tokens | `src/services/solana/jupiterService.ts`, `jupiter-proxy` |
| **Titan** | Second swap aggregator; we run Jupiter and Titan in parallel and pick the better net output ("best-of") | `src/services/solana/titanSwap.ts`, `swapAggregatorMode.ts`, `titan-proxy` |
| **Jito** (block engine bundles) | Atomic multi-swap bundles for theme baskets (up to 5 txs) | `src/services/solana/jitoBundle.ts` |

### Lending and yield

| Protocol | What we use it for | Where in the code |
|----------|--------------------|-------------------|
| **Kamino Lend** | Supply and borrow USDC, USDT and SOL; the "Dólar Rendendo" USDC product | `src/services/solana/kaminoLendingService.ts`, `kaminoKtx.ts`, `kamino-ktx` |
| **Kamino JLP** | JLP position (Jupiter Liquidity Provider token) managed through Kamino | `src/services/solana/kaminoJlp.ts` |
| **Jupiter Lend / Earn** | USDC earn vault | `src/services/solana/jupiterEarn.ts` |
| **Meteora DLMM** | Liquidity pools, farming and single-asset zap-in | `src/services/solana/meteoraLiquidity.ts`, `meteoraFarming.ts`, `meteoraZapIn.ts` |

### Staking

| Protocol | What we use it for | Where in the code |
|----------|--------------------|-------------------|
| **Jito** (jitoSOL) | "Premium" liquid staking, with instant unstake via Jupiter | `src/services/solana/jitoStaking.ts` |
| **SolBlaze** (bSOL) | "Classic" liquid staking | `src/services/solana/classicStaking.ts` |
| **SPL Stake Pool** | Delayed unstake (withdraw stake → deactivate → claim) as an alternative to instant swap | `src/services/solana/stakePoolDelayedUnstake.ts` |

### Real-world assets (Renda Real)

| Protocol / asset | What we use it for | Where in the code |
|------------------|--------------------|-------------------|
| **Ondo** (USDY) | Tokenized dollar backed by short-term US Treasuries | `src/hooks/rwa/useOndoUsdyDR.ts` |
| **Maple** (syrupUSDC) | US private credit yield | `src/hooks/rwa/useMapleSyrup.ts` |
| **Paxos** (PAXG) | Digital gold, 1:1 backed by physical gold | `src/hooks/rwa/usePaxgGold.ts` |
| **Backed Finance** (xStocks) | Tokenized stocks, 1:1 with real shares | `src/config/xstocks.ts` |
| **PreStocks** | Tokenized pre-IPO exposure (e.g. SpaceX) | `src/config/swapTokenCatalog.ts` |
| "Investimento Protegido" | 70% Kamino USDC lending + 30% Maple syrupUSDC | `src/hooks/rwa/useProtectedRwa.ts` |

### Data and infrastructure

| Service | What we use it for | Where in the code |
|---------|--------------------|-------------------|
| **CoinGecko** | Market stats, charts and asset news (see section above) | `supabase/functions/_shared/coingeckoPro.ts` and others |
| **Helius** | Solana RPC, DAS metadata and wallet webhooks | `solana-rpc-proxy`, `helius-webhook` |
| **Sanctum** | Live APYs for bSOL and jitoSOL | `apy-rates` |
| **Kamino API** | Live supply APYs | `apy-rates` |
| **DeFiLlama** | Live APYs for Ondo USDY and Maple syrupUSDC | `apy-rates` |
| **Privy** | Wallet connection, embedded wallet and signing | `src/hooks/useSolanaSign.ts` |

### Fiat on/off-ramp

| Service | What we use it for | Where in the code |
|---------|--------------------|-------------------|
| **Bridge.xyz** (sandbox) | Pix on-ramp (BRL → USDC on Solana) and off-ramp (USDC → BRL via Pix) | `bridge-pix`, `src/components/onramp/PixBridgePanel.tsx` |
| **MoonPay** | Crypto-to-fiat off-ramp | `moonpay-offramp`, `src/hooks/useMoonPayOfframp.ts` |

## Stack

- **Frontend:** React, Vite, TypeScript, Tailwind
- **Auth / wallet:** Privy + Solana (`@solana/web3.js`, `@solana/kit`, `@solana/spl-token`)
- **Backend:** Supabase (Auth, Postgres, Edge Functions)
- **Market data:** CoinGecko API (public + Pro key on the server)
- **Execution / long-tail:** Jupiter (quotes + swaps), Titan best-of, Jito bundles, Helius RPC/DAS
- **DeFi / yield:** Kamino, Jupiter Lend, Meteora, Jito, SolBlaze, SPL Stake Pool, Ondo, Maple, Paxos, Backed xStocks (see *Protocols we use*)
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
