import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  ChevronRight,
  FileBarChart2,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { cn } from "@/src/lib/utils";
import { buildModuleCatalog, SCENE_MODULES, searchModules, WorkbenchModule } from "../moduleCatalog";
import { PERSONA, PersonaMood } from "../persona";
import { AgentResident, AgentTask, ChatAttachment, ChatMessage, Skill, TaskResult } from "../types";
import { FollowUpKickoff, VoiceOverlayMode } from "../types/voice";
import { LiveCallLine } from "../sessionState";
import DigitalPersona from "./DigitalPersona";
import type { PlanConfirmPayload } from "./PlanConfirmCard";
import CallWaveHero from "./CallWaveHero";
import { MotionRise } from "./MotionPage";
import { SkillIcon } from "./SkillIcon";
import VoiceCallOverlay from "./VoiceCallOverlay";

export type { PlanConfirmPayload };

/** 输入区外露的快捷场景数，其余进「更多」 */
const PINNED_SCENE_COUNT = 3;

interface ChatDockProps {
  messages: ChatMessage[];
  tasks?: AgentTask[];
  results?: TaskResult[];
  /** 建档居民池，用于方案确认时增补外呼对象 */
  residents?: AgentResident[];
  skills?: Skill[];
  /** 并行外呼线，首页波形区展示实时对话 */
  liveCalls?: LiveCallLine[];
  /** 点场景/模块 → 填入输入框（由上层决定是否拦截待确认方案） */
  onPickModule?: (command: string) => void;
  prefill?: string;
  followUpKickoff?: FollowUpKickoff | null;
  onFollowUpKickoffConsumed?: () => void;
  className?: string;
  mood?: PersonaMood;
  typing?: boolean;
  onPrefillConsumed?: () => void;
  onSend: (text: string, attachment?: ChatAttachment) => void;
  onConfirmPlan: (messageId: string, payload: PlanConfirmPayload) => void;
  onCancelPlan: (messageId: string) => void;
  onGotoResults: () => void;
  /** 右侧现场侧栏是否收起 */
  fieldCollapsed?: boolean;
  onToggleField?: () => void;
  /** 强制展开现场侧栏（外呼条点击） */
  onOpenField?: () => void;
}

/** 小康对话区：消息流 + 超级输入（场景胶囊 / 输入） */
export default function ChatDock({
  messages,
  tasks = [],
  results = [],
  residents = [],
  skills = [],
  liveCalls = [],
  onPickModule,
  prefill,
  followUpKickoff,
  onFollowUpKickoffConsumed,
  className,
  mood = "idle",
  typing = false,
  onPrefillConsumed,
  onSend,
  onConfirmPlan,
  onCancelPlan,
  onGotoResults,
  fieldCollapsed,
  onToggleField,
  onOpenField,
}: ChatDockProps) {
  const [input, setInput] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceInitialMode, setVoiceInitialMode] = useState<VoiceOverlayMode>("assistant");
  const [moreOpen, setMoreOpen] = useState(false);
  const [moduleQuery, setModuleQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [chartAttachment, setChartAttachment] = useState<ChatAttachment | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const moreSearchRef = useRef<HTMLInputElement>(null);
  const chartInputRef = useRef<HTMLInputElement>(null);
  const displayMood = typing ? "thinking" : mood;

  /** 尚无用户发言时：上半流体外呼波形 + 下半问候输入 */
  const isHome = !messages.some((m) => m.role === "user") && !typing;
  const runningCount = tasks.filter((t) => t.status === "running").length;
  const waveActive = runningCount > 0 || mood === "calling";

  const moduleResults = useMemo(() => {
    const q = moduleQuery.trim();
    if (q) return searchModules(q, skills);
    // 未输入时：展示未外露场景 + 技能模块
    const pinnedIds = new Set(SCENE_MODULES.slice(0, PINNED_SCENE_COUNT).map((s) => s.id));
    return buildModuleCatalog(skills).filter((m) => !pinnedIds.has(m.id)).slice(0, 10);
  }, [moduleQuery, skills]);

  useEffect(() => {
    if (prefill) {
      setInput(prefill);
      onPrefillConsumed?.();
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [prefill, onPrefillConsumed]);

  useEffect(() => {
    if (!followUpKickoff) return;
    if (followUpKickoff.action.type === "voice") {
      setVoiceInitialMode(followUpKickoff.action.mode ?? "assistant");
      setVoiceOpen(true);
    } else {
      setInput(followUpKickoff.action.text);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
    onFollowUpKickoffConsumed?.();
  }, [followUpKickoff, onFollowUpKickoffConsumed]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  useEffect(() => {
    setActiveIdx(0);
  }, [moduleQuery, moreOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    requestAnimationFrame(() => moreSearchRef.current?.focus());
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (composerRef.current?.contains(target)) return;
      setMoreOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [moreOpen]);

  const send = (text: string) => {
    const trimmed = text.trim();
    const attachment = chartAttachment ?? undefined;
    if (!trimmed && !attachment) return;

    const payload =
      attachment && !trimmed
        ? `请识别这份随访图表「${attachment.name}」，提取关键指标并整理成可录入的居民随访信息。`
        : attachment
          ? `${trimmed}\n\n（已附医院随访图表：${attachment.name}，请一并识别录入）`
          : trimmed;

    onSend(payload, attachment);
    setInput("");
    setChartAttachment(null);
    setChartError(null);
  };

  const onPickChart = (file: File | undefined) => {
    if (!file) return;
    const okType =
      file.type.startsWith("image/") ||
      file.type === "application/pdf" ||
      /\.(png|jpe?g|webp|gif|pdf)$/i.test(file.name);
    if (!okType) {
      setChartError("请上传图片或 PDF 图表");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setChartError("文件请控制在 8MB 以内");
      return;
    }
    setChartError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const previewUrl = typeof reader.result === "string" ? reader.result : "";
      setChartAttachment({
        name: file.name,
        mime: file.type || "application/octet-stream",
        previewUrl,
        kind: "chart",
      });
    };
    reader.onerror = () => setChartError("读取文件失败，请重试");
    reader.readAsDataURL(file);
  };

  const pickModule = (command: string) => {
    if (onPickModule) onPickModule(command);
    else {
      setInput(command);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
    setMoreOpen(false);
    setModuleQuery("");
  };

  const submitModuleSearch = () => {
    const t = moduleQuery.trim();
    if (!t) return;
    if (moduleResults.length > 0) {
      pickModule(moduleResults[Math.min(activeIdx, moduleResults.length - 1)].command);
      return;
    }
    pickModule(t);
  };

  const openVoice = () => {
    setVoiceInitialMode("assistant");
    setVoiceOpen(true);
  };

  const morePanel = moreOpen && (
    <div className="absolute inset-x-0 bottom-full z-20 mb-2 overflow-hidden rounded-xl border border-border/70 bg-popover shadow-lg ring-1 ring-border/40">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2">
        <Search className="size-3.5 shrink-0 text-muted-foreground" />
        <Input
          ref={moreSearchRef}
          value={moduleQuery}
          onChange={(e) => setModuleQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIdx((i) => Math.min(i + 1, Math.max(0, moduleResults.length - 1)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIdx((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              submitModuleSearch();
            } else if (e.key === "Escape") {
              setMoreOpen(false);
              setModuleQuery("");
            }
          }}
          placeholder="搜索更多随访模块…"
          className="h-8 flex-1 border-0 bg-transparent text-[13px] shadow-none focus-visible:ring-0"
        />
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          className="rounded-full"
          aria-label="关闭"
          onClick={() => {
            setMoreOpen(false);
            setModuleQuery("");
          }}
        >
          <X className="size-3.5" />
        </Button>
      </div>
      {moduleResults.length === 0 ? (
        <div className="px-3 py-4 text-center text-[12px] text-muted-foreground">
          {moduleQuery.trim() ? "未找到模块，Enter 原文带入输入框" : "暂无更多模块"}
        </div>
      ) : (
        <ul className="max-h-[min(240px,36vh)] overflow-y-auto py-1">
          {moduleResults.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-muted/60",
                  idx === activeIdx && "bg-muted/50"
                )}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => pickModule(item.command)}
              >
                <ModuleResultIcon item={item} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-medium">{item.label}</span>
                    <span className="text-[10px] text-muted-foreground">{item.category}</span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">{item.command}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const sceneRow = onPickModule && (
    <div className="flex w-full items-center gap-2">
      {SCENE_MODULES.map((item) => (
        <SceneChip key={item.id} item={item} onPick={() => pickModule(item.command)} />
      ))}
      <button
        type="button"
        onClick={() => setMoreOpen((v) => !v)}
        aria-expanded={moreOpen}
        className={cn(
          "inline-flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 text-[12px] font-medium leading-none transition-all duration-200 pressable sm:px-3",
          moreOpen
            ? "border-foreground/20 bg-foreground/[0.06] text-foreground"
            : "border-border/80 bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
        )}
      >
        <MoreHorizontal className="size-3.5 shrink-0" />
        更多
      </button>
    </div>
  );

  const composerCard = (
    <div className="composer-flow-border">
      <form
        className="overflow-hidden bg-background"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
      {/* 图表附件预览 */}
      {chartAttachment && (
        <div className="flex items-start gap-2.5 border-b border-border/40 bg-muted/25 px-3 py-2.5">
          <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-border/50">
            {chartAttachment.mime.startsWith("image/") && chartAttachment.previewUrl ? (
              <img
                src={chartAttachment.previewUrl}
                alt={chartAttachment.name}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <FileBarChart2 className="size-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-medium text-foreground">{chartAttachment.name}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              医院随访图表 · 发送后由{PERSONA.name}识别录入
            </p>
          </div>
          <button
            type="button"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="移除图表"
            onClick={() => setChartAttachment(null)}
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <Textarea
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send(input);
          }
        }}
        onPaste={(e) => {
          const file = [...(e.clipboardData?.items ?? [])]
            .find((it) => it.kind === "file" && it.type.startsWith("image/"))
            ?.getAsFile();
          if (file) {
            e.preventDefault();
            onPickChart(file);
          }
        }}
        placeholder={
          typing
            ? "小康正在思考…"
            : chartAttachment
              ? "可补充说明：这是谁的图表、关注哪些指标…"
              : "跟我说：想随访谁、做什么… 也可上传医院图表"
        }
        className={cn(
          "w-full resize-none border-0 bg-transparent px-3.5 py-3 text-[14px] leading-relaxed shadow-none focus-visible:ring-0",
          isHome ? "min-h-[88px]" : "min-h-[56px] max-h-[140px]"
        )}
        disabled={typing}
      />
      {chartError && (
        <p className="px-3.5 pb-1 text-[11px] text-destructive">{chartError}</p>
      )}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={cn(
              "h-7 gap-1.5 rounded-lg px-2 text-[12px]",
              chartAttachment
                ? "bg-foreground/[0.08] text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => chartInputRef.current?.click()}
            title="上传医院随访图表，由小康识别录入"
            aria-label="上传图表"
          >
            <Upload className="size-3.5" strokeWidth={1.9} />
            上传图表
          </Button>
          <input
            ref={chartInputRef}
            type="file"
            accept="image/*,.pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              onPickChart(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <VoiceWaveButton onClick={openVoice} />
          <Button
            type="submit"
            size="icon-sm"
            className="size-8 shrink-0 rounded-full"
            disabled={(!input.trim() && !chartAttachment) || typing}
            aria-label="发送"
          >
            <ArrowUp className="size-3.5" />
          </Button>
        </div>
        </div>
      </form>
    </div>
  );

  const fieldToggle = onToggleField && (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      className="size-8 shrink-0 rounded-lg"
      title={fieldCollapsed ? "展开现场侧栏" : "收起现场侧栏"}
      aria-label={fieldCollapsed ? "展开现场侧栏" : "收起现场侧栏"}
      aria-expanded={!fieldCollapsed}
      onClick={onToggleField}
    >
      {fieldCollapsed ? <PanelRightOpen className="size-4" /> : <PanelRightClose className="size-4" />}
    </Button>
  );

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-col overflow-hidden bg-card rounded-none",
        className
      )}
    >
      {isHome ? (
        <>
          <div className="absolute right-2 top-2 z-10">{fieldToggle}</div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto overscroll-contain px-4 py-6 sm:px-8">
            <div className="flex w-full max-w-[640px] flex-col items-stretch gap-4">
              <MotionRise className="w-full">
                <div className="flex w-full items-center gap-3 sm:gap-3.5">
                  <CallWaveHero
                    active={waveActive}
                    liveCalls={liveCalls}
                    onOpenField={onOpenField}
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <h1 className="text-[22px] font-semibold leading-[1.3] tracking-tight text-foreground sm:text-[26px]">
                      {PERSONA.nurseName}，今天想先打哪一批？
                    </h1>
                    <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground sm:text-[14px]">
                      名单和外呼交给{PERSONA.name}，您只管拍板——剩下的我们来，您不用操心
                    </p>
                  </div>
                </div>
              </MotionRise>

              <MotionRise delay={0.07} className="w-full">
                <div ref={composerRef} className="relative w-full">
                  {morePanel}
                  {composerCard}
                </div>
              </MotionRise>

              {sceneRow ? (
                <MotionRise delay={0.12} className="w-full">
                  {sceneRow}
                </MotionRise>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 顶栏：小康靠左、现场开关靠右贴边 */}
          <header className="relative z-10 shrink-0 border-b border-border/50 bg-card/90 backdrop-blur-sm">
            <div className="flex h-12 w-full items-center justify-between gap-2 px-3 sm:px-4">
              <DigitalPersona className="min-w-0" />
              {fieldToggle}
            </div>
          </header>

          {/* 消息流：居中阅读栏，加大行距与上下留白 */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 px-4 py-5 sm:gap-5 sm:py-6">
              {messages.map((m) => (
                <div key={m.id}>
                  <DockMessage
                    m={m}
                    onGotoResults={onGotoResults}
                    onOpenField={onOpenField}
                  />
                </div>
              ))}
              {typing && <TypingBubble />}
              <div ref={bottomRef} className="h-1 shrink-0" />
            </div>
          </div>

          {/* 输入区：贴底分区 + 顶部淡出，与消息同宽 */}
          <div className="relative shrink-0 border-t border-border/50 bg-card">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-card to-transparent"
            />
            <div ref={composerRef} className="relative mx-auto w-full max-w-[680px] px-4 py-3">
              <div className="relative">
                {morePanel}
                {composerCard}
              </div>
            </div>
          </div>
        </>
      )}

      <VoiceCallOverlay
        open={voiceOpen}
        onOpenChange={setVoiceOpen}
        tasks={tasks}
        results={results}
        mood={displayMood}
        initialMode={voiceInitialMode}
        onSend={onSend}
        onDraftToInput={(text) => {
          const draft = text.trim();
          if (!draft) return;
          setInput((prev) => (prev.trim() ? `${prev.trim()} ${draft}` : draft));
          setVoiceOpen(false);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
        onSwitchToText={() => inputRef.current?.focus()}
      />
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-end gap-2.5">
      <div className="rounded-xl bg-muted px-3 py-2">
        <div className="flex items-center gap-1">
          <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:0ms]" />
          <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:150ms]" />
          <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}

/** 快捷场景 → 技能库对应图标 */
const SCENE_SKILL_ID: Record<NonNullable<WorkbenchModule["sceneKey"]>, string> = {
  chronic: "sk_chronic",
  exam: "sk_exam",
  vaccine: "sk_vaccine",
  abnormal: "sk_abnormal",
};

function ModuleResultIcon({ item }: { item: WorkbenchModule }) {
  if (item.kind === "scene" && item.sceneKey) {
    return (
      <SkillIcon
        skill={{ id: SCENE_SKILL_ID[item.sceneKey], emoji: "📋" }}
        size="sm"
      />
    );
  }
  if (item.skillId) {
    return <SkillIcon skill={{ id: item.skillId, emoji: "📋" }} size="sm" />;
  }
  return null;
}

function SceneChip({ item, onPick }: { item: WorkbenchModule; onPick: () => void }) {
  const skillId = item.sceneKey ? SCENE_SKILL_ID[item.sceneKey] : item.skillId;

  return (
    <button
      type="button"
      onClick={onPick}
      className="inline-flex h-8 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/80 bg-card px-2 text-[12px] font-medium leading-none transition-all duration-200 pressable hover:-translate-y-px hover:bg-muted/60 sm:px-3"
    >
      {skillId ? (
        <SkillIcon skill={{ id: skillId, emoji: "📋" }} size="xs" className="!size-5 shrink-0" />
      ) : null}
      <span className="truncate">{item.label}</span>
    </button>
  );
}

/** 输入区右侧：左右 + 上下均对称的语音波形入口 */
function VoiceWaveButton({ onClick }: { onClick: () => void }) {
  // 左右对称；动画以中线向两侧伸缩，上下也对称
  const bars = [5, 9, 13, 9, 5];
  return (
    <button
      type="button"
      onClick={onClick}
      title="语音输入"
      aria-label="语音输入"
      className={cn(
        "group inline-flex size-8 shrink-0 items-center justify-center rounded-full",
        "bg-muted/40 text-muted-foreground ring-1 ring-border/60",
        "transition-[background-color,color,box-shadow,transform] duration-200",
        "hover:bg-muted hover:text-foreground hover:ring-border",
        "active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      )}
    >
      <span className="flex h-3.5 items-center justify-center gap-[2.5px]" aria-hidden>
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-[2px] origin-center rounded-full bg-current animate-voice-wave"
            style={{
              height: h,
              animationDelay: `${Math.abs(i - 2) * 0.12}s`,
            }}
          />
        ))}
      </span>
    </button>
  );
}

function AgentBubble({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 w-full max-w-full animate-feed-enter", className)}>
      {children}
    </div>
  );
}

function DockMessage({
  m,
  onGotoResults,
  onOpenField,
}: {
  m: ChatMessage;
  onGotoResults: () => void;
  onOpenField?: () => void;
}): React.ReactElement {
  if (m.role === "user") {
    return (
      <div className="flex justify-end animate-feed-enter">
        <div className="max-w-[min(85%,28rem)] space-y-1.5">
          {m.attachment && (
            <div className="overflow-hidden rounded-[13px] rounded-br-md bg-neutral-800 ring-1 ring-white/10">
              {m.attachment.mime.startsWith("image/") && m.attachment.previewUrl ? (
                <img
                  src={m.attachment.previewUrl}
                  alt={m.attachment.name}
                  className="max-h-44 w-full object-cover"
                />
              ) : (
                <div className="flex items-center gap-2 px-3 py-2.5 text-primary-foreground">
                  <FileBarChart2 className="size-4 shrink-0 opacity-90" />
                  <span className="truncate text-[12px]">{m.attachment.name}</span>
                </div>
              )}
            </div>
          )}
          <div className="rounded-[13px] rounded-br-md bg-neutral-800 px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
            {m.text}
          </div>
        </div>
      </div>
    );
  }
  if (m.kind === "text") {
    return (
      <AgentBubble>
        <div className="rounded-[13px] rounded-bl-md bg-neutral-100 px-3.5 py-2.5 text-[13px] leading-relaxed text-neutral-800 sm:text-[14px]">
          {m.text}
        </div>
      </AgentBubble>
    );
  }
  if (m.kind === "plan") {
    const p = m.plan;
    const pending = m.status === "pending";
    const statusLabel =
      m.status === "confirmed" ? "已确认" : m.status === "cancelled" ? "已取消" : "待确认";
    return (
      <AgentBubble>
        <div className="rounded-xl bg-card px-3.5 py-3 ring-1 ring-border/55">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-foreground">{p.skill.name}</span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                pending && "bg-amber-500/10 text-amber-800 dark:text-amber-400",
                m.status === "confirmed" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                m.status === "cancelled" && "bg-muted text-muted-foreground"
              )}
            >
              {statusLabel}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
            {p.residents.length} 人 · {p.timeLabel}
            {p.audienceLabel ? ` · ${p.audienceLabel}` : ""}
          </p>
          {pending ? (
            <div className="mt-3 space-y-2">
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                请到右侧「现场」核对名单和话术，再点确认开始打电话
              </p>
              {onOpenField && (
                <Button
                  type="button"
                  size="lg"
                  className="h-11 w-full gap-2 rounded-xl text-[14px] font-semibold"
                  onClick={onOpenField}
                >
                  去现场确认方案
                  <ChevronRight className="size-5" />
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </AgentBubble>
    );
  }
  return (
    <AgentBubble>
      <div className="senior-readable rounded-xl border border-border/80 bg-card p-4 ring-1 ring-border/40">
        <div className="text-[15px] font-semibold leading-snug text-foreground">
          「{m.taskName}」已做完
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          本轮邀约外呼结束。请查看答应到场与未接名单，到站后在居民画像确认到场并填表。
        </p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          <li className="rounded-lg bg-emerald-500/10 px-2.5 py-2 text-center ring-1 ring-emerald-500/20">
            <p className="font-mono text-[18px] font-semibold tabular-nums leading-none text-emerald-800">
              {m.done}
            </p>
            <p className="mt-1 text-[12px] text-emerald-800/80">其他完成</p>
          </li>
          <li className="rounded-lg bg-sky-500/10 px-2.5 py-2 text-center ring-1 ring-sky-500/20">
            <p className="font-mono text-[18px] font-semibold tabular-nums leading-none text-sky-800">
              {m.appointment}
            </p>
            <p className="mt-1 text-[12px] text-sky-800/80">答应来</p>
          </li>
          <li
            className={cn(
              "rounded-lg px-2.5 py-2 text-center ring-1",
              m.followup > 0
                ? "bg-destructive/10 ring-destructive/25"
                : "bg-muted/50 ring-border/50"
            )}
          >
            <p
              className={cn(
                "font-mono text-[18px] font-semibold tabular-nums leading-none",
                m.followup > 0 ? "text-destructive" : "text-foreground"
              )}
            >
              {m.followup}
            </p>
            <p
              className={cn(
                "mt-1 text-[12px]",
                m.followup > 0 ? "text-destructive/90" : "text-muted-foreground"
              )}
            >
              未接/拒绝
            </p>
          </li>
        </ul>
        <Button
          type="button"
          size="lg"
          className="mt-4 h-12 w-full gap-2 rounded-xl text-[15px] font-semibold"
          onClick={onGotoResults}
        >
          {m.followup > 0
            ? "去看未接名单与结果"
            : m.appointment > 0
              ? "去看待到场名单"
              : "打开任务结果"}
          <ChevronRight className="size-5" />
        </Button>
      </div>
    </AgentBubble>
  );
}
