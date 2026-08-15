import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  PhoneForwarded,
  PhoneIncoming,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Separator } from "@/src/components/ui/separator";
import { cn } from "@/src/lib/utils";
import { BTN_SOFT, FIELD, FIELD_CTRL, OnlinePageHeader } from "@/src/lib/js-ui";
import {
  buildTaskLedgers,
  extractFieldValues,
  type TaskLedgerBundle,
} from "../followupLedger";
import { AgentSessionState } from "../sessionState";
import { AgentTask, CallOutcome, ResultTier, TaskResult } from "../types";
import { computeInviteFunnel } from "../utils/stats";
import { ModuleEmpty, moduleStyles } from "./moduleUI";

interface TaskResultsProps {
  results: TaskResult[];
  tasks?: AgentTask[];
  session?: AgentSessionState;
  /** 从工作台任务行跳入时聚焦的任务名 */
  focusTaskName?: string | null;
  onFocusTaskConsumed?: () => void;
  onConfirmAppointment: (resultId: string) => void;
  onTransferHuman: (resultId: string) => void;
  onRecall: (resultId: string) => void;
  onHumanCall: (resultId: string) => void;
  onAskCopilot?: (text: string) => void;
  onBackToWorkbench?: () => void;
}

const TIERS: {
  tier: ResultTier;
  title: string;
  desc: string;
  icon: React.ReactNode;
  ring: string;
}[] = [
  {
    tier: "followup",
    title: "未接 / 拒接 / 拒绝来",
    desc: "需下一轮追打或登记未到原因，可导出未接拒接名单",
    icon: <AlertTriangle className="size-4 text-destructive" />,
    ring: "ring-destructive/20",
  },
  {
    tier: "appointment",
    title: "答应来（待到场）",
    desc: "已答应面访；到站后在居民画像点「确认到场」并填国家表",
    icon: <CalendarCheck className="size-4 text-sky-600" />,
    ring: "ring-sky-500/20",
  },
  {
    tier: "done",
    title: "其他已完成",
    desc: "通知类外呼已完成，或无需到站的通话",
    icon: <CheckCircle2 className="size-4 text-emerald-600" />,
    ring: "ring-emerald-500/20",
  },
];

function resolveFollowupKind(r: TaskResult): "symptom" | "data_gap" | "refused" | "unreachable" {
  if (r.followupKind) return r.followupKind;
  if (r.callOutcome === "no_answer" || r.callOutcome === "rejected_call") return "unreachable";
  if (r.callOutcome === "refused") return "refused";
  const blob = `${r.reason ?? ""} ${r.keyInfo.join(" ")} ${r.suggestion}`;
  if (/缺|未测|来站|来社区|补测|补采|邀约|邀请/.test(blob)) return "data_gap";
  return "symptom";
}
export default function TaskResults({
  results,
  tasks = [],
  focusTaskName,
  onFocusTaskConsumed,
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onAskCopilot,
  onBackToWorkbench,
}: TaskResultsProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<string | null>(null);
  const [taskQuery, setTaskQuery] = useState("");
  const [taskCategory, setTaskCategory] = useState<string>("全部");

  const ledgers = useMemo(() => buildTaskLedgers(results, tasks), [results, tasks]);

  useEffect(() => {
    if (!focusTaskName) return;
    const hit =
      ledgers.find((l) => l.taskName === focusTaskName) ??
      ledgers.find(
        (l) =>
          l.taskName.includes(focusTaskName) ||
          focusTaskName.includes(l.taskName) ||
          l.taskName.replace(/（.*?）|\(.*?\)/g, "").trim() ===
            focusTaskName.replace(/（.*?）|\(.*?\)/g, "").trim()
      );
    if (hit) {
      setActiveTask(hit.taskName);
    }
    onFocusTaskConsumed?.();
  }, [focusTaskName, ledgers, onFocusTaskConsumed]);

  const categories = useMemo(() => {
    const set = new Set(ledgers.map((l) => l.category ?? "其他"));
    return ["全部", ...[...set].sort((a, b) => a.localeCompare(b, "zh"))];
  }, [ledgers]);

  const filteredLedgers = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    return ledgers.filter((l) => {
      if (taskCategory !== "全部" && (l.category ?? "其他") !== taskCategory) return false;
      if (!q) return true;
      const hay = `${l.taskName} ${l.skillName ?? ""} ${l.category ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [ledgers, taskQuery, taskCategory]);

  const selectedName = activeTask ?? filteredLedgers[0]?.taskName ?? ledgers[0]?.taskName ?? null;
  const selected = ledgers.find((l) => l.taskName === selectedName) ?? null;

  const scopedResults = useMemo(
    () => (selectedName ? results.filter((r) => {
      // 与台账匹配规则一致：短名也可命中
      if (r.taskName === selectedName) return true;
      const short = selectedName.replace(/（.*?）|\(.*?\)/g, "").trim();
      return r.taskName === short || selectedName.includes(r.taskName) || r.taskName.includes(short);
    }) : results),
    [results, selectedName]
  );

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <OnlinePageHeader title="任务结果">
        {onBackToWorkbench ? (
          <button type="button" className={BTN_SOFT} onClick={onBackToWorkbench}>
            回工作台
          </button>
        ) : null}
      </OnlinePageHeader>

      {ledgers.length === 0 ? (
        <ModuleEmpty>暂无随访任务产出</ModuleEmpty>
      ) : (
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(200px,240px)_minmax(0,1fr)] lg:items-stretch">
          {/* ② 任务列 */}
          <aside className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden")}>
            <div className="shrink-0 space-y-2 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-foreground">随访任务</span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {filteredLedgers.length}/{ledgers.length}
                </span>
              </div>
              <input
                value={taskQuery}
                onChange={(e) => setTaskQuery(e.target.value)}
                placeholder="搜任务 / 技能"
                className={cn(FIELD, FIELD_CTRL)}
              />
              <div className="flex flex-wrap gap-1">
                {categories.map((c) => {
                  const on = taskCategory === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTaskCategory(c)}
                      className={cn(
                        "h-6 rounded-md px-2 text-[11px] transition-colors",
                        on
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border/40">
              {filteredLedgers.length === 0 ? (
                <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">无匹配任务</p>
              ) : (
                <ul className="divide-y divide-border/40">
                  {filteredLedgers.map((l) => {
                    const active = l.taskName === selectedName;
                    const phoneFields = l.schema.fields.filter((f) => f.channel !== "visit");
                    const completePeople = l.results.filter((r) => {
                      const vals = extractFieldValues(r, l.schema);
                      return phoneFields.every((f) => vals[f.key]?.trim());
                    }).length;
                    const pendingFollow = l.results.filter((r) => r.tier === "followup" && !r.handled).length;
                    return (
                      <li key={l.taskId ?? l.taskName}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTask(l.taskName);
                          }}
                          className={cn(
                            "flex w-full flex-col gap-0.5 px-3 py-2.5 text-left transition-colors",
                            active ? "bg-foreground/[0.06]" : "hover:bg-muted/40"
                          )}
                        >
                          <span className="line-clamp-2 text-[12px] font-medium leading-snug text-foreground">
                            {l.taskName}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                            <TaskStatusPill status={l.taskStatus} />
                            {typeof l.plannedTotal === "number" && (
                              <span className="font-mono tabular-nums">
                                {l.plannedCompleted ?? 0}/{l.plannedTotal}
                              </span>
                            )}
                            <span>
                              {l.results.length} 结果
                              {l.results.length > 0 ? ` · 采全 ${completePeople}` : ""}
                            </span>
                            {pendingFollow > 0 && (
                              <span className="font-medium text-destructive">跟进 {pendingFollow}</span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* ③ 文档区 */}
          <div className="flex min-h-0 min-w-0 flex-col lg:h-full">
            {selected ? (
              <TaskFollowupDocument
                bundle={selected}
                onAskCopilot={onAskCopilot}
                onConfirmAppointment={onConfirmAppointment}
                detail={
                  <div className="min-h-0 space-y-2.5">
                    {TIERS.map(({ tier, title, icon, ring }) => {
                      const items = scopedResults.filter((r) => r.tier === tier);
                      if (items.length === 0) return null;

                      if (tier === "followup") {
                        return (
                          <div key={tier} className="space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[12px] font-medium">
                              {icon}
                              {title}
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {items.length}
                              </span>
                            </div>
                            {items.map((r) => (
                              <ResultDetailCard
                                key={r.id}
                                result={r}
                                schemaFields={selected.schema.fields.map((f) => f.key)}
                                open={expanded === r.id}
                                onToggle={() => setExpanded(expanded === r.id ? null : r.id)}
                                onConfirmAppointment={onConfirmAppointment}
                                onTransferHuman={onTransferHuman}
                                onRecall={onRecall}
                                onHumanCall={onHumanCall}
                                onAskCopilot={onAskCopilot}
                                ring={
                                  resolveFollowupKind(r) === "unreachable" ||
                                  resolveFollowupKind(r) === "refused"
                                    ? "ring-amber-500/25"
                                    : ring
                                }
                              />
                            ))}
                          </div>
                        );
                      }

                      return (
                        <div key={tier} className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[12px] font-medium">
                            {icon}
                            {title}
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {items.length}
                            </span>
                          </div>
                          {items.map((r) => (
                            <ResultDetailCard
                              key={r.id}
                              result={r}
                              schemaFields={selected.schema.fields.map((f) => f.key)}
                              open={expanded === r.id}
                              onToggle={() => setExpanded(expanded === r.id ? null : r.id)}
                              onConfirmAppointment={onConfirmAppointment}
                              onTransferHuman={onTransferHuman}
                              onRecall={onRecall}
                              onHumanCall={onHumanCall}
                              onAskCopilot={onAskCopilot}
                              ring={ring}
                            />
                          ))}
                        </div>
                      );
                    })}
                    {scopedResults.length === 0 && <ModuleEmpty>该任务尚无居民结果</ModuleEmpty>}
                  </div>
                }
              />
            ) : (
              <ModuleEmpty>请选择左侧随访任务</ModuleEmpty>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskStatusPill({ status }: { status?: AgentTask["status"] }) {
  if (!status) return null;
  const map: Record<AgentTask["status"], { label: string; className: string }> = {
    running: { label: "进行中", className: "bg-sky-600" },
    done: { label: "已完成", className: "bg-emerald-600" },
    scheduled: { label: "待执行", className: "bg-neutral-500" },
    exception: { label: "有异常", className: "bg-amber-600" },
  };
  const m = map[status];
  return <Badge className={cn("text-[8px]", m.className)}>{m.label}</Badge>;
}

function buildCollectionSummary(bundle: TaskLedgerBundle) {
  const phoneFields = bundle.schema.fields.filter((f) => f.channel !== "visit");
  const visitFields = bundle.schema.fields.filter((f) => f.channel === "visit");
  const total = bundle.results.length;

  const people = bundle.results.map((r) => {
    const vals = extractFieldValues(r, bundle.schema);
    const missingPhone = phoneFields.filter((f) => !vals[f.key]?.trim());
    const filledPhone = phoneFields.length - missingPhone.length;
    return {
      result: r,
      filledPhone,
      missingPhone,
      complete: missingPhone.length === 0,
    };
  });

  const completeCount = people.filter((p) => p.complete).length;
  const incompleteCount = total - completeCount;

  const fieldStats = phoneFields.map((field) => {
    const filled = people.filter((p) => !p.missingPhone.some((m) => m.key === field.key)).length;
    const missing = total - filled;
    const missingNames = people
      .filter((p) => p.missingPhone.some((m) => m.key === field.key))
      .map((p) => p.result.residentName.replace(/（.*?）|\(.*?\)/g, "").trim())
      .slice(0, 4);
    return { field, filled, missing, missingNames };
  });

  const needSupplement = fieldStats
    .filter((f) => f.missing > 0)
    .sort((a, b) => b.missing - a.missing);

  const incompletePeople = people
    .filter((p) => !p.complete)
    .map((p) => ({
      name: p.result.residentName,
      taskName: p.result.taskName,
      missingLabels: p.missingPhone.map((f) => f.label),
      missingCount: p.missingPhone.length,
    }))
    .sort((a, b) => b.missingCount - a.missingCount);

  return {
    total,
    completeCount,
    incompleteCount,
    phoneFieldCount: phoneFields.length,
    visitFields,
    needSupplement,
    incompletePeople,
    fieldStats,
  };
}

function exportUnreachableCsv(results: TaskResult[], taskName: string) {
  const rows = results.filter(
    (r) => r.callOutcome === "no_answer" || r.callOutcome === "rejected_call"
  );
  const header = ["姓名", "概况", "结果", "时间", "任务"];
  const body = rows.map((r) => [
    r.residentName,
    r.residentMeta,
    r.callOutcome === "no_answer" ? "未接" : "拒接",
    r.time,
    r.taskName,
  ]);
  const csv = [header, ...body]
    .map((line) => line.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${taskName.replace(/\s+/g, "_")}_未接拒接名单.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function TaskFollowupDocument({
  bundle,
  onAskCopilot,
  onConfirmAppointment,
  detail,
}: {
  bundle: TaskLedgerBundle;
  onAskCopilot?: (text: string) => void;
  onConfirmAppointment?: (resultId: string) => void;
  detail?: React.ReactNode;
}) {
  const invite = useMemo(() => computeInviteFunnel(bundle.results), [bundle.results]);
  const unreachable = invite.noAnswer + invite.rejected;

  return (
    <Card className={cn(moduleStyles.tileFlat, moduleStyles.card, "flex h-full min-h-0 flex-col overflow-hidden")}>
      <CardHeader className="shrink-0 gap-1 border-b border-border/40 px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-[14px] font-semibold leading-snug">{bundle.taskName}</CardTitle>
            <CardDescription className="mt-0.5 text-[11px]">
              {bundle.skillName ? `${bundle.skillName} · ` : ""}
              邀约漏斗 · 已拨 {invite.dialed} · 答应 {invite.agreed} · 到场 {invite.arrived}
            </CardDescription>
          </div>
          {unreachable > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-[12px]"
              onClick={() => exportUnreachableCsv(bundle.results, bundle.taskName)}
            >
              导出未接/拒接（{unreachable}）
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
        <div className="flex flex-col gap-5">
          {/* 总结 */}
          <section className="space-y-3">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              {invite.dialed === 0
                ? "本任务尚无外呼结果。"
                : `本批已拨 ${invite.dialed} 人：触达率 ${invite.reachRate}%，答应 ${invite.agreed} 人，实际到场 ${invite.arrived} 人。未接 ${invite.noAnswer}、拒接 ${invite.rejected}、拒绝来 ${invite.refused}。`}
            </p>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <SummaryKpi label="触达率" value={`${invite.reachRate}%`} />
              <SummaryKpi label="答应来" value={invite.agreed} tone="success" />
              <SummaryKpi label="实际到场" value={invite.arrived} />
              <SummaryKpi
                label="未接/拒接"
                value={unreachable}
                tone={unreachable > 0 ? "danger" : undefined}
              />
            </div>

            {(invite.noAnswer > 0 || invite.rejected > 0 || invite.refused > 0) && (
              <div>
                <p className="text-[12px] font-medium text-foreground">需关注名单</p>
                <ul className="mt-1.5 divide-y divide-border/40 rounded-lg ring-1 ring-border/50">
                  {bundle.results
                    .filter(
                      (r) =>
                        r.callOutcome === "no_answer" ||
                        r.callOutcome === "rejected_call" ||
                        r.callOutcome === "refused"
                    )
                    .slice(0, 10)
                    .map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-[12px] font-medium">{r.residentName}</span>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {r.callOutcome === "no_answer"
                              ? "未接"
                              : r.callOutcome === "rejected_call"
                                ? "拒接"
                                : `拒绝来${r.reason ? ` · ${r.reason}` : ""}`}
                          </p>
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          {/* 台账 */}
          <section className="space-y-2">
            <h3 className="text-[12px] font-medium text-foreground">通话与到场明细</h3>
            <ResidentFieldLedger
              bundle={bundle}
              onAskCopilot={onAskCopilot}
              onConfirmAppointment={onConfirmAppointment}
            />
          </section>

          {/* 明细 */}
          <section className="space-y-2">
            <h3 className="text-[12px] font-medium text-foreground">结果明细</h3>
            {detail}
          </section>
        </div>
      </CardContent>
    </Card>
  );
}

function isInvitedToStation(r: TaskResult) {
  if (r.followupKind === "data_gap") return true;
  const blob = `${r.reason ?? ""} ${r.keyInfo.join(" ")} ${r.suggestion} ${Object.values(r.extractedFields ?? {}).join(" ")}`;
  return /已邀约|已邀请|来站|来社区|到站|公卫站/.test(blob);
}

/** 台账/待补居民 → 交给小康的跟进指令 */
function buildLedgerFollowupPrompt(
  taskName: string,
  r: TaskResult,
  missingLabels: string[]
): { label: string; text: string; mode: "recall" | "station" | "done" } {
  const name = r.residentName;
  const miss = missingLabels.length > 0 ? missingLabels.join("、") : "关键随访项";

  if (missingLabels.length === 0 && r.tier === "done") {
    return {
      mode: "done",
      label: "已采全",
      text: `「${taskName}」中${name}电话可采项已齐，无需再外呼；若有新情况再告诉我。`,
    };
  }

  if (isInvitedToStation(r)) {
    return {
      mode: "station",
      label: "等来站补采",
      text: `「${taskName}」中${name}已邀约来社区公卫站补测。请登记待办：到站时通过面访/录音补全「${miss}」，在居民到站前不要反复外呼催促；到站未至再提醒一次。`,
    };
  }

  return {
    mode: "recall",
    label: "再次外呼",
    text: `帮我再次外呼「${taskName}」里的${name}，补采缺失项：${miss}。采不全就继续安排二次外呼，直到电话可采数据补全为止。`,
  };
}

function SummaryKpi({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: "default" | "success" | "danger";
}) {
  return (
    <div
      className={cn(
        "rounded-md px-2.5 py-2 ring-1 ring-border/50",
        tone === "success" && "bg-emerald-50/60 ring-emerald-500/20",
        tone === "danger" && "bg-destructive/[0.04] ring-destructive/20",
        tone === "default" && "bg-muted/30"
      )}
    >
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 truncate text-[15px] font-semibold tabular-nums leading-none">{value}</div>
      {hint && <div className="mt-1 text-[10px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

function callOutcomeLabel(r: TaskResult): string {
  switch (resolveCallOutcome(r)) {
    case "no_answer":
      return "未接";
    case "rejected_call":
      return "拒接";
    case "refused":
      return "拒绝来";
    case "agreed":
      return "答应来";
    case "other":
      return "其他";
  }
}

function resolveCallOutcome(r: TaskResult): CallOutcome {
  if (r.callOutcome) return r.callOutcome;
  if (r.tier === "appointment") return "agreed";
  if (r.tier === "followup") {
    if (r.followupKind === "unreachable") return "no_answer";
    if (r.followupKind === "refused") return "refused";
    return "other";
  }
  return "other";
}

function refuseReasonLabel(r: TaskResult): string {
  if (resolveCallOutcome(r) !== "refused") return "";
  switch (r.refuseReason) {
    case "busy":
      return "忙";
    case "self_test_home":
      return "在家自测";
    case "unwilling":
      return "不想来";
    case "other":
      return "其他";
    default:
      return r.reason?.trim() || "";
  }
}

/** 仅「答应来」且有明确时段时返回；否则空（不写 —） */
function agreedSlotDisplay(r: TaskResult): string {
  if (resolveCallOutcome(r) !== "agreed") return "";
  return (r.agreedSlot || r.appointment?.date || "").trim();
}

function resolveArrivalStatus(r: TaskResult): TaskResult["arrivalStatus"] | "none" {
  if (r.arrivalStatus) return r.arrivalStatus;
  if (resolveCallOutcome(r) === "agreed") return "awaiting";
  return "none";
}

function callOutcomeTextClass(outcome: CallOutcome) {
  if (outcome === "no_answer" || outcome === "rejected_call")
    return "text-amber-800 dark:text-amber-400";
  if (outcome === "refused") return "text-orange-700 dark:text-orange-400";
  if (outcome === "agreed") return "text-sky-700 dark:text-sky-400";
  return "text-muted-foreground";
}

function ResidentFieldLedger({
  bundle,
  onAskCopilot,
  onConfirmAppointment,
}: {
  bundle: TaskLedgerBundle;
  onAskCopilot?: (text: string) => void;
  onConfirmAppointment?: (resultId: string) => void;
}) {
  const rows = useMemo(() => {
    const rank = (r: TaskResult) => {
      const o = resolveCallOutcome(r);
      if (o === "no_answer" || o === "rejected_call") return 0;
      if (o === "refused") return 1;
      if (o === "agreed") {
        const a = resolveArrivalStatus(r);
        if (a === "overdue") return 2;
        if (a === "awaiting") return 3;
        return 4;
      }
      return 5;
    };
    return [...bundle.results].sort((a, b) => {
      const d = rank(a) - rank(b);
      if (d !== 0) return d;
      return a.residentName.localeCompare(b.residentName, "zh");
    });
  }, [bundle.results]);

  const planned = bundle.plannedTotal ?? rows.length;
  const missingCount = Math.max(0, planned - rows.length);

  if (rows.length === 0) {
    return (
      <ModuleEmpty>
        {planned > 0
          ? `本任务计划 ${planned} 人，结果尚未写入（外呼进行中或未开始）`
          : "本任务暂无居民记录"}
      </ModuleEmpty>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-muted-foreground">
        已拨 <span className="font-mono tabular-nums text-foreground">{rows.length}</span>
        {missingCount > 0 ? (
          <>
            {" / "}
            <span className="font-mono tabular-nums">{planned}</span>
            {bundle.taskStatus === "exception" ? "（异常中断，未拨完）" : null}
            {bundle.taskStatus === "running" ? "（外呼进行中）" : null}
          </>
        ) : null}
      </p>
      <div className="overflow-x-auto rounded-lg ring-1 ring-border/50">
        <table className="w-full min-w-[640px] border-collapse text-left text-[11px]">
          <thead>
            <tr className="border-b border-border/40 bg-muted/40">
              <th className="sticky left-0 z-[1] bg-muted/90 px-2.5 py-1.5 font-medium">居民</th>
              <th className="whitespace-nowrap px-2 py-1.5 font-medium">通话</th>
              <th className="px-2 py-1.5 font-medium">原因</th>
              <th className="px-2 py-1.5 font-medium">预约</th>
              <th className="whitespace-nowrap px-2 py-1.5 font-medium">到场</th>
              {(onAskCopilot || onConfirmAppointment) && (
                <th className="sticky right-0 z-[1] min-w-[148px] bg-muted/90 px-2 py-1.5 font-medium">
                  操作
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const outcome = resolveCallOutcome(r);
              const arrival = resolveArrivalStatus(r);
              const reason = refuseReasonLabel(r);
              const slot = agreedSlotDisplay(r);
              const needsFollow =
                outcome === "agreed" && (arrival === "awaiting" || arrival === "overdue");
              const needsRedial =
                outcome === "no_answer" ||
                outcome === "rejected_call" ||
                needsFollow;

              const followText = needsFollow
                ? `「${bundle.taskName}」中${r.residentName}已答应到站${slot ? `（约 ${slot}）` : ""}但尚未到场，请跟进提醒其到站面访。`
                : outcome === "no_answer" || outcome === "rejected_call"
                  ? `帮我把「${bundle.taskName}」里的${r.residentName}纳入下一轮追打（${callOutcomeLabel(r)}）。`
                  : outcome === "refused"
                    ? `「${bundle.taskName}」中${r.residentName}拒绝到站${reason ? `（${reason}）` : ""}，先记原因，不要反复催。`
                    : `查看「${bundle.taskName}」中${r.residentName}的外呼结果。`;

              const redialText = needsFollow
                ? `帮我对「${bundle.taskName}」里的${r.residentName}发起二次外呼：其已答应到站${slot ? `（原约 ${slot}）` : ""}但未到场，确认是否改约或仍来。`
                : `帮我对「${bundle.taskName}」里的${r.residentName}发起二次外呼（上次${callOutcomeLabel(r)}）。`;

              const showActions =
                Boolean(onAskCopilot) &&
                (needsFollow || outcome === "refused" || needsRedial);

              return (
                <tr key={r.id} className="border-b border-border/40 hover:bg-muted/20">
                  <td className="sticky left-0 z-[1] bg-card/95 px-2.5 py-2">
                    <div className="text-[12px] font-medium text-foreground">{r.residentName}</div>
                    <div className="text-[10px] text-muted-foreground">{r.residentMeta}</div>
                  </td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-2 py-2 align-middle font-medium",
                      callOutcomeTextClass(outcome)
                    )}
                  >
                    {callOutcomeLabel(r)}
                  </td>
                  <td className="max-w-[140px] px-2 py-2 align-middle leading-snug text-muted-foreground">
                    {reason || null}
                  </td>
                  <td className="max-w-[140px] px-2 py-2 align-middle leading-snug text-foreground">
                    {slot || null}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 align-middle">
                    {arrival === "arrived" ? (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {slot || "已到场"}
                      </span>
                    ) : arrival === "overdue" ? (
                      <span className="text-destructive">逾期未到</span>
                    ) : arrival === "awaiting" && onConfirmAppointment ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        className="h-6 px-2 text-[10px]"
                        onClick={() => onConfirmAppointment(r.id)}
                      >
                        确认到场
                      </Button>
                    ) : arrival === "awaiting" ? (
                      <span className="text-sky-700 dark:text-sky-400">待到场</span>
                    ) : null}
                  </td>
                  {(onAskCopilot || onConfirmAppointment) && (
                    <td className="sticky right-0 z-[1] bg-card/95 px-1.5 py-1.5">
                      {showActions ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {(needsFollow || outcome === "refused" || needsRedial) && (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              className="h-6 gap-1 px-2 text-[10px]"
                              onClick={() => onAskCopilot?.(followText)}
                            >
                              <Bot className="size-3" />
                              小康跟进
                            </Button>
                          )}
                          {needsRedial && (
                            <Button
                              type="button"
                              size="xs"
                              variant="secondary"
                              className="h-6 gap-1 px-2 text-[10px]"
                              onClick={() => onAskCopilot?.(redialText)}
                            >
                              <PhoneForwarded className="size-3" />
                              二次外呼
                            </Button>
                          )}
                        </div>
                      ) : null}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TierPill({
  tier,
  kind,
}: {
  tier: ResultTier;
  kind?: "symptom" | "data_gap" | "refused" | "unreachable";
}) {
  if (tier === "followup" && kind === "unreachable")
    return <Badge className="bg-amber-700 text-[8px]">未接/拒接</Badge>;
  if (tier === "followup" && kind === "refused")
    return <Badge className="bg-orange-600 text-[8px]">拒绝来</Badge>;
  if (tier === "followup" && kind === "data_gap")
    return <Badge className="bg-amber-600 text-[8px]">缺测·来站</Badge>;
  if (tier === "followup")
    return (
      <Badge variant="destructive" className="text-[8px]">
        需跟进
      </Badge>
    );
  if (tier === "appointment") return <Badge className="bg-sky-600 text-[8px]">答应来</Badge>;
  return <Badge className="bg-emerald-600 text-[8px]">已完成</Badge>;
}

function ResultDetailCard({
  result: r,
  schemaFields,
  open,
  onToggle,
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onAskCopilot,
  ring,
}: {
  result: TaskResult;
  schemaFields: string[];
  open: boolean;
  onToggle: () => void;
  onConfirmAppointment: (id: string) => void;
  onTransferHuman: (id: string) => void;
  onRecall: (id: string) => void;
  onHumanCall: (id: string) => void;
  onAskCopilot?: (text: string) => void;
  ring: string;
}) {
  const fields = r.extractedFields ?? {};
  const shown = schemaFields.filter((k) => fields[k]).slice(0, 6);

  return (
    <div className={cn(moduleStyles.tileFlat, "overflow-hidden ring-1", ring)}>
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-muted/30"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] font-medium">{r.residentName}</span>
            <span className="text-[10px] text-muted-foreground">{r.residentMeta}</span>
            {r.tier === "followup" && resolveFollowupKind(r) === "data_gap" && (
              <span className="text-[10px] text-amber-700">缺测·来站</span>
            )}
            {r.tier === "followup" && resolveFollowupKind(r) === "symptom" && (
              <span className="text-[10px] text-destructive">症状异常</span>
            )}
            {r.handled && <span className="text-[10px] text-muted-foreground">已处理</span>}
            {r.appointment?.confirmed && (
              <span className="text-[10px] text-emerald-700">挂号已确认</span>
            )}
          </div>
          {r.reason && (
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{r.reason}</p>
          )}
          {shown.length > 0 && !open && (
            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
              {shown.map((k) => fields[k]).join(" · ")}
            </p>
          )}
        </div>
        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{r.time}</span>
        <ChevronDown
          className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <>
          <Separator />
          <div className="grid grid-cols-1 gap-3 bg-muted/15 px-3 py-3 lg:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-medium text-muted-foreground">对话记录</div>
              <div className="flex flex-col gap-2 rounded-lg bg-background/80 p-2.5 ring-1 ring-border/40">
                {r.transcript.map((t, i) => (
                  <div key={i} className={cn("flex gap-2", t.role !== "agent" && "flex-row-reverse")}>
                    <div
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full",
                        t.role === "agent" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {t.role === "agent" ? <Bot className="size-3" /> : <UserRound className="size-3" />}
                    </div>
                    <p
                      className={cn(
                        "max-w-[85%] rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed",
                        t.role === "agent"
                          ? "rounded-tl-sm bg-primary/5 text-foreground"
                          : "rounded-tr-sm bg-muted text-foreground"
                      )}
                    >
                      {t.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <div>
                <div className="mb-1 text-[11px] font-medium text-muted-foreground">结构化采集</div>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(fields).length === 0
                    ? r.keyInfo.map((k) => (
                        <Badge key={k} variant="outline" className="h-5 px-1.5 text-[10px] font-normal">
                          {k}
                        </Badge>
                      ))
                    : Object.entries(fields).map(([k, v]) => (
                        <Badge
                          key={k}
                          variant="outline"
                          className="h-auto max-w-full whitespace-normal px-1.5 py-0.5 text-[10px] font-normal"
                        >
                          {v}
                        </Badge>
                      ))}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-amber-50/50 px-2.5 py-2 dark:bg-amber-950/20">
                <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                <div>
                  <div className="text-[11px] font-medium text-amber-800 dark:text-amber-200">后续建议</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{r.suggestion}</p>
                </div>
              </div>

              {r.appointment && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-sky-50/50 px-2.5 py-2 dark:bg-sky-950/20">
                  <div>
                    <div className="text-[11px] font-medium text-sky-800 dark:text-sky-200">就诊预约</div>
                    <div className="mt-0.5 font-mono text-[11px] text-foreground">
                      {r.appointment.date} · {r.appointment.dept}
                    </div>
                  </div>
                  {r.appointment.confirmed ? (
                    <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-600">
                      <CheckCircle2 className="size-3.5" />
                      已确认
                    </span>
                  ) : (
                    <Button size="xs" onClick={() => onConfirmAppointment(r.id)}>
                      确认挂号
                    </Button>
                  )}
                </div>
              )}

              <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-0.5">
                {!r.handled && r.tier === "followup" && (
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-7 text-[11px]"
                    onClick={() => onTransferHuman(r.id)}
                  >
                    <PhoneForwarded data-icon="inline-start" />
                    标记已处理
                  </Button>
                )}
                {onAskCopilot && !r.handled && r.tier === "followup" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-7 text-[11px]"
                    onClick={() => onAskCopilot(`帮我跟进${r.residentName}：${r.reason ?? r.taskName}`)}
                  >
                    小康跟进
                  </Button>
                )}
                <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => onRecall(r.id)}>
                  <RotateCcw data-icon="inline-start" />
                  二次外呼
                </Button>
                <Button size="sm" className="h-7 text-[11px]" onClick={() => onHumanCall(r.id)}>
                  <PhoneIncoming data-icon="inline-start" />
                  人工呼入
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
