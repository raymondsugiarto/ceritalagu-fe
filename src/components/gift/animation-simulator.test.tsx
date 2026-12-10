import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnimationSimulator } from "./animation-simulator";

describe("AnimationSimulator", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("plays the chosen animation, then allows a replay that restarts it", () => {
    act(() => root.render(<AnimationSimulator animation="greeting_card" label="Simulasi Kartu" />));

    const stage = () => container.querySelector("[data-testid='gift-reveal']");
    expect(stage()?.getAttribute("data-animation")).toBe("greeting_card");
    const button = () => container.querySelector("button") as HTMLButtonElement;
    expect(button().disabled).toBe(true);

    act(() => vi.advanceTimersByTime(2600));
    expect(button().disabled).toBe(false);

    act(() => button().click());
    expect(button().disabled).toBe(true);
    expect(stage()?.getAttribute("data-animation")).toBe("greeting_card");
    act(() => vi.advanceTimersByTime(2600));
    expect(button().disabled).toBe(false);
  });
});
