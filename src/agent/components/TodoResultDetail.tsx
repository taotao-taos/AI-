import React, { useState } from "react";
import {
  Bot,
  Lightbulb,
  Maximize2,
  PhoneForwarded,
  PhoneIncoming,
  RotateCcw,
  UserRound,
} from "lucide-react";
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
import { PERSONA } from "../persona";
import { TaskResult } from "../types";

interface TodoResultDetailProps {
  result: TaskResult;
  onConfirmAppointment: (id: string) => void;
  onTransferHuman: (id: string) => void;
  onRecall: (id: string) => void;
  onHumanCall: (id: string) => void;
  onAskCopilot?: (text: string) => void;
}

/** 工作台待办区内联展开详情（不跳转页面） */
export default function TodoResultDetail({
  result: r,
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onAskCopilot,
}: TodoResultDetailProps) {
  const [processOpen, setProcessOpen] = useState(false);
  const previewLines = r.transcript.slice(0, 2);

  return (
    <div className="mt-0 space-y-2 pt-0">
      {r.keyInfo.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {r.keyInfo.map((k) => (
            <Badge key={k} variant="outline" className="text-[9px] font-normal">
              {k}
            </Badge>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-lg border bg-card/80">
        <div className="flex flex-col gap-1.5 p-2">
          {previewLines.map((t, i) => (
            <div
              key={i}
              className={cn("flex gap-1.5", t.role !== "agent" && "flex-row-reverse")}
            >
              <div
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full",
                  t.role === "agent"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {t.role === "agent" ? (
                  <Bot className="size-3" />
                ) : (
                  <UserRound className="size-3" />
                )}
              </div>
              <p className="line-clamp-2 max-w-[88%] text-[9px] leading-relaxed text-foreground/90">
                {t.text}
              </p>
            </div>
          ))}
          {r.transcript.length > 2 && (
            <p className="text-[9px] text-muted-foreground">
              另有 {r.transcript.length - 2} 轮对话…
            </p>
          )}
        </div>
        <div className="border-t border-border/45 px-2 py-1.5">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="h-7 w-full justify-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground"
            onClick={() => setProcessOpen(true)}
          >
            <Maximize2 className="size-3" />
            查看通话过程
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-1.5 rounded-lg border border-amber-200/50 bg-amber-50/40 p-2 dark:bg-amber-950/15">
        <Lightbulb className="mt-0.5 size-3 shrink-0 text-amber-600" />
        <p className="text-[9px] leading-relaxed text-muted-foreground">{r.suggestion}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {r.tier === "followup" && !r.handled && (
          <Button
            size="xs"
            variant="destructive"
            className="h-7 text-[10px]"
            onClick={() => onTransferHuman(r.id)}
          >
            <PhoneForwarded data-icon="inline-start" />
            标记已处理
          </Button>
        )}
        <Button
          size="xs"
          variant="outline"
          className="h-7 text-[10px]"
          onClick={() => onRecall(r.id)}
        >
          <RotateCcw data-icon="inline-start" />
          二次外呼
        </Button>
        <Button size="xs" className="h-7 text-[10px]" onClick={() => onHumanCall(r.id)}>
          <PhoneIncoming data-icon="inline-start" />
          人工呼入
        </Button>
        {onAskCopilot && (
          <Button
            size="xs"
            variant="secondary"
            className="h-7 text-[10px]"
            onClick={() =>
              onAskCopilot(`帮我跟进${r.residentName}：${r.reason ?? r.taskName}`)
            }
          >
            让小康跟进
          </Button>
        )}
        {r.appointment && !r.appointment.confirmed && (
          <Button size="xs" className="h-7 text-[10px]" onClick={() => onConfirmAppointment(r.id)}>
            确认挂号
          </Button>
        )}
      </div>

      <Dialog open={processOpen} onOpenChange={setProcessOpen}>
        <DialogContent
          className="flex max-h-[min(88vh,640px)] w-full max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
          showCloseButton
        >
          <DialogHeader className="shrink-0 border-b border-border/55 px-4 py-3 text-left">
            <DialogTitle className="text-[15px]">通话过程 · {r.residentName}</DialogTitle>
            <DialogDescription className="text-[11px]">
              {r.taskName}
              {r.time ? ` · ${r.time}` : ""}
              {r.residentMeta ? ` · ${r.residentMeta}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
            {r.reason && (
              <div className="rounded-xl bg-muted/30 px-3 py-2.5 text-[12px] leading-relaxed ring-1 ring-border/45">
                <p className="text-[10px] font-medium text-muted-foreground">事由</p>
                <p className="mt-1 text-foreground">{r.reason}</p>
              </div>
            )}

            {r.keyInfo.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {r.keyInfo.map((k) => (
                  <Badge key={k} variant="secondary" className="text-[10px] font-normal">
                    {k}
                  </Badge>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-[11px] font-medium text-muted-foreground">对话记录</p>
              {r.transcript.map((t, i) => {
                const agent = t.role === "agent";
                return (
                  <div
                    key={i}
                    className={cn("flex gap-2", !agent && "flex-row-reverse")}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
                        agent
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {agent ? <Bot className="size-3.5" /> : <UserRound className="size-3.5" />}
                    </div>
                    <div
                      className={cn(
                        "min-w-0 max-w-[85%] rounded-xl px-3 py-2",
                        agent ? "bg-muted/50" : "bg-foreground/[0.06]"
                      )}
                    >
                      <p className="text-[10px] text-muted-foreground">
                        {agent ? PERSONA.name : r.residentName}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-foreground">
                        {t.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {r.suggestion && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200/50 bg-amber-50/50 px-3 py-2.5 dark:bg-amber-950/20">
                <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                <div>
                  <p className="text-[10px] font-medium text-amber-800 dark:text-amber-400">
                    处理建议
                  </p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                    {r.suggestion}
                  </p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
