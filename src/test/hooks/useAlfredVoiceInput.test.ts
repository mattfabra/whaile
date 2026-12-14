import { describe, it, expect } from "vitest";
import { shouldPreferWebSpeech } from "@/hooks/useAlfredVoiceInput";

describe("shouldPreferWebSpeech", () => {
  it("prefers Apple iPhone Safari", () => {
    expect(
      shouldPreferWebSpeech(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Apple Computer, Inc.",
        5,
      ),
    ).toBe(true);
  });

  it("prefers iPadOS desktop UA", () => {
    expect(
      shouldPreferWebSpeech(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
        "Apple Computer, Inc.",
        5,
      ),
    ).toBe(true);
  });

  it("does not prefer Android Chrome (cloud MediaRecorder is more reliable for tap-to-talk)", () => {
    expect(
      shouldPreferWebSpeech(
        "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
        "Google Inc.",
        5,
      ),
    ).toBe(false);
  });

  it("does not prefer desktop Chrome", () => {
    expect(
      shouldPreferWebSpeech(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Google Inc.",
        0,
      ),
    ).toBe(false);
  });
});
