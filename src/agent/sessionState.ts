import { AGENT_RESIDENTS } from "./data";
import { PersonaMood } from "./persona";
import { AgentResident, AgentTask, ChatMessage, TaskResult } from "./types";

export type AgentSessionPhase =
  | "idle"
  | "thinking"
  | "planning"
  | "calling"
  | "done"
  | "alert";

/** 一路进行中的外呼线（支持多任务并行） */
export interface LiveCallLine {
  task: AgentTask;
  resident: AgentResident | null;
}

export interface AgentSessionState {
  phase: AgentSessionPhase;
  mood: PersonaMood;
  pendingPlan?: Extract<ChatMessage, { kind: "plan" }> & { status: "pending" };
  lastConfirmedPlan?: Extract<ChatMessage, { kind: "plan" }> & { status: "confirmed" };
  /** 全部进行中的外呼任务（人工 + 自动） */
  runningTasks: AgentTask[];
  /** 兼容旧逻辑：最近一条人工外呼任务 */
  activeTask?: AgentTask;
  /** 后台自动任务中的第一条（兼容） */
  autoRunningTask?: AgentTask;
  /** 各路当前居民（并行） */
  liveCalls: LiveCallLine[];
  /** 聚焦线路上的居民（最近人工任务） */
  currentResident: AgentResident | null;
  followups: TaskResult[];
  pendingAppointments: TaskResult[];
  todayCalls: number;
  totalCompleted: number;
}

function residentForTask(task: AgentTask, offset = 0): AgentResident | null {
  if (task.completed >= task.total || AGENT_RESIDENTS.length === 0) return null;
  let hash = 0;
  for (let i = 0; i < task.id.length; i++) hash = (hash + task.id.charCodeAt(i) * (i + 1)) % 997;
  const idx = (task.completed + hash + offset) % AGENT_RESIDENTS.length;
  return AGENT_RESIDENTS[idx] ?? null;
}

/** 会话状态 —— 支持多路外呼任务同时进行 */
export function deriveAgentSessionState(
  tasks: AgentTask[],
  messages: ChatMessage[],
  results: TaskResult[],
  typing = false
): AgentSessionState {
  const pendingPlan = [...messages].reverse().find(
    (m): m is Extract<ChatMessage, { kind: "plan" }> & { status: "pending" } =>
      m.role === "agent" && m.kind === "plan" && m.status === "pending"
  );

  const lastConfirmedPlan = [...messages].reverse().find(
    (m): m is Extract<ChatMessage, { kind: "plan" }> & { status: "confirmed" } =>
      m.role === "agent" && m.kind === "plan" && m.status === "confirmed"
  );

  const runningTasks = tasks.filter((t) => t.status === "running");
  const manualRunning = runningTasks.filter((t) => t.type === "manual");
  const autoRunning = runningTasks.filter((t) => t.type === "auto");
  const activeTask = manualRunning[0] ?? runningTasks[0];
  const autoRunningTask = autoRunning[0];

  const liveCalls: LiveCallLine[] = runningTasks.map((task, i) => ({
    task,
    resident: residentForTask(task, i),
  }));

  const followups = results.filter((r) => r.tier === "followup" && !r.handled);
  const pendingAppointments = results.filter(
    (r) => r.tier === "appointment" && r.appointment && !r.appointment.confirmed
  );
  const todayCalls = tasks
    .filter((t) =>
      t.type === "manual" ||
      t.createdAt.includes(
        `${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`
      )
    )
    .reduce((sum, t) => sum + t.completed, 0);
  const totalCompleted = tasks.reduce((sum, t) => sum + t.completed, 0);

  const currentResident = liveCalls.find((c) => c.task.id === activeTask?.id)?.resident ?? null;

  let phase: AgentSessionPhase = "idle";
  let mood: PersonaMood = "idle";

  if (typing) {
    phase = "thinking";
    mood = "thinking";
  } else if (pendingPlan) {
    // 待确认可与并行外呼共存；优先提醒确认
    phase = "planning";
    mood = "planning";
  } else if (runningTasks.length > 0) {
    phase = "calling";
    mood = "calling";
  } else if (followups.length > 0) {
    phase = "alert";
    mood = "alert";
  } else if (lastConfirmedPlan && !runningTasks.length) {
    // 仅在本轮确认过方案且外呼已收束时展示「刚忙完」，避免种子已完成任务一进场就亮工作态
    phase = "done";
    mood = "done";
  }

  return {
    phase,
    mood,
    pendingPlan,
    lastConfirmedPlan,
    runningTasks,
    activeTask,
    autoRunningTask,
    liveCalls,
    currentResident,
    followups,
    pendingAppointments,
    todayCalls,
    totalCompleted,
  };
}
