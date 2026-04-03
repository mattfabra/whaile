

## Plan: Fix Email Verification + Alfred WhatsApp Integration

### PART 1 — Remove Email Verification Banner (Quick Fix)

The email verification system uses Resend with `noreply@resend.dev` which only works for verified emails in Resend's free tier. The edge function logs show `AuthApiError: An email address is required` — the user authenticates via Privy (anonymous Supabase session), so there's no real email to verify.

**Since authentication is done via Privy wallet (not email/password), email verification is irrelevant.** The banner is confusing users for no benefit.

**Action:** Remove `EmailVerificationBanner` from `Index.tsx` and optionally remove the `useEmailVerification` hook usage. This eliminates the error entirely.

---

### PART 2 — Alfred WhatsApp Messaging System

Enable Alfred to send messages to the user's connected WhatsApp for: daily news, swap confirmations, price alerts — all triggered by user requests in the Alfred chat.

#### 2A. Update `alfred-chat` Edge Function

Add a new capability to the system prompt and handler:

- Add to SYSTEM_PROMPT: instructions for Alfred to detect WhatsApp-related requests like "me manda notícias no WhatsApp", "confirma no meu WhatsApp", "avisa no zap"
- When Alfred detects such a request, return a new JSON type: `{"type":"whatsapp_action","action":"send_news|confirm_swap|set_daily_news","message":"..."}`
- In the edge function handler (after streaming completes), check if the response contains a `whatsapp_action` JSON. If so, look up the user's `whatsapp_number` from `profiles` and call the `send-whatsapp` edge function

#### 2B. New JSON types for WhatsApp actions

```
// Send a message now
{"type":"whatsapp_action","action":"send_message","whatsappMessage":"...","summary":"Enviando notícias no seu WhatsApp"}

// Enable daily news
{"type":"whatsapp_action","action":"enable_daily_news","summary":"Ativar notícias diárias no WhatsApp"}
```

#### 2C. Handle WhatsApp actions in `useAlfredChat.ts`

- Extend `tryParseConfirmation` to detect `whatsapp_action` type
- For `send_message`: call `send-whatsapp` edge function directly from the client with the user's saved `whatsapp_number` from profile
- For `confirm_swap`: send a confirmation message to WhatsApp with operation details, requiring wallet signature

#### 2D. Wallet-Signed Confirmations via WhatsApp

For swap/operation confirmations sent to WhatsApp:

1. Alfred sends a WhatsApp message: "🔄 Ordem de Swap: 1 SOL → USDT. Responda CONFIRMO para executar ou CANCELO para cancelar."
2. The confirmation/cancellation happens inside the app (not via WhatsApp reply, since Z-API webhook would require additional infrastructure)
3. Instead: Alfred sends the notification to WhatsApp AND shows the confirmation modal in-app. The user confirms in-app, which triggers the Privy wallet signature
4. After signing, a confirmation message is sent to WhatsApp: "✅ Swap executado! 1 SOL → 170.5 USDT"

This approach keeps wallet signing secure (in-app via Privy) while using WhatsApp as a notification channel.

#### 2E. Update `send-whatsapp` edge function

No changes needed — it already accepts `phone`, `message`, `userId`, and `walletAddress`.

---

### Files to modify

| File | Change |
|---|---|
| `src/pages/Index.tsx` | Remove `EmailVerificationBanner` import and usage |
| `supabase/functions/alfred-chat/index.ts` | Add WhatsApp instructions to system prompt; after stream completes, detect `whatsapp_action` and call `send-whatsapp` |
| `src/hooks/useAlfredChat.ts` | Detect `whatsapp_action` JSON, trigger WhatsApp send from client, add new type to `ConfirmationData` |
| `src/components/alfred/AlfredConfirmationModal.tsx` | After successful operation confirmation + wallet signing, send WhatsApp notification of the result |

### What stays unchanged
- Settings WhatsApp connection UI
- Onboarding flow
- Header, Quick Trade, Staking, Farming, all other pages
- `send-whatsapp` edge function

