"use client";

import * as React from "react";
import { RotateCcwIcon } from "lucide-react";
import { GiftReveal } from "@/app/gift/[token]/gift-reveal";
import { Button } from "@/components/ui/button";

/**
 * Plays the recipient's opening animation for one code, so the buyer or admin can see it before it
 * is chosen. It plays once on show and can be replayed; the reveal itself is the same component the
 * recipient sees.
 */
export function AnimationSimulator({ animation, label }: { animation: string; label: string }) {
  const [run, setRun] = React.useState(0);
  const [done, setDone] = React.useState(false);

  // Keyed by `run` so a replay remounts the reveal and starts the animation from the beginning.
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border bg-muted/30 p-4">
      <div key={`${animation}-${run}`} className="w-full" aria-label={label}>
        <GiftReveal animation={animation} onDone={() => setDone(true)} />
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setDone(false);
          setRun((r) => r + 1);
        }}
        disabled={!done}
      >
        <RotateCcwIcon aria-hidden />
        {done ? "Putar ulang" : "Memutar…"}
      </Button>
    </div>
  );
}
