import React, { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { PERSONA_CALL_LIVE, PERSONA_IMAGES, PERSONA_WORK_LOOP_VIDEO } from "../assets";
import { getCallSnippet, getResidentReply, PERSONA } from "../persona";
import { LiveCallLine } from "../sessionState";
import {
  canSpeak,
  estimateSpeechMs,
  isSpeechSuspended,
  onSpeechSuspendChange,
  speakLine,
  stopSpeaking,
} from "../speech";

interface CallWaveHeroProps {
  active?: boolean;
  liveCalls?: LiveCallLine[];
  onOpenField?: () => void;
  className?: string;
}

type SpeakRole = "agent" | "resident";

const MUTE_KEY = "aikxj_call_muted";

function stripQuotes(s: string) {
  return s.replace(/^[「"]|[」"]$/g, "");
}

/**
 * 工作台主视觉陪伴位：竖幅抠图头像 + 扬声器。
 * 通话状态与话术在右侧「现场 → 手机」查看。
 */
export default function CallWaveHero({
  active = false,
  liveCalls = [],
  onOpenField,
  className,
}: CallWaveHeroProps) {
  const [tick, setTick] = useState(0);
  const [focusIdx, setFocusIdx] = useState(0);
  const [imgSrc, setImgSrc] = useState(PERSONA_CALL_LIVE);
  const [videoOk, setVideoOk] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [muted, setMuted] = useState(() => {
    try {
      const v = localStorage.getItem(MUTE_KEY);
      return v === null ? true : v === "1";
    } catch {
      return true;
    }
  });
  const [speaking, setSpeaking] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const showWorkVideo = active && videoOk && !reduceMotion;

  useEffect(() => {
    if (!showWorkVideo) return;
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    const play = () => {
      void el.play().catch(() => {
        /* autoplay may need a later retry */
      });
    };
    play();
    el.addEventListener("loadeddata", play);
    return () => el.removeEventListener("loadeddata", play);
  }, [showWorkVideo]);

  const lines = useMemo(() => {
    const seen = new Set<string>();
    return liveCalls.filter((c) => {
      if (!c.resident) return false;
      if (seen.has(c.resident.id)) return false;
      seen.add(c.resident.id);
      return true;
    });
  }, [liveCalls]);

  const hasLive = active && lines.length > 0;
  const multi = lines.length > 1;
  const safeIdx = lines.length > 0 ? focusIdx % lines.length : 0;
  const focus = lines[safeIdx];

  const dialogue = useMemo(() => {
    if (!focus?.resident) return null;
    const phase = focus.task.completed + tick + safeIdx;
    const agentSpeaking = phase % 2 === 0;
    const text = stripQuotes(
      agentSpeaking
        ? getCallSnippet(focus.resident, focus.task.skillName, phase)
        : getResidentReply(focus.resident, phase)
    );
    return {
      role: (agentSpeaking ? "agent" : "resident") as SpeakRole,
      text,
      key: `${focus.resident.id}-${phase}-${agentSpeaking ? "a" : "r"}`,
    };
  }, [focus, tick, safeIdx]);

  useEffect(() => {
    if (focusIdx >= lines.length && lines.length > 0) setFocusIdx(0);
  }, [lines.length, focusIdx]);

  useEffect(() => {
    if (!hasLive || !muted) return;
    const id = setInterval(() => setTick((n) => n + 1), 3200);
    return () => clearInterval(id);
  }, [hasLive, muted]);

  useEffect(() => {
    if (!multi || speaking) return;
    const id = setInterval(() => {
      setFocusIdx((i) => (i + 1) % lines.length);
    }, 9000);
    return () => clearInterval(id);
  }, [multi, lines.length, speaking]);

  useEffect(() => {
    if (!hasLive || !dialogue || muted || isSpeechSuspended()) {
      stopSpeaking();
      if (muted || isSpeechSuspended()) setSpeaking(false);
      return;
    }

    let cancelled = false;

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
  }, [hasLive, muted, dialogue?.key]);

  useEffect(() => {
    return onSpeechSuspendChange(() => {
      if (isSpeechSuspended()) {
        stopSpeaking();
        setSpeaking(false);
      }
    });
  }, []);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (next) {
      stopSpeaking();
      setSpeaking(false);
    }
  };

  return (
    <div className={cn("relative shrink-0 self-center", !speaking && "animate-soft-breathe", className)}>
      <button
        type="button"
        onClick={onOpenField}
        className={cn(
          "group relative block overflow-hidden rounded-[14px] bg-sky-50/80 outline-none",
          "shadow-[0_8px_18px_-12px_rgba(15,23,42,0.28)] ring-1 ring-border/60",
          "focus-visible:ring-2 focus-visible:ring-ring/40",
          "h-[72px] w-[56px] sm:h-[80px] sm:w-[62px]",
          !onOpenField && "cursor-default"
        )}
        title={onOpenField ? "查看现场进度" : undefined}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-100/80 via-transparent to-slate-100/40"
        />
        {showWorkVideo ? (
          <video
            ref={videoRef}
            key={PERSONA_WORK_LOOP_VIDEO}
            src={PERSONA_WORK_LOOP_VIDEO}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={`${PERSONA.name}外呼中`}
            className={cn(
              "relative size-full select-none object-cover object-[center_12%] transition-transform duration-500",
              speaking && "scale-[1.03]",
              "group-hover:scale-[1.02]"
            )}
            onError={() => setVideoOk(false)}
          />
        ) : (
          <img
            src={imgSrc}
            alt={PERSONA.name}
            className={cn(
              "relative size-full select-none object-cover object-[center_12%] transition-transform duration-500",
              speaking && "scale-[1.03]",
              "group-hover:scale-[1.02]"
            )}
            draggable={false}
            onError={() => setImgSrc(PERSONA_IMAGES.calling)}
          />
        )}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-background/55 to-transparent"
        />
        {hasLive && (
          <span
            aria-hidden
            className={cn(
              "absolute left-1 top-1 size-1.5 rounded-full ring-2 ring-white",
              speaking ? "bg-sky-500 animate-live-dot" : "bg-emerald-500 animate-live-dot"
            )}
          />
        )}
      </button>

      <button
        type="button"
        onClick={toggleMute}
        className={cn(
          "absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full shadow-md ring-2 ring-background transition-colors",
          muted
            ? "bg-card text-muted-foreground hover:text-foreground"
            : "bg-foreground text-background hover:opacity-90"
        )}
        title={muted ? "取消静音，听取通话" : "静音"}
        aria-label={muted ? "取消静音" : "静音"}
        aria-pressed={muted}
      >
        {muted ? <VolumeX className="size-3" /> : <Volume2 className="size-3" />}
      </button>
    </div>
  );
}
