import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

let pendingAnonymousSignIn: Promise<User | null> | null = null;

async function signInViaSessionBridge(): Promise<User | null> {
  const { data, error } = await supabase.functions.invoke("ensure-auth-session", {
    body: {},
  });

  if (error) throw error;
  const tokenHash = typeof data?.token_hash === "string" ? data.token_hash : null;
  const otpType = data?.type === "magiclink" ? "magiclink" : "email";
  if (!tokenHash) {
    throw new Error("Sessão do servidor indisponível");
  }

  const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: otpType,
  });
  if (verifyError) throw verifyError;
  return verified.user ?? null;
}

export async function ensureSupabaseUser(): Promise<User | null> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) throw error;
  if (session?.user) return session.user;

  if (!pendingAnonymousSignIn) {
    pendingAnonymousSignIn = (async () => {
      const { data, error: authError } = await supabase.auth.signInAnonymously();
      if (!authError && data.user) return data.user;

      const code =
        (authError as { code?: string } | null)?.code ||
        (authError as { error_code?: string } | null)?.error_code ||
        "";
      const message = authError?.message || "";
      const anonymousDisabled =
        code === "anonymous_provider_disabled" ||
        /anonymous sign-ins are disabled/i.test(message);

      if (anonymousDisabled || authError) {
        console.warn(
          "[ensureSupabaseUser] anonymous unavailable, using session bridge:",
          authError?.message || code || "unknown",
        );
        return signInViaSessionBridge();
      }

      return null;
    })().finally(() => {
      pendingAnonymousSignIn = null;
    });
  }

  return pendingAnonymousSignIn;
}

interface EnsureProfileOptions {
  avatar?: string;
  authMethod?: string;
  displayName?: string;
}

export async function ensureSupabaseProfile(options: EnsureProfileOptions = {}) {
  const user = await ensureSupabaseUser();
  if (!user) return null;

  const { data: existingProfile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (existingProfile) return existingProfile;

  const fallbackEmoji = options.avatar ?? "🐳";
  const fallbackName =
    options.displayName?.trim() ||
    user.user_metadata?.display_name ||
    user.email?.split("@")[0] ||
    `User${user.id.slice(0, 6)}`;

  const { data: createdProfile, error: insertError } = await supabase
    .from("profiles")
    .insert({
      user_id: user.id,
      display_name: fallbackName,
      avatar_url: fallbackEmoji,
      auth_method: options.authMethod ?? "privy",
      preferences: {
        theme: "system",
        notifications: true,
        autoSync: true,
        emoji: fallbackEmoji,
      },
    } as any)
    .select()
    .single();

  if (insertError) throw insertError;
  return createdProfile;
}
