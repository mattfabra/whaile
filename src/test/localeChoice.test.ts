import { describe, expect, it } from "vitest";
import { resolveLocaleForProfile } from "@/lib/i18n/locale";

describe("language chosen at sign-in", () => {
  it("keeps English picked on the sign-in screen over the account default and saves it", () => {
    expect(resolveLocaleForProfile({ profileLanguage: "pt", stored: "en", pending: "en" })).toEqual({ locale: "en", saveToProfile: true });
  });
  it("uses the account language when nothing was picked on this device", () => {
    expect(resolveLocaleForProfile({ profileLanguage: "en", stored: "pt", pending: null })).toEqual({ locale: "en", saveToProfile: false });
  });
  it("does not rewrite the account when the pick already matches it", () => {
    expect(resolveLocaleForProfile({ profileLanguage: "en", stored: "en", pending: "en" })).toEqual({ locale: "en", saveToProfile: false });
  });
});
