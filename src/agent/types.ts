import type { FollowupFormSheet } from "./nationalFollowupForm";

// Agent 对话式工作台域模型

export interface AgentResident {
  id: string;
  name: string;
  phone: string;
  gender: "male" | "female";
  age: number;
  district: string; // 所在片区
  diseases: string[]; // 疾病类型标签
  followCycle: string; // 随访周期
  tags: string[]; // 健康画像标签
  preference: string; // 沟通偏好
  history: { date: string; skill: string; summary: string }[];
  /** 家庭医生签约（对齐国家「有效签约 / 续签 / 履约」口径） */
  familyDoctor?: {
    status: "signed" | "pending_renew" | "unsigned";
    teamName: string;
    /** 服务包：基础包 / 个性化慢病包 等 */
    packageName: string;
    signedAt?: string;
    expireAt?: string;
    lastServiceAt?: string;
  };
  /** 国家公卫随访服务记录表（站内面访录入；电话仅邀约） */
  followupForms?: FollowupFormSheet[];
  /** 最近一次外呼答应的到站时段 */
  lastAgreedSlot?: string;
  /** 面访到场状态 */
  arrivalStatus?: ArrivalStatus;
  /** 确认到场时间 */
  arrivedAt?: string;
}

/** 通话结果（邀约漏斗） */
export type CallOutcome =
  | "no_answer"
  | "rejected_call"
  | "refused"
  | "agreed"
  | "other";

/** 实际到场状态 */
export type ArrivalStatus = "awaiting" | "arrived" | "overdue" | "not_applicable";

/** 明确拒绝时的原因归类 */
export type RefuseReason = "busy" | "self_test_home" | "unwilling" | "other";

export interface Skill {
  id: string;
  name: string;
  category: string; // 慢病管理 / 妇幼保健 / 公卫通知 ...
  goal: string; // 标准化随访目标
  collects: string[]; // 核心信息采集维度
  loaded: boolean; // 是否已加载到 Agent
  keywords: string[]; // 自然语言匹配关键词
  emoji: string;
  icon?: string;
}

/** 话术变量字段定义（各技能模板不同，确认前可增删） */
export interface SkillVariableDef {
  key: string;
  label: string;
  placeholder?: string;
  defaultValue: string;
  maxLength?: number;
}

export interface AgentTask {
  id: string;
  name: string;
  type: "auto" | "manual";
  skillId: string;
  skillName: string;
  schedule?: string; // 自动任务的周期描述
  status: "running" | "done" | "scheduled" | "exception";
  total: number;
  completed: number;
  createdAt: string;
  source?: string; // 创建任务的自然语言指令原文
  /** 本批建议人数（默认 20–30） */
  batchSize?: number;
  /** 外呼轮次，从 1 起 */
  round?: number;
}

export type ResultTier = "followup" | "appointment" | "done";

/** 需跟进子类：明确拒绝 / 未接拒接 / 症状异常（兼容旧数据） */
export type FollowupKind = "symptom" | "data_gap" | "refused" | "unreachable";

export interface TaskResult {
  id: string;
  taskName: string;
  residentName: string;
  residentMeta: string; // 性别·年龄·疾病
  tier: ResultTier;
  /** 需跟进时的细分原因 */
  followupKind?: FollowupKind;
  reason?: string; // 需跟进原因 / 预约摘要
  keyInfo: string[]; // 系统提炼关键信息
  suggestion: string; // 后续处理建议
  transcript: { role: "agent" | "resident"; text: string }[];
  time: string;
  appointment?: { date: string; dept: string; confirmed: boolean };
  handled?: boolean; // 已转人工 / 已处理
  /** 对齐国家公卫随访表的结构化采集字段（面访用；电话邀约一般不写测量值） */
  extractedFields?: Record<string, string>;
  /** 通话结果：未接 / 拒接 / 拒绝来 / 答应来 … */
  callOutcome?: CallOutcome;
  /** 到场状态：与「答应来」分离 */
  arrivalStatus?: ArrivalStatus;
  /** 拒绝来时的原因分类 */
  refuseReason?: RefuseReason;
  /** 答应的随访时段 */
  agreedSlot?: string;
}

export interface AgentPlan {
  audienceLabel: string;
  residents: AgentResident[];
  skill: Skill;
  timeLabel: string;
  scriptPreview: string;
  personalization: string;
  /** 技能话术变量，确认前可编辑 */
  variables: Record<string, string>;
  /** 本轮实际展示/编辑的字段定义（可随对话增删） */
  variableDefs: SkillVariableDef[];
}

export type ChatAttachment = {
  name: string;
  mime: string;
  /** 本地预览（data URL），仅会话内使用 */
  previewUrl: string;
  kind: "chart" | "image";
};

export type ChatMessage =
  | { id: string; role: "user"; text: string; attachment?: ChatAttachment }
  | { id: string; role: "agent"; kind: "text"; text: string }
  | {
      id: string;
      role: "agent";
      kind: "plan";
      plan: AgentPlan;
      command: string;
      status: "pending" | "confirmed" | "cancelled";
      taskId?: string;
    }
  | {
      id: string;
      role: "agent";
      kind: "summary";
      taskName: string;
      total: number;
      done: number;
      appointment: number;
      followup: number;
    };

/** 与小康的一轮对话任务（会话） */
export interface ChatThread {
  id: string;
  title: string;
  /** open = 当前任务；closed = 历史任务 */
  status: "open" | "closed";
  updatedAt: string;
  messages: ChatMessage[];
  /** 首条用户指令摘要，便于列表展示 */
  preview?: string;
}
