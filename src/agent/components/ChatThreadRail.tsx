import React, { useMemo, useState } from "react";
import { MessageSquare, PanelLeftClose, Plus } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { ChatThread } from "../types";

interface ChatThreadRailProps {
  threads: ChatThread[];
  activeThreadId: string;
  onOpenThread: (threadId: string) => void;
  onNewThread: () => void;
  collapsed?: boolean;
  onCollapse?: () => void;
  className?: string;
}

/** 列表时间：同日只显示时刻，更短 */
function railTimeLabel(updatedAt: string) {
  const m = updatedAt.match(/^(\d{2}-\d{2})\s+(\d{2}:\d{2})$/);
  if (!m) return updatedAt;
  const [, md, hm] = m;
  const now = new Date();
  const today = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return md === today ? hm : md;
}

function threadMeta(t: ChatThread) {
  const pending = t.messages.some(
    (m) => m.role === "agent" && m.kind === "plan" && m.status === "pending"
  );
  const done = t.messages.some((m) => m.role === "agent" && m.kind === "summary");
  if (pending) return { label: "待确认", tone: "warn" as const };
  if (done) return { label: "已完成", tone: "muted" as const };
  if (t.title === "新对话" || t.messages.every((m) => m.role !== "user")) {
    return { label: "新对话", tone: "muted" as const };
  }
  return { label: "进行中", tone: "live" as const };
}

/** 夹在侧导与对话区之间的会话列表轨 */
export default function ChatThreadRail({
  threads,
  activeThreadId,
  onOpenThread,
  onNewThread,
  collapsed = false,
  onCollapse,
  className,
}: ChatThreadRailProps) {
  const [tab, setTab] = useState<"open" | "closed">("open");

  const openThreads = useMemo(
    () =>
      threads
        .filter((t) => t.status === "open")
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    [threads]
  );
  const closedThreads = useMemo(
    () =>
      threads
        .filter((t) => t.status === "closed")
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    [threads]
  );

  const list = tab === "open" ? openThreads : closedThreads;

  if (collapsed) return null;

  return (
    <aside
      className={cn(
        "flex h-full w-[176px] shrink-0 flex-col border-r border-border/50 bg-sidebar/30 animate-panel-in",
        className
      )}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-2.5">
        <p className="min-w-0 truncate px-0.5 text-[13px] font-medium text-foreground">对话任务</p>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            size="icon-sm"
            variant="ghost"
            className="size-7"
            onClick={onNewThread}
            title="新对话"
            aria-label="新对话"
          >
            <Plus className="size-3.5" />
          </Button>
          {onCollapse && (
            <Button
              size="icon-sm"
              variant="ghost"
              className="size-7"
              onClick={onCollapse}
              title="收起对话任务"
              aria-label="收起对话任务"
            >
              <PanelLeftClose className="size-3.5" />
            </Button>
          )}
        </div>
      </div>

      <div className="mx-2 mb-1.5 flex rounded-lg bg-muted/45 p-0.5">
        {(
          [
            ["open", "当前", openThreads.length],
            ["closed", "历史", closedThreads.length],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={cn(
              "flex flex-1 items-center justify-center gap-1 rounded-md py-1.5 text-[12px] transition-colors",
              tab === key
                ? "bg-background font-medium text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setTab(key)}
          >
            {label}
            <span className="font-mono text-[10px] tabular-nums opacity-70">{count}</span>
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-3">
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-2 py-10 text-center">
            <MessageSquare className="size-6 text-muted-foreground/35" />
            <p className="text-[12px] text-muted-foreground">
              {tab === "open" ? "暂无当前对话" : "暂无历史对话"}
            </p>
            {tab === "open" && (
              <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={onNewThread}>
                新对话
              </Button>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {list.map((t) => {
              const active = t.id === activeThreadId;
              const meta = threadMeta(t);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onOpenThread(t.id)}
                    className={cn(
                      "relative w-full rounded-lg px-2.5 py-2 text-left pressable",
                      "transition-[background-color,transform] duration-200",
                      active
                        ? "bg-foreground/[0.07] text-foreground"
                        : "text-foreground/90 hover:bg-muted/55"
                    )}
                  >
                    {active && (
                      <span
                        aria-hidden
                        className="absolute top-2 bottom-2 left-0 w-[2px] rounded-full bg-foreground/70"
                      />
                    )}

                    {/* ① 标题：主信息 */}
                    <p className="line-clamp-2 text-[12px] font-medium leading-[1.35] tracking-tight">
                      {t.title}
                    </p>

                    {/* ② 状态 · 时间：次要信息一行对齐 */}
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[10px]",
                          meta.tone === "warn" && "text-amber-700 dark:text-amber-400",
                          meta.tone === "live" && "text-emerald-700 dark:text-emerald-400",
                          meta.tone === "muted" && "text-muted-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "size-1 rounded-full",
                            meta.tone === "warn" && "bg-amber-500",
                            meta.tone === "live" && "bg-emerald-500",
                            meta.tone === "muted" && "bg-muted-foreground/45"
                          )}
                        />
                        {meta.label}
                      </span>
                      <time className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">
                        {railTimeLabel(t.updatedAt)}
                      </time>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
