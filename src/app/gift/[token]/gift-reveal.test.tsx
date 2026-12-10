import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GiftReveal } from "./gift-reveal";

describe("GiftReveal", () => {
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

  it("renders the chosen animation and calls onDone once after the reveal", () => {
    const onDone = vi.fn();
    act(() => root.render(<GiftReveal animation="gift_box" onDone={onDone} />));

    const stage = container.querySelector("[data-testid='gift-reveal']");
    expect(stage?.getAttribute("data-animation")).toBe("gift_box");
    expect(onDone).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2600);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("skips straight to onDone when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const onDone = vi.fn();
    act(() => root.render(<GiftReveal animation="envelope" onDone={onDone} />));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
