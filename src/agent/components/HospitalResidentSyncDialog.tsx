import React, { useMemo, useState } from "react";
import { CloudDownload, CloudUpload, Hospital, Loader2 } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { cn } from "@/src/lib/utils";
import { AgentResident } from "../types";
import { ORG_CONTEXT } from "./OrgWorkspaceCard";

export type HospitalSyncMode = "pull" | "push";

/** 院内可对接系统（画像页演示） */
const PROFILE_HOSPITAL_SYSTEMS: {
  id: string;
  name: string;
  desc: string;
}[] = [
  { id: "his", name: "HIS 医院信息系统", desc: "门诊就诊、诊断、在用药品" },
  { id: "nbphsp", name: "国家基本公卫系统", desc: "慢病档案、随访分类、下次随访日" },
  { id: "lis", name: "LIS 检验系统", desc: "空腹血糖、血脂等近期检验" },
  { id: "emr", name: "电子病历 EMR", desc: "主诉、并发症与转诊摘要" },
  { id: "phc", name: "社区公卫工作站", desc: "到站测压、体重等体征" },
  { id: "familydoc", name: "家庭医生签约平台", desc: "签约状态、责任团队、服务包" },
];

type SyncScope = "selected" | "list";

function todayLabel() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function uniqPush(list: string[], item: string) {
  if (!list.includes(item)) list.push(item);
}

/** 从院内系统拉取后合并到居民档案 */
export function applyHospitalPull(
  resident: AgentResident,
  systemIds: string[]
): AgentResident {
  const tags = [...resident.tags];
  const diseases = [...resident.diseases];
  let familyDoctor = resident.familyDoctor ? { ...resident.familyDoctor } : undefined;
  let followCycle = resident.followCycle;
  const names = PROFILE_HOSPITAL_SYSTEMS.filter((s) => systemIds.includes(s.id)).map(
    (s) => s.name
  );

  if (systemIds.includes("his")) {
    uniqPush(tags, "HIS已同步");
    if (diseases.some((d) => d.includes("高血压"))) uniqPush(tags, "在用降压药");
    if (diseases.some((d) => d.includes("糖尿"))) uniqPush(tags, "在用降糖药");
  }
  if (systemIds.includes("lis")) {
    uniqPush(tags, "近检已回写");
    if (diseases.some((d) => d.includes("糖尿") || d.includes("血糖"))) {
      uniqPush(tags, "空腹血糖近检");
    }
  }
  if (systemIds.includes("nbphsp")) {
    uniqPush(tags, "公卫档案已对齐");
    if (!followCycle || followCycle === "未设定") followCycle = "每季度";
  }
  if (systemIds.includes("emr")) {
    uniqPush(tags, "EMR摘要已同步");
  }
  if (systemIds.includes("phc")) {
    uniqPush(tags, "到站体征已同步");
  }
  if (systemIds.includes("familydoc")) {
    uniqPush(tags, "家医平台已同步");
    if (!familyDoctor) {
      familyDoctor = {
        status: "unsigned",
        teamName: "待匹配家庭医生团队",
        packageName: "基础服务包",
      };
    } else {
      familyDoctor = {
        ...familyDoctor,
        lastServiceAt: todayLabel(),
      };
      if (familyDoctor.status === "unsigned") {
        familyDoctor.status = "pending_renew";
        familyDoctor.teamName = familyDoctor.teamName || "张梅家庭医生团队";
      }
    }
  }

  return {
    ...resident,
    tags,
    diseases,
    followCycle,
    familyDoctor,
    history: [
      {
        date: todayLabel(),
        skill: "院内系统同步",
        summary: `已从${names.join("、") || "院内系统"}拉取并更新画像`,
      },
      ...resident.history,
    ],
  };
}

function previewPullLines(resident: AgentResident, systemIds: string[]): string[] {
  const lines: string[] = [];
  if (systemIds.includes("his")) {
    lines.push(
      `HIS：核对门诊诊断「${resident.diseases[0] ?? "建档"}」与在用药品`
    );
  }
  if (systemIds.includes("lis")) {
    lines.push("LIS：回写近 30 日空腹血糖 / 血脂检验摘要");
  }
  if (systemIds.includes("nbphsp")) {
    lines.push(`公卫：对齐随访周期（当前 ${resident.followCycle}）与慢病档案分类`);
  }
  if (systemIds.includes("emr")) {
    lines.push("EMR：同步主诉与并发症摘要标签");
  }
  if (systemIds.includes("phc")) {
    lines.push("公卫站：同步到站血压 / 体重等体征标记");
  }
  if (systemIds.includes("familydoc")) {
    const fd = resident.familyDoctor;
    lines.push(
      fd
        ? `家医：刷新「${fd.teamName}」履约与签约状态（${fd.status}）`
        : "家医：写入待匹配签约状态"
    );
  }
  return lines;
}

interface HospitalResidentSyncDialogProps {
  mode: HospitalSyncMode;
  residents: AgentResident[];
  selectedId: string | null;
  listResidents: AgentResident[];
  onApplyPull?: (updates: AgentResident[]) => void;
  onPushDone?: (count: number, systems: string[]) => void;
}

export default function HospitalResidentSyncDialog({
  mode,
  residents,
  selectedId,
  listResidents,
  onApplyPull,
  onPushDone,
}: HospitalResidentSyncDialogProps) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<SyncScope>("selected");
  const [selectedSystems, setSelectedSystems] = useState<Set<string>>(
    () => new Set(["his", "nbphsp", "familydoc"])
  );
  const [busy, setBusy] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const selectedResident = residents.find((r) => r.id === selectedId) ?? null;
  const targets = useMemo(() => {
    if (scope === "selected") return selectedResident ? [selectedResident] : [];
    return listResidents.length > 0 ? listResidents : residents;
  }, [scope, selectedResident, listResidents, residents]);

  const systemList = Array.from(selectedSystems);
  const preview = useMemo(() => {
    if (targets.length === 0 || systemList.length === 0) return [];
    const sample = targets[0];
    return previewPullLines(sample, systemList);
  }, [targets, systemList]);

  const toggleSystem = (id: string) => {
    setSelectedSystems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetState = () => {
    setBusy(false);
    setDoneMsg(null);
    setScope(selectedResident ? "selected" : "list");
    setSelectedSystems(new Set(["his", "nbphsp", "familydoc"]));
  };

  const run = async () => {
    if (targets.length === 0 || systemList.length === 0) return;
    setBusy(true);
    setDoneMsg(null);
    // 演示：模拟院内接口往返
    await new Promise((r) => setTimeout(r, 700));

    const sysNames = PROFILE_HOSPITAL_SYSTEMS.filter((s) => selectedSystems.has(s.id)).map(
      (s) => s.name
    );

    if (mode === "pull") {
      const updates = targets.map((r) => applyHospitalPull(r, systemList));
      onApplyPull?.(updates);
      setDoneMsg(
        `已从院内系统更新 ${updates.length} 位居民画像（${sysNames.slice(0, 2).join("、")}${sysNames.length > 2 ? "等" : ""}）`
      );
    } else {
      onPushDone?.(targets.length, sysNames);
      setDoneMsg(
        `已向 ${sysNames.slice(0, 2).join("、")}${sysNames.length > 2 ? "等" : ""} 回写 ${targets.length} 位居民档案与随访摘要`
      );
    }
    setBusy(false);
  };

  const isPull = mode === "pull";
  const Icon = isPull ? CloudDownload : CloudUpload;
  const title = isPull ? "从医院系统获取" : "写入医院系统";
  const triggerLabel = isPull ? "从医院获取" : "写入医院";

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) resetState();
        else {
          setBusy(false);
          setDoneMsg(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-[12px]">
          <Icon className="size-3.5" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg" showCloseButton>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1.5 text-sm">
            <Hospital className="size-4" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            {isPull
              ? `对接 ${ORG_CONTEXT.hospital} 及区域公卫平台，将院内档案 / 检验 / 家医信息写入本站画像。`
              : `将本站画像、外呼采集与签约状态回写至 ${ORG_CONTEXT.hospital} 及公卫 / 家医系统。`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">同步范围</div>
            <div className="flex flex-wrap gap-1.5">
              <ScopeChip
                active={scope === "selected"}
                disabled={!selectedResident}
                label={
                  selectedResident
                    ? `当前居民 · ${selectedResident.name}`
                    : "当前居民（未选中）"
                }
                onClick={() => setScope("selected")}
              />
              <ScopeChip
                active={scope === "list"}
                label={`当前列表 · ${listResidents.length || residents.length} 人`}
                onClick={() => setScope("list")}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">对接系统</div>
            <ul className="space-y-1.5">
              {PROFILE_HOSPITAL_SYSTEMS.map((sys) => {
                const on = selectedSystems.has(sys.id);
                return (
                  <li key={sys.id}>
                    <button
                      type="button"
                      onClick={() => toggleSystem(sys.id)}
                      className={cn(
                        "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ring-1",
                        on
                          ? "bg-foreground/[0.05] ring-foreground/15"
                          : "ring-border/60 hover:bg-muted/40"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                          on
                            ? "border-foreground bg-foreground text-background"
                            : "border-border text-transparent"
                        )}
                      >
                        ✓
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12px] font-medium text-foreground">
                          {sys.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">
                          {sys.desc}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5">
            <div className="text-[11px] font-medium text-foreground">
              {isPull ? "将写入本站画像" : "将回写院内字段"}
            </div>
            {targets.length === 0 ? (
              <p className="mt-1 text-[11px] text-muted-foreground">请先选择居民或切换到当前列表</p>
            ) : systemList.length === 0 ? (
              <p className="mt-1 text-[11px] text-muted-foreground">请至少勾选一个系统</p>
            ) : (
              <ul className="mt-1.5 space-y-1">
                <li className="text-[11px] text-muted-foreground">
                  对象：{targets.length === 1 ? targets[0].name : `${targets.length} 位居民`}
                </li>
                {preview.map((line) => (
                  <li key={line} className="text-[11px] leading-relaxed text-foreground/90">
                    · {line}
                  </li>
                ))}
                {!isPull && (
                  <li className="text-[11px] leading-relaxed text-foreground/90">
                    · 外呼随访摘要与家医签约状态一并回写（演示）
                  </li>
                )}
              </ul>
            )}
          </div>

          {doneMsg && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-800 dark:text-emerald-300">
              {doneMsg}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-[12px]"
            onClick={() => setOpen(false)}
          >
            {doneMsg ? "关闭" : "取消"}
          </Button>
          {!doneMsg && (
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 text-[12px]"
              disabled={busy || targets.length === 0 || systemList.length === 0}
              onClick={() => void run()}
            >
              {busy ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  对接中…
                </>
              ) : (
                <>
                  <Icon className="size-3.5" />
                  {isPull ? "确认拉取" : "确认写入"}
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ScopeChip({
  active,
  label,
  onClick,
  disabled,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 max-w-full items-center rounded-md px-2.5 text-[11px] transition-colors",
        disabled && "cursor-not-allowed opacity-40",
        active
          ? "bg-foreground text-background"
          : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <span className="truncate">{label}</span>
      {active && (
        <Badge variant="secondary" className="ml-1.5 h-4 bg-background/20 px-1 text-[9px] text-inherit">
          选中
        </Badge>
      )}
    </button>
  );
}
