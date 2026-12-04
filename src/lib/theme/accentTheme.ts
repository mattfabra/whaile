import { hexToHslConverter } from "@/utils/themeUtils";
import { supabase } from "@/integrations/supabase/client";

export type AccentPreset = "blue" | "pink";

/** Azul atual do app (--primary padrão) e rosa de marca. */
export const ACCENT_PRESETS: Record<AccentPreset, { hex: string; label: string }> = {
  blue: { hex: "#6BA3F7", label: "Azul" },
  pink: { hex: "#EA34B0", label: "Rosa" },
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
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "pink" || stored === "blue") return stored;
    const legacy = localStorage.getItem("whAileUserData");
    if (legacy) {
      const data = JSON.parse(legacy);
      if (data?.customThemeColor?.toLowerCase?.() === ACCENT_PRESETS.pink.hex.toLowerCase()) {
        return "pink";
      }
    }
  } catch {
    // ignore
  }
  return "blue";
}

export function applyAccentPreset(preset: AccentPreset) {
  const { hex } = ACCENT_PRESETS[preset];
  const hsl = hexToHslConverter(hex);
  const root = document.documentElement;
  root.style.setProperty("--primary", hsl);
  root.style.setProperty("--ring", hsl);
  root.style.setProperty("--wealth-crypto", hsl);
  root.setAttribute("data-accent", preset);
  root.setAttribute("data-theme", "custom");
}

export function persistAccentPreset(preset: AccentPreset) {
  localStorage.setItem(STORAGE_KEY, preset);
  try {
    const raw = localStorage.getItem("whAileUserData");
    const data = raw ? JSON.parse(raw) : {};
    data.theme = "custom";
    data.customThemeColor = ACCENT_PRESETS[preset].hex;
    localStorage.setItem("whAileUserData", JSON.stringify(data));
  } catch {
    // ignore
  }
  applyAccentPreset(preset);
  notify();
}

export function toggleAccentPreset(): AccentPreset {
  const next: AccentPreset = readAccentPreset() === "pink" ? "blue" : "pink";
  persistAccentPreset(next);
  return next;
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
          customThemeColor: ACCENT_PRESETS[preset].hex,
          accentPreset: preset,
        },
      } as any)
      .eq("user_id", userId);
  } catch (e) {
    console.warn("[accentTheme] sync profile failed", e);
  }
}
