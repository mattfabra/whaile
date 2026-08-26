/**
 * Publica o snapshot canônico do site em `alfred_snapshots`.
 *
 * É essa linha que o Alfred do WhatsApp lê: assim os dois canais respondem
 * exatamente os mesmos números, calculados uma única vez pelo site.
 */
import { supabase } from "@/integrations/supabase/client";
import type { UserAssetsSnapshot } from "@/services/alfred/alfredService";

const MIN_INTERVAL_MS = 30_000;
let lastPublishedAt = 0;
let lastPayload = "";

export async function publishAlfredSnapshot(params: {
  userId?: string | null;
  walletAddress?: string | null;
  snapshot: UserAssetsSnapshot;
  force?: boolean;
}): Promise<void> {
  const { userId, walletAddress, snapshot, force } = params;
  if (!userId || !walletAddress) return;
  if (snapshot.walletStatus !== "connected") return;

  const payload = JSON.stringify(snapshot);
  const now = Date.now();
  if (!force && payload === lastPayload && now - lastPublishedAt < MIN_INTERVAL_MS) return;

  try {
    const { error } = await supabase
      .from("alfred_snapshots")
      .upsert(
        [
          {
            user_id: userId,
            wallet_address: walletAddress,
            // deno-lint-ignore no-explicit-any
            snapshot: snapshot as any,
            source: "web",
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: "wallet_address" }
      );
    if (error) {
      console.warn("[Alfred] falha ao publicar snapshot:", error.message);
      return;
    }
    lastPublishedAt = now;
    lastPayload = payload;
  } catch (e) {
    console.warn("[Alfred] erro ao publicar snapshot:", e);
  }
}
