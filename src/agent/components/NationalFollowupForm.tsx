import React, { useEffect, useState } from "react";
import { Columns2, CopyPlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import {
  createFormSheet,
  emptyVisit,
  fieldsForFormType,
  formTitle,
  inferFormType,
  parseChecks,
  serializeChecks,
  type FollowupFormSheet,
  type FormFieldDef,
  type NationalFormType,
} from "../nationalFollowupForm";
import { AgentResident, TaskResult } from "../types";
import { PERSONA } from "../persona";

/** 首屏优先：体征与症状；其余折叠，降低逐项点击成本 */
const PRIMARY_SECTIONS = new Set(["症状", "体征", "评估", "收尾"]);

/** 确认到场时写入的常见默认值（仅填空项，不覆盖已填） */
function visitDefaults(formType: NationalFormType): Record<string, string> {
  const base: Record<string, string> = {
    followup_method: "1", // 门诊
    symptoms: "1", // 无症状
    psych_adjust: "1",
    compliance_behavior: "1",
    adherence: "1",
    side_effects: "1",
    followup_class: "1",
    doctor_sign: PERSONA.nurseName,
  };
  if (formType === "diabetes") {
    base.hypoglycemia = "1";
  }
  if (formType === "hypertension") {
    base.salt = "中";
  }
  return base;
}

function shouldShowField(field: FormFieldDef, cells: Record<string, string>): boolean {
  if (field.key === "followup_date") return false; // 与上方随访日期合一
  if (field.key === "followup_method") return false; // 提到次数区快捷选择
  if (field.key === "symptoms_other") {
    const set = parseChecks(cells.symptoms);
    return set.size > 0 && !set.has("1");
  }
  if (field.key === "side_effects_detail") return cells.side_effects === "2";
  if (field.key === "referral_reason" || field.key === "referral_org") {
    return ["2", "3", "4"].includes(cells.followup_class ?? "");
  }
  return true;
}

interface NationalFollowupFormProps {
  resident: AgentResident;
  results: TaskResult[];
  onChangeForms: (forms: FollowupFormSheet[]) => void;
  onArrivalUIChange?: (ui: {
    visitIndex: number;
    visitTotal: number;
    arrivedAt?: string;
    confirmArrival: () => void;
  } | null) => void;
  onVisitArrived?: (info: { visitIndex: number; arrivedAt: string }) => void;
}

type ViewMode = "focus" | "compare";

/**
 * 国家公卫随访服务记录表 · 站内面访填写
 * 结构精简：选表 → 选次数 → 填字段
 */
export default function NationalFollowupForm({
  resident,
  onChangeForms,
  onArrivalUIChange,
  onVisitArrived,
}: NationalFollowupFormProps) {
  const forms = resident.followupForms ?? [];
  const [activeId, setActiveId] = useState<string | null>(forms[0]?.id ?? null);
  const [selectedCol, setSelectedCol] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>("focus");
  const [showMore, setShowMore] = useState(false);

  const active = forms.find((f) => f.id === activeId) ?? forms[0] ?? null;

  const ensureForms = (next: FollowupFormSheet[]) => {
    onChangeForms(next);
    if (!next.find((f) => f.id === activeId)) {
      setActiveId(next[0]?.id ?? null);
    }
  };

  const patchActive = (updater: (sheet: FollowupFormSheet) => FollowupFormSheet) => {
    if (!active) return;
    const stamp = nowStamp();
    ensureForms(
      forms.map((f) => (f.id === active.id ? { ...updater(f), updatedAt: stamp } : f))
    );
  };

  const createSheet = (type: NationalFormType) => {
    const sheet = createFormSheet(type, {
      recordNo: resident.id.replace(/\D/g, "").slice(-8) || "",
    });
    ensureForms([...forms, sheet]);
    setActiveId(sheet.id);
    setSelectedCol(0);
    setViewMode("focus");
  };

  const setCell = (colIdx: number, key: string, next: string) => {
    patchActive((s) => {
      const visits = s.visits.map((x, idx) => {
        if (idx !== colIdx) return x;
        return { ...x, cells: { ...x.cells, [key]: next } };
      });
      return { ...s, visits };
    });
  };

  const confirmArrivalRef = React.useRef<() => void>(() => {});
  confirmArrivalRef.current = () => {
    if (!active) return;
    const col = Math.min(selectedCol, active.visits.length - 1);
    const n = new Date();
    const stamp = `${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
    const defaults = visitDefaults(active.formType);
    patchActive((s) => {
      const visits = s.visits.map((x, idx) => {
        if (idx !== col) return x;
        const dateLabel = x.dateLabel?.trim() ? x.dateLabel : stamp.slice(0, 5);
        const cells = { ...x.cells };
        for (const [k, v] of Object.entries(defaults)) {
          if (!cells[k]?.trim()) cells[k] = v;
        }
        cells.followup_date = dateLabel;
        return { ...x, arrivedAt: stamp, dateLabel, cells };
      });
      return { ...s, visits };
    });
    onVisitArrived?.({ visitIndex: col, arrivedAt: stamp });
  };

  const copyFromPrevVisit = () => {
    if (!active) return;
    const col = Math.min(selectedCol, active.visits.length - 1);
    if (col <= 0) return;
    const prev = active.visits[col - 1];
    if (!prev) return;
    patchActive((s) => {
      const visits = s.visits.map((x, idx) => {
        if (idx !== col) return x;
        const cells = { ...prev.cells };
        delete cells.followup_date;
        return { ...x, cells, dateLabel: x.dateLabel || "" };
      });
      return { ...s, visits };
    });
  };

  useEffect(() => {
    if (!onArrivalUIChange) return;
    if (!active || forms.length === 0) {
      onArrivalUIChange(null);
      return;
    }
    const col = Math.min(selectedCol, active.visits.length - 1);
    const visit = active.visits[col];
    onArrivalUIChange({
      visitIndex: col,
      visitTotal: active.visits.length,
      arrivedAt: visit?.arrivedAt,
      confirmArrival: () => confirmArrivalRef.current(),
    });
  }, [
    active?.id,
    forms.length,
    selectedCol,
    active?.visits.length,
    active?.visits[Math.min(selectedCol, Math.max(0, (active?.visits.length ?? 1) - 1))]
      ?.arrivedAt,
    onArrivalUIChange,
  ]);

  if (forms.length === 0) {
    return (
      <div className="senior-readable space-y-3">
        <p className="text-[14px] text-muted-foreground">还没有随访表，请新建一张后填写。</p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            className="h-11 text-[14px] font-semibold"
            onClick={() => createSheet(inferFormType(resident.diseases))}
          >
            <Plus className="size-4" />
            新建随访表
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-11 text-[14px]"
            onClick={() => createSheet("hypertension")}
          >
            高血压表
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-11 text-[14px]"
            onClick={() => createSheet("diabetes")}
          >
            糖尿病表
          </Button>
        </div>
      </div>
    );
  }

  if (!active) return null;

  const fields = fieldsForFormType(active.formType);
  const allSections = groupSections(fields);
  const safeCol = Math.min(selectedCol, active.visits.length - 1);
  const focusVisit = active.visits[safeCol]!;
  const hasHtn = forms.some((f) => f.formType === "hypertension");
  const hasDm = forms.some((f) => f.formType === "diabetes");

  const visibleSections = allSections
    .map((sec) => ({
      ...sec,
      fields: sec.fields.filter((f) => shouldShowField(f, focusVisit.cells)),
    }))
    .filter((sec) => sec.fields.length > 0)
    .filter((sec) => showMore || PRIMARY_SECTIONS.has(sec.title));

  const hiddenCount = allSections
    .filter((sec) => !PRIMARY_SECTIONS.has(sec.title))
    .reduce(
      (n, sec) => n + sec.fields.filter((f) => shouldShowField(f, focusVisit.cells)).length,
      0
    );

  return (
    <div className="senior-readable space-y-4">
      {/* 表切换：已有表 + 缺哪种补哪种 */}
      <div className="flex flex-wrap items-center gap-2">
        {forms.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setActiveId(f.id);
              setSelectedCol(0);
            }}
            className={cn(
              "h-10 rounded-lg px-3.5 text-[14px] font-medium transition-colors",
              f.id === active.id
                ? "bg-foreground text-background"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {f.formType === "diabetes" ? "糖尿病随访表" : "高血压随访表"}
          </button>
        ))}
        {!hasHtn && (
          <Button
            size="sm"
            variant="outline"
            className="h-10 text-[13px]"
            onClick={() => createSheet("hypertension")}
          >
            <Plus className="size-4" />
            高血压表
          </Button>
        )}
        {!hasDm && (
          <Button
            size="sm"
            variant="outline"
            className="h-10 text-[13px]"
            onClick={() => createSheet("diabetes")}
          >
            <Plus className="size-4" />
            糖尿病表
          </Button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "focus" ? "compare" : "focus")}
            className="h-9 rounded-lg px-2.5 text-[12px] text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          >
            {viewMode === "focus" ? "多列对照" : "单次填写"}
          </button>
          <Button
            size="sm"
            variant="ghost"
            className="h-9 text-[12px] text-destructive hover:text-destructive"
            onClick={() => {
              if (forms.length === 1) {
                ensureForms([]);
                return;
              }
              ensureForms(forms.filter((f) => f.id !== active.id));
            }}
          >
            删除本表
          </Button>
        </div>
      </div>

      {/* 表体 */}
      <div className="overflow-hidden rounded-xl border border-foreground/20 bg-[#fcfcfa]">
        <div className="border-b border-foreground/15 px-4 py-3 text-center">
          <h3 className="text-[17px] font-semibold tracking-wide">
            {active.title || formTitle(active.formType)}
          </h3>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-5 text-[15px]">
            <span className="inline-flex items-center gap-2">
              <span className="text-muted-foreground">姓名</span>
              <span className="min-w-[4.5rem] border-b border-foreground/35 px-1 font-semibold">
                {resident.name}
              </span>
            </span>
            <label className="inline-flex items-center gap-2">
              <span className="text-muted-foreground">编号</span>
              <input
                value={active.recordNo}
                onChange={(e) => patchActive((s) => ({ ...s, recordNo: e.target.value }))}
                className="w-[9rem] border-b border-foreground/35 bg-transparent px-1 font-mono text-[14px] outline-none"
                placeholder="填写编号"
              />
            </label>
          </div>
        </div>

        {/* 随访次数 */}
        <div className="border-b border-foreground/15 bg-[#f5f5f0] px-3 py-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-[13px] font-medium text-muted-foreground">随访次数</p>
            <div className="flex flex-wrap gap-1">
              {safeCol > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1 text-[12px]"
                  onClick={copyFromPrevVisit}
                >
                  <CopyPlus className="size-3.5" />
                  沿用上次
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1 text-[12px]"
                disabled={active.visits.length >= 8}
                onClick={() =>
                  patchActive((s) => {
                    if (s.visits.length >= 8) return s;
                    return { ...s, visits: [...s.visits, emptyVisit()] };
                  })
                }
              >
                <Columns2 className="size-3.5" />
                加一次
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 gap-1 text-[12px] text-destructive hover:text-destructive"
                disabled={active.visits.length <= 1}
                onClick={() => {
                  if (active.visits.length <= 1) return;
                  patchActive((s) => ({
                    ...s,
                    visits: s.visits.filter((_, i) => i !== safeCol),
                  }));
                  setSelectedCol((c) => Math.max(0, Math.min(c, active.visits.length - 2)));
                }}
              >
                <Trash2 className="size-3.5" />
                删本次
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {active.visits.map((v, i) => {
              const filled = Object.values(v.cells).some((c) => c?.trim());
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedCol(i)}
                  className={cn(
                    "min-w-[7rem] rounded-xl px-3 py-2.5 text-left ring-2 transition-colors",
                    safeCol === i
                      ? "bg-foreground text-background ring-foreground"
                      : "bg-card text-foreground ring-border/70 hover:ring-foreground/40"
                  )}
                >
                  <span className="block text-[15px] font-semibold">第 {i + 1} 次</span>
                  <span
                    className={cn(
                      "mt-0.5 block text-[12px]",
                      safeCol === i ? "text-background/75" : "text-muted-foreground"
                    )}
                  >
                    {v.arrivedAt
                      ? `已到场 ${v.arrivedAt}`
                      : v.dateLabel || (filled ? "已有内容" : "未填")}
                  </span>
                </button>
              );
            })}
          </div>
          {viewMode === "focus" && (
            <div className="mt-3 space-y-2.5 px-1">
              <label className="flex items-center gap-2 text-[14px]">
                <span className="shrink-0 text-muted-foreground">随访日期</span>
                <input
                  value={focusVisit.dateLabel}
                  onChange={(e) => {
                    const val = e.target.value;
                    patchActive((s) => {
                      const visits = s.visits.map((x, idx) =>
                        idx === safeCol
                          ? {
                              ...x,
                              dateLabel: val,
                              cells: { ...x.cells, followup_date: val },
                            }
                          : x
                      );
                      return { ...s, visits };
                    });
                  }}
                  placeholder="如 07-15"
                  className="h-10 max-w-[11rem] flex-1 rounded-lg border border-border/70 bg-background px-3 text-[15px] outline-none focus:ring-2 focus:ring-foreground/20"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2 text-[14px]">
                <span className="shrink-0 text-muted-foreground">随访方式</span>
                {[
                  { code: "1", label: "门诊" },
                  { code: "2", label: "家庭" },
                  { code: "3", label: "电话" },
                ].map((opt) => {
                  const on = (focusVisit.cells.followup_method ?? "1") === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setCell(safeCol, "followup_method", opt.code)}
                      className={cn(
                        "h-9 rounded-lg px-3 text-[13px] font-medium ring-1 transition-colors",
                        on
                          ? "bg-foreground text-background ring-foreground"
                          : "bg-card text-foreground ring-border/60 hover:bg-muted/40"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {viewMode === "focus" ? (
          <div className="divide-y divide-foreground/10">
            {visibleSections.map((sec) => (
              <section key={sec.title} className="px-3 py-3 sm:px-4">
                <h4 className="mb-3 rounded-lg bg-[#eeebe3] px-3 py-2 text-[15px] font-semibold tracking-wide">
                  {sec.title}
                </h4>
                <ul className="space-y-3">
                  {sec.fields.map((field) => (
                    <li
                      key={field.key}
                      className="rounded-xl bg-white px-3 py-3 ring-1 ring-border/55"
                    >
                      <div className="mb-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-[15px] font-semibold text-foreground">
                          {field.label}
                        </span>
                        {field.unit && (
                          <span className="text-[13px] text-muted-foreground">（{field.unit}）</span>
                        )}
                      </div>
                      <CellEditor
                        field={field}
                        value={focusVisit.cells[field.key] ?? ""}
                        namePrefix={`${focusVisit.id}-${field.key}`}
                        large
                        onChange={(next) => setCell(safeCol, field.key, next)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {hiddenCount > 0 && (
              <div className="px-3 py-3 sm:px-4">
                <button
                  type="button"
                  onClick={() => setShowMore((v) => !v)}
                  className="h-11 w-full rounded-xl text-[14px] font-medium text-muted-foreground ring-1 ring-border/55 hover:bg-muted/30 hover:text-foreground"
                >
                  {showMore
                    ? "收起生活方式 / 用药 / 转诊等"
                    : `展开更多（生活方式、用药、转诊等 ${hiddenCount} 项）`}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-[#f3f3ef]">
                  <th className="sticky left-0 z-[1] w-[8.5rem] border border-foreground/20 bg-[#f3f3ef] px-2.5 py-2.5 text-[14px] font-semibold">
                    项目
                  </th>
                  {active.visits.map((v, i) => (
                    <th
                      key={v.id}
                      className={cn(
                        "min-w-[9.5rem] border border-foreground/20 px-2 py-2.5 font-semibold",
                        safeCol === i && "bg-sky-50"
                      )}
                    >
                      <button
                        type="button"
                        className="mb-1 block w-full text-left text-[13px]"
                        onClick={() => setSelectedCol(i)}
                      >
                        第 {i + 1} 次{safeCol === i ? "（当前）" : ""}
                      </button>
                      <span className="text-[12px] font-normal text-muted-foreground">
                        {v.dateLabel || "无日期"}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allSections.map((sec) => (
                  <React.Fragment key={sec.title}>
                    <tr className="bg-[#eeebe3]">
                      <td
                        colSpan={1 + active.visits.length}
                        className="border border-foreground/20 px-2.5 py-2 text-[14px] font-semibold"
                      >
                        {sec.title}
                      </td>
                    </tr>
                    {sec.fields
                      .filter((f) => f.key !== "followup_date" && f.key !== "followup_method")
                      .map((field) => (
                      <tr key={field.key}>
                        <td className="sticky left-0 z-[1] border border-foreground/20 bg-[#fcfcfa] px-2.5 py-2 align-top text-[13px] font-medium">
                          {field.label}
                          {field.unit ? (
                            <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
                              {field.unit}
                            </span>
                          ) : null}
                        </td>
                        {active.visits.map((visit, colIdx) => (
                          <td
                            key={visit.id}
                            className={cn(
                              "border border-foreground/20 px-1.5 py-1.5 align-top",
                              safeCol === colIdx && "bg-sky-50/60"
                            )}
                            onClick={() => setSelectedCol(colIdx)}
                          >
                            <CellEditor
                              field={field}
                              value={visit.cells[field.key] ?? ""}
                              namePrefix={`${visit.id}-${field.key}`}
                              onChange={(next) => setCell(colIdx, field.key, next)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function groupSections(fields: FormFieldDef[]) {
  const order: string[] = [];
  const map = new Map<string, FormFieldDef[]>();
  for (const f of fields) {
    if (!map.has(f.section)) {
      map.set(f.section, []);
      order.push(f.section);
    }
    map.get(f.section)!.push(f);
  }
  return order.map((title) => ({ title, fields: map.get(title)! }));
}

function CellEditor({
  field,
  value,
  onChange,
  namePrefix,
  large = false,
}: {
  field: FormFieldDef;
  value: string;
  onChange: (v: string) => void;
  namePrefix: string;
  large?: boolean;
}) {
  if (field.kind === "checks" && field.options) {
    const set = parseChecks(value);
    const exclusiveNone = field.key === "symptoms";
    return (
      <div className={cn("grid gap-1.5", large ? "sm:grid-cols-2" : "")}>
        {field.options.map((opt) => {
          const on = set.has(opt.code);
          return (
            <label
              key={opt.code}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 ring-1 transition-colors",
                on
                  ? "bg-foreground/[0.06] ring-foreground/25"
                  : "ring-transparent hover:bg-muted/40",
                large ? "min-h-11 text-[14px]" : "text-[12px]"
              )}
            >
              <input
                type="checkbox"
                className={cn("accent-foreground", large ? "size-5" : "size-3.5")}
                checked={on}
                onChange={() => {
                  if (exclusiveNone) {
                    if (opt.code === "1") {
                      onChange(on ? "" : "1");
                      return;
                    }
                    const next = new Set(set);
                    next.delete("1");
                    if (on) next.delete(opt.code);
                    else next.add(opt.code);
                    onChange(serializeChecks(next));
                    return;
                  }
                  const next = new Set(set);
                  if (on) next.delete(opt.code);
                  else next.add(opt.code);
                  onChange(serializeChecks(next));
                }}
              />
              <span>
                {opt.code}. {opt.label}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  if (field.kind === "choice" && field.options) {
    return (
      <div className={cn("flex flex-col gap-1.5", large && "sm:flex-row sm:flex-wrap")}>
        {field.options.map((opt) => {
          const on = value === opt.code;
          return (
            <label
              key={opt.code}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 ring-1 transition-colors",
                on
                  ? "bg-foreground/[0.06] ring-foreground/25"
                  : "ring-transparent hover:bg-muted/40",
                large ? "min-h-11 text-[14px]" : "text-[12px]"
              )}
            >
              <input
                type="radio"
                name={namePrefix}
                className={cn("accent-foreground", large ? "size-5" : "size-3.5")}
                checked={on}
                onChange={() => onChange(opt.code)}
              />
              <span>
                {opt.code}. {opt.label}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={large ? (field.key.includes("med") || field.key.includes("referral") ? 3 : 2) : 1}
      placeholder={field.placeholder ?? "请填写"}
      className={cn(
        "w-full resize-y rounded-lg border border-border/60 bg-background outline-none placeholder:text-muted-foreground/45 focus:ring-2 focus:ring-foreground/15",
        large
          ? "min-h-[3rem] px-3 py-2.5 text-[15px] leading-relaxed"
          : "px-2 py-1.5 text-[13px] leading-snug"
      )}
    />
  );
}

function nowStamp() {
  const n = new Date();
  return `${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")} ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
}
