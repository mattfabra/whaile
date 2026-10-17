import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen as ui } from "@testing-library/react";
import { PortraitGuard } from "@/components/app/PortraitGuard";

let coarse = true;
function orient(type: string, width: number, height: number) {
  Object.defineProperty(screen, "width", { configurable: true, value: width });
  Object.defineProperty(screen, "height", { configurable: true, value: height });
  Object.defineProperty(screen, "orientation", { configurable: true, value: {
    type, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  } });
}
describe("phone portrait policy", () => {
  beforeEach(() => {
    coarse = true;
    vi.mocked(window.matchMedia).mockImplementation(query => ({
      matches: query === "(any-pointer: coarse)" && coarse, media: query,
      onchange: null, addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
  });
  it("blocks horizontal phone use and restores the same mounted page on rotation", () => {
    orient("landscape-primary", 844, 390);
    render(<PortraitGuard />);
    expect(ui.getByRole("alertdialog")).toBeInTheDocument();
    act(() => {
      orient("portrait-primary", 390, 844);
      window.dispatchEvent(new Event("orientationchange"));
    });
    expect(ui.queryByRole("alertdialog")).toBeNull();
  });
  it("does not mistake the phone keyboard for horizontal rotation", () => {
    orient("portrait-primary", 390, 844);
    render(<PortraitGuard />);
    act(() => window.dispatchEvent(new Event("resize")));
    expect(ui.queryByRole("alertdialog")).toBeNull();
  });
  it("does not block horizontal computers", () => {
    coarse = false;
    orient("landscape-primary", 1280, 900);
    render(<PortraitGuard />);
    expect(ui.queryByRole("alertdialog")).toBeNull();
  });
});