import React, { useMemo } from "react";
import { Phone } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { PERSONA_CALL_LIVE, PERSONA_IMAGES } from "../assets";

type Seat = {
  id: number;
  delay: string;
  /** 正在说 / 振铃中 */
  talking: boolean;
};

/**
 * 通话区氛围：一群数字员工分身正在并行外呼。
 * 同一张小康脸 = 数字分身，不是真人坐席大厅。
 */
export default function LiveCallCrowdAnim({
  lines = 4,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  const seats = useMemo(() => {
    const n = Math.min(5, Math.max(3, lines || 3));
    return Array.from({ length: n }, (_, i): Seat => ({
      id: i,
      delay: `${i * 0.32}s`,
      talking: i % 2 === 0 || i === Math.floor(n / 2),
    }));
  }, [lines]);

  return (
    <div
      className={cn(
        "relative flex h-[108px] w-full items-end justify-center overflow-hidden rounded-xl",
        "bg-card ring-1 ring-border/50",
        className
      )}
      aria-hidden
    >
      {/* 柔和台面光，不做雷达/列表 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_oklch,var(--foreground)_6%,transparent),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-x-6 bottom-3 h-px bg-border/60" />

      <ul className="relative flex w-full items-end justify-center gap-2 px-3 pb-4 pt-3 sm:gap-3">
        {seats.map((seat, i) => {
          const scale = i === Math.floor(seats.length / 2) ? 1 : 0.88;
          return (
            <li
              key={seat.id}
              className="flex flex-col items-center"
              style={{
                transform: `scale(${scale})`,
                transformOrigin: "50% 100%",
                zIndex: i === Math.floor(seats.length / 2) ? 2 : 1,
              }}
            >
              <div
                className="relative flex flex-col items-center animate-call-crowd-bob"
                style={{ animationDelay: seat.delay }}
              >
                {/* 通话扩散：仅说话态，一层即可 */}
                {seat.talking && (
                  <span
                    className="pointer-events-none absolute left-1/2 top-0 size-11 -translate-x-1/2 rounded-full border border-emerald-400/40 animate-call-crowd-ring"
                    style={{ animationDelay: seat.delay }}
                  />
                )}

                <div className="relative">
                  <div
                    className={cn(
                      "size-10 overflow-hidden rounded-full bg-muted ring-2 ring-offset-1 ring-offset-card sm:size-11",
                      seat.talking
                        ? "ring-emerald-400/55"
                        : "ring-border/70"
                    )}
                  >
                    <img
                      src={PERSONA_CALL_LIVE}
                      alt=""
                      className="size-full object-cover object-[center_18%]"
                      draggable={false}
                      onError={(e) => {
                        e.currentTarget.src = PERSONA_IMAGES.calling;
                      }}
                    />
                  </div>

                  {/* 拨号中：角标电话 */}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-white ring-2 ring-card",
                      seat.talking ? "bg-emerald-500" : "bg-sky-500"
                    )}
                  >
                    <Phone
                      className={cn(
                        "size-2.5 -scale-x-100",
                        !seat.talking && "animate-call-crowd-phone"
                      )}
                      style={{ animationDelay: seat.delay }}
                    />
                  </span>
                </div>

                {/* 声纹：在说话更活跃 */}
                <div className="mt-1.5 flex h-3 items-end justify-center gap-[2px]">
                  {(seat.talking ? [4, 8, 11, 7, 9] : [3, 5, 4, 6, 3]).map((h, b) => (
                    <span
                      key={b}
                      className={cn(
                        "w-[2px] rounded-full",
                        seat.talking
                          ? "bg-emerald-500/80 animate-call-crowd-bar"
                          : "bg-muted-foreground/30 animate-call-crowd-bar"
                      )}
                      style={{
                        height: h,
                        animationDelay: `calc(${seat.delay} + ${b * 0.08}s)`,
                        animationDuration: seat.talking ? "0.65s" : "1.35s",
                      }}
                    />
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
