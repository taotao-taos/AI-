import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Library,
  MessageSquareText,
  Mic,
  Phone,
  Plus,
  Upload,
  Wrench,
} from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import { Textarea } from "@/src/components/ui/textarea";
import { cn } from "@/src/lib/utils";
import {
  BTN_INK,
  BTN_OUTLINE,
  BTN_SOFT,
  FIELD,
  FIELD_CTRL,
  LABEL,
  Modal,
  OnlinePageHeader,
  SegmentedTabBar,
  badgeClass,
} from "@/src/lib/js-ui";
import { ORG_CONTEXT } from "./OrgWorkspaceCard";
import { moduleStyles } from "./moduleUI";
import {
  AgentTool,
  CallerLine,
  INITIAL_AGENT_TOOLS,
  INITIAL_CALLER_LINES,
  INITIAL_KNOWLEDGE_DOCS,
  INITIAL_OUTBOUND_POLICY,
  INITIAL_SMS_CONFIG,
  INITIAL_SMS_TEMPLATES,
  INITIAL_VOICE_CLONES,
  KnowledgeDoc,
  OutboundPolicy,
  SmsConfig,
  SmsTemplate,
  SmsTemplateKind,
  VoiceClone,
  callerStatusLabel,
  toolStatusLabel,
  voiceCloneStatusLabel,
} from "../resourceCenterData";

type TabId = "outbound" | "sms" | "voice" | "knowledge" | "tools";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "outbound", label: "外呼号码", icon: Phone },
  { id: "sms", label: "短信配置", icon: MessageSquareText },
  { id: "voice", label: "音色克隆", icon: Mic },
  { id: "knowledge", label: "知识库", icon: BookOpen },
  { id: "tools", label: "可调用工具", icon: Wrench },
];

function FilterChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md px-2.5 py-1 text-[11px] transition-colors",
        active
          ? "bg-foreground/[0.08] font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}

function QuotaBar({ used, total }: { used: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  return (
    <div className="mt-1.5">
      <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
        <span>
          今日 {used}/{total}
        </span>
        <span className="font-mono tabular-nums">{pct}%</span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            pct >= 90 ? "bg-amber-500" : "bg-foreground/70"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function OutboundPanel({
  lines,
  setLines,
  policy,
  setPolicy,
}: {
  lines: CallerLine[];
  setLines: React.Dispatch<React.SetStateAction<CallerLine[]>>;
  policy: OutboundPolicy;
  setPolicy: React.Dispatch<React.SetStateAction<OutboundPolicy>>;
}) {
  const [selectedId, setSelectedId] = useState(lines[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftNumber, setDraftNumber] = useState("");
  const [draftPurpose, setDraftPurpose] = useState("");
  const [draftConcurrent, setDraftConcurrent] = useState("2");
  const [draftQuota, setDraftQuota] = useState("200");
  const selected = lines.find((l) => l.id === selectedId) ?? lines[0];
  const totalQuota = lines.reduce((s, l) => s + l.dailyQuota, 0);
  const totalUsed = lines.reduce((s, l) => s + l.usedToday, 0);
  const activeLines = lines.filter((l) => l.status === "active").length;

  const patchSelected = (patch: Partial<CallerLine>) => {
    if (!selected) return;
    setLines((prev) => prev.map((l) => (l.id === selected.id ? { ...l, ...patch } : l)));
  };

  const resetCreateDraft = () => {
    setDraftName("");
    setDraftNumber("");
    setDraftPurpose("");
    setDraftConcurrent("2");
    setDraftQuota("200");
  };

  const createLine = () => {
    const displayName = draftName.trim() || "未命名线路";
    const number = draftNumber.trim();
    if (!number) return;
    const id = `line_${Date.now()}`;
    const next: CallerLine = {
      id,
      number,
      displayName,
      purpose: draftPurpose.trim() || "新建外呼线路",
      concurrent: Math.max(1, Number(draftConcurrent) || 1),
      status: "idle",
      dailyQuota: Math.max(0, Number(draftQuota) || 0),
      usedToday: 0,
    };
    setLines((prev) => [next, ...prev]);
    setSelectedId(id);
    setCreateOpen(false);
    resetCreateDraft();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid shrink-0 grid-cols-3 gap-1.5">
        {[
          { label: "可用线路", value: String(activeLines), sub: `共 ${lines.length} 条` },
          { label: "今日外呼额度", value: `${totalUsed}`, sub: `/ ${totalQuota}` },
          { label: "最大并发", value: String(lines.filter((l) => l.status !== "maintenance").reduce((s, l) => s + l.concurrent, 0)), sub: "路同时拨打" },
        ].map((k) => (
          <div key={k.label} className="rounded-md bg-muted/30 px-2.5 py-2 ring-1 ring-border/50">
            <div className="text-[10px] text-muted-foreground">{k.label}</div>
            <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums leading-none">
              {k.value}
            </div>
            <div className="mt-1 truncate text-[10px] text-muted-foreground">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <section className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden lg:col-span-5")}>
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border/40 px-3 py-2.5">
            <div className="min-w-0">
              <h2 className="text-[12px] font-medium text-foreground">主叫号码池</h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                需运营商报备；外显名称与机构一致
              </p>
            </div>
            <Button
              type="button"
              size="xs"
              className="h-7 shrink-0 gap-1 rounded-lg text-[11px]"
              onClick={() => {
                resetCreateDraft();
                setCreateOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              新建
            </Button>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {lines.map((line) => {
              const on = line.id === selected?.id;
              return (
                <li key={line.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(line.id)}
                    className={cn(
                      "mb-1 w-full rounded-lg px-2.5 py-2 text-left transition-colors",
                      on ? "bg-foreground/[0.06]" : "hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-[12px] font-medium text-foreground">
                            {line.displayName}
                          </span>
                          {line.primary && (
                            <Badge variant="secondary" className="h-4 px-1 text-[9px]">
                              主线
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                          {line.number}
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 shrink-0 px-1.5 text-[10px] font-normal",
                          line.status === "active" && "border-emerald-500/40 text-emerald-700 dark:text-emerald-400",
                          line.status === "maintenance" && "border-amber-500/40 text-amber-700 dark:text-amber-400"
                        )}
                      >
                        {callerStatusLabel(line.status)}
                      </Badge>
                    </div>
                    <QuotaBar used={line.usedToday} total={line.dailyQuota} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden lg:col-span-7")}>
          <div className="shrink-0 border-b border-border/40 px-3 py-2.5">
            <h2 className="text-[12px] font-medium text-foreground">线路详情与外呼策略</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {ORG_CONTEXT.community} · {ORG_CONTEXT.dept}
            </p>
          </div>
          {selected ? (
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-[11px]">外显名称</Label>
                  <Input
                    value={selected.displayName}
                    onChange={(e) => patchSelected({ displayName: e.target.value })}
                    className="h-8 text-[12px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">主叫号码</Label>
                  <Input
                    value={selected.number}
                    onChange={(e) => patchSelected({ number: e.target.value })}
                    className="h-8 font-mono text-[12px]"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-[11px]">用途说明</Label>
                  <Input
                    value={selected.purpose}
                    onChange={(e) => patchSelected({ purpose: e.target.value })}
                    className="h-8 text-[12px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">并发上限</Label>
                  <Input
                    type="number"
                    min={1}
                    max={32}
                    value={selected.concurrent}
                    onChange={(e) =>
                      patchSelected({ concurrent: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="h-8 font-mono text-[12px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11px]">日额度</Label>
                  <Input
                    type="number"
                    min={0}
                    value={selected.dailyQuota}
                    onChange={(e) =>
                      patchSelected({ dailyQuota: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="h-8 font-mono text-[12px]"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2.5">
                <div className="text-[11px] font-medium text-foreground">外呼时段与合规</div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {policy.quietHours}
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2 rounded-md bg-background/80 px-2.5 py-2 ring-1 ring-border/50">
                    <div>
                      <div className="text-[11px] text-foreground">未接通短信补发</div>
                      <div className="text-[10px] text-muted-foreground">最多 1 次 / 人</div>
                    </div>
                    <Switch
                      size="sm"
                      checked={policy.smsFallbackOnMiss}
                      onCheckedChange={(v) => setPolicy((p) => ({ ...p, smsFallbackOnMiss: v }))}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md bg-background/80 px-2.5 py-2 ring-1 ring-border/50">
                    <div>
                      <div className="text-[11px] text-foreground">录音留存</div>
                      <div className="text-[10px] text-muted-foreground">
                        {policy.recordRetentionDays} 天
                      </div>
                    </div>
                    <Input
                      type="number"
                      min={30}
                      max={365}
                      value={policy.recordRetentionDays}
                      onChange={(e) =>
                        setPolicy((p) => ({
                          ...p,
                          recordRetentionDays: Math.max(30, Number(e.target.value) || 30),
                        }))
                      }
                      className="h-7 w-16 font-mono text-[11px]"
                    />
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">失败重试次数</Label>
                    <Input
                      type="number"
                      min={0}
                      max={3}
                      value={policy.maxRetries}
                      onChange={(e) =>
                        setPolicy((p) => ({
                          ...p,
                          maxRetries: Math.min(3, Math.max(0, Number(e.target.value) || 0)),
                        }))
                      }
                      className="h-7 font-mono text-[11px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">重试间隔（分钟）</Label>
                    <Input
                      type="number"
                      min={30}
                      value={policy.retryIntervalMin}
                      onChange={(e) =>
                        setPolicy((p) => ({
                          ...p,
                          retryIntervalMin: Math.max(30, Number(e.target.value) || 30),
                        }))
                      }
                      className="h-7 font-mono text-[11px]"
                    />
                  </div>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  开场播报机构：{policy.announceOrgName}
                </p>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateDraft();
        }}
      >
        <DialogContent
          className="flex max-h-[min(88vh,560px)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
            <DialogTitle className="text-[15px]">新建外呼号码</DialogTitle>
            <DialogDescription className="text-[11px]">
              新建后默认为闲置；报备并启用后可用于外呼
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[11px]">外显名称</Label>
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="如：文新社区随访二线"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">主叫号码</Label>
              <Input
                value={draftNumber}
                onChange={(e) => setDraftNumber(e.target.value)}
                placeholder="如：0571-8890 12xx"
                className="h-9 font-mono text-[13px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">用途说明</Label>
              <Input
                value={draftPurpose}
                onChange={(e) => setDraftPurpose(e.target.value)}
                placeholder="如：慢病邀约补拨"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[11px]">并发路数</Label>
                <Input
                  type="number"
                  min={1}
                  value={draftConcurrent}
                  onChange={(e) => setDraftConcurrent(e.target.value)}
                  className="h-9 font-mono text-[13px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">日额度</Label>
                <Input
                  type="number"
                  min={0}
                  value={draftQuota}
                  onChange={(e) => setDraftQuota(e.target.value)}
                  className="h-9 font-mono text-[13px]"
                />
              </div>
            </div>
          </div>
          <DialogFooter className="shrink-0 border-t border-border/55 px-4 py-3 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8"
              disabled={!draftNumber.trim()}
              onClick={createLine}
            >
              创建线路
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function extractSmsVariables(body: string): string[] {
  const found = body.matchAll(/\{\{\s*([a-zA-Z_][\w]*)\s*\}\}/g);
  const set = new Set<string>();
  for (const m of found) {
    if (m[1]) set.add(m[1]);
  }
  return Array.from(set);
}

const SMS_KIND_OPTIONS: { id: SmsTemplateKind; label: string }[] = [
  { id: "appointment", label: "预约提醒" },
  { id: "followup", label: "随访补采" },
  { id: "renew", label: "家医续约" },
  { id: "education", label: "健康宣教" },
  { id: "missed_call", label: "未接通补发" },
];

function SmsPanel({
  config,
  setConfig,
  templates,
  setTemplates,
}: {
  config: SmsConfig;
  setConfig: React.Dispatch<React.SetStateAction<SmsConfig>>;
  templates: SmsTemplate[];
  setTemplates: React.Dispatch<React.SetStateAction<SmsTemplate[]>>;
}) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftKind, setDraftKind] = useState<SmsTemplateKind>("followup");
  const [draftBody, setDraftBody] = useState(
    "{{signature}}{{name}}您好，"
  );
  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];

  const patchTemplate = (id: string, patch: Partial<SmsTemplate>) => {
    setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const resetCreateDraft = () => {
    setDraftName("");
    setDraftKind("followup");
    setDraftBody("{{signature}}{{name}}您好，");
  };

  const createTemplate = () => {
    const name = draftName.trim() || "未命名模板";
    const body = draftBody.trim();
    if (!body) return;
    const id = `sms_${Date.now()}`;
    const next: SmsTemplate = {
      id,
      name,
      kind: draftKind,
      body,
      variables: extractSmsVariables(body),
      enabled: false,
      approved: false,
    };
    setTemplates((prev) => [next, ...prev]);
    setSelectedId(id);
    setCreateOpen(false);
    resetCreateDraft();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid shrink-0 gap-3 sm:grid-cols-2">
        <div className="rounded-md bg-muted/30 px-3 py-2.5 ring-1 ring-border/50">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-foreground">短信通道</div>
              <div className="mt-0.5 text-[10px] text-muted-foreground">{config.channel}</div>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(v) => setConfig((c) => ({ ...c, enabled: v }))}
            />
          </div>
          <div className="mt-2.5 space-y-1.5">
            <Label className="text-[10px] text-muted-foreground">签名（须与报备一致）</Label>
            <Input
              value={config.signature}
              onChange={(e) => setConfig((c) => ({ ...c, signature: e.target.value }))}
              className="h-8 text-[12px]"
            />
          </div>
          <QuotaBar used={config.usedToday} total={config.dailyQuota} />
        </div>
        <div className="rounded-md bg-muted/30 px-3 py-2.5 ring-1 ring-border/50">
          <div className="text-[11px] font-medium text-foreground">发送策略</div>
          <div className="mt-2 space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-md bg-background/80 px-2.5 py-2 ring-1 ring-border/50">
              <div>
                <div className="text-[11px] text-foreground">夜间静默</div>
                <div className="text-[10px] text-muted-foreground">21:00–08:00 不发</div>
              </div>
              <Switch
                size="sm"
                checked={config.nightMute}
                onCheckedChange={(v) => setConfig((c) => ({ ...c, nightMute: v }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">日发送额度</Label>
              <Input
                type="number"
                min={0}
                value={config.dailyQuota}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    dailyQuota: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="h-8 font-mono text-[12px]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <section className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden lg:col-span-4")}>
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border/40 px-3 py-2.5">
            <div className="min-w-0">
              <h2 className="text-[12px] font-medium text-foreground">短信模板</h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">报备通过后方可启用</p>
            </div>
            <Button
              type="button"
              size="xs"
              className="h-7 shrink-0 gap-1 rounded-lg text-[11px]"
              onClick={() => {
                resetCreateDraft();
                setCreateOpen(true);
              }}
            >
              <Plus className="size-3.5" />
              新建
            </Button>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {templates.map((t) => {
              const on = t.id === selected?.id;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={cn(
                      "mb-1 flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                      on ? "bg-foreground/[0.06]" : "hover:bg-muted/50"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium">{t.name}</div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {t.approved ? "已报备" : "待报备"} · {t.enabled ? "启用" : "停用"}
                      </div>
                    </div>
                    {t.enabled && t.approved ? (
                      <Check className="size-3.5 shrink-0 text-emerald-600" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden lg:col-span-8")}>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/40 px-3 py-2.5">
            <div>
              <h2 className="text-[12px] font-medium text-foreground">
                {selected?.name ?? "模板"}
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                变量用 {"{{name}}"} 形式；签名自动前置
              </p>
            </div>
            {selected && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">启用</span>
                <Switch
                  size="sm"
                  checked={selected.enabled}
                  disabled={!selected.approved}
                  onCheckedChange={(v) => patchTemplate(selected.id, { enabled: v })}
                />
              </div>
            )}
          </div>
          {selected && (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3">
              <Textarea
                value={selected.body}
                onChange={(e) =>
                  patchTemplate(selected.id, {
                    body: e.target.value,
                    variables: extractSmsVariables(e.target.value),
                  })
                }
                className="min-h-[140px] text-[12px] leading-relaxed"
              />
              <div className="flex flex-wrap gap-1">
                {selected.variables.map((v) => (
                  <Badge key={v} variant="outline" className="h-5 font-mono text-[10px] font-normal">
                    {`{{${v}}}`}
                  </Badge>
                ))}
              </div>
              <div className="rounded-lg border border-dashed border-border/70 bg-muted/15 px-3 py-2.5">
                <div className="text-[10px] font-medium text-muted-foreground">预览</div>
                <p className="mt-1 text-[12px] leading-relaxed text-foreground">
                  {selected.body
                    .replaceAll("{{signature}}", config.signature)
                    .replaceAll("{{name}}", "李秀兰")
                    .replaceAll("{{date}}", "3月18日")
                    .replaceAll("{{slot}}", "上午9:30")
                    .replaceAll("{{service}}", "慢病随访")
                    .replaceAll("{{hotline}}", "0571-88901201")
                    .replaceAll("{{expireAt}}", "2026-06-30")
                    .replaceAll("{{team}}", "张梅家庭医生团队")
                    .replaceAll("{{tip}}", "低盐饮食，每日食盐不超过5克")
                    .replaceAll("{{reason}}", "家庭医生续约回访")}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateDraft();
        }}
      >
        <DialogContent
          className="flex max-h-[min(88vh,560px)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
            <DialogTitle className="text-[15px]">新建短信模板</DialogTitle>
            <DialogDescription className="text-[11px]">
              新建后默认为待报备、停用；报备通过后才可启用发送
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[11px]">模板名称</Label>
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="如：体检改期通知"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">模板类型</Label>
              <div className="flex flex-wrap gap-1.5">
                {SMS_KIND_OPTIONS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setDraftKind(k.id)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] transition-colors",
                      draftKind === k.id
                        ? "bg-foreground text-background"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">模板正文</Label>
              <Textarea
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="使用 {{name}}、{{hotline}} 等变量"
                className="min-h-[120px] text-[13px] leading-relaxed"
              />
              <div className="flex flex-wrap gap-1">
                {extractSmsVariables(draftBody).map((v) => (
                  <Badge key={v} variant="outline" className="h-5 font-mono text-[10px] font-normal">
                    {`{{${v}}}`}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border/55 px-4 py-3 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8"
              disabled={!draftBody.trim()}
              onClick={createTemplate}
            >
              创建模板
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KnowledgePanel({
  docs,
  setDocs,
}: {
  docs: KnowledgeDoc[];
  setDocs: React.Dispatch<React.SetStateAction<KnowledgeDoc[]>>;
}) {
  const categories = useMemo(
    () => ["全部", ...Array.from(new Set(docs.map((d) => d.category)))],
    [docs]
  );
  const [filter, setFilter] = useState("全部");
  const [q, setQ] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(docs[0]?.id ?? null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftCategory, setDraftCategory] = useState("随访规范");
  const [draftSource, setDraftSource] = useState("机构自建");
  const [draftSummary, setDraftSummary] = useState("");
  const [draftTags, setDraftTags] = useState("");
  const [draftUsable, setDraftUsable] = useState(true);

  const visible = docs.filter((d) => {
    if (filter !== "全部" && d.category !== filter) return false;
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return (
      d.title.toLowerCase().includes(s) ||
      d.summary.toLowerCase().includes(s) ||
      d.tags.some((t) => t.toLowerCase().includes(s))
    );
  });

  const resetCreateDraft = () => {
    setDraftTitle("");
    setDraftCategory("随访规范");
    setDraftSource("机构自建");
    setDraftSummary("");
    setDraftTags("");
    setDraftUsable(true);
  };

  const createDoc = () => {
    const title = draftTitle.trim();
    if (!title) return;
    const today = new Date();
    const updatedAt = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const id = `kb_${Date.now()}`;
    const next: KnowledgeDoc = {
      id,
      title,
      category: draftCategory.trim() || "未分类",
      source: draftSource.trim() || "机构自建",
      summary: draftSummary.trim() || "（暂无摘要）",
      tags: draftTags
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      updatedAt,
      usableByAgent: draftUsable,
    };
    setDocs((prev) => [next, ...prev]);
    setExpandedId(id);
    setFilter("全部");
    setCreateOpen(false);
    resetCreateDraft();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <FilterChip
              key={c}
              active={filter === c}
              label={c}
              onClick={() => setFilter(c)}
            />
          ))}
        </div>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="检索规范 / 标签…"
          className="ml-auto h-8 w-full max-w-[220px] text-[12px]"
        />
        <Button
          type="button"
          size="xs"
          className="h-7 shrink-0 gap-1 rounded-lg text-[11px]"
          onClick={() => {
            resetCreateDraft();
            setCreateOpen(true);
          }}
        >
          <Plus className="size-3.5" />
          新建
        </Button>
      </div>

      <ul className={cn(moduleStyles.tileFlat, "min-h-0 flex-1 overflow-y-auto overscroll-contain p-2")}>
        {visible.length === 0 ? (
          <p className="py-10 text-center text-[12px] text-muted-foreground">无匹配知识条目</p>
        ) : (
          visible.map((d) => {
            const open = expandedId === d.id;
            return (
              <li key={d.id} className="mb-1">
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : d.id)}
                  className={cn(
                    "w-full rounded-lg px-3 py-2.5 text-left transition-colors",
                    open ? "bg-foreground/[0.05]" : "hover:bg-muted/50"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[12px] font-medium text-foreground">{d.title}</span>
                        {d.usableByAgent && (
                          <Badge variant="secondary" className="h-4 px-1 text-[9px]">
                            可供小康检索
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {d.category} · {d.source} · 更新 {d.updatedAt}
                      </div>
                    </div>
                    <Library className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  </div>
                  {open && (
                    <div className="mt-2 space-y-2 border-t border-border/40 pt-2">
                      <p className="text-[12px] leading-relaxed text-foreground/90">{d.summary}</p>
                      <div className="flex flex-wrap gap-1">
                        {d.tags.map((t) => (
                          <Badge key={t} variant="outline" className="h-5 text-[10px] font-normal">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </button>
              </li>
            );
          })
        )}
      </ul>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateDraft();
        }}
      >
        <DialogContent
          className="flex max-h-[min(88vh,560px)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
            <DialogTitle className="text-[15px]">新建知识条目</DialogTitle>
            <DialogDescription className="text-[11px]">
              写入后可供小康在外呼/随访中检索引用
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[11px]">标题</Label>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="如：高血压患者面访邀约要点"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[11px]">分类</Label>
                <Input
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                  placeholder="如：随访规范"
                  className="h-9 text-[13px]"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">来源</Label>
                <Input
                  value={draftSource}
                  onChange={(e) => setDraftSource(e.target.value)}
                  placeholder="如：机构自建"
                  className="h-9 text-[13px]"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">摘要</Label>
              <Textarea
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                placeholder="简要说明适用场景与要点"
                className="min-h-[100px] text-[13px] leading-relaxed"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">标签</Label>
              <Input
                value={draftTags}
                onChange={(e) => setDraftTags(e.target.value)}
                placeholder="逗号分隔，如：高血压, 邀约"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/50 px-3 py-2">
              <div>
                <p className="text-[12px] font-medium text-foreground">可供小康检索</p>
                <p className="text-[10px] text-muted-foreground">关闭后仅人工查阅</p>
              </div>
              <Switch size="sm" checked={draftUsable} onCheckedChange={setDraftUsable} />
            </div>
          </div>
          <DialogFooter className="shrink-0 border-t border-border/55 px-4 py-3 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8"
              disabled={!draftTitle.trim()}
              onClick={createDoc}
            >
              创建条目
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ToolsPanel({
  tools,
  setTools,
}: {
  tools: AgentTool[];
  setTools: React.Dispatch<React.SetStateAction<AgentTool[]>>;
}) {
  const categories = useMemo(
    () => ["全部", ...Array.from(new Set(tools.map((t) => t.category)))],
    [tools]
  );
  const [filter, setFilter] = useState("全部");
  const [createOpen, setCreateOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftCategory, setDraftCategory] = useState("随访");
  const [draftDescription, setDraftDescription] = useState("");
  const [draftTriggers, setDraftTriggers] = useState("");
  const [draftRequiresConfirm, setDraftRequiresConfirm] = useState(true);
  const visible = filter === "全部" ? tools : tools.filter((t) => t.category === filter);

  const toggle = (id: string, enabled: boolean) => {
    setTools((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: enabled ? "ready" : "disabled" } : t
      )
    );
  };

  const resetCreateDraft = () => {
    setDraftName("");
    setDraftCategory("随访");
    setDraftDescription("");
    setDraftTriggers("");
    setDraftRequiresConfirm(true);
  };

  const createTool = () => {
    const name = draftName.trim();
    if (!name) return;
    const id = `tool_${Date.now()}`;
    const next: AgentTool = {
      id,
      name,
      category: draftCategory.trim() || "其他",
      description: draftDescription.trim() || "新建可调用工具",
      triggers: draftTriggers
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean),
      status: "ready",
      requiresConfirm: draftRequiresConfirm,
    };
    setTools((prev) => [next, ...prev]);
    setFilter("全部");
    setCreateOpen(false);
    resetCreateDraft();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-2">
        <p className="text-[12px] text-muted-foreground">
          小康在外呼与随访中可按意图调用下列工具；需确认的操作会先回工作台请护士把关。
        </p>
        <Button
          type="button"
          size="xs"
          className="h-7 shrink-0 gap-1 rounded-lg text-[11px]"
          onClick={() => {
            resetCreateDraft();
            setCreateOpen(true);
          }}
        >
          <Plus className="size-3.5" />
          新建
        </Button>
      </div>
      <div className="flex shrink-0 flex-wrap gap-1">
        {categories.map((c) => (
          <FilterChip key={c} active={filter === c} label={c} onClick={() => setFilter(c)} />
        ))}
      </div>
      <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto overscroll-contain sm:grid-cols-2">
        {visible.map((t) => {
          const on = t.status !== "disabled";
          return (
            <li
              key={t.id}
              className={cn(moduleStyles.tileFlat, "flex flex-col gap-2 px-3 py-2.5")}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-medium text-foreground">{t.name}</span>
                    <Badge variant="outline" className="h-4 px-1 text-[9px] font-normal">
                      {t.category}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {t.description}
                  </p>
                </div>
                <Switch size="sm" checked={on} onCheckedChange={(v) => toggle(t.id, v)} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="secondary"
                  className={cn(
                    "h-5 text-[10px] font-normal",
                    t.status === "ready" && "text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  {toolStatusLabel(t.status)}
                </Badge>
                {t.requiresConfirm && (
                  <Badge variant="outline" className="h-5 text-[10px] font-normal">
                    需护士确认
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {t.triggers.map((tr) => (
                  <span
                    key={tr}
                    className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                  >
                    {tr}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) resetCreateDraft();
        }}
      >
        <DialogContent
          className="flex max-h-[min(88vh,560px)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
            <DialogTitle className="text-[15px]">新建可调用工具</DialogTitle>
            <DialogDescription className="text-[11px]">
              注册后小康可按触发意图调用；默认启用
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[11px]">工具名称</Label>
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="如：查询居民下次体检日"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">分类</Label>
              <Input
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value)}
                placeholder="如：随访 / 触达 / 档案"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">说明</Label>
              <Textarea
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                placeholder="工具做什么、何时使用"
                className="min-h-[80px] text-[13px] leading-relaxed"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px]">触发意图</Label>
              <Input
                value={draftTriggers}
                onChange={(e) => setDraftTriggers(e.target.value)}
                placeholder="逗号分隔，如：改约, 查额度"
                className="h-9 text-[13px]"
              />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/50 px-3 py-2">
              <div>
                <p className="text-[12px] font-medium text-foreground">需护士确认</p>
                <p className="text-[10px] text-muted-foreground">开启后调用前先回工作台把关</p>
              </div>
              <Switch
                size="sm"
                checked={draftRequiresConfirm}
                onCheckedChange={setDraftRequiresConfirm}
              />
            </div>
          </div>
          <DialogFooter className="shrink-0 border-t border-border/55 px-4 py-3 sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setCreateOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8"
              disabled={!draftName.trim()}
              onClick={createTool}
            >
              创建工具
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** 医生简易音色克隆：录 10–20 秒或上传样本，标记为外呼可用声线 */
function VoiceClonePanel({
  voices,
  setVoices,
}: {
  voices: VoiceClone[];
  setVoices: React.Dispatch<React.SetStateAction<VoiceClone[]>>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [doctorName, setDoctorName] = useState("李医生");
  const [note, setNote] = useState("");
  const [sampleSec, setSampleSec] = useState(0);
  const [recording, setRecording] = useState(false);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const readyCount = voices.filter((v) => v.status === "ready").length;
  const defaultVoice = voices.find((v) => v.isDefault);

  const resetDraft = () => {
    setName("");
    setDoctorName("李医生");
    setNote("");
    setSampleSec(0);
    setRecording(false);
    setFileLabel(null);
    setError(null);
    setBusy(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const close = () => {
    setOpen(false);
    resetDraft();
  };

  const startRecord = () => {
    setError(null);
    setFileLabel(null);
    setSampleSec(0);
    setRecording(true);
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setSampleSec((s) => {
        if (s >= 20) {
          stopRecord();
          return 20;
        }
        return s + 1;
      });
    }, 1000);
  };

  const stopRecord = () => {
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const onPickFile = (file: File | null) => {
    if (!file) return;
    setError(null);
    stopRecord();
    setFileLabel(file.name);
    // 演示：按文件大小估时长（约 16kb/s）
    const est = Math.max(8, Math.min(30, Math.round(file.size / 16000)));
    setSampleSec(est);
  };

  const submit = () => {
    const voiceName = name.trim() || `${doctorName.trim() || "医生"}随访声线`;
    const doctor = doctorName.trim() || "李医生";
    if (sampleSec < 8) {
      setError("请先录制或上传不少于约 8 秒的语音样本");
      return;
    }
    setBusy(true);
    const id = `vc_${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);
    const draft: VoiceClone = {
      id,
      name: voiceName,
      doctorName: doctor,
      sampleSec,
      status: "training",
      createdAt: today,
      isDefault: false,
      note: note.trim() || (fileLabel ? `样本：${fileLabel}` : "现场录音样本"),
    };
    setVoices((prev) => [draft, ...prev]);
    close();
    window.setTimeout(() => {
      setVoices((prev) =>
        prev.map((v) => (v.id === id ? { ...v, status: "ready" as const } : v))
      );
    }, 1800);
  };

  const setDefault = (id: string) => {
    setVoices((prev) =>
      prev.map((v) => ({
        ...v,
        isDefault: v.id === id && v.status === "ready",
      }))
    );
  };

  const removeVoice = (id: string) => {
    setVoices((prev) => {
      const next = prev.filter((v) => v.id !== id);
      if (!next.some((v) => v.isDefault) && next[0]?.status === "ready") {
        next[0] = { ...next[0], isDefault: true };
      }
      return next;
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid shrink-0 grid-cols-3 gap-1.5">
        {[
          { label: "可用声线", value: String(readyCount), sub: `共 ${voices.length} 条` },
          {
            label: "当前默认",
            value: defaultVoice?.name?.slice(0, 6) ?? "—",
            sub: defaultVoice?.doctorName ?? "未设置",
          },
          { label: "建议样本", value: "10–20", sub: "秒清晰普通话" },
        ].map((k) => (
          <div key={k.label} className="rounded-md bg-muted/30 px-2.5 py-2 ring-1 ring-border/50">
            <div className="text-[10px] text-muted-foreground">{k.label}</div>
            <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums leading-none">
              {k.value}
            </div>
            <div className="mt-1 truncate text-[10px] text-muted-foreground">{k.sub}</div>
          </div>
        ))}
      </div>

      <section className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-1 flex-col overflow-hidden")}>
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border/40 px-3 py-2.5">
          <div className="min-w-0">
            <h2 className="text-[12px] font-medium text-foreground">医生音色库</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              用本中心医生声线外呼，居民更易接听；克隆后可选为小康默认声线
            </p>
          </div>
          <button type="button" className={BTN_INK} onClick={() => setOpen(true)}>
            <Plus className="size-3.5" />
            克隆音色
          </button>
        </div>

        <ul className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain">
          {voices.length === 0 ? (
            <li className="px-3 py-10 text-center text-[12px] text-muted-foreground">
              暂无音色，点击右上角开始克隆
            </li>
          ) : (
            voices.map((v) => (
              <li key={v.id} className="flex items-start gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-medium text-foreground">{v.name}</span>
                    <span
                      className={badgeClass(
                        v.status === "ready"
                          ? "success"
                          : v.status === "training"
                            ? "live"
                            : "danger"
                      )}
                    >
                      {voiceCloneStatusLabel(v.status)}
                    </span>
                    {v.isDefault ? <span className={badgeClass("live")}>外呼默认</span> : null}
                  </div>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    {v.doctorName}
                    {v.sampleSec > 0 ? ` · 样本 ${v.sampleSec}s` : ""}
                    {" · "}
                    {v.createdAt}
                    {v.note ? ` · ${v.note}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {v.status === "ready" && !v.isDefault ? (
                    <button type="button" className={BTN_SOFT} onClick={() => setDefault(v.id)}>
                      设为默认
                    </button>
                  ) : null}
                  {!v.isDefault || voices.length > 1 ? (
                    <button
                      type="button"
                      className={BTN_OUTLINE}
                      onClick={() => removeVoice(v.id)}
                      disabled={v.id === "vc_xiaokang"}
                    >
                      删除
                    </button>
                  ) : null}
                </div>
              </li>
            ))
          )}
        </ul>
      </section>

      <Modal
        open={open}
        onClose={close}
        title="简易音色克隆"
        maxWidth="max-w-md"
        footer={
          <>
            <button type="button" className={BTN_SOFT} onClick={close}>
              取消
            </button>
            <button type="button" className={BTN_INK} onClick={submit} disabled={busy}>
              开始克隆
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-[11px] text-neutral-500">
            录制或上传 10–20 秒清晰普通话即可；演示环境本地完成标记，正式版可接声纹克隆服务。
          </p>
          <div>
            <label className={LABEL}>声线名称</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：李医生随访声"
              className={cn(FIELD, FIELD_CTRL)}
            />
          </div>
          <div>
            <label className={LABEL}>医生姓名</label>
            <input
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="责任医生"
              className={cn(FIELD, FIELD_CTRL)}
            />
          </div>
          <div>
            <label className={LABEL}>语音样本</label>
            <div className="flex flex-wrap items-center gap-2">
              {!recording ? (
                <button type="button" className={BTN_OUTLINE} onClick={startRecord}>
                  <Mic className="size-3.5" />
                  开始录音
                </button>
              ) : (
                <button type="button" className={BTN_INK} onClick={stopRecord}>
                  停止 · {sampleSec}s
                </button>
              )}
              <button
                type="button"
                className={BTN_SOFT}
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="size-3.5" />
                上传音频
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-neutral-500">
              {fileLabel
                ? `已选文件：${fileLabel}（约 ${sampleSec}s）`
                : sampleSec > 0
                  ? `已录 ${sampleSec} 秒`
                  : "建议朗读：您好，我是文新社区卫生服务中心的责任医生…"}
            </p>
          </div>
          <div>
            <label className={LABEL}>备注（可选）</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="如：慢病随访专用、偏慢语速"
              className={cn(FIELD, FIELD_CTRL)}
            />
          </div>
          {error ? <p className="text-[12px] text-rose-600">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}

/** 资源中心：外呼号码、短信、音色克隆、知识库、可调用工具 */
export default function ResourceCenter() {
  const [tab, setTab] = useState<TabId>("outbound");
  const [lines, setLines] = useState(INITIAL_CALLER_LINES);
  const [policy, setPolicy] = useState(INITIAL_OUTBOUND_POLICY);
  const [smsConfig, setSmsConfig] = useState(INITIAL_SMS_CONFIG);
  const [templates, setTemplates] = useState(INITIAL_SMS_TEMPLATES);
  const [docs, setDocs] = useState(INITIAL_KNOWLEDGE_DOCS);
  const [tools, setTools] = useState(INITIAL_AGENT_TOOLS);
  const [voices, setVoices] = useState(INITIAL_VOICE_CLONES);
  const [savedFlash, setSavedFlash] = useState(false);

  const handleSave = () => {
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <OnlinePageHeader title="资源中心">
        {savedFlash && <span className={badgeClass("success")}>已保存本页配置</span>}
        <button type="button" className={BTN_SOFT} onClick={handleSave}>
          保存配置
        </button>
      </OnlinePageHeader>

      <SegmentedTabBar
        value={tab}
        onChange={(id) => setTab(id as TabId)}
        items={TABS.map((item) => ({ id: item.id, label: item.label }))}
        ariaLabel="资源分区"
      />

      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "outbound" && (
          <OutboundPanel
            lines={lines}
            setLines={setLines}
            policy={policy}
            setPolicy={setPolicy}
          />
        )}
        {tab === "sms" && (
          <SmsPanel
            config={smsConfig}
            setConfig={setSmsConfig}
            templates={templates}
            setTemplates={setTemplates}
          />
        )}
        {tab === "voice" && <VoiceClonePanel voices={voices} setVoices={setVoices} />}
        {tab === "knowledge" && <KnowledgePanel docs={docs} setDocs={setDocs} />}
        {tab === "tools" && <ToolsPanel tools={tools} setTools={setTools} />}
      </div>
    </div>
  );
}
