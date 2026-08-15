import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, PhoneOff, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { PERSONA_CALL_LIVE, PERSONA_IMAGES } from "../assets";
import { getCallSnippet, getResidentReply, PERSONA } from "../persona";
import { LiveCallLine } from "../sessionState";
import {
  canSpeak,
  estimateSpeechMs,
  setSpeechSuspended,
  speakLine,
  stopSpeaking,
} from "../speech";

type SpeakRole = "agent" | "resident";

function stripQuotes(s: string) {
  return s.replace(/^[「"]|[」"]$/g, "");
}

function maskPhone(phone?: string) {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 3)} **** ${digits.slice(-4)}`;
}

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const WAVE_BARS = 24;

/** 通话声波：跟随说话轻幅波动，不抢戏 */
function LiveCallWaveform({ live, speaking }: { live: boolean; speaking: boolean }) {
  const [heights, setHeights] = useState(() => Array.from({ length: WAVE_BARS }, () => 0.2));

  useEffect(() => {
    if (!live) {
      setHeights(Array.from({ length: WAVE_BARS }, () => 0.16));
      return;
    }
    const tick = () => {
      setHeights(
        Array.from({ length: WAVE_BARS }, (_, i) => {
          const mid = Math.abs(i - (WAVE_BARS - 1) / 2) / ((WAVE_BARS - 1) / 2);
          const envelope = 1 - mid * 0.38;
          if (speaking) {
            // 轻幅：约 18%–48%，贴近说话节奏但不夸张
            const burst = 0.18 + Math.random() * 0.3;
            return Math.max(0.14, Math.min(0.48, burst * envelope));
          }
          const idle = 0.14 + Math.random() * 0.1;
          return Math.max(0.12, Math.min(0.28, idle * envelope));
        })
      );
    };
    tick();
    const id = window.setInterval(tick, speaking ? 110 : 260);
    return () => window.clearInterval(id);
  }, [live, speaking]);

  return (
    <div className="mt-4 flex h-8 items-end justify-center gap-[2.5px]" aria-hidden>
      {heights.map((h, i) => (
        <span
          key={i}
          className={cn(
            "w-[2px] origin-bottom rounded-full",
            "transition-[height,opacity] duration-150 ease-out",
            speaking ? "bg-sky-400/80" : live ? "bg-white/35" : "bg-white/18"
          )}
          style={{
            height: `${Math.round(h * 100)}%`,
            opacity: speaking ? 0.55 + h * 0.25 : live ? 0.4 : 0.28,
          }}
        />
      ))}
    </div>
  );
}

/**
 * 现场侧栏展开的「真机」通话界面：手机框 + 实时话术 + 扬声器播报
 */
export default function LiveCallPhone({
  open,
  onClose,
  liveCalls,
}: {
  open: boolean;
  onClose: () => void;
  liveCalls: LiveCallLine[];
}) {
  const [focusIdx, setFocusIdx] = useState(0);
  const [tick, setTick] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [role, setRole] = useState<SpeakRole>("agent");
  const [typed, setTyped] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [imgSrc, setImgSrc] = useState(PERSONA_CALL_LIVE);

  const lines = useMemo(() => {
    const seen = new Set<string>();
    return liveCalls.filter((c) => {
      if (!c.resident) return false;
      if (seen.has(c.resident.id)) return false;
      seen.add(c.resident.id);
      return true;
    });
  }, [liveCalls]);

  const multi = lines.length > 1;
  const safeIdx = lines.length > 0 ? focusIdx % lines.length : 0;
  const focus = lines[safeIdx];
  const resident = focus?.resident;

  const dialogue = useMemo(() => {
    if (!resident || !focus) return null;
    const phase = focus.task.completed + tick + safeIdx;
    const agentSpeaking = phase % 2 === 0;
    const text = stripQuotes(
      agentSpeaking
        ? getCallSnippet(resident, focus.task.skillName, phase)
        : getResidentReply(resident, phase)
    );
    return {
      role: (agentSpeaking ? "agent" : "resident") as SpeakRole,
      speaker: agentSpeaking ? PERSONA.name : resident.name,
      text,
      key: `${resident.id}-${phase}-${agentSpeaking ? "a" : "r"}`,
    };
  }, [resident, focus, tick, safeIdx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    setSpeechSuspended(true);
    setMuted(false);
    setTick(0);
    setElapsed(0);
    setFocusIdx(0);
    const clock = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => {
      window.clearInterval(clock);
      stopSpeaking();
      setSpeechSuspended(false);
    };
  }, [open]);

  useEffect(() => {
    if (focusIdx >= lines.length && lines.length > 0) setFocusIdx(0);
  }, [lines.length, focusIdx]);

  // 静音：定时换句；开声：等播报完再换
  useEffect(() => {
    if (!open || !muted || lines.length === 0) return;
    const id = setInterval(() => setTick((n) => n + 1), 3200);
    return () => clearInterval(id);
  }, [open, muted, lines.length]);

  useEffect(() => {
    if (!open || !dialogue || muted || lines.length === 0) {
      if (muted || !open) {
        stopSpeaking();
        setSpeaking(false);
      }
      return;
    }

    let cancelled = false;
    setRole(dialogue.role);

    if (!canSpeak()) {
      setSpeaking(true);
      const t = window.setTimeout(() => {
        if (cancelled) return;
        setSpeaking(false);
        setTick((n) => n + 1);
      }, estimateSpeechMs(dialogue.text));
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }

    speakLine(dialogue.text, dialogue.role, {
      onStart: () => {
        if (!cancelled) setSpeaking(true);
      },
      onEnd: () => {
        if (cancelled) return;
        setSpeaking(false);
        setTick((n) => n + 1);
      },
      onError: () => {
        if (cancelled) return;
        setSpeaking(false);
        setTick((n) => n + 1);
      },
    });

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [open, muted, dialogue?.key, lines.length]);

  useEffect(() => {
    if (!dialogue) {
      setTyped("");
      return;
    }
    const chars = Array.from(dialogue.text);
    setTyped("");
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(chars.slice(0, i).join(""));
      if (i >= chars.length) window.clearInterval(id);
    }, muted ? 52 : 36);
    return () => window.clearInterval(id);
  }, [dialogue?.key, muted]);

  if (!open) return null;

  const connected = !!resident;
  const statusLabel = !connected
    ? "暂无进行中通话"
    : speaking
      ? role === "agent"
        ? `${PERSONA.name} 正在说`
        : `${resident.name} 正在说`
      : "通话中";

  return createPortal(
    <div
      className="fixed inset-y-0 left-[72px] right-0 z-[80] flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="现场通话"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[340px] animate-feed-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 手机外框 */}
        <div className="relative overflow-hidden rounded-[2.4rem] bg-zinc-950 p-[10px] shadow-[0_24px_80px_-20px_rgba(0,0,0,0.65)] ring-1 ring-white/10">
          <div className="relative overflow-hidden rounded-[1.95rem] bg-gradient-to-b from-slate-900 via-slate-950 to-black text-white">
            {/* 听筒刘海 */}
            <div className="absolute top-2 left-1/2 z-20 h-[22px] w-[96px] -translate-x-1/2 rounded-full bg-black" />

            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 z-30 flex size-8 items-center justify-center rounded-full bg-white/10 text-white/80 backdrop-blur hover:bg-white/15"
              aria-label="收起"
            >
              <X className="size-4" />
            </button>

            <div className="flex min-h-[620px] flex-col px-5 pb-7 pt-12">
              <div className="text-center">
                <p className="text-[11px] tracking-wide text-white/50">AI康享家 · 现场监听</p>
                <p className="mt-2 text-[22px] font-semibold tracking-tight">
                  {resident?.name ?? "等待接通"}
                </p>
                {resident && (
                  <p className="mt-1 font-mono text-[12px] text-white/45">{maskPhone(resident.phone)}</p>
                )}
                <p className="mt-2 font-mono text-[13px] tabular-nums text-emerald-400/90">
                  {connected ? formatDuration(elapsed) : "--:--"}
                </p>
                <p className="mt-1 text-[11px] text-white/55">{statusLabel}</p>
              </div>

              {/* 主视觉：小康头像 + 持续扩散波纹 */}
              <div className="relative mx-auto mt-8 size-[148px]">
                {connected && (
                  <>
                    {[0, 0.85, 1.7].map((delay) => (
                      <span
                        key={delay}
                        aria-hidden
                        className={cn(
                          "pointer-events-none absolute inset-0 rounded-full border",
                          speaking
                            ? "border-sky-400/45 animate-call-ripple-fast"
                            : "border-sky-400/28 animate-call-ripple"
                        )}
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  </>
                )}
                <div
                  className={cn(
                    "relative size-full overflow-hidden rounded-full bg-zinc-800 ring-4 ring-white/10",
                    speaking && role === "agent" && "animate-persona-call"
                  )}
                >
                  <img
                    src={imgSrc}
                    alt={PERSONA.name}
                    className="size-full object-cover object-[center_18%]"
                    draggable={false}
                    onError={() => setImgSrc(PERSONA_IMAGES.calling)}
                  />
                </div>
              </div>

              <p className="mt-4 text-center text-[12px] text-white/50">
                {PERSONA.name}
                {focus?.task ? ` · ${focus.task.skillName}` : ""}
                {multi ? ` · ${safeIdx + 1}/${lines.length} 路` : ""}
              </p>

              {/* 波形：说话 / 字幕推进时实时波动 */}
              <LiveCallWaveform
                live={connected}
                speaking={
                  speaking ||
                  (!!dialogue && typed.length > 0 && typed.length < dialogue.text.length)
                }
              />

              {/* 字幕气泡 */}
              <div className="mt-5 min-h-[112px] flex-1">
                {dialogue ? (
                  <div
                    className={cn(
                      "rounded-2xl px-3.5 py-3 ring-1",
                      role === "agent"
                        ? "bg-sky-500/15 ring-sky-400/25"
                        : "bg-white/8 ring-white/12"
                    )}
                  >
                    <p className="text-[11px] text-white/50">{dialogue.speaker}</p>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-white/95">
                      {typed}
                      {!muted && speaking && (
                        <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-sky-300 align-middle" />
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-white/5 px-3.5 py-6 text-center text-[13px] text-white/40 ring-1 ring-white/10">
                    当前没有进行中的外呼线路
                  </div>
                )}
              </div>

              {/* 多路切换 */}
              {multi && (
                <div className="mb-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"
                    aria-label="上一路"
                    onClick={() => {
                      stopSpeaking();
                      setFocusIdx((i) => (i - 1 + lines.length) % lines.length);
                      setTick(0);
                    }}
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <span className="font-mono text-[11px] text-white/45">
                    {safeIdx + 1} / {lines.length}
                  </span>
                  <button
                    type="button"
                    className="flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/15"
                    aria-label="下一路"
                    onClick={() => {
                      stopSpeaking();
                      setFocusIdx((i) => (i + 1) % lines.length);
                      setTick(0);
                    }}
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </div>
              )}

              {/* 底部控件：静音 / 挂断收起 */}
              <div className="mt-auto flex items-center justify-center gap-10 pt-2">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="flex flex-col items-center gap-1.5"
                  aria-pressed={muted}
                >
                  <span
                    className={cn(
                      "flex size-14 items-center justify-center rounded-full",
                      muted ? "bg-white text-zinc-900" : "bg-white/12 text-white"
                    )}
                  >
                    {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                  </span>
                  <span className="text-[10px] text-white/50">{muted ? "已静音" : "扬声器"}</span>
                </button>

                <button type="button" onClick={onClose} className="flex flex-col items-center gap-1.5">
                  <span className="flex size-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30">
                    <PhoneOff className="size-6" />
                  </span>
                  <span className="text-[10px] text-white/50">收起</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
