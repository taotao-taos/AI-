import React, { useMemo, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { cn } from "@/src/lib/utils";
import {
  OnlinePageHeader,
  OnlineSectionHeader,
  SEARCH_FIELD,
  SegmentedTabBar,
  badgeClass,
} from "@/src/lib/js-ui";
import {
  buildRegionalRosters,
  buildVitalCards,
  enrichAllProfiles,
  EnrichedResidentProfile,
} from "../profileInsights";
import { AgentResident, TaskResult } from "../types";
import HospitalResidentSyncDialog from "./HospitalResidentSyncDialog";
import ImportResidentsDialog from "./ImportResidentsDialog";
import NationalFollowupForm from "./NationalFollowupForm";
import ResidentProfileViz from "./ResidentProfileViz";
import type { FollowupFormSheet } from "../nationalFollowupForm";

interface ResidentProfilesProps {
  residents: AgentResident[];
  results: TaskResult[];
  onAddResident?: (resident: AgentResident) => void;
  onImportResidents?: (residents: AgentResident[]) => void;
  onUpdateResidents?: (updates: AgentResident[]) => void;
  onSelectResident?: (id: string) => void;
}

type ProfileFilter = "all" | "profiled" | "pending";

const TIER_LABEL: Record<string, string> = {
  followup: "需跟进",
  appointment: "已预约",
  done: "随访完成",
};

/** 公卫随访任务标签：归一化病种，便于画像侧一眼看清 */
const FOLLOWUP_TAG_RULES: { label: string; test: RegExp }[] = [
  { label: "高血压", test: /高血压/ },
  { label: "糖尿病", test: /糖尿病/ },
  { label: "冠心病", test: /冠心病/ },
  { label: "高血脂", test: /高血脂/ },
  { label: "慢阻肺", test: /慢阻肺/ },
  { label: "妇保", test: /孕产|妇保/ },
  { label: "计免", test: /免疫|计免/ },
];

function followupTagsOf(diseases: string[]): string[] {
  const tags: string[] = [];
  for (const rule of FOLLOWUP_TAG_RULES) {
    if (diseases.some((d) => rule.test.test(d))) tags.push(rule.label);
  }
  for (const d of diseases) {
    if (FOLLOWUP_TAG_RULES.some((r) => r.test.test(d))) continue;
    const short = d.length > 6 ? d.slice(0, 6) : d;
    if (short && !tags.includes(short)) tags.push(short);
  }
  return tags.length > 0 ? tags : ["公卫建档"];
}

/**
 * 居民画像：覆盖指标 → 单列名单（体征重点）→ 弹窗看详情
 */
export default function ResidentProfiles({
  residents,
  results,
  onAddResident,
  onImportResidents,
  onUpdateResidents,
}: ResidentProfilesProps) {
  const [district, setDistrict] = useState<string>("all");
  const [diseaseTag, setDiseaseTag] = useState<string>("all");
  const [profileFilter, setProfileFilter] = useState<ProfileFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const [syncFlash, setSyncFlash] = useState<string | null>(null);
  const [arrivalUI, setArrivalUI] = useState<{
    visitIndex: number;
    visitTotal: number;
    arrivedAt?: string;
    confirmArrival: () => void;
  } | null>(null);

  const districtOptions = useMemo(
    () => [...new Set(residents.map((r) => r.district))],
    [residents]
  );

  const rosters = useMemo(() => buildRegionalRosters(residents, results), [residents, results]);
  const enriched = useMemo(() => enrichAllProfiles(residents, results), [residents, results]);

  const diseaseTagStats = useMemo(() => {
    const pool =
      district === "all"
        ? residents
        : residents.filter((r) => r.district === district);
    const counts = new Map<string, number>();
    for (const r of pool) {
      for (const tag of followupTagsOf(r.diseases)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "zh"));
  }, [residents, district]);

  const filtered = useMemo(() => {
    return enriched.filter((p) => {
      if (district !== "all" && p.resident.district !== district) return false;
      if (diseaseTag !== "all" && !followupTagsOf(p.resident.diseases).includes(diseaseTag)) {
        return false;
      }
      const hasCallProfile = p.extractions.some((e) => e.id.startsWith("res_"));
      if (profileFilter === "profiled" && !hasCallProfile) return false;
      if (profileFilter === "pending" && hasCallProfile) return false;
      const kw = keyword.trim();
      if (kw && !p.resident.name.includes(kw) && !p.resident.phone.includes(kw)) return false;
      return true;
    });
  }, [enriched, district, diseaseTag, profileFilter, keyword]);

  const selected = selectedId
    ? enriched.find((p) => p.resident.id === selectedId) ?? null
    : null;

  const openProfile = (id: string) => {
    setSelectedId(id);
    setExpandedCallId(null);
    setArrivalUI(null);
  };

  const listResidents = filtered.map((p) => p.resident);

  const districtItems = useMemo(
    () => [
      { id: "all", label: `全部 · ${residents.length}` },
      ...rosters.map((r) => ({
        id: r.district,
        label: `${r.district.replace(/片区$/, "")} · ${r.rosterCount}`,
      })),
    ],
    [residents.length, rosters]
  );

  const sectionTitle =
    district === "all" ? "全部居民" : district.replace(/片区$/, "");

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <OnlinePageHeader title="居民画像">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜姓名 / 电话"
          className={SEARCH_FIELD}
          aria-label="搜索居民"
        />
        {syncFlash ? (
          <span className="text-[11px] text-neutral-500">{syncFlash}</span>
        ) : null}
        {onUpdateResidents && (
          <>
            <HospitalResidentSyncDialog
              mode="pull"
              residents={residents}
              selectedId={selectedId}
              listResidents={listResidents}
              onApplyPull={(updates) => {
                onUpdateResidents(updates);
                setSyncFlash(`已更新 ${updates.length} 人`);
                window.setTimeout(() => setSyncFlash(null), 2800);
              }}
            />
            <HospitalResidentSyncDialog
              mode="push"
              residents={residents}
              selectedId={selectedId}
              listResidents={listResidents}
              onPushDone={(count) => {
                setSyncFlash(`已写入医院 ${count} 人`);
                window.setTimeout(() => setSyncFlash(null), 2800);
              }}
            />
          </>
        )}
        {(onImportResidents || onAddResident) && (
          <ImportResidentsDialog
            districts={districtOptions}
            onImport={(list) => {
              if (onImportResidents) onImportResidents(list);
              else list.forEach((r) => onAddResident?.(r));
              if (list[0]) openProfile(list[0].id);
              setDistrict("all");
              setDiseaseTag("all");
              setKeyword("");
              setProfileFilter("all");
            }}
          />
        )}
      </OnlinePageHeader>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <SegmentedTabBar
          value={district}
          onChange={(id) => {
            setDistrict(id);
            setDiseaseTag("all");
          }}
          items={districtItems}
          ariaLabel="片区"
        />
        <SegmentedTabBar
          value={profileFilter}
          onChange={(id) => setProfileFilter(id as ProfileFilter)}
          items={[
            { id: "all", label: "全部" },
            { id: "profiled", label: "已外呼" },
            { id: "pending", label: "待外呼" },
          ]}
          ariaLabel="外呼状态"
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5" aria-label="公卫随访任务标签">
        <button
          type="button"
          onClick={() => setDiseaseTag("all")}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-[7px] border px-2 text-[11px] transition-colors duration-200",
            diseaseTag === "all"
              ? "border-neutral-800 bg-neutral-800 text-white"
              : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50"
          )}
        >
          全部病种
          <span className="font-mono tabular-nums opacity-70">
            {district === "all"
              ? residents.length
              : residents.filter((r) => r.district === district).length}
          </span>
        </button>
        {diseaseTagStats.map((t) => {
          const active = diseaseTag === t.label;
          return (
            <button
              key={t.label}
              type="button"
              onClick={() => setDiseaseTag(active ? "all" : t.label)}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-[7px] border px-2 text-[11px] transition-colors duration-200",
                active
                  ? "border-neutral-800 bg-neutral-800 text-white"
                  : "border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50"
              )}
            >
              {t.label}
              <span className="font-mono tabular-nums opacity-70">{t.count}</span>
            </button>
          );
        })}
      </div>

      <OnlineSectionHeader
        title={
          diseaseTag === "all"
            ? sectionTitle
            : `${sectionTitle} · ${diseaseTag}`
        }
        actions={
          <p className="font-mono text-[12px] tabular-nums text-neutral-500">
            共 <span className="font-medium text-neutral-800">{filtered.length}</span> 人
          </p>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {filtered.length === 0 ? (
          <div className="rounded-[13px] px-4 py-16 text-center text-[13px] text-neutral-500 ring-1 ring-neutral-200">
            无匹配居民
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((p) => (
              <li key={p.resident.id}>
                <ResidentCard profile={p} onOpen={() => openProfile(p.resident.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setExpandedCallId(null);
            setArrivalUI(null);
          }
        }}
      >
        <DialogContent
          className="flex max-h-[min(92vh,900px)] w-full max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-5xl"
          showCloseButton
        >
          {selected && (
            <>
              <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                  <div className="min-w-0">
                    <DialogTitle className="text-[15px]">{selected.resident.name}</DialogTitle>
                    <DialogDescription asChild>
                      <div className="mt-1 space-y-1.5 text-[11px] text-muted-foreground">
                        <p>
                          {selected.resident.district.replace(/片区$/, "")}
                          {" · "}
                          随访服务记录表
                          {arrivalUI
                            ? ` · 正在填第 ${arrivalUI.visitIndex + 1} 次`
                            : selected.resident.lastAgreedSlot
                              ? ` · 答应 ${selected.resident.lastAgreedSlot}`
                              : ""}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {followupTagsOf(selected.resident.diseases).map((tag) => (
                            <span key={tag} className={badgeClass("neutral")}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </DialogDescription>
                  </div>
                  {onUpdateResidents && arrivalUI && (
                    <Button
                      type="button"
                      size="sm"
                      className={cn(
                        "h-9 shrink-0 text-[13px]",
                        arrivalUI.arrivedAt && "bg-emerald-700 hover:bg-emerald-700/90"
                      )}
                      onClick={() => arrivalUI.confirmArrival()}
                    >
                      {arrivalUI.arrivedAt
                        ? `第 ${arrivalUI.visitIndex + 1} 次已到场 · 再次保存`
                        : `确认第 ${arrivalUI.visitIndex + 1} 次到场面访`}
                    </Button>
                  )}
                </div>
              </DialogHeader>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3 sm:p-4">
                {onUpdateResidents ? (
                  <NationalFollowupForm
                    resident={selected.resident}
                    results={results}
                    onArrivalUIChange={setArrivalUI}
                    onChangeForms={(followupForms: FollowupFormSheet[]) => {
                      const latestArrived = [...followupForms]
                        .flatMap(
                          (f) =>
                            f.visits
                              .map((v) => v.arrivedAt)
                              .filter((x): x is string => Boolean(x))
                        )
                        .sort()
                        .at(-1);
                      onUpdateResidents([
                        {
                          ...selected.resident,
                          followupForms,
                          arrivalStatus: latestArrived
                            ? "arrived"
                            : selected.resident.arrivalStatus,
                          arrivedAt: latestArrived ?? selected.resident.arrivedAt,
                        },
                      ]);
                    }}
                  />
                ) : (
                  <ResidentProfileViz profile={selected} results={results} hideIdentity />
                )}
                <CallRecords
                  profile={selected}
                  expandedCallId={expandedCallId}
                  onToggleCall={(id) => setExpandedCallId((cur) => (cur === id ? null : id))}
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ResidentCard({
  profile: p,
  onOpen,
}: {
  profile: EnrichedResidentProfile;
  onOpen: () => void;
}) {
  const r = p.resident;
  const vitals = buildVitalCards(p);
  const primaryVital = vitals[0];
  const hasPhonePrefill = p.extractions.some((e) => e.id.startsWith("res_"));
  const hasForm = (r.followupForms?.length ?? 0) > 0;
  const filledVisits =
    r.followupForms?.[0]?.visits.filter((v) =>
      Object.values(v.cells).some((c) => c?.trim())
    ).length ?? 0;
  const totalVisits = r.followupForms?.[0]?.visits.length ?? 4;

  const district = r.district.replace(/片区$/, "");
  const taskTags = followupTagsOf(r.diseases);

  /** 只保留一个状态：已到场 > 已建表 > 答应来/有外呼 > 待外呼 */
  const status =
    r.arrivalStatus === "arrived"
      ? { label: "已到场", className: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300" }
      : hasForm
        ? { label: "已建表", className: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300" }
        : hasPhonePrefill
          ? { label: "已邀约", className: "bg-sky-500/12 text-sky-800 dark:text-sky-300" }
          : { label: "待外呼", className: "bg-muted text-muted-foreground" };

  const vitalTone = primaryVital
    ? (
        {
          good: "text-emerald-700 dark:text-emerald-400",
          watch: "text-amber-700 dark:text-amber-400",
          alert: "text-destructive",
          unknown: "text-muted-foreground",
        } as const
      )[primaryVital.status]
    : "";

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-full w-full flex-col gap-3 rounded-[13px] bg-card p-4 text-left ring-1 ring-border/55 transition-colors hover:bg-muted/25 hover:ring-border/80"
    >
      {/* 行 1：姓名 + 状态 */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-tight text-foreground">
            {r.name}
          </p>
          <p className="mt-1 truncate text-[12px] text-muted-foreground">{district}</p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
            status.className
          )}
        >
          {status.label}
        </span>
      </div>

      {/* 公卫随访任务标签 */}
      <div className="flex flex-wrap gap-1">
        {taskTags.map((tag) => (
          <span key={tag} className={badgeClass("neutral")}>
            {tag}
          </span>
        ))}
      </div>

      {/* 行 2：主指标（唯一数据焦点） */}
      {primaryVital ? (
        <div className="min-w-0">
          <p className="font-mono text-[22px] font-semibold tabular-nums leading-none tracking-tight text-foreground">
            {primaryVital.value}
            {primaryVital.unit ? (
              <span className="ml-1 text-[12px] font-normal text-muted-foreground">
                {primaryVital.unit}
              </span>
            ) : null}
          </p>
          <p className={cn("mt-1.5 text-[12px]", vitalTone || "text-muted-foreground")}>
            {primaryVital.label}
            <span className="text-muted-foreground"> · </span>
            {primaryVital.statusText}
          </p>
        </div>
      ) : (
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          暂无电话指标，点开填写随访表
        </p>
      )}

      {/* 行 3：随访进度 */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/45 pt-2.5">
        <span className="text-[12px] text-muted-foreground">随访进度</span>
        <span className="font-mono text-[13px] tabular-nums text-foreground">
          {filledVisits}
          <span className="text-muted-foreground">/{totalVisits}</span>
        </span>
      </div>
    </button>
  );
}

function CallRecords({
  profile: p,
  expandedCallId,
  onToggleCall,
}: {
  profile: EnrichedResidentProfile;
  expandedCallId: string | null;
  onToggleCall: (id: string) => void;
}) {
  const r = p.resident;

  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-border/55">
      <div className="flex items-center gap-1.5 border-b border-border/45 px-3 py-2.5 text-[12px] font-medium text-foreground">
        <MessageSquareText className="size-3.5 text-muted-foreground" />
        外呼记录
      </div>

      <div className="divide-y divide-border/45">
        {p.extractions.length === 0 ? (
          <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">
            暂无外呼记录，完成随访后自动积累
          </p>
        ) : (
          p.extractions.map((ext) => (
            <div key={ext.id}>
              <button
                type="button"
                className="flex w-full items-start justify-between gap-2 px-3 py-2.5 text-left hover:bg-muted/30"
                onClick={() => onToggleCall(ext.id)}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[12px] font-medium">{ext.taskName}</span>
                    {ext.tier && (
                      <Badge
                        variant={
                          ext.tier === "followup"
                            ? "destructive"
                            : ext.tier === "appointment"
                              ? "default"
                              : "secondary"
                        }
                        className="h-5 px-1.5 text-[10px]"
                      >
                        {TIER_LABEL[ext.tier]}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">{ext.callTime}</div>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {expandedCallId === ext.id ? "收起" : "对话"}
                </span>
              </button>

              <div className="grid gap-1 border-t border-border/40 bg-muted/20 px-3 py-2 sm:grid-cols-2">
                {ext.dimensions.map((d) => (
                  <div key={d.label + d.value} className="text-[11px]">
                    <span className="text-muted-foreground">{d.label}：</span>
                    <span>{d.value}</span>
                  </div>
                ))}
              </div>

              {expandedCallId === ext.id && (
                <div className="space-y-1.5 border-t border-border/40 px-3 py-2.5">
                  {ext.transcript.map((line, i) => (
                    <div
                      key={i}
                      className={cn(
                        "max-w-[95%] rounded-lg px-2.5 py-1.5 text-[11px] leading-relaxed",
                        line.role === "agent"
                          ? "bg-muted text-foreground"
                          : "ml-auto bg-foreground/[0.06] text-foreground"
                      )}
                    >
                      <span className="mr-1 text-[10px] text-muted-foreground">
                        {line.role === "agent" ? "小康" : r.name.slice(0, 1)}
                      </span>
                      {line.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
