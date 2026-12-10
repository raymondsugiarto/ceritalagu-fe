"use client";

import { Gift, Heart, Mail, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GiftAnimation } from "@/lib/gift-api";
import { AnimationSimulator } from "./animation-simulator";

// Icons for the animations the recipient sees. Unknown codes fall back to a sparkle.
const ICONS: Record<string, LucideIcon> = {
  envelope: Mail,
  gift_box: Gift,
  greeting_card: Heart,
};

/** Radio cards to choose the opening animation of a gift. */
export function AnimationPicker({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: GiftAnimation[];
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
}) {
  const selectedName = options.find((o) => o.code === value)?.name ?? value;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => {
          const Icon = ICONS[o.code] ?? Sparkles;
          const selected = o.code === value;
          return (
            <button
              key={o.code}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(o.code)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors disabled:opacity-50",
                selected
                  ? "border-primary bg-primary/10 font-medium text-primary"
                  : "border-border hover:bg-muted",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {o.name}
            </button>
          );
        })}
      </div>
      {value && (
        <div className="mt-1 flex flex-col gap-2">
          <span className="text-xs text-muted-foreground">Simulasi: {selectedName}</span>
          {/* key remounts the simulator when the choice changes, so the new animation plays from the start */}
          <AnimationSimulator key={value} animation={value} label={`Simulasi ${selectedName}`} />
        </div>
      )}
    </div>
  );
}
