

## Recommendation: Implement in 4 Phases

This is a large system with 9 interconnected parts. Implementing everything at once risks breaking existing features and makes debugging very difficult. Here's my recommendation:

### Phase 1 — Foundation (Parts 1, 2, 3, 4)
**WhatsApp Webhook + Operation Confirmation Flow**

This is the core: receiving messages from WhatsApp, processing them through Alfred, and enabling operation confirmation via link.

| Task | Detail |
|---|---|
| Create `whatsapp-webhook` edge function | Receives Z-API POST, looks up user by phone, forwards to `alfred-chat`, replies via `send-whatsapp` |
| Add `channel` param to `alfred-chat` | When `channel: "whatsapp"`, simplify responses (no markdown, max 5 lines), generate confirmation links instead of modals |
| Create `pending_operations` table | Migration with id, wallet_address, whatsapp_number, operation_type, operation_data, status, expires_at |
| Create `/confirm` page | Fetches pending operation, shows summary, handles Privy signing, sends WhatsApp confirmation |

### Phase 2 — Morning Call + Weekly Report (Parts 5, 7)
**Scheduled Notifications**

| Task | Detail |
|---|---|
| Create `alfred_preferences` table | Morning call settings, weekly report settings, tokens of interest |
| Create `morning-call` edge function | Hourly cron, fetches prices/news/portfolio, sends personalized summary via Z-API |
| Add weekly report logic | Sunday check in same cron, sends weekly portfolio summary |

### Phase 3 — Price Alerts via WhatsApp (Part 6)
**Enhance existing `price-monitor`**

| Task | Detail |
|---|---|
| Update `price-monitor` | When order triggers and user has WhatsApp: send alert or confirmation link depending on order type |

### Phase 4 — Settings UI + Chat Commands (Parts 8, 9)
**User-facing configuration**

| Task | Detail |
|---|---|
| Add "Alfred no WhatsApp" section in Settings | Toggles for morning call, weekly report, time picker, token checkboxes |
| Update Alfred chat commands | Detect "ativar morning call", "desativar", etc. and update `alfred_preferences` |

---

### Why phases?

1. **Each phase is independently testable** — you can verify WhatsApp webhook works before adding cron jobs
2. **Phase 1 is the hardest** — webhook + confirmation page + Privy signing requires careful integration
3. **Phases 2-4 build on Phase 1** — they reuse `send-whatsapp`, `alfred_preferences`, and the webhook infrastructure
4. **Risk isolation** — if something breaks, we know exactly which phase caused it

### What I can do right now

I can implement **Phase 1 completely** in a single pass. It involves:
- 1 new edge function (`whatsapp-webhook`)
- 1 new table (`pending_operations`)
- 1 new page (`/confirm`)
- Updates to `alfred-chat` (add `channel` parameter)
- No changes to existing features

Shall I proceed with Phase 1, or do you want all 4 phases at once? I strongly recommend phase-by-phase for stability.

