import React from "react";
import { Check, Circle, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/src/lib/utils";
import {
  CollectCoverageItem,
  EnrichedResidentProfile,
  VitalCard,
  VitalStatus,
} from "../profileInsights";

const STATUS_STYLE: Record<VitalStatus, { ring: string; text: string; bg: string }> = {
  good: { ring: "text-chart-2", text: "text-chart-4", bg: "bg-chart-2/10" },
  watch: { ring: "text-amber-500", text: "text-amber-700 dark:text-amber-400", bg: "bg-amber-500/10" },
  alert: { ring: "text-destructive", text: "text-destructive", bg: "bg-destructive/10" },
  unknown: { ring: "text-muted-foreground", text: "text-muted-foreground", bg: "bg-muted/40" },
};

/** Apple Health 式体征大卡：大数字 + 对比说明 + 迷你趋势 */
export function ProfileVitalCard({ vital }: { vital: VitalCard }) {
  const style = STATUS_STYLE[vital.status];
  const trendUp = vital.trend.length >= 2 && vital.trend.at(-1)! > vital.trend[0];
  const trendDown = vital.trend.length >= 2 && vital.trend.at(-1)! < vital.trend[0];

  return (
    <div className="flex flex-col rounded-lg bg-card px-3 py-2.5 ring-1 ring-border/50">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">{vital.label}</span>
        <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", style.bg, style.text)}>
          {vital.statusText}
        </span>
      </div>

      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="font-mono text-[22px] font-semibold leading-none tracking-tight tabular-nums">
          {vital.value}
        </span>
        {vital.unit && <span className="text-[11px] text-muted-foreground">{vital.unit}</span>}
      </div>

      {vital.comparison && (
        <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
          {trendUp && <TrendingUp className="size-3 text-amber-500" />}
          {trendDown && <TrendingDown className="size-3 text-chart-2" />}
          {!trendUp && !trendDown && vital.trend.length > 0 && <Minus className="size-3" />}
          {vital.comparison}
        </p>
      )}

      <p className="mt-0.5 text-[10px] text-muted-foreground/80">{vital.normalRange}</p>

      {vital.trend.length > 1 && (
        <div className="mt-2">
          <ProfileSparkline values={vital.trend} status={vital.status} height={28} />
        </div>
      )}
    </div>
  );
}

/** 迷你趋势折线 */
export function ProfileSparkline({
  values,
  status = "unknown",
  height = 32,
  className,
}: {
  values: number[];
  status?: VitalStatus;
  height?: number;
  className?: string;
}) {
  if (values.length < 2) return null;
  const w = 120;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const color =
    status === "alert"
      ? "var(--destructive)"
      : status === "watch"
        ? "oklch(0.75 0.16 75)"
        : "var(--chart-2)";

  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = height - ((v - min) / range) * (height - 8) - 4;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${height}`} className={cn("w-full", className)} preserveAspectRatio="none">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={w}
        cy={height - ((values[values.length - 1] - min) / range) * (height - 8) - 4}
        r={3}
        fill={color}
      />
    </svg>
  );
}

/** Activity Ring 式完整度环 — 简洁、语义明确 */
export function ProfileCompletenessRing({
  value,
  size = 88,
  className,
}: {
  value: number;
  size?: number;
  className?: string;
}) {
  const r = size * 0.38;
  const cx = size / 2;
  const cy = size / 2;
  const c = 2 * Math.PI * r;
  const dash = (value / 100) * c;
  const color = value >= 75 ? "var(--chart-2)" : value >= 45 ? "oklch(0.75 0.16 75)" : "var(--primary)";

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={size * 0.07} />
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={size * 0.07}
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={cn(
            "font-mono font-semibold leading-none tabular-nums",
            size >= 70 ? "text-lg" : "text-[13px]"
          )}
        >
          {value}
        </span>
        <span className="text-[9px] text-muted-foreground">%</span>
      </div>
    </div>
  );
}

/** 采集维度覆盖网格 */
export function ProfileCoverageGrid({ items }: { items: CollectCoverageItem[] }) {
  const done = items.filter((i) => i.collected).length;
  return (
    <div className="rounded-lg bg-muted/20 px-3 py-2.5 ring-1 ring-border/50">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[12px] font-medium text-muted-foreground">采集覆盖</span>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {done}/{items.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.dimension}
            className={cn(
              "flex items-start gap-1.5 rounded-md px-2 py-1.5 text-[11px]",
              item.collected ? "bg-chart-2/8" : "bg-background/60"
            )}
          >
            {item.collected ? (
              <Check className="mt-0.5 size-3 shrink-0 text-chart-2" />
            ) : (
              <Circle className="mt-0.5 size-3 shrink-0 text-muted-foreground/50" />
            )}
            <div className="min-w-0 flex-1">
              <div className={cn("font-medium", !item.collected && "text-muted-foreground")}>
                {item.dimension}
              </div>
              {item.collected && item.lastValue && (
                <div className="mt-0.5 truncate text-[10px] text-muted-foreground">{item.lastValue}</div>
              )}
              {!item.collected && (
                <div className="mt-0.5 text-[10px] text-muted-foreground">待采集</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 列表项：完整度环 + 主指标 */
export function ProfileListPreview({
  profile,
  vital,
}: {
  profile: EnrichedResidentProfile;
  vital?: VitalCard;
}) {
  return (
    <div className="flex items-center gap-3">
      <ProfileCompletenessRing value={profile.profileScore} size={44} />
      {vital && (
        <div className="min-w-0">
          <div className="text-[9px] text-muted-foreground">{vital.label}</div>
          <div className="font-mono text-sm font-semibold tabular-nums">
            {vital.value}
            {vital.unit && <span className="ml-0.5 text-[9px] font-normal text-muted-foreground">{vital.unit}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
