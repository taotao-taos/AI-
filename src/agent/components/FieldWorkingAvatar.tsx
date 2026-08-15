import React, { useEffect, useMemo, useRef, useState } from "react";
import { Phone, PhoneCall } from "lucide-react";
import { cn } from "@/src/lib/utils";
import {
  PERSONA_CALL_LIVE,
  PERSONA_IMAGES,
  PERSONA_WORK_LOOP_VIDEO,
} from "../assets";
import { PERSONA } from "../persona";
import { AgentSessionState, LiveCallLine } from "../sessionState";
import LiveCallPhone from "./LiveCallPhone";

type WorkMode = "idle" | "thinking" | "dialing" | "talking" | "done";

const MODE_LABEL: Record<WorkMode, string> = {
  idle: "待命中",
  thinking: "梳理任务",
  dialing: "正在拨号",
  talking: "通话中",
  done: "刚忙完",
};

function resolveMode(session: AgentSessionState, typing?: boolean): WorkMode {
  const { phase, liveCalls, runningTasks } = session;
  if (typing || phase === "thinking" || phase === "planning") return "thinking";
  if (liveCalls.length > 0) return "talking";
  if (phase === "calling" || runningTasks.length > 0) return "dialing";
  if (phase === "done") return "done";
  return "idle";
}

/**
 * 现场侧栏顶部：小康状态卡（完整展示，点击打开手机监听）
 */
export default function FieldWorkingAvatar({
  session,
  typing,
  focusCalls,
  focusCallCount,
  statusLine,
  compact = false,
}: {
  session: AgentSessionState;
  typing?: boolean;
  focusCalls?: LiveCallLine[];
  focusCallCount?: number;
  /** 外层汇总状态，写入卡片底部 */
  statusLine?: string;
  /** 确认方案时压缩高度，保证确认按钮首屏可见 */
  compact?: boolean;
}) {
  const mode = resolveMode(session, typing);
  const [imgSrc, setImgSrc] = useState(PERSONA_CALL_LIVE);
  const [videoOk, setVideoOk] = useState(true);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const displayCalls = focusCalls ?? session.liveCalls;
  const totalLive = focusCallCount ?? session.liveCalls.length;
  const live = displayCalls[0];
  const running = live?.task ?? session.runningTasks[0];
  const done = running?.completed ?? 0;
  const total = running?.total ?? 0;
  const canListen = displayCalls.length > 0 || session.runningTasks.length > 0;
  const parallelShown = displayCalls.length;
  const working = mode === "dialing" || mode === "talking";
  const busy = working || mode === "thinking";
  const showWorkVideo = working && videoOk && !reduceMotion;

  useEffect(() => {
    if (!showWorkVideo) return;
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    const play = () => {
      void el.play().catch(() => {});
    };
    play();
    el.addEventListener("loadeddata", play);
    return () => el.removeEventListener("loadeddata", play);
  }, [showWorkVideo]);

  const activityLines = useMemo(() => {
    if (mode === "thinking") {
      return ["正在理解你的安排…", "对照技能库匹配方案", "准备外呼名单"];
    }
    if (mode === "dialing") {
      const name = live?.resident?.name;
      return [
        name ? `正在拨打 ${name}` : "正在接通线路…",
        running ? `${running.skillName} · ${done}/${total}` : "排队拨号中",
      ];
    }
    if (mode === "talking") {
      const name = live?.resident?.name ?? "居民";
      const lines = [
        `与 ${name} 通话中`,
        live?.task ? live.task.skillName : "随访邀约中",
      ];
      if (parallelShown > 1) lines.push(`并行关注 ${parallelShown} 路`);
      else if (totalLive > parallelShown)
        lines.push(`另有 ${totalLive - parallelShown} 路进行中`);
      return lines;
    }
    if (mode === "done") {
      return ["本轮外呼已收束", "结果已写入任务台账"];
    }
    return ["等待新的外呼任务", "现场就绪"];
  }, [mode, live, running, done, total, parallelShown, totalLive]);

  const avatarFace = (
    <div
      className={cn(
        "relative overflow-hidden rounded-full bg-muted ring-1 ring-border/60",
        compact ? "size-10" : "size-16",
        working && "animate-field-work-glow",
        (mode === "thinking" || mode === "idle") && "animate-persona-breathe"
      )}
    >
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
          aria-label={`${PERSONA.name}工作中`}
          className="size-full select-none object-cover object-center"
          onError={() => setVideoOk(false)}
        />
      ) : (
        <img
          src={imgSrc}
          alt={PERSONA.name}
          className="size-full select-none object-cover object-[center_18%]"
          draggable={false}
          onError={() => setImgSrc(PERSONA_IMAGES.calling)}
        />
      )}
    </div>
  );

  if (compact) {
    return (
      <>
        <div className="flex w-full shrink-0 items-center gap-2.5 rounded-xl bg-card px-3 py-2 ring-1 ring-border/55">
          <div className="relative shrink-0">{avatarFace}</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[13px] font-semibold text-foreground">{PERSONA.name}</p>
              <span className="inline-flex items-center gap-1 rounded-md bg-foreground/[0.08] px-1.5 py-0.5 text-[10px] text-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-live-dot" />
                {MODE_LABEL[mode]}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {statusLine ?? activityLines[0] ?? "现场就绪"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPhoneOpen(true)}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background transition-opacity hover:opacity-90"
            title={canListen ? "打开手机通话，听取现场" : "打开通话监听"}
            aria-label="听取通话"
          >
            <PhoneCall className="size-3.5" />
          </button>
        </div>
        <LiveCallPhone
          open={phoneOpen}
          onClose={() => setPhoneOpen(false)}
          liveCalls={displayCalls}
        />
      </>
    );
  }

  return (
    <>
      <div className="w-full shrink-0 rounded-xl bg-card ring-1 ring-border/55">
        <div className="flex gap-3 px-3 pt-3 pb-2.5">
          <div className="relative shrink-0 self-start">
            {working && (
              <>
                <span
                  className="pointer-events-none absolute inset-0 rounded-full border border-sky-400/50 animate-field-work-ring"
                  aria-hidden
                />
                <span
                  className="pointer-events-none absolute inset-0 rounded-full border border-sky-400/35 animate-field-work-ring-delay"
                  aria-hidden
                />
              </>
            )}

            {avatarFace}

            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full text-white ring-2 ring-card",
                mode === "talking" && "bg-sky-500",
                mode === "dialing" && "bg-emerald-500",
                mode === "thinking" && "bg-amber-500",
                (mode === "idle" || mode === "done") && "bg-muted-foreground"
              )}
              aria-hidden
            >
              {mode === "talking" ? (
                <PhoneCall className="size-2.5" />
              ) : (
                <Phone className={cn("size-2.5", mode === "dialing" && "animate-pulse")} />
              )}
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[14px] font-semibold leading-none text-foreground">
                {PERSONA.name}
              </p>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px]",
                  busy
                    ? "bg-foreground/[0.08] text-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    busy ? "bg-emerald-500 animate-live-dot" : "bg-muted-foreground/40"
                  )}
                />
                {MODE_LABEL[mode]}
              </span>
            </div>

            <ul className="space-y-0.5">
              {activityLines.map((line) => (
                <li
                  key={line}
                  className="text-[12px] leading-snug text-muted-foreground"
                >
                  {line}
                </li>
              ))}
            </ul>

            {total > 0 && (mode === "dialing" || mode === "talking") && (
              <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                进度 {done}/{total}
                {parallelShown > 1
                  ? ` · ${parallelShown} 路`
                  : totalLive > 1
                    ? ` · 共 ${totalLive} 路`
                    : ""}
              </p>
            )}
          </div>
        </div>

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => setPhoneOpen(true)}
            className={cn(
              "flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2",
              "bg-foreground text-[12px] font-medium text-background",
              "transition-opacity hover:opacity-90",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            )}
            title={canListen ? "打开手机通话，听取现场" : "打开通话监听"}
          >
            <PhoneCall className="size-3.5" />
            听取通话
          </button>
        </div>

        <div className="border-t border-border/45 px-3 py-2">
          <p className="text-[11px] leading-snug text-muted-foreground">
            {statusLine ?? "现场就绪"}
          </p>
        </div>
      </div>

      <LiveCallPhone
        open={phoneOpen}
        onClose={() => setPhoneOpen(false)}
        liveCalls={displayCalls}
      />
    </>
  );
}
