import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Progress } from "@/src/components/ui/progress";
import { cn } from "@/src/lib/utils";
import { getCallSnippet } from "../persona";
import { AgentSessionState, LiveCallLine } from "../sessionState";
import { estimateSpeechMs } from "../speech";
import { AgentTask, AgentResident, ChatMessage, TaskResult } from "../types";
import FieldWorkingAvatar from "./FieldWorkingAvatar";
import LiveCallCrowdAnim from "./LiveCallCrowdAnim";
import PlanConfirmCard, { type PlanConfirmPayload } from "./PlanConfirmCard";
import TaskResultMiniCard from "./TaskResultMiniCard";
import TodoResultDetail from "./TodoResultDetail";
import { buildTaskLedgers } from "../followupLedger";

type TodoFilter = "all" | "followup" | "appointment";

interface WorkbenchPanelsProps {
  tasks: AgentTask[];
  results: TaskResult[];
  messages: ChatMessage[];
  session: AgentSessionState;
  typing?: boolean;
  residents?: AgentResident[];
  onConfirmAppointment: (resultId: string) => void;
  onTransferHuman: (resultId: string) => void;
  onRecall: (resultId: string) => void;
  onHumanCall: (resultId: string) => void;
  onReuseCommand: (text: string) => void;
  onAskCopilot?: (text: string) => void;
  onOpenFullPage?: (page: "results" | "skills" | "dashboard", taskName?: string) => void;
  onOpenTaskResults?: (taskName: string) => void;
  onConfirmPlan?: (messageId: string, payload: PlanConfirmPayload) => void;
  onCancelPlan?: (messageId: string) => void;
}

const STATUS_LABEL: Record<AgentTask["status"], string> = {
  running: "进行中",
  done: "已完成",
  scheduled: "待执行",
  exception: "异常",
};

const TODO_PAGE_SIZE = 1;

const card =
  "overflow-hidden rounded-xl bg-card ring-1 ring-border/55";
const sectionTitle =
  "text-[13px] font-medium tracking-wide text-muted-foreground";

/**
 * 现场侧栏内容：状态卡 → 通话 → 任务 → 待办
 */
export default function WorkbenchPanels({
  tasks,
  results,
  session,
  typing,
  residents = [],
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onAskCopilot,
  onOpenFullPage,
  onOpenTaskResults,
  onConfirmPlan,
  onCancelPlan,
}: WorkbenchPanelsProps) {
  const [todoFilter, setTodoFilter] = useState<TodoFilter>("all");
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [callIndex, setCallIndex] = useState(0);
  const [todoPage, setTodoPage] = useState(0);
  const todoBodyRef = useRef<HTMLDivElement>(null);

  const {
    phase,
    pendingPlan,
    runningTasks,
    liveCalls,
    followups,
    pendingAppointments,
  } = session;

  const parallelCount = runningTasks.length;

  const safeCallIndex =
    liveCalls.length === 0 ? 0 : Math.min(callIndex, liveCalls.length - 1);
  const activeCall = liveCalls[safeCallIndex] ?? null;
  const focusCalls = useMemo(
    () => (activeCall ? [activeCall] : []),
    [activeCall]
  );
  const canSwipeCalls = liveCalls.length > 1;

  const followupTasks = useMemo(() => {
    const rank: Record<AgentTask["status"], number> = {
      running: 0,
      exception: 1,
      done: 2,
      scheduled: 3,
    };
    return [...tasks]
      .sort((a, b) => {
        const d = rank[a.status] - rank[b.status];
        if (d !== 0) return d;
        // 已完成优先展示进度更高 / 更近的
        if (b.completed !== a.completed) return b.completed - a.completed;
        return a.name.localeCompare(b.name, "zh");
      })
      .slice(0, 4);
  }, [tasks]);

  const taskLedgers = useMemo(
    () => buildTaskLedgers(results, tasks),
    [results, tasks]
  );

  const ledgerByTaskId = useMemo(() => {
    const map = new Map<string, (typeof taskLedgers)[number]>();
    for (const b of taskLedgers) {
      if (b.taskId) map.set(b.taskId, b);
    }
    return map;
  }, [taskLedgers]);

  const filteredTodos = useMemo(() => {
    if (todoFilter === "followup") return followups;
    if (todoFilter === "appointment") return pendingAppointments;
    return [...followups, ...pendingAppointments];
  }, [followups, pendingAppointments, todoFilter]);

  const todoPageCount = Math.max(1, Math.ceil(filteredTodos.length / TODO_PAGE_SIZE));
  const safeTodoPage = Math.min(todoPage, todoPageCount - 1);
  const visibleTodos = filteredTodos.slice(
    safeTodoPage * TODO_PAGE_SIZE,
    safeTodoPage * TODO_PAGE_SIZE + TODO_PAGE_SIZE
  );
  const canSwipeTodos = filteredTodos.length > TODO_PAGE_SIZE;

  useEffect(() => {
    setCallIndex((i) => {
      if (liveCalls.length === 0) return 0;
      return Math.min(i, liveCalls.length - 1);
    });
  }, [liveCalls.length]);

  useEffect(() => {
    setTodoPage(0);
    setExpandedResultId(null);
  }, [todoFilter]);

  useEffect(() => {
    setTodoPage((p) => {
      const pages = Math.max(1, Math.ceil(filteredTodos.length / TODO_PAGE_SIZE));
      return Math.min(p, pages - 1);
    });
  }, [filteredTodos.length]);

  useEffect(() => {
    if (expandedResultId && todoBodyRef.current) {
      const el = todoBodyRef.current.querySelector(`[data-todo-id="${expandedResultId}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [expandedResultId]);

  const statusLine = (() => {
    if (typing || phase === "thinking") return "小康正在理解…";
    if (phase === "planning" && pendingPlan) {
      const p = pendingPlan.plan;
      return `待确认 · ${p.skill.name} · ${p.residents.length} 人`;
    }
    if (parallelCount > 0) {
      const done = liveCalls.reduce((s, c) => s + c.task.completed, 0);
      const total = liveCalls.reduce((s, c) => s + c.task.total, 0);
      const n = liveCalls.length || parallelCount;
      return n > 1
        ? `${n} 路并行 · ${done}/${total || runningTasks.reduce((s, t) => s + t.total, 0)}`
        : `${(activeCall?.task.completed ?? runningTasks[0]?.completed) ?? 0}/${(activeCall?.task.total ?? runningTasks[0]?.total) ?? 0} · ${activeCall?.task.name ?? runningTasks[0]?.name ?? "外呼中"}`;
    }
    if (phase === "alert") {
      return `${followups.length} 跟进 · ${pendingAppointments.length} 预约`;
    }
    return "待命";
  })();

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col gap-4",
        phase === "planning" ? "h-full gap-2" : "h-full"
      )}
    >
      <FieldWorkingAvatar
        session={session}
        typing={typing}
        focusCalls={focusCalls}
        focusCallCount={liveCalls.length}
        statusLine={statusLine}
        compact={phase === "planning"}
      />

      {phase === "planning" && pendingPlan && onConfirmPlan && onCancelPlan ? (
        <section className="flex min-h-0 flex-1 flex-col gap-2">
          <p className={cn(sectionTitle, "shrink-0 px-0.5")}>待确认方案</p>
          <PlanConfirmCard
            message={pendingPlan}
            allResidents={residents}
            variant="panel"
            onConfirm={(payload) => onConfirmPlan(pendingPlan.id, payload)}
            onCancel={() => onCancelPlan(pendingPlan.id)}
          />
        </section>
      ) : null}

      {phase !== "planning" && (liveCalls.length > 0 || parallelCount > 0) && (
        <section className="shrink-0 space-y-2">
          <LiveCallCrowdAnim lines={liveCalls.length || parallelCount} />
          <p className={cn(sectionTitle, "px-0.5")}>通话</p>
          {activeCall ? (
            <CardFlipShell
              key={activeCall.task.id}
              canPrev={canSwipeCalls && safeCallIndex > 0}
              canNext={canSwipeCalls && safeCallIndex < liveCalls.length - 1}
              page={safeCallIndex}
              pageCount={liveCalls.length}
              onPrev={() => setCallIndex((i) => Math.max(0, i - 1))}
              onNext={() =>
                setCallIndex((i) => Math.min(liveCalls.length - 1, i + 1))
              }
              onJump={setCallIndex}
              prevLabel="上一通"
              nextLabel="下一通"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[12px] font-medium text-foreground">
                  {activeCall.resident?.name ?? "接通中"}
                </span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {activeCall.task.completed}/{activeCall.task.total}
                </span>
              </div>
              {activeCall.resident && (
                <CallLiveSnippet line={activeCall} lineIndex={safeCallIndex} />
              )}
            </CardFlipShell>
          ) : (
            <p className="px-1 text-[11px] text-muted-foreground">正在接通…</p>
          )}
        </section>
      )}

      {phase !== "planning" ? (
      <section className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex shrink-0 items-center justify-between gap-2 px-0.5">
          <p className={sectionTitle}>
            任务
            <span className="ml-1.5 font-mono tabular-nums text-muted-foreground/80">
              {followupTasks.length}
            </span>
          </p>
          {onOpenFullPage && (
            <button
              type="button"
              className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => onOpenFullPage("results")}
            >
              全部结果
              <ChevronRight className="size-3" />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          {followupTasks.length === 0 ? (
            <div className={cn(card, "px-3 py-6 text-center text-[11px] text-muted-foreground")}>
              暂无任务
            </div>
          ) : (
            <ul className={cn(card, "divide-y divide-border/45")}>
              {followupTasks.map((t) => {
                const bundle = ledgerByTaskId.get(t.id);
                const canPreview =
                  t.status === "done" ||
                  t.status === "exception" ||
                  (bundle?.results.length ?? 0) > 0;
                const open = expandedTaskId === t.id;
                return (
                  <li key={t.id}>
                    <TaskRow
                      task={t}
                      highlight={t.status === "running"}
                      expanded={open && canPreview}
                      bundle={bundle}
                      onToggle={
                        canPreview
                          ? () =>
                              setExpandedTaskId((prev) =>
                                prev === t.id ? null : t.id
                              )
                          : undefined
                      }
                      onOpenFull={
                        onOpenTaskResults || onOpenFullPage
                          ? () =>
                              onOpenTaskResults
                                ? onOpenTaskResults(t.name)
                                : onOpenFullPage?.("results", t.name)
                          : undefined
                      }
                    />
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <p className={sectionTitle}>
                待办
                <span className="ml-1.5 font-mono tabular-nums text-muted-foreground/80">
                  {filteredTodos.length}
                </span>
              </p>
              <div className="flex rounded-lg bg-muted/50 p-0.5">
                {(
                  [
                    ["all", "全部"],
                    ["followup", "跟进"],
                    ["appointment", "预约"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={cn(
                      "h-6 rounded-md px-2 text-[10px] transition-colors",
                      todoFilter === key
                        ? "bg-background font-medium text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setTodoFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredTodos.length === 0 ? (
              <div className={cn(card, "px-3 py-5 text-center text-[11px] text-muted-foreground")}>
                暂无待办
              </div>
            ) : (
              <CardFlipShell
                key={`todo-page-${safeTodoPage}`}
                canPrev={canSwipeTodos && safeTodoPage > 0}
                canNext={canSwipeTodos && safeTodoPage < todoPageCount - 1}
                page={safeTodoPage}
                pageCount={todoPageCount}
                onPrev={() => {
                  setExpandedResultId(null);
                  setTodoPage((p) => Math.max(0, p - 1));
                }}
                onNext={() => {
                  setExpandedResultId(null);
                  setTodoPage((p) => Math.min(todoPageCount - 1, p + 1));
                }}
                onJump={(i) => {
                  setExpandedResultId(null);
                  setTodoPage(i);
                }}
                prevLabel="上一组待办"
                nextLabel="下一组待办"
                className="animate-feed-enter"
              >
                <div ref={todoBodyRef} className="divide-y divide-border/45">
                  {visibleTodos.map((r) => {
                    const open = expandedResultId === r.id;
                    const isFollowup = r.tier === "followup";
                    return (
                      <div key={r.id} data-todo-id={r.id}>
                        <button
                          type="button"
                          className="flex w-full items-start gap-2 px-0 py-2.5 text-left transition-colors hover:bg-muted/30"
                          onClick={() =>
                            setExpandedResultId((prev) => (prev === r.id ? null : r.id))
                          }
                          aria-expanded={open}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[12px] font-medium text-foreground">
                                {r.residentName}
                              </span>
                              <span
                                className={cn(
                                  "rounded px-1 py-px text-[10px]",
                                  isFollowup
                                    ? "bg-destructive/10 text-destructive"
                                    : "bg-muted text-muted-foreground"
                                )}
                              >
                                {isFollowup
                                  ? r.followupKind === "data_gap"
                                    ? "缺测"
                                    : "跟进"
                                  : "预约"}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                              {r.reason ?? `${r.appointment?.date} · ${r.appointment?.dept}`}
                            </p>
                          </div>
                          <ChevronDown
                            className={cn(
                              "mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform",
                              open && "rotate-180"
                            )}
                          />
                        </button>

                        {!open && (
                          <div className="flex gap-1.5 border-t border-border/45 pb-2.5 pt-2">
                            {r.tier === "appointment" &&
                            r.appointment &&
                            !r.appointment.confirmed ? (
                              <Button
                                size="xs"
                                className="h-7 flex-1 rounded-lg text-[11px]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onConfirmAppointment(r.id);
                                }}
                              >
                                确认挂号
                              </Button>
                            ) : (
                              <Button
                                size="xs"
                                variant="destructive"
                                className="h-7 flex-1 rounded-lg text-[11px]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTransferHuman(r.id);
                                }}
                              >
                                已处理
                              </Button>
                            )}
                            <Button
                              size="xs"
                              variant="ghost"
                              className="h-7 rounded-lg text-[11px]"
                              onClick={(e) => {
                                e.stopPropagation();
                                onHumanCall(r.id);
                              }}
                            >
                              呼入
                            </Button>
                          </div>
                        )}

                        {open && (
                          <div className="border-t border-border/45 py-2.5">
                            <TodoResultDetail
                              result={r}
                              onConfirmAppointment={onConfirmAppointment}
                              onTransferHuman={onTransferHuman}
                              onRecall={onRecall}
                              onHumanCall={onHumanCall}
                              onAskCopilot={onAskCopilot}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardFlipShell>
            )}
          </div>
        </div>
      </section>
      ) : null}
    </div>
  );
}

/**
 * 卡片内翻页：左右贴边小箭头 + 底部圆点
 * 不与进度数字（如 51/86）挤在同一组控件里
 */
function CardFlipShell({
  children,
  canPrev,
  canNext,
  page,
  pageCount,
  onPrev,
  onNext,
  onJump,
  prevLabel,
  nextLabel,
  className,
}: {
  children: React.ReactNode;
  canPrev: boolean;
  canNext: boolean;
  page: number;
  pageCount: number;
  onPrev: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
  prevLabel: string;
  nextLabel: string;
  className?: string;
}) {
  const swipeable = pageCount > 1;
  const showDots = swipeable && pageCount <= 8;

  return (
    <div className={cn(card, "relative", className)}>
      {swipeable && (
        <>
          <button
            type="button"
            className="absolute top-1/2 left-0.5 z-10 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
            aria-label={prevLabel}
            disabled={!canPrev}
            onClick={onPrev}
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <button
            type="button"
            className="absolute top-1/2 right-0.5 z-10 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
            aria-label={nextLabel}
            disabled={!canNext}
            onClick={onNext}
          >
            <ChevronRight className="size-3.5" />
          </button>
        </>
      )}

      <div className={cn("px-3 py-2.5", swipeable && "px-7", swipeable && "pb-1.5")}>
        {children}
      </div>

      {swipeable && (
        <div className="flex items-center justify-center gap-1.5 pb-2 pt-0.5">
          {showDots ? (
            Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`第 ${i + 1} 页`}
                aria-current={i === page ? "true" : undefined}
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  i === page
                    ? "bg-foreground"
                    : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                )}
                onClick={() => onJump(i)}
              />
            ))
          ) : (
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
              {page + 1}/{pageCount}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** 通话行台词：按口播时长换句 + 打字机 */
function CallLiveSnippet({
  line,
  lineIndex,
}: {
  line: LiveCallLine;
  lineIndex: number;
}) {
  const resident = line.resident!;
  const [phase, setPhase] = useState(() => line.task.completed + lineIndex);
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(true);

  const full = useMemo(() => {
    const raw = getCallSnippet(resident, line.task.skillName, phase);
    return raw.replace(/^[「"]+|[」"]+$/g, "").trim();
  }, [resident, line.task.skillName, phase]);

  useEffect(() => {
    setPhase(line.task.completed + lineIndex);
  }, [resident.id, lineIndex, line.task.id]);

  useEffect(() => {
    const chars = Array.from(full);
    const speakMs = estimateSpeechMs(full);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || chars.length === 0) {
      setTyped(full);
      setTyping(false);
      const advance = window.setTimeout(() => setPhase((p) => p + 1), speakMs + 400);
      return () => window.clearTimeout(advance);
    }

    setTyped("");
    setTyping(true);
    let i = 0;
    const step = Math.max(40, Math.round(speakMs / chars.length));

    const id = window.setInterval(() => {
      i += 1;
      setTyped(chars.slice(0, i).join(""));
      if (i >= chars.length) {
        window.clearInterval(id);
        setTyping(false);
      }
    }, step);

    const advance = window.setTimeout(() => setPhase((p) => p + 1), speakMs + 450);

    return () => {
      window.clearInterval(id);
      window.clearTimeout(advance);
    };
  }, [full]);

  return (
    <p className="mt-1 min-h-[1.25rem] text-[11px] leading-snug text-muted-foreground">
      <span className="line-clamp-2">
        {typed}
        {typing && (
          <span
            className="ml-px inline-block h-[0.85em] w-px translate-y-[1px] bg-muted-foreground/70 align-baseline animate-pulse"
            aria-hidden
          />
        )}
      </span>
    </p>
  );
}

function TaskRow({
  task: t,
  highlight,
  expanded,
  bundle,
  onToggle,
  onOpenFull,
}: {
  task: AgentTask;
  highlight?: boolean;
  expanded?: boolean;
  bundle?: ReturnType<typeof buildTaskLedgers>[number];
  onToggle?: () => void;
  onOpenFull?: () => void;
}) {
  const pct = t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0;
  const statusTone =
    t.status === "done"
      ? "bg-emerald-500/10 text-emerald-700"
      : t.status === "exception"
        ? "bg-destructive/10 text-destructive"
        : t.status === "running"
          ? "bg-sky-500/10 text-sky-700"
          : "bg-muted text-muted-foreground";

  return (
    <div className={cn("px-3 py-2.5", highlight && "bg-muted/25")}>
      <button
        type="button"
        className={cn(
          "flex w-full items-start justify-between gap-2 text-left",
          onToggle && "hover:opacity-90"
        )}
        onClick={onToggle}
        disabled={!onToggle}
        aria-expanded={expanded}
      >
        <div className="min-w-0 flex-1">
          <span className="line-clamp-1 text-[12px] font-medium text-foreground">
            {t.name}
          </span>
          <div className="mt-1.5 flex items-center gap-2">
            <Progress value={pct} className="h-1 flex-1" />
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
              {t.completed}/{t.total}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className={cn("rounded px-1.5 py-0.5 text-[10px]", statusTone)}>
            {STATUS_LABEL[t.status]}
          </span>
          {onToggle && (
            <ChevronDown
              className={cn(
                "size-3.5 text-muted-foreground transition-transform",
                expanded && "rotate-180"
              )}
            />
          )}
        </div>
      </button>

      {expanded && (
        <TaskResultMiniCard task={t} bundle={bundle} onOpenFull={onOpenFull} />
      )}
    </div>
  );
}
