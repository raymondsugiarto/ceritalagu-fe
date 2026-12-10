"use client";

import * as React from "react";

const REVEAL_MS = 2600;

// Motion is switched off for users who ask for less of it (prefers-reduced-motion).
const motion = "motion-reduce:animate-none";

/**
 * Plays the opening animation the buyer chose, then calls onDone once. Users who ask for less motion
 * skip straight to onDone.
 */
export function GiftReveal({ animation, onDone }: { animation: string; onDone: () => void }) {
  const doneRef = React.useRef(onDone);
  doneRef.current = onDone;

  React.useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      doneRef.current();
      return;
    }
    const timer = window.setTimeout(() => doneRef.current(), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="gift-reveal"
      data-animation={animation}
      className="flex min-h-64 items-center justify-center [perspective:900px]"
    >
      {animation === "gift_box" ? (
        <div className={`relative mt-12 h-32 w-48 animate-gift-shake bg-[#e63946] ${motion}`}>
          <div className="absolute top-0 left-1/2 h-full w-5 -translate-x-1/2 bg-[#ffd166]" />
          <div
            className={`absolute -top-10 -left-2 h-10 w-52 animate-gift-lid rounded-md bg-[#c1121f] ${motion}`}
          />
        </div>
      ) : animation === "greeting_card" ? (
        <div className="relative h-60 w-44 [transform-style:preserve-3d]">
          <div className="absolute inset-0 rounded-lg bg-[#fff7e6] [backface-visibility:hidden]" />
          <div
            className={`absolute inset-0 origin-left animate-gift-card rounded-lg bg-[#2a9d8f] [backface-visibility:hidden] ${motion}`}
          />
        </div>
      ) : (
        <div className={`relative h-36 w-56 animate-gift-fade-out rounded-lg bg-[#f2c94c] ${motion}`}>
          <div
            className={`absolute top-4 left-4 h-24 w-48 animate-gift-letter rounded bg-white ${motion}`}
          />
          <div
            className={`absolute top-0 left-0 h-0 w-0 origin-top animate-gift-flap border-x-[7rem] border-t-[5rem] border-x-transparent border-t-[#e0a800] ${motion}`}
          />
        </div>
      )}
    </div>
  );
}
