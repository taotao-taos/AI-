import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Mic, MicOff, PhoneOff, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { cn } from "@/src/lib/utils";
import { AGENT_RESIDENTS } from "../data";
import { useVoiceInput } from "../hooks/useVoiceInput";
import { PersonaMood } from "../persona";
import { AgentResident, AgentTask, TaskResult } from "../types";
import { VoiceOverlayMode } from "../types/voice";

interface VoiceCallOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tasks: AgentTask[];
  results?: TaskResult[];
  mood?: PersonaMood;
  initialMode?: VoiceOverlayMode;
  onSend: (text: string) => void;
  /** 助手模式：暂停聆听后把听写文字写入聊天输入框 */
  onDraftToInput?: (text: string) => void;
  onSwitchToText?: () => void;
}

type DialogLine = {
  id: string;
  role: "nurse" | "resident" | "system";
  text: string;
};

function ListeningDots() {
  return (
    <div className="flex items-center justify-center gap-1.5" aria-hidden>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 rounded-full bg-primary/50 animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

/** 流体语音球：不规则大波动，全部裁切在球体内部 */
function FluidVoiceOrb({
  active,
  human,
  label,
}: {
  active: boolean;
  human?: boolean;
  label?: string;
}) {
  return (
    <div className="relative size-[128px]" aria-hidden>
      {/* 圆形硬裁切：波动再大也不出球 */}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        {/* 底色场 */}
        <div
          className={cn(
            "absolute inset-0",
            active && "animate-voice-orb-spin"
          )}
          style={{
            background: human
              ? "conic-gradient(from 120deg, #34d399, #2dd4bf, #38bdf8, #a78bfa, #34d399)"
              : "conic-gradient(from 200deg, #38bdf8, #22d3ee, #818cf8, #c084fc, #38bdf8)",
          }}
        />

        {/* 不规则流体斑：三层错相 */}
        <span
          className={cn(
            "absolute left-1/2 top-1/2 size-[92%] -translate-x-1/2 -translate-y-1/2 blur-[10px]",
            active ? "animate-voice-orb-morph-a" : "animate-voice-orb-morph-a-idle"
          )}
          style={{
            background: human
              ? "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.85), transparent 48%), radial-gradient(circle at 70% 65%, rgba(16,185,129,0.95), transparent 52%)"
              : "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.9), transparent 46%), radial-gradient(circle at 72% 68%, rgba(129,140,248,0.95), transparent 50%)",
          }}
        />
        <span
          className={cn(
            "absolute left-1/2 top-1/2 size-[78%] -translate-x-1/2 -translate-y-1/2 blur-[12px]",
            active ? "animate-voice-orb-morph-b" : "animate-voice-orb-morph-b-idle"
          )}
          style={{
            background: human
              ? "radial-gradient(ellipse at 60% 40%, rgba(45,212,191,0.9), transparent 55%), radial-gradient(ellipse at 30% 70%, rgba(167,139,250,0.75), transparent 50%)"
              : "radial-gradient(ellipse at 60% 40%, rgba(34,211,238,0.9), transparent 55%), radial-gradient(ellipse at 28% 72%, rgba(192,132,252,0.8), transparent 50%)",
          }}
        />
        <span
          className={cn(
            "absolute left-1/2 top-1/2 size-[64%] -translate-x-1/2 -translate-y-1/2 blur-[8px]",
            active && "animate-voice-orb-morph-c"
          )}
          style={{
            background: human
              ? "radial-gradient(circle at 45% 45%, rgba(110,231,183,0.95), transparent 58%)"
              : "radial-gradient(circle at 45% 45%, rgba(125,211,252,0.95), transparent 58%)",
            animationPlayState: active ? "running" : "paused",
            opacity: active ? 1 : 0.55,
          }}
        />

        {/* 高光：仅球内脉动 */}
        <span
          className={cn(
            "absolute left-[18%] top-[14%] size-[42%] rounded-full bg-white/55 blur-xl",
            active && "animate-voice-orb-inner-pulse"
          )}
        />
        <span className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.35),transparent_70%)] blur-md" />
      </div>

      {/* 边缘羽化：盖在裁切圆上，去掉硬边 */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-white/10"
        style={{
          boxShadow: "inset 0 0 24px 10px color-mix(in oklch, var(--card) 55%, transparent)",
        }}
      />

      {label && (
        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center">
          <span className="rounded-full bg-black/25 px-2 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-sm">
            {label}
          </span>
        </div>
      )}
    </div>
  );
}

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
}

function resolveHumanCallResident(task: AgentTask | undefined): AgentResident | null {
  if (!task) return null;
  const fromSource = task.source?.match(/人工呼入 · (.+)$/)?.[1];
  const fromName = task.name.replace(/^人工介入 · /, "");
  const hint = (fromSource || fromName).replace(/（.*?）|\(.*?\)/g, "").trim();
  return (
    AGENT_RESIDENTS.find((r) => r.name === hint || hint.startsWith(r.name) || r.name.startsWith(hint)) ??
    null
  );
}

function residentReplies(r: AgentResident, reason?: string): string[] {
  const disease = r.diseases[0] ?? "身体";
  const focus = reason?.slice(0, 24) || disease;
  return [
    `李医生您好，我是${r.name}，您说。`,
    `最近${disease}还行，就是有点担心您刚才说的情况…`,
    `嗯，关于「${focus}」，我跟您说实话…`,
    `这两天比前一阵稍好一点，但还是不太踏实。`,
    `好的，您有什么叮嘱我听着，需要来站里我也配合。`,
  ];
}

export default function VoiceCallOverlay({
  open,
  onOpenChange,
  tasks,
  results = [],
  mood = "idle",
  initialMode = "assistant",
  onSend,
  onDraftToInput,
  onSwitchToText,
}: VoiceCallOverlayProps) {
  const [mode, setMode] = useState<VoiceOverlayMode>("assistant");
  const [dialogLines, setDialogLines] = useState<DialogLine[]>([]);
  const [replyIdx, setReplyIdx] = useState(0);
  const [residentTyping, setResidentTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [userPausedMic, setUserPausedMic] = useState(false);
  const [pendingVoice, setPendingVoice] = useState<{ text: string; isDemo: boolean } | null>(null);
  const lineId = useRef(0);

  const humanTask = tasks.find(
    (t) =>
      t.status === "running" &&
      t.type === "manual" &&
      (t.source?.includes("人工呼入") || t.name.startsWith("人工介入"))
  );
  const humanAvailable = !!humanTask;
  const currentResident = useMemo(() => resolveHumanCallResident(humanTask), [humanTask]);

  const callContext = useMemo(() => {
    if (!currentResident) return null;
    const hit = results.find(
      (r) =>
        r.residentName === currentResident.name ||
        r.residentName.startsWith(currentResident.name) ||
        currentResident.name.startsWith(r.residentName.replace(/（.*?）|\(.*?\)/g, "").trim())
    );
    return {
      reason: hit?.reason ?? hit?.keyInfo[0] ?? `${currentResident.diseases.join("、") || "建档随访"}需人工了解`,
      suggestion: hit?.suggestion,
      preference: currentResident.preference,
    };
  }, [currentResident, results]);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const handleVoiceCapture = useCallback(
    (result: { text: string; isDemo: boolean }) => {
      if (modeRef.current === "assistant") {
        const text = result.text.trim();
        if (text) onDraftToInput?.(text);
        setUserPausedMic(true);
        onOpenChange(false);
        return;
      }
      setPendingVoice(result);
    },
    [onDraftToInput, onOpenChange]
  );

  const { status: voiceStatus, micGranted, supported, interimText, errorMessage, startListening, stopListening, requestMic } =
    useVoiceInput(handleVoiceCapture, { manualStopOnly: true });

  const closeOverlay = useCallback(() => {
    stopListening({ submit: false });
    setUserPausedMic(false);
    setPendingVoice(null);
    setResidentTyping(false);
    onOpenChange(false);
  }, [onOpenChange, stopListening]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        stopListening({ submit: false });
        setUserPausedMic(false);
        setPendingVoice(null);
        setResidentTyping(false);
      }
      onOpenChange(next);
    },
    [onOpenChange, stopListening]
  );

  const beginListening = useCallback(() => {
    setUserPausedMic(false);
    startListening();
  }, [startListening]);

  const pauseListening = useCallback(() => {
    setUserPausedMic(true);
    // submit:true → hook 立刻把累计听写交给 onDraftToInput，写入聊天输入框
    stopListening({ submit: true });
  }, [stopListening]);

  const discardListening = useCallback(() => {
    stopListening({ submit: false });
  }, [stopListening]);

  const switchToAssistant = useCallback(() => {
    setUserPausedMic(false);
    setMode("assistant");
  }, []);

  const switchToText = useCallback(() => {
    discardListening();
    setUserPausedMic(false);
    onOpenChange(false);
    onSwitchToText?.();
  }, [discardListening, onOpenChange, onSwitchToText]);

  const pushLine = useCallback((role: DialogLine["role"], text: string) => {
    lineId.current += 1;
    setDialogLines((prev) => [...prev, { id: `l_${lineId.current}`, role, text }]);
  }, []);

  const seedHumanCall = useCallback(() => {
    if (!currentResident) return;
    lineId.current = 0;
    setReplyIdx(0);
    setDialogLines([]);
  }, [currentResident]);

  const appendNurseThenResident = useCallback(
    (nurseText: string) => {
      if (!currentResident) return;
      pushLine("nurse", nurseText);
      setResidentTyping(true);
      const replies = residentReplies(currentResident, callContext?.reason);
      const idx = replyIdx % replies.length;
      window.setTimeout(() => {
        setResidentTyping(false);
        pushLine("resident", replies[idx]);
        setReplyIdx((i) => i + 1);
      }, 900);
    },
    [callContext?.reason, currentResident, pushLine, replyIdx]
  );

  useEffect(() => {
    if (!open) {
      setMode("assistant");
      setDialogLines([]);
      setUserPausedMic(false);
      setPendingVoice(null);
      setResidentTyping(false);
      return;
    }

    const startHuman = initialMode === "human" && humanAvailable;
    setMode(startHuman ? "human" : "assistant");
    if (startHuman) seedHumanCall();
    requestMic();
  }, [open, initialMode, humanAvailable, requestMic, seedHumanCall]);

  // 助手模式：打开后自动听
  useEffect(() => {
    if (!open || mode !== "assistant" || micGranted === false) return;
    if (userPausedMic) return;
    if (voiceStatus !== "idle") return;

    const id = window.setTimeout(beginListening, 350);
    return () => window.clearTimeout(id);
  }, [open, mode, micGranted, voiceStatus, userPausedMic, beginListening]);

  // 人工介入：识别到护士话术后进入对话
  useEffect(() => {
    if (mode !== "human" || !pendingVoice || !currentResident) return;
    const text = pendingVoice.text.trim();
    if (!text) {
      setPendingVoice(null);
      return;
    }
    appendNurseThenResident(text);
    setPendingVoice(null);
    window.setTimeout(() => {
      if (!userPausedMic) beginListening();
    }, 1200);
  }, [
    mode,
    pendingVoice,
    currentResident,
    appendNurseThenResident,
    beginListening,
    userPausedMic,
  ]);

  // 人工介入模式也自动开麦，方便护士直接问
  useEffect(() => {
    if (!open || mode !== "human" || micGranted === false) return;
    if (userPausedMic || residentTyping || pendingVoice) return;
    if (voiceStatus !== "idle") return;

    const id = window.setTimeout(beginListening, 400);
    return () => window.clearTimeout(id);
  }, [
    open,
    mode,
    micGranted,
    voiceStatus,
    userPausedMic,
    residentTyping,
    pendingVoice,
    beginListening,
  ]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [dialogLines, residentTyping]);

  useEffect(() => {
    if (mode === "human" && !humanAvailable) {
      setMode("assistant");
    }
  }, [mode, humanAvailable]);

  const statusText =
    mode === "human"
      ? currentResident
        ? currentResident.name
        : "线路准备中"
      : voiceStatus === "listening"
        ? interimText
          ? "正在听写…"
          : "请说话"
        : voiceStatus === "processing"
          ? "写入输入框…"
          : voiceStatus === "error"
            ? errorMessage || "没听清，请重试"
            : micGranted === false
              ? "麦克风未授权"
              : !supported
                ? "浏览器不支持语音"
                : userPausedMic
                  ? "已暂停"
                  : "准备就绪";

  const statusHint =
    mode === "human"
      ? null
      : mode === "assistant" && micGranted === false
        ? "请在地址栏允许麦克风，或改用文字"
        : mode === "assistant" && !supported
          ? "请使用 Chrome / Edge"
          : mode === "assistant" && voiceStatus === "listening"
            ? interimText
              ? null
              : "例如：帮我通知高血压患者做随访"
            : mode === "assistant" && voiceStatus === "idle" && !userPausedMic
              ? "暂停后写入输入框，可再编辑发送"
              : null;

  const avatarActive =
    mode === "human"
      ? !!currentResident
      : voiceStatus === "listening" || voiceStatus === "processing";

  const headerTitle = mode === "human" ? "人工介入" : "跟小康说";

  const micPrimaryLabel =
    voiceStatus === "processing"
      ? "识别中…"
      : voiceStatus === "listening"
        ? mode === "human"
          ? "说完了"
          : "暂停聆听"
        : micGranted === false
          ? "改用文字"
          : mode === "human"
            ? "继续说话"
            : "继续说话";

  const handlePrimaryAction = () => {
    if (micGranted === false) {
      switchToText();
      return;
    }
    if (voiceStatus === "listening") {
      pauseListening();
      return;
    }
    if (voiceStatus === "processing") return;
    beginListening();
  };

  const endHumanCall = () => {
    if (currentResident) {
      onSend(
        `我刚人工介入联系了${currentResident.name}，已了解近况。${
          callContext?.reason ? `事由：${callContext.reason}。` : ""
        }请帮我记一下随访备注。`
      );
    }
    closeOverlay();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        onInteractOutside={(e) => {
          if (voiceStatus === "processing") e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (voiceStatus === "processing") e.preventDefault();
        }}
        className="max-w-[340px] gap-0 overflow-hidden rounded-2xl border-0 bg-card p-0 shadow-lg ring-1 ring-border/70 sm:max-w-[340px]"
      >
        <DialogTitle className="sr-only">{headerTitle}</DialogTitle>
        <DialogDescription className="sr-only">
          {mode === "human" ? "人工介入与居民通话" : "语音向小康下达指令"}
        </DialogDescription>

        <div className="flex items-center justify-between gap-2 border-b border-border/50 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[13px] font-semibold text-foreground">{headerTitle}</span>
            {mode === "human" && currentResident && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-live-dot" />
                通话中
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-7 shrink-0 rounded-full"
            aria-label="关闭"
            onClick={closeOverlay}
          >
            <X className="size-3.5" />
          </Button>
        </div>

        {humanAvailable && (
          <div className="mx-3.5 mt-2.5 flex rounded-lg bg-muted/50 p-0.5">
            <button
              type="button"
              className={cn(
                "flex-1 rounded-md py-1.5 text-[11px] transition-colors",
                mode === "assistant"
                  ? "bg-background font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => {
                pauseListening();
                switchToAssistant();
              }}
            >
              跟小康说
            </button>
            <button
              type="button"
              className={cn(
                "flex-1 rounded-md py-1.5 text-[11px] transition-colors",
                mode === "human"
                  ? "bg-background font-medium text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
              onClick={() => {
                discardListening();
                setMode("human");
                seedHumanCall();
              }}
            >
              人工介入
            </button>
          </div>
        )}

        <div className="flex flex-col items-center px-4 pt-4 pb-1">
          <FluidVoiceOrb
            active={avatarActive || voiceStatus === "error"}
            human={mode === "human"}
            label={
              mode === "human" && currentResident
                ? currentResident.name.slice(0, 1)
                : undefined
            }
          />

          <div className="mt-3 w-full text-center">
            {(mode === "assistant" && (voiceStatus === "listening" || voiceStatus === "processing")) ||
            (mode === "human" && (voiceStatus === "listening" || residentTyping)) ? (
              <div className="mb-1.5">
                <ListeningDots />
              </div>
            ) : null}
            <p className="text-[14px] font-semibold text-foreground">{statusText}</p>
            {mode === "human" && currentResident && (
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                {maskPhone(currentResident.phone)}
              </p>
            )}
            {statusHint && (
              <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{statusHint}</p>
            )}
            {mode === "assistant" && voiceStatus === "listening" && interimText && (
              <p className="mt-2 rounded-lg bg-muted/50 px-2.5 py-2 text-left text-[12px] leading-relaxed text-foreground">
                {interimText}
                <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-primary align-middle" />
              </p>
            )}
          </div>
        </div>

        {mode === "human" && callContext && (
          <div className="mx-3.5 mt-3 space-y-1.5 rounded-xl bg-muted/35 px-3 py-2.5">
            <div>
              <p className="text-[10px] text-muted-foreground">事由</p>
              <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-foreground">
                {callContext.reason}
              </p>
            </div>
            {callContext.preference && (
              <p className="truncate text-[11px] text-muted-foreground">
                沟通：{callContext.preference}
              </p>
            )}
          </div>
        )}

        {mode === "human" && (
          <div className="mx-3.5 mt-2.5 max-h-[120px] space-y-2 overflow-y-auto overscroll-contain rounded-xl px-0.5 py-1">
            {dialogLines.map((line) => (
              <div
                key={line.id}
                className={cn(
                  "flex",
                  line.role === "nurse" && "justify-end",
                  line.role === "resident" && "justify-start",
                  line.role === "system" && "justify-center"
                )}
              >
                {line.role === "system" ? (
                  <p className="text-[10px] text-muted-foreground">{line.text}</p>
                ) : (
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-2.5 py-1.5 text-[12px] leading-snug",
                      line.role === "nurse"
                        ? "rounded-br-md bg-foreground text-background"
                        : "rounded-bl-md bg-muted text-foreground"
                    )}
                  >
                    {line.text}
                  </div>
                )}
              </div>
            ))}
            {residentTyping && (
              <p className="text-[10px] text-muted-foreground">{currentResident?.name} 正在说…</p>
            )}
            <div ref={scrollRef} />
          </div>
        )}

        <div className="mt-3 border-t border-border/50 px-3.5 py-3">
          {mode === "assistant" ? (
            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                size="lg"
                className={cn(
                  "h-11 w-full rounded-full text-[13px] font-medium",
                  voiceStatus === "listening" && "bg-destructive hover:bg-destructive/90",
                  voiceStatus === "processing" && "pointer-events-none opacity-80"
                )}
                disabled={voiceStatus === "processing"}
                onClick={handlePrimaryAction}
              >
                {voiceStatus === "processing" ? (
                  <Loader2 className="size-4 animate-spin" data-icon="inline-start" />
                ) : voiceStatus === "listening" ? (
                  <MicOff className="size-4" data-icon="inline-start" />
                ) : (
                  <Mic className="size-4" data-icon="inline-start" />
                )}
                {micPrimaryLabel}
              </Button>
              {micGranted !== false && (
                <button
                  type="button"
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={switchToText}
                >
                  改用文字输入
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                size="lg"
                className={cn(
                  "h-11 w-full rounded-full text-[13px] font-medium",
                  voiceStatus === "listening" && "bg-emerald-600 hover:bg-emerald-600/90"
                )}
                disabled={voiceStatus === "processing" || residentTyping}
                onClick={handlePrimaryAction}
              >
                {voiceStatus === "processing" ? (
                  <Loader2 className="size-4 animate-spin" data-icon="inline-start" />
                ) : voiceStatus === "listening" ? (
                  <MicOff className="size-4" data-icon="inline-start" />
                ) : (
                  <Mic className="size-4" data-icon="inline-start" />
                )}
                {micPrimaryLabel}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-9 w-full rounded-full text-[12px]"
                onClick={endHumanCall}
              >
                <PhoneOff className="size-3.5" data-icon="inline-start" />
                结束通话
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
