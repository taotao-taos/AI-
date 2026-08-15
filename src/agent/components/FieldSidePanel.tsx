import React from "react";
import { cn } from "@/src/lib/utils";
import { AgentSessionState } from "../sessionState";
import { AgentResident, AgentTask, ChatMessage, TaskResult } from "../types";
import PlanConfirmCard, { type PlanConfirmPayload } from "./PlanConfirmCard";
import WorkbenchPanels from "./WorkbenchPanels";

interface FieldSidePanelProps {
  collapsed: boolean;
  tasks: AgentTask[];
  results: TaskResult[];
  messages: ChatMessage[];
  session: AgentSessionState;
  typing?: boolean;
  residents?: AgentResident[];
  onConfirmAppointment: (resultId: string) => void;
  onTransferHuman: (resultId: string) => void;
  onRecall: (resultId: string) => void;
  onHumanCall: (resultId: string) => void;
  onReuseCommand: (text: string) => void;
  onAskCopilot?: (text: string) => void;
  onOpenFullPage?: (page: "results" | "skills" | "dashboard", taskName?: string) => void;
  onOpenTaskResults?: (taskName: string) => void;
  onConfirmPlan?: (messageId: string, payload: PlanConfirmPayload) => void;
  onCancelPlan?: (messageId: string) => void;
}

/** 工作台右侧现场侧栏：发起任务后展开；收起后完全隐藏 */
export default function FieldSidePanel({
  collapsed,
  tasks,
  results,
  messages,
  session,
  typing,
  residents,
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onReuseCommand,
  onAskCopilot,
  onOpenFullPage,
  onOpenTaskResults,
  onConfirmPlan,
  onCancelPlan,
}: FieldSidePanelProps) {
  if (collapsed) return null;

  const planning = session.phase === "planning" && !!session.pendingPlan;

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-l border-border/60 bg-background animate-panel-in",
        planning ? "w-[min(400px,42vw)]" : "w-[min(360px,36vw)]"
      )}
    >
      <header className="flex h-11 shrink-0 items-center border-b border-border/50 px-4">
        <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
          {planning ? "现场 · 确认方案" : "现场"}
        </h2>
      </header>
      <div
        className={cn(
          "min-h-0 flex-1 px-3 py-3",
          planning ? "flex flex-col overflow-hidden" : "overflow-y-auto overscroll-contain"
        )}
      >
        <WorkbenchPanels
          tasks={tasks}
          results={results}
          messages={messages}
          session={session}
          typing={typing}
          residents={residents}
          onConfirmAppointment={onConfirmAppointment}
          onTransferHuman={onTransferHuman}
          onRecall={onRecall}
          onHumanCall={onHumanCall}
          onReuseCommand={onReuseCommand}
          onAskCopilot={onAskCopilot}
          onOpenFullPage={onOpenFullPage}
          onOpenTaskResults={onOpenTaskResults}
          onConfirmPlan={onConfirmPlan}
          onCancelPlan={onCancelPlan}
        />
      </div>
    </aside>
  );
}
