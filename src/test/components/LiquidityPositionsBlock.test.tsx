import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const snapshot = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/hooks/positions/usePositionsSnapshot", () => ({ usePositionsSnapshot: () => snapshot.value }));
vi.mock("@/hooks/useUsdBrlRate", () => ({ useUsdBrlRate: () => ({ rate: 5 }) }));
vi.mock("@/contexts/LanguageContext", () => ({ useLanguage: () => ({ t: (k: string) => k, locale: "pt" }) }));
vi.mock("@/components/liquidity/OutOfRangeNotice", () => ({ OutOfRangeNotice: () => null }));

import { LiquidityPositionsBlock } from "@/components/portfolio/LiquidityPositionsBlock";

const renderBlock = () => render(<MemoryRouter><LiquidityPositionsBlock /></MemoryRouter>);

describe("Home liquidity card", () => {
  it("shows nothing without an active position, even while positions are being read", () => {
    snapshot.value = { liquidityPositions: [], solPrice: 100, isReady: false, isDiscoveringLiquidity: true };
    expect(renderBlock().container.innerHTML).toBe("");
  });
  it("shows the card when there is an active position", () => {
    snapshot.value = {
      liquidityPositions: [{ id: "p1", tokenASymbol: "SOL", tokenBSymbol: "USDC", currentA: 1, currentB: 100, earningsA: 0, earningsB: 0, outOfRange: false }],
      solPrice: 100, isReady: true, isDiscoveringLiquidity: false,
    };
    expect(renderBlock().queryByText("portfolio.myLiquidityPositions")).not.toBeNull();
  });
});
