import React, { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { TaskLedgerBundle } from "../followupLedger";
import { AgentTask, TaskResult } from "../types";

/** 现场任务行展开：缩小版执行结果缩略图 + 关键指标 */
export default function TaskResultMiniCard({
  task,
  bundle,
  onOpenFull,
}: {
  task: AgentTask;
  bundle?: TaskLedgerBundle;
  onOpenFull?: () => void;
}) {
  const stats = useMemo(() => summarizeTask(task, bundle), [task, bundle]);

  return (
    <div className="mt-2 overflow-hidden rounded-lg bg-muted/35 ring-1 ring-border/50">
      {/* 缩略图区：圆环分布 + 迷你条 */}
      <div className="relative flex gap-3 bg-gradient-to-br from-sky-500/[0.06] via-transparent to-emerald-500/[0.05] px-2.5 py-2.5">
        <TierThumb
          followup={stats.followup}
          appointment={stats.appointment}
          done={stats.done}
          rate={stats.rate}
        />
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-3 gap-1.5">
            <MiniKpi label="触达" value={String(stats.reached)} />
            <MiniKpi label="跟进" value={String(stats.followup)} tone="danger" />
            <MiniKpi label="预约" value={String(stats.appointment)} tone="sky" />
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-border/60">
              <div
                className="h-full rounded-full bg-emerald-500/80 transition-[width]"
                style={{ width: `${stats.rate}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
              {stats.rate}%
            </span>
          </div>
        </div>
      </div>

      {/* 关键摘录 */}
      {stats.highlights.length > 0 && (
        <ul className="space-y-1 border-t border-border/45 px-2.5 py-2">
          {stats.highlights.map((h) => (
            <li
              key={h}
              className="flex gap-1.5 text-[10px] leading-snug text-muted-foreground"
            >
              <span className="mt-[5px] size-1 shrink-0 rounded-full bg-sky-500/70" />
              <span className="line-clamp-1 text-foreground/85">{h}</span>
            </li>
          ))}
        </ul>
      )}

      {stats.fieldHints.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-border/45 px-2.5 py-2">
          {stats.fieldHints.map((f) => (
            <span
              key={f.label}
              className="inline-flex items-center gap-1 rounded-md bg-background/80 px-1.5 py-0.5 text-[9px] text-muted-foreground ring-1 ring-border/50"
            >
              <span className="text-foreground/80">{f.label}</span>
              <span className="font-mono tabular-nums">{f.rate}%</span>
            </span>
          ))}
        </div>
      )}

      {onOpenFull && (
        <button
          type="button"
          className="flex w-full items-center justify-center gap-0.5 border-t border-border/45 py-1.5 text-[10px] text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
          onClick={(e) => {
            e.stopPropagation();
            onOpenFull();
          }}
        >
          完整结果
          <ChevronRight className="size-3" />
        </button>
      )}
    </div>
  );
}

function MiniKpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "danger" | "sky";
}) {
  return (
    <div className="rounded-md bg-background/70 px-1.5 py-1 ring-1 ring-border/40">
      <p className="text-[9px] text-muted-foreground">{label}</p>
      <p
        className={cn(
          "font-mono text-[12px] font-medium tabular-nums",
          tone === "danger" && "text-destructive",
          tone === "sky" && "text-sky-600",
          !tone && "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}

/** 结果分层缩略图（甜甜圈） */
function TierThumb({
  followup,
  appointment,
  done,
  rate,
}: {
  followup: number;
  appointment: number;
  done: number;
  rate: number;
}) {
  const total = Math.max(1, followup + appointment + done);
  const c = 2 * Math.PI * 16;
  const segs = [
    { n: done, color: "stroke-emerald-500" },
    { n: appointment, color: "stroke-sky-500" },
    { n: followup, color: "stroke-destructive/80" },
  ];
  let offset = 0;

  return (
    <div className="relative size-[52px] shrink-0">
      <svg viewBox="0 0 40 40" className="size-full -rotate-90">
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          className="stroke-border/50"
          strokeWidth="5"
        />
        {segs.map((s, i) => {
          if (s.n <= 0) return null;
          const len = (s.n / total) * c;
          const el = (
            <circle
              key={i}
              cx="20"
              cy="20"
              r="16"
              fill="none"
              className={s.color}
              strokeWidth="5"
              strokeLinecap="butt"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[11px] font-semibold tabular-nums leading-none text-foreground">
          {rate}
        </span>
        <span className="text-[8px] text-muted-foreground">%</span>
      </div>
    </div>
  );
}

function summarizeTask(task: AgentTask, bundle?: TaskLedgerBundle) {
  const items: TaskResult[] = bundle?.results ?? [];
  const followup = items.filter((r) => r.tier === "followup").length;
  const appointment = items.filter((r) => r.tier === "appointment").length;
  const done = items.filter((r) => r.tier === "done").length;
  const reached = items.length > 0 ? items.length : task.completed;
  const rate =
    task.total > 0
      ? Math.round((task.completed / task.total) * 100)
      : items.length
        ? Math.round((done / items.length) * 100)
        : 0;

  const highlights: string[] = [];
  const push = (s?: string) => {
    const t = s?.trim();
    if (!t || highlights.includes(t) || highlights.length >= 3) return;
    highlights.push(t);
  };
  for (const r of items) {
    if (r.tier === "followup") push(r.keyInfo[0] ?? r.reason);
  }
  for (const r of items) {
    if (r.tier === "appointment") push(r.keyInfo[0] ?? r.reason);
  }
  for (const r of items) {
    if (r.tier === "done") push(r.keyInfo[0]);
  }
  if (highlights.length === 0 && task.source) push(task.source);

  const fieldHints =
    bundle?.coverage
      .filter((c) => c.filled > 0)
      .sort((a, b) => b.rate - a.rate)
      .slice(0, 3)
      .map((c) => ({ label: c.field.label, rate: c.rate })) ?? [];

  return { followup, appointment, done, reached, rate, highlights, fieldHints };
}
