import React, { useMemo } from "react";
import { AlertTriangle, CalendarCheck, Check, Circle, Stethoscope } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { cn } from "@/src/lib/utils";
import {
  extractFieldValues,
  resolveFollowupSchema,
  type FollowupFieldDef,
  type FollowupTaskSchema,
} from "../followupLedger";
import {
  buildProfileSnapshot,
  EnrichedResidentProfile,
} from "../profileInsights";
import { AgentResident, TaskResult } from "../types";

interface ResidentProfileVizProps {
  profile: EnrichedResidentProfile;
  /** 用于回填国家随访表字段（电话预填） */
  results?: TaskResult[];
  className?: string;
  /** 外层已展示姓名时隐藏身份标题 */
  hideIdentity?: boolean;
}

const RISK_CHIP = {
  normal: "bg-muted text-muted-foreground",
  watch: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  urgent: "bg-destructive/10 text-destructive",
} as const;

const FD_STATUS = {
  signed: "已签约",
  pending_renew: "待续约",
  unsigned: "未签约",
} as const;

type FormSection = { title: string; keys: string[] };

const FORM_SECTIONS: FormSection[] = [
  { title: "症状", keys: ["symptoms"] },
  {
    title: "体征",
    keys: ["blood_pressure", "weight", "heart_rate", "fasting_glucose", "dorsalis_pedis"],
  },
  {
    title: "生活方式指导",
    keys: [
      "smoking",
      "drinking",
      "exercise",
      "salt",
      "staple_food",
      "psych_adjust",
      "compliance_behavior",
    ],
  },
  {
    title: "用药与检查",
    keys: ["adherence", "side_effects", "hypoglycemia", "medications", "insulin"],
  },
  {
    title: "随访结论",
    keys: ["followup_class", "complications", "referral", "next_followup"],
  },
];

function formTitleForResident(r: AgentResident, schema: FollowupTaskSchema): string {
  const blob = r.diseases.join(" ");
  const dm = /糖尿病/.test(blob);
  const htn = /高血压/.test(blob);
  if (dm && htn) return "慢病随访服务记录表（高血压 / 糖尿病）";
  if (dm) return "2型糖尿病患者随访服务记录表";
  if (htn) return "高血压患者随访服务记录表";
  return schema.title.replace(/台账/, "记录表");
}

function schemaForResident(r: AgentResident): FollowupTaskSchema {
  const blob = r.diseases.join(" ");
  if (/糖尿病/.test(blob)) return resolveFollowupSchema("糖尿病随访", "sk_diabetes");
  if (/高血压/.test(blob)) return resolveFollowupSchema("高血压随访", "sk_hypertension");
  if (/慢病/.test(blob)) return resolveFollowupSchema("慢病随访", "sk_chronic");
  if (r.familyDoctor) return resolveFollowupSchema("家庭医生签约", "sk_family_doctor");
  return resolveFollowupSchema(r.diseases[0] ?? "通用随访");
}

function channelBadge(field: FollowupFieldDef, filled: boolean): {
  label: string;
  className: string;
} {
  if (field.channel === "visit") {
    return filled
      ? { label: "已面访", className: "bg-emerald-500/10 text-emerald-700" }
      : { label: "需面访", className: "bg-amber-500/10 text-amber-800" };
  }
  if (field.channel === "either") {
    return filled
      ? { label: "电话预填 · 待医生确认", className: "bg-sky-500/10 text-sky-700" }
      : { label: "待医生测量", className: "bg-muted text-muted-foreground" };
  }
  return filled
    ? { label: "电话预填", className: "bg-sky-500/10 text-sky-700" }
    : { label: "待完善", className: "bg-muted text-muted-foreground" };
}

/**
 * 居民画像详情：对齐国家公卫随访服务记录表
 * 电话外呼写入预填；现场测量与表单最终完善由公卫医生完成。
 */
export default function ResidentProfileViz({
  profile,
  results = [],
  className,
  hideIdentity = false,
}: ResidentProfileVizProps) {
  const snapshot = useMemo(() => buildProfileSnapshot(profile), [profile]);
  const { resident: r } = profile;

  const schema = useMemo(() => schemaForResident(r), [r]);
  const formTitle = useMemo(() => formTitleForResident(r, schema), [r, schema]);

  const fieldValues = useMemo(() => {
    const matched = results.filter((res) => {
      const base = res.residentName.replace(/（.*?）|\(.*?\)/g, "").trim();
      return base === r.name || res.residentName.startsWith(r.name);
    });
    const merged: Record<string, string> = {};
    for (const res of matched) {
      const vals = extractFieldValues(res, schema);
      for (const [k, v] of Object.entries(vals)) {
        if (v?.trim() && !merged[k]) merged[k] = v.trim();
      }
    }
    return merged;
  }, [results, r.name, schema]);

  const visibleFields = useMemo(() => {
    const blob = r.diseases.join(" ");
    const dm = /糖尿病/.test(blob);
    const htn = /高血压/.test(blob);
    return schema.fields.filter((f) => {
      if (!dm && ["fasting_glucose", "dorsalis_pedis", "staple_food", "hypoglycemia", "insulin"].includes(f.key)) {
        return false;
      }
      if (!htn && !dm && f.key === "salt") return true;
      return true;
    });
  }, [schema.fields, r.diseases]);

  const fieldByKey = useMemo(() => {
    const map = new Map<string, FollowupFieldDef>();
    for (const f of visibleFields) map.set(f.key, f);
    return map;
  }, [visibleFields]);

  const phoneFilled = visibleFields.filter(
    (f) => f.channel === "phone" && fieldValues[f.key]
  ).length;
  const phoneTotal = visibleFields.filter((f) => f.channel === "phone").length;
  const doctorPending = visibleFields.filter((f) => {
    if (f.channel === "visit") return !fieldValues[f.key];
    if (f.channel === "either") return !fieldValues[f.key];
    return false;
  }).length;

  const fd = r.familyDoctor;
  const fdStatusLabel = fd
    ? FD_STATUS[fd.status as keyof typeof FD_STATUS] ?? fd.status
    : null;

  const metaBits = [
    r.district.replace(/片区$/, ""),
    `随访 ${r.followCycle}`,
    profile.lastCallAt ? `最近外呼 ${profile.lastCallAt}` : null,
  ].filter(Boolean) as string[];

  const primaryFocus = snapshot.focusItems[0];

  return (
    <div className={cn("space-y-4", className)}>
      {!hideIdentity && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
                {r.name}
              </h3>
              <span className="text-[12px] text-muted-foreground">
                {r.gender === "male" ? "男" : "女"} · {r.age}岁
              </span>
              <span
                className={cn(
                  "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                  RISK_CHIP[snapshot.riskLevel]
                )}
              >
                {snapshot.riskLevel === "urgent" && (
                  <AlertTriangle className="mr-0.5 size-3" />
                )}
                {snapshot.riskLabel}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">{metaBits.join(" · ")}</p>
          </div>
        </div>
      )}

      {hideIdentity && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-muted-foreground">
            {r.gender === "male" ? "男" : "女"} · {r.age}岁
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium",
              RISK_CHIP[snapshot.riskLevel]
            )}
          >
            {snapshot.riskLevel === "urgent" && (
              <AlertTriangle className="mr-0.5 size-3" />
            )}
            {snapshot.riskLabel}
          </span>
          <span className="text-[11px] text-muted-foreground">{metaBits.join(" · ")}</span>
        </div>
      )}

      {/* 表单归属说明 */}
      <div className="rounded-xl bg-muted/30 px-3 py-2.5 ring-1 ring-border/50">
        <div className="flex items-start gap-2">
          <Stethoscope className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <div className="min-w-0 space-y-1">
            <p className="text-[12px] font-medium text-foreground">{formTitle}</p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              对齐《国家基本公共卫生服务规范》随访表。电话中采集的内容会写入预填；
              <span className="text-foreground/85">现场测量与表单最终完善由公卫医生完成</span>
              。
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-[10px] text-sky-700">
                电话预填 {phoneFilled}/{phoneTotal}
              </span>
              <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-800">
                待医生完善 {doctorPending}
              </span>
            </div>
          </div>
        </div>
      </div>

      {(primaryFocus || snapshot.pendingAppointment) && (
        <section className="space-y-2">
          <p className="text-[11px] font-medium text-muted-foreground">当前事由</p>
          {primaryFocus && (
            <div
              className={cn(
                "rounded-xl px-3 py-2.5 ring-1",
                primaryFocus.level === "urgent"
                  ? "bg-destructive/[0.04] ring-destructive/20"
                  : "bg-muted/30 ring-border/50"
              )}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-medium text-foreground">
                  {primaryFocus.title}
                </span>
                <span className="text-[10px] text-muted-foreground">{primaryFocus.from}</span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-foreground/90">
                {primaryFocus.detail}
              </p>
            </div>
          )}
          {snapshot.pendingAppointment && (
            <div className="flex items-center gap-2 rounded-xl bg-sky-50/70 px-3 py-2 text-[12px] ring-1 ring-sky-200/60 dark:bg-sky-950/20 dark:ring-sky-800/40">
              <CalendarCheck className="size-3.5 shrink-0 text-sky-700 dark:text-sky-400" />
              <span>
                待确认预约 · {snapshot.pendingAppointment.date} ·{" "}
                {snapshot.pendingAppointment.dept}
              </span>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2 rounded-xl bg-muted/20 px-3 py-2.5 ring-1 ring-border/45">
        <div className="flex gap-2 text-[12px]">
          <span className="shrink-0 text-muted-foreground">外呼偏好</span>
          <span className="min-w-0 text-foreground">{r.preference}</span>
        </div>
        {fd && (
          <div className="flex gap-2 border-t border-border/40 pt-2 text-[12px]">
            <span className="shrink-0 text-muted-foreground">家庭医生</span>
            <span className="min-w-0 text-foreground">
              {fdStatusLabel}
              <span className="text-muted-foreground"> · </span>
              {fd.teamName}
              <span className="text-muted-foreground"> · </span>
              {fd.packageName}
            </span>
          </div>
        )}
        {(r.diseases.length > 0 || r.tags.length > 0) && (
          <div className="flex flex-wrap gap-1 border-t border-border/40 pt-2">
            {r.diseases.map((d) => (
              <Badge key={d} variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
                {d}
              </Badge>
            ))}
            {r.tags.map((t) => (
              <Badge key={t} variant="outline" className="h-5 px-1.5 text-[10px] font-normal">
                {t}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* 国家随访表字段 */}
      <div className="space-y-4">
        {(() => {
          const sections = FORM_SECTIONS.map((section) => ({
            ...section,
            rows: section.keys
              .map((k) => fieldByKey.get(k))
              .filter((f): f is FollowupFieldDef => !!f),
          })).filter((s) => s.rows.length > 0);

          const used = new Set(sections.flatMap((s) => s.rows.map((f) => f.key)));
          const rest = visibleFields.filter((f) => !used.has(f.key));
          const display =
            sections.length > 0
              ? rest.length > 0
                ? [...sections, { title: "其他采集项", rows: rest }]
                : sections
              : [{ title: "随访采集项", rows: visibleFields }];

          return display.map((section) => (
            <section key={section.title} className="space-y-1.5">
              <p className="text-[11px] font-medium text-muted-foreground">{section.title}</p>
              <ul className="divide-y divide-border/40 overflow-hidden rounded-xl ring-1 ring-border/50">
                {section.rows.map((f) => {
                  const value = fieldValues[f.key];
                  const filled = !!value;
                  const badge = channelBadge(f, filled);
                  return (
                    <li
                      key={f.key}
                      className="flex items-start gap-2 bg-card px-3 py-2.5"
                    >
                      {filled ? (
                        <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/40" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12px] font-medium text-foreground">
                            {f.label}
                          </span>
                          {f.unit && (
                            <span className="text-[10px] text-muted-foreground">{f.unit}</span>
                          )}
                          <span
                            className={cn(
                              "rounded px-1 py-px text-[9px]",
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </div>
                        {filled ? (
                          <p className="mt-0.5 text-[12px] leading-snug text-foreground/90">
                            {value}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {f.channel === "visit" || f.channel === "either"
                              ? f.doctorNote ?? "需医生到站测量或面访补全"
                              : "电话尚未采到，可由小康再访或医生补填"}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ));
        })()}
      </div>

      {schema.basis && (
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          依据：{schema.basis}
        </p>
      )}
    </div>
  );
}
