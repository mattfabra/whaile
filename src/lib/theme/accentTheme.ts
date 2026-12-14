import { hexToHslConverter } from "@/utils/themeUtils";
import { supabase } from "@/integrations/supabase/client";

/** Accent is blue-only; pink preset kept only for migrating old localStorage. */
export type AccentPreset = "blue";

export const ACCENT_PRESETS: Record<AccentPreset, { hex: string; label: string }> = {
  blue: { hex: "#6BA3F7", label: "Azul" },
};

const STORAGE_KEY = "whaile_accent_preset";
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function subscribeAccentPreset(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readAccentPreset(): AccentPreset {
  // Always blue — rosa removed from product UI.
  return "blue";
}

export function applyAccentPreset(_preset: AccentPreset = "blue") {
  const { hex } = ACCENT_PRESETS.blue;
  const hsl = hexToHslConverter(hex);
  const root = document.documentElement;
  root.style.setProperty("--primary", hsl);
  root.style.setProperty("--ring", hsl);
  root.style.setProperty("--wealth-crypto", hsl);
  root.setAttribute("data-accent", "blue");
}

export function persistAccentPreset(preset: AccentPreset = "blue") {
  localStorage.setItem(STORAGE_KEY, "blue");
  try {
    const raw = localStorage.getItem("whAileUserData");
    const data = raw ? JSON.parse(raw) : {};
    data.theme = "custom";
    data.customThemeColor = ACCENT_PRESETS.blue.hex;
    localStorage.setItem("whAileUserData", JSON.stringify(data));
  } catch {
    // ignore
  }
  applyAccentPreset(preset);
  notify();
}

/** No-op toggle — accent is fixed to blue. */
export function toggleAccentPreset(): AccentPreset {
  persistAccentPreset("blue");
  return "blue";
}

/** Persiste no perfil quando houver sessão (best-effort). */
export async function syncAccentPresetToProfile(preset: AccentPreset, userId?: string | null) {
  if (!userId) return;
  try {
    const { data } = await supabase.from("profiles").select("preferences").eq("user_id", userId).maybeSingle();
    const prefs = (data?.preferences && typeof data.preferences === "object" ? data.preferences : {}) as Record<string, unknown>;
    await supabase
      .from("profiles")
      .update({
        preferences: {
          ...prefs,
          theme: "custom",
          customThemeColor: ACCENT_PRESETS.blue.hex,
          accentPreset: "blue",
        },
      } as any)
      .eq("user_id", userId);
  } catch (e) {
    console.warn("[accentTheme] sync profile failed", e);
  }
}
