import React from "react";
import { cn } from "@/src/lib/utils";

export type PresenceOrbState = "idle" | "listening" | "speaking" | "thinking" | "connected";

interface PresenceOrbProps {
  state?: PresenceOrbState;
  /** 0–1 volume hint for ring intensity (optional) */
  level?: number;
  label?: string;
  size?: number;
  className?: string;
  children?: React.ReactNode;
}

/** CSS-only presence orb — ElevenAgents-style center without heavy deps */
export default function PresenceOrb({
  state = "idle",
  level = 0.35,
  label,
  size = 140,
  className,
  children,
}: PresenceOrbProps) {
  const intensity = Math.min(1, Math.max(0.15, level));
  const ringScale = 1 + intensity * 0.18;

  return (
    <div
      className={cn("relative flex flex-col items-center gap-3", className)}
      style={{ width: size }}
    >
      <div className="relative" style={{ width: size, height: size }}>
        {(state === "listening" || state === "speaking") && (
          <>
            <span
              className="absolute inset-0 rounded-full bg-foreground/[0.06] animate-orb-listen-ring"
              aria-hidden
            />
            <span
              className="absolute inset-[8%] rounded-full bg-foreground/[0.04] animate-orb-listen-ring"
              style={{ animationDelay: "0.45s" }}
              aria-hidden
            />
          </>
        )}
        <div
          className={cn(
            "absolute inset-[12%] overflow-hidden rounded-full bg-gradient-to-b from-muted to-background ring-1 ring-border/80 transition-transform duration-300",
            state === "idle" && "animate-orb-breathe",
            state === "speaking" && "animate-orb-speak",
            state === "thinking" && "animate-pulse",
            state === "connected" && "ring-chart-1/40"
          )}
          style={
            state === "listening" || state === "speaking"
              ? { transform: `scale(${ringScale})` }
              : undefined
          }
        >
          {children ?? (
            <div className="flex size-full items-center justify-center">
              <div
                className={cn(
                  "size-[42%] rounded-full bg-foreground/90 transition-all duration-300",
                  state === "listening" && "scale-110",
                  state === "speaking" && "scale-125 bg-foreground",
                  state === "thinking" && "opacity-70",
                  state === "idle" && "opacity-85"
                )}
              />
            </div>
          )}
        </div>
        <div
          className={cn(
            "absolute bottom-2 right-2 size-2.5 rounded-full ring-2 ring-background",
            state === "listening" || state === "speaking" || state === "connected"
              ? "bg-chart-1 animate-live-dot"
              : state === "thinking"
                ? "bg-muted-foreground animate-pulse"
                : "bg-muted-foreground/50"
          )}
        />
      </div>
      {label && (
        <p className="max-w-[220px] text-center text-[12px] font-medium text-foreground">{label}</p>
      )}
    </div>
  );
}
