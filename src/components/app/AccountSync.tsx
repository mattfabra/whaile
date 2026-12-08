/**
 * AccountSync — garante que a mesma conta veja a mesma coisa em qualquer
 * dispositivo.
 *
 * 1) Identidade: nome, apelido, avatar e WhatsApp são recuperados do perfil já
 *    existente (mesmo e-mail ou mesma carteira) em vez de pedir tudo de novo.
 * 2) Base de custo: "Investido" e data de início das posições passam a vir da
 *    carteira, então o rendimento é idêntico no computador e no celular.
 */
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { hydratePositionBasis } from "@/lib/sync/positionBasisSync";
import { registerActiveWallet } from "@/lib/wallet/registerActiveWallet";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";

export const AccountSync = () => {
  const { user, profile, refreshProfile } = useAuth() as any;
  const { address, isAuthenticated } = useUnifiedWallet();
  const claimedFor = useRef<string | null>(null);
  const hydratedFor = useRef<string | null>(null);
  const sessionBootstrapFor = useRef<string | null>(null);

  // Privy/wallet login does not create a Supabase session by itself. Bootstrap
  // one (anonymous or session-bridge) so WhatsApp/RLS identity exists again
  // after logout, cleared storage, or anonymous provider being disabled.
  useEffect(() => {
    if (user?.id) {
      sessionBootstrapFor.current = null;
      return;
    }
    if (!isAuthenticated) return;
    const key = address || "authenticated";
    if (sessionBootstrapFor.current === key) return;
    sessionBootstrapFor.current = key;

    void (async () => {
      try {
        const ensured = await ensureSupabaseProfile({ authMethod: "privy" });
        if (ensured?.user_id && typeof refreshProfile === "function") {
          await refreshProfile(ensured.user_id);
        }
      } catch (error) {
        console.warn("[AccountSync] failed to bootstrap Supabase session:", error);
        sessionBootstrapFor.current = null;
      }
    })();
  }, [user?.id, isAuthenticated, address, refreshProfile]);

  // Identidade da conta (nome + WhatsApp) entre dispositivos
  useEffect(() => {
    if (!user?.id) return;
    const email = user.email || profile?.email || null;
    if (!email && !address) return;

    const signature = `${user.id}:${email || ""}:${address || ""}`;
    if (claimedFor.current === signature) return;
    claimedFor.current = signature;

    void (async () => {
      try {
        // Carteira vinculada (e comprovada, no modo estrito do servidor) antes
        // de reaproveitar a identidade ligada a ela.
        if (address) await registerActiveWallet(user.id, address);
        const { data, error } = await supabase.rpc("claim_identity" as any, {
          _email: email,
          _wallet: address || null,
        });
        if (error) return;
        if (Array.isArray(data) && data.length > 0 && typeof refreshProfile === "function") {
          await refreshProfile();
        }
      } catch {
        /* silencioso: identidade local continua valendo */
      }
    })();
  }, [user?.id, user?.email, profile?.email, address, refreshProfile]);

  // Carteira ativa (inclui Phantom e outras externas) vinculada à conta,
  // para que as operações sejam aceitas pelo servidor em qualquer aplicativo.
  useEffect(() => {
    if (!user?.id || !address) return;
    void registerActiveWallet(user.id, address);
  }, [user?.id, address]);

  // Base de custo e datas das posições
  useEffect(() => {
    if (!user?.id || !address) return;
    if (hydratedFor.current === address) return;
    hydratedFor.current = address;

    void (async () => {
      await hydratePositionBasis(address);
      // Recalcula os cards já com a base vinda do servidor.
      window.dispatchEvent(new CustomEvent("portfolio-updated"));
    })();
  }, [user?.id, address]);

  return null;
};
