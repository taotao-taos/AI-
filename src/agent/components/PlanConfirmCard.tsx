import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";
import { BTN_INK, BTN_OUTLINE } from "@/src/lib/js-ui";
import {
  buildScriptFromVariables,
  defaultSkillVariables,
  getSkillVariableDefs,
  SkillVariableDef,
} from "../skillVariables";
import { AgentResident, ChatMessage } from "../types";
import PlanVariableFields from "./PlanVariableFields";

export type PlanConfirmPayload = {
  variables: Record<string, string>;
  variableDefs: SkillVariableDef[];
  residents: AgentResident[];
};

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
}

/** 方案确认卡：名单与策略，信息以技能 / 人数 / 时机为重点 */
export default function PlanConfirmCard({
  message,
  allResidents,
  onConfirm,
  onCancel,
  variant = "inline",
}: {
  message: Extract<ChatMessage, { kind: "plan" }>;
  allResidents: AgentResident[];
  onConfirm: (payload: PlanConfirmPayload) => void;
  onCancel: () => void;
  /** inline=对话气泡；panel=右侧现场 */
  variant?: "inline" | "panel";
}) {
  const p = message.plan;
  const [showAllPeople, setShowAllPeople] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [showStrategy, setShowStrategy] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [addKeyword, setAddKeyword] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ name: "", phone: "", preference: "" });
  const [roster, setRoster] = useState<AgentResident[]>(() => [...p.residents]);
  const [variableDefs, setVariableDefs] = useState<SkillVariableDef[]>(() =>
    p.variableDefs?.length ? p.variableDefs.map((d) => ({ ...d })) : getSkillVariableDefs(p.skill.id)
  );
  const [variables, setVariables] = useState<Record<string, string>>(() => ({
    ...defaultSkillVariables(p.skill.id),
    ...p.variables,
  }));

  useEffect(() => {
    if (message.status !== "pending") return;
    if (p.variableDefs?.length) setVariableDefs(p.variableDefs.map((d) => ({ ...d })));
    setVariables({ ...defaultSkillVariables(p.skill.id), ...p.variables });
    setRoster([...p.residents]);
  }, [message.id, message.status, p.variableDefs, p.variables, p.residents, p.skill.id]);

  const pending = message.status === "pending";
  const people = showAllPeople ? roster : roster.slice(0, 3);
  const scriptPreview = buildScriptFromVariables(
    p.skill,
    variables,
    p.audienceLabel,
    p.timeLabel,
    variableDefs
  );

  const candidates = useMemo(() => {
    const inRoster = new Set(roster.map((r) => r.id));
    const pool = allResidents.length > 0 ? allResidents : p.residents;
    const kw = addKeyword.trim();
    return pool.filter((r) => {
      if (inRoster.has(r.id)) return false;
      if (!kw) return true;
      return r.name.includes(kw) || r.phone.includes(kw) || r.district.includes(kw);
    });
  }, [allResidents, p.residents, roster, addKeyword]);

  const isChronicInvite =
    p.skill.id === "sk_chronic" ||
    p.skill.id === "sk_hypertension" ||
    p.skill.id === "sk_diabetes";
  const inviteIncomplete =
    isChronicInvite &&
    ["visit_time", "visit_place", "service_center", "disease_type", "doctor_in_charge", "contact_phone"].some(
      (k) => !(variables[k] ?? "").trim()
    );
  const batchHint =
    roster.length > 30
      ? `当前 ${roster.length} 人，建议每批 20–30 人分批打`
      : roster.length >= 20
        ? `本批 ${roster.length} 人（建议规模）`
        : `本批 ${roster.length} 人`;

  const removeResident = (id: string) => {
    setRoster((prev) => prev.filter((r) => r.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const startEdit = (r: AgentResident) => {
    setEditingId(r.id);
    setEditDraft({ name: r.name, phone: r.phone, preference: r.preference });
  };

  const saveEdit = () => {
    if (!editingId) return;
    const name = editDraft.name.trim();
    const phone = editDraft.phone.trim().replace(/\s/g, "");
    if (!name) return;
    setRoster((prev) =>
      prev.map((r) =>
        r.id === editingId
          ? {
              ...r,
              name,
              phone: phone || r.phone,
              preference: editDraft.preference.trim() || r.preference,
            }
          : r
      )
    );
    setEditingId(null);
  };

  const addResident = (r: AgentResident) => {
    setRoster((prev) => (prev.some((x) => x.id === r.id) ? prev : [...prev, r]));
    setShowAllPeople(true);
  };

  return (
    <div
      className={cn(
        "senior-readable flex w-full flex-col overflow-hidden rounded-xl bg-card text-[14px] ring-1 ring-border/55",
        variant === "panel"
          ? "min-h-0 flex-1"
          : "max-h-[min(48vh,400px)] max-w-xl"
      )}
    >
      {/* 重点：技能 + 人数 + 时机 */}
      <div className="shrink-0 border-b border-border/50 px-3 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-foreground">{p.skill.name}</p>
            <p className="mt-1.5 text-[14px] text-muted-foreground">
              <span className="font-medium tabular-nums text-foreground">{roster.length}</span>
              {" 人"}
              <span className="mx-1.5 text-border">·</span>
              {p.timeLabel}
            </p>
          </div>
          <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-[12px] text-muted-foreground">
            {pending ? "待确认" : message.status === "confirmed" ? "已确认" : "已取消"}
          </span>
        </div>
        {p.audienceLabel && (
          <p className="mt-2 truncate text-[13px] text-muted-foreground">对象：{p.audienceLabel}</p>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3">
        {/* 名单 */}
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-muted-foreground">外呼名单</p>
            {pending && !showAddPicker && (
              <button
                type="button"
                className="text-[13px] text-foreground/75 transition-colors hover:text-foreground"
                onClick={() => setShowAddPicker(true)}
              >
                + 添加
              </button>
            )}
          </div>

          {roster.length === 0 ? (
            <p className="rounded-lg bg-muted/40 px-2 py-3 text-center text-[13px] text-muted-foreground">
              名单为空，请添加对象
            </p>
          ) : (
            <ul className="overflow-hidden rounded-lg divide-y divide-border/45 ring-1 ring-border/50">
              {people.map((r, idx) => {
                const editing = pending && editingId === r.id;
                return (
                  <li key={r.id} className="bg-background px-2.5 py-2.5">
                    {editing ? (
                      <div className="space-y-2">
                        <Input
                          value={editDraft.name}
                          onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                          placeholder="姓名"
                          className="h-9 text-[14px]"
                        />
                        <Input
                          value={editDraft.phone}
                          onChange={(e) => setEditDraft((d) => ({ ...d, phone: e.target.value }))}
                          placeholder="手机号"
                          className="h-9 font-mono text-[14px]"
                        />
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-8 flex-1 text-[13px]" onClick={saveEdit}>
                            保存
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-[13px]"
                            onClick={() => setEditingId(null)}
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="w-4 shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground/70">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="truncate text-[14px] font-medium text-foreground">
                              {r.name}
                            </span>
                            <span className="shrink-0 font-mono text-[12px] text-muted-foreground">
                              {maskPhone(r.phone)}
                            </span>
                          </div>
                          {(r.diseases[0] || r.district) && (
                            <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                              {r.diseases[0] ?? r.district}
                            </p>
                          )}
                        </div>
                        {pending && (
                          <div className="flex shrink-0 gap-0.5">
                            <button
                              type="button"
                              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="编辑"
                              onClick={() => startEdit(r)}
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              title="移除"
                              onClick={() => removeResident(r.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {roster.length > 3 && (
            <button
              type="button"
              className="mt-1.5 flex w-full items-center justify-center gap-1 py-1.5 text-[13px] text-muted-foreground hover:text-foreground"
              onClick={() => setShowAllPeople((v) => !v)}
            >
              {showAllPeople ? "收起" : `全部 ${roster.length} 人`}
              <ChevronDown
                className={cn("size-3.5 transition-transform", showAllPeople && "rotate-180")}
              />
            </button>
          )}

          {pending && showAddPicker && (
            <div className="mt-2 rounded-lg border border-dashed border-border/70 px-2.5 py-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-foreground">添加居民</span>
                <button
                  type="button"
                  className="rounded p-1 text-muted-foreground hover:bg-muted"
                  onClick={() => {
                    setShowAddPicker(false);
                    setAddKeyword("");
                  }}
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <Input
                value={addKeyword}
                onChange={(e) => setAddKeyword(e.target.value)}
                placeholder="搜索姓名 / 电话 / 片区"
                className="mb-1.5 h-9 text-[14px]"
              />
              <ul className="max-h-28 space-y-0.5 overflow-y-auto">
                {candidates.length === 0 ? (
                  <li className="py-2 text-center text-[13px] text-muted-foreground">无更多可添加</li>
                ) : (
                  candidates.slice(0, 8).map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-2 rounded px-1.5 py-1.5 text-left hover:bg-muted/60"
                        onClick={() => addResident(r)}
                      >
                        <span className="min-w-0 truncate text-[13px]">
                          <span className="font-medium">{r.name}</span>
                          <span className="ml-1 text-muted-foreground">{maskPhone(r.phone)}</span>
                        </span>
                        <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </section>

        {/* 策略：默认一行摘要，展开再看细节 */}
        <section className="overflow-hidden rounded-lg ring-1 ring-border/50">
          <button
            type="button"
            className="flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-muted/25"
            onClick={() => setShowStrategy((v) => !v)}
            aria-expanded={showStrategy}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-foreground">外呼策略</p>
              {!showStrategy && (
                <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted-foreground">
                  {p.skill.goal}
                </p>
              )}
            </div>
            <ChevronDown
              className={cn(
                "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform",
                showStrategy && "rotate-180"
              )}
            />
          </button>
          {showStrategy && (
            <div className="space-y-3 border-t border-border/45 px-3 py-3">
              <div>
                <p className="text-[13px] font-medium text-muted-foreground">目标</p>
                <p className="mt-1 text-[14px] leading-relaxed text-foreground">{p.skill.goal}</p>
              </div>
              <div>
                <p className="text-[13px] font-medium text-muted-foreground">时机</p>
                <p className="mt-1 text-[14px] text-foreground">{p.timeLabel}</p>
              </div>
              <PlanVariableFields
                defs={variableDefs}
                values={variables}
                editable={pending}
                onChange={(key, value) => setVariables((prev) => ({ ...prev, [key]: value }))}
                onDefsChange={(defs, vals) => {
                  setVariableDefs(defs);
                  setVariables(vals);
                }}
              />
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 text-left"
                onClick={() => setShowScript((v) => !v)}
              >
                <span className="text-[13px] font-medium text-muted-foreground">开场话术</span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-muted-foreground transition-transform",
                    showScript && "rotate-180"
                  )}
                />
              </button>
              {showScript && (
                <p className="rounded-md bg-muted/40 px-2.5 py-2 text-[14px] leading-relaxed text-foreground/90">
                  「{scriptPreview}」
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {pending ? (
        <div
          className={cn(
            "shrink-0 border-t border-border/55 bg-card px-3 py-2.5",
            variant === "panel" && "sticky bottom-0 z-[1] shadow-[0_-8px_16px_-12px_rgba(15,23,42,0.35)]"
          )}
        >
          <p className="mb-2 text-[12px] text-muted-foreground">
            {isChronicInvite ? "随访邀约 · " : ""}
            {batchHint}
            {inviteIncomplete ? " · 请先补全邀约时间/地点等变量" : ""}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className={cn(BTN_INK, "flex-1")}
              disabled={roster.length === 0 || inviteIncomplete}
              onClick={() => onConfirm({ variables, variableDefs, residents: roster })}
            >
              确认并开始邀约外呼
            </button>
            <button type="button" className={BTN_OUTLINE} onClick={onCancel}>
              先不用
            </button>
          </div>
        </div>
      ) : (
        <p className="shrink-0 border-t border-border/40 px-3 py-2.5 text-[13px] text-muted-foreground">
          {message.status === "confirmed" ? "已确认 · 正在按名单外呼" : "已取消 · 未执行"}
        </p>
      )}
    </div>
  );
}
