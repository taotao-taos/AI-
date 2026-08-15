import React from "react";
import { AgentTask, ChatMessage, TaskResult } from "../types";
import { AgentSessionState } from "../sessionState";
import WorkbenchPanels from "./WorkbenchPanels";

interface WorkbenchProps {
  tasks: AgentTask[];
  results: TaskResult[];
  messages: ChatMessage[];
  session: AgentSessionState;
  typing?: boolean;
  onConfirmAppointment: (resultId: string) => void;
  onTransferHuman: (resultId: string) => void;
  onRecall: (resultId: string) => void;
  onHumanCall: (resultId: string) => void;
  onReuseCommand: (text: string) => void;
  onAskCopilot?: (text: string) => void;
  onOpenFullPage?: (page: "results" | "skills" | "dashboard", taskName?: string) => void;
  onOpenTaskResults?: (taskName: string) => void;
}

/** 右侧工作台：执行状态 / 通话过程 / 随访任务 */
export default function Workbench({
  tasks,
  results,
  messages,
  session,
  typing,
  onConfirmAppointment,
  onTransferHuman,
  onRecall,
  onHumanCall,
  onReuseCommand,
  onAskCopilot,
  onOpenFullPage,
  onOpenTaskResults,
}: WorkbenchProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <WorkbenchPanels
        tasks={tasks}
        results={results}
        messages={messages}
        session={session}
        typing={typing}
        onConfirmAppointment={onConfirmAppointment}
        onTransferHuman={onTransferHuman}
        onRecall={onRecall}
        onHumanCall={onHumanCall}
        onReuseCommand={onReuseCommand}
        onAskCopilot={onAskCopilot}
        onOpenFullPage={onOpenFullPage}
        onOpenTaskResults={onOpenTaskResults}
      />
    </div>
  );
}
