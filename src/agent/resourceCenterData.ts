/** 资源中心：外呼线路 / 短信 / 知识库 / 可调用工具（演示配置，贴近社区公卫实务） */

export type CallerLineStatus = "active" | "idle" | "maintenance";
export type SmsTemplateKind =
  | "appointment"
  | "followup"
  | "renew"
  | "education"
  | "missed_call";

export interface CallerLine {
  id: string;
  number: string;
  displayName: string;
  purpose: string;
  concurrent: number;
  status: CallerLineStatus;
  dailyQuota: number;
  usedToday: number;
  primary?: boolean;
}

export interface OutboundPolicy {
  quietHours: string;
  maxRetries: number;
  retryIntervalMin: number;
  smsFallbackOnMiss: boolean;
  announceOrgName: string;
  recordRetentionDays: number;
}

export interface SmsConfig {
  signature: string;
  channel: string;
  dailyQuota: number;
  usedToday: number;
  enabled: boolean;
  nightMute: boolean;
}

export interface SmsTemplate {
  id: string;
  name: string;
  kind: SmsTemplateKind;
  body: string;
  variables: string[];
  enabled: boolean;
  approved: boolean;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: string;
  source: string;
  summary: string;
  tags: string[];
  updatedAt: string;
  usableByAgent: boolean;
}

export type AgentToolStatus = "ready" | "degraded" | "disabled";

export interface AgentTool {
  id: string;
  name: string;
  category: string;
  description: string;
  triggers: string[];
  status: AgentToolStatus;
  requiresConfirm: boolean;
}

export const INITIAL_CALLER_LINES: CallerLine[] = [
  {
    id: "line_main",
    number: "0571-8890 1201",
    displayName: "文新社区公卫随访专线",
    purpose: "慢病随访、体检提醒、家医续约等批量外呼主叫",
    concurrent: 8,
    status: "active",
    dailyQuota: 800,
    usedToday: 126,
    primary: true,
  },
  {
    id: "line_human",
    number: "0571-8890 1208",
    displayName: "责任护士人工介入线",
    purpose: "异常转人工、二次回访、重点人群一对一沟通",
    concurrent: 2,
    status: "active",
    dailyQuota: 120,
    usedToday: 9,
  },
  {
    id: "line_fd",
    number: "0571-8890 1215",
    displayName: "家庭医生团队联络线",
    purpose: "签约动员、续约确认、服务包履约回访",
    concurrent: 4,
    status: "idle",
    dailyQuota: 300,
    usedToday: 0,
  },
  {
    id: "line_backup",
    number: "0571-8890 1299",
    displayName: "备用外呼线路",
    purpose: "主线拥堵或维护时切换；需运营商报备后启用",
    concurrent: 4,
    status: "maintenance",
    dailyQuota: 200,
    usedToday: 0,
  },
];

export const INITIAL_OUTBOUND_POLICY: OutboundPolicy = {
  quietHours: "工作日 08:00–11:30、14:30–17:30（避开午休与晚间）",
  maxRetries: 2,
  retryIntervalMin: 90,
  smsFallbackOnMiss: true,
  announceOrgName: "文新街道社区卫生服务中心",
  recordRetentionDays: 180,
};

export const INITIAL_SMS_CONFIG: SmsConfig = {
  signature: "【文新社区卫生服务中心】",
  channel: "运营商企业短信 · 已实名报备",
  dailyQuota: 3000,
  usedToday: 418,
  enabled: true,
  nightMute: true,
};

export const INITIAL_SMS_TEMPLATES: SmsTemplate[] = [
  {
    id: "sms_appt",
    name: "预约到站提醒",
    kind: "appointment",
    body: "{{signature}}{{name}}您好，您已预约{{date}}{{slot}}到本中心办理{{service}}，请携带身份证按时到站。如需改期请回复改期或致电{{hotline}}。",
    variables: ["name", "date", "slot", "service", "hotline", "signature"],
    enabled: true,
    approved: true,
  },
  {
    id: "sms_followup",
    name: "慢病随访补采提醒",
    kind: "followup",
    body: "{{signature}}{{name}}您好，家庭医生团队提醒您近日测量血压/血糖并记录。如不便接听电话，可回复数值或到站由责任护士协助建档。咨询{{hotline}}。",
    variables: ["name", "hotline", "signature"],
    enabled: true,
    approved: true,
  },
  {
    id: "sms_renew",
    name: "家医续约确认",
    kind: "renew",
    body: "{{signature}}{{name}}您好，您的家庭医生签约服务将于{{expireAt}}到期。责任团队{{team}}可为您续约并按服务包履约。本周内到站确认或回复续约。热线{{hotline}}。",
    variables: ["name", "expireAt", "team", "hotline", "signature"],
    enabled: true,
    approved: true,
  },
  {
    id: "sms_edu",
    name: "健康宣教短讯",
    kind: "education",
    body: "{{signature}}本周健康提示：{{tip}}。如有不适请及时联系家庭医生或拨打{{hotline}}。",
    variables: ["tip", "hotline", "signature"],
    enabled: true,
    approved: true,
  },
  {
    id: "sms_missed",
    name: "未接通补发",
    kind: "missed_call",
    body: "{{signature}}{{name}}您好，社区小康刚才致电未接通。事由：{{reason}}。您可回复方便时间，或致电{{hotline}}与责任护士联系。",
    variables: ["name", "reason", "hotline", "signature"],
    enabled: true,
    approved: true,
  },
];

export const INITIAL_KNOWLEDGE_DOCS: KnowledgeDoc[] = [
  {
    id: "kb_nbphs",
    title: "国家基本公共卫生服务规范（第三版）·随访要点摘录",
    category: "国家规范",
    source: "国家卫生健康委",
    summary:
      "高血压、2型糖尿病等重点人群每年至少面对面随访 4 次；电话外呼可先行采集症状、自测指标、生活方式与用药依从，供分类干预与转诊判定，面访补全体征。",
    tags: ["慢病随访", "频次", "电话采集"],
    updatedAt: "2024-03",
    usableByAgent: true,
  },
  {
    id: "kb_fd_hq",
    title: "家庭医生签约服务高质量发展指导意见 · 联络要求",
    category: "家医政策",
    source: "国卫基层发〔2022〕10号",
    summary:
      "强化家庭医生与签约居民联系，可通过电话、短信或区域签约平台每季度至少联络一次；重点签约居民按服务包频次履约，协议明确内容、方式、期限与双方权责。",
    tags: ["家医签约", "季度联络", "履约"],
    updatedAt: "2022-03",
    usableByAgent: true,
  },
  {
    id: "kb_call_ethics",
    title: "社区智能外呼与短信服务规范（本中心制度）",
    category: "本中心制度",
    source: "文新街道社区卫生服务中心",
    summary:
      "须报备主叫号码与短信签名；开场表明机构与身份；遵守安静时段；未接通可短信补发一次；录音留存不少于 180 天；居民拒绝后进入勿扰名单。",
    tags: ["合规", "勿扰", "录音"],
    updatedAt: "2025-11",
    usableByAgent: true,
  },
  {
    id: "kb_fd_package",
    title: "本中心家庭医生服务包目录（基础包 / 慢病包）",
    category: "服务目录",
    source: "公卫科 · 家医办",
    summary:
      "基础包含健康咨询、预约转诊、年度体检提醒；慢病包叠加血压血糖随访、用药指导与并发症筛查提醒。外呼与短信话术须与服务包一致，避免过度承诺。",
    tags: ["服务包", "话术边界"],
    updatedAt: "2026-01",
    usableByAgent: true,
  },
  {
    id: "kb_sms_compliance",
    title: "医疗卫生机构短信息发送合规要点",
    category: "短信合规",
    source: "工信部 / 地方通管局实务摘要",
    summary:
      "企业短信须实名签名、模板报备；政务/医疗卫生类内容不得含营销诱导；夜间静默；提供退订或回复停止的路径；变量字段不得拼接敏感证件号全文。",
    tags: ["签名", "模板报备", "静默"],
    updatedAt: "2025-06",
    usableByAgent: true,
  },
  {
    id: "kb_transfer",
    title: "异常转人工与上级转诊话术边界",
    category: "操作指引",
    source: "慢病与家医随访组",
    summary:
      "出现胸痛、意识改变、血压危象等高危主诉时立即终止脚本、转责任护士并建议急诊；一般控制不佳则预约到站面访，不在电话中调整处方。",
    tags: ["转人工", "红旗症状"],
    updatedAt: "2026-02",
    usableByAgent: true,
  },
];

export const INITIAL_AGENT_TOOLS: AgentTool[] = [
  {
    id: "tool_sms",
    name: "发送短信",
    category: "触达",
    description: "按已报备模板向居民发送预约提醒、未接通补发、家医续约等短信。",
    triggers: ["发短信", "短信提醒", "未接通补发"],
    status: "ready",
    requiresConfirm: false,
  },
  {
    id: "tool_appt",
    name: "预约到站 / 挂号",
    category: "履约",
    description: "查询社区号源与体检档期，写入预约并可选同步短信确认。",
    triggers: ["预约", "挂号", "约体检"],
    status: "ready",
    requiresConfirm: true,
  },
  {
    id: "tool_his",
    name: "公卫 / HIS 回写",
    category: "数据",
    description: "将外呼采集的随访结果、签约意愿回写区域公卫与家医信息系统。",
    triggers: ["回写", "同步档案", "归档"],
    status: "ready",
    requiresConfirm: false,
  },
  {
    id: "tool_human",
    name: "转人工外呼",
    category: "协作",
    description: "将异常或犹豫居民转交责任护士人工介入线路。",
    triggers: ["转人工", "护士跟进", "人工介入"],
    status: "ready",
    requiresConfirm: true,
  },
  {
    id: "tool_dnd",
    name: "勿扰名单",
    category: "合规",
    description: "查询或登记拒访、错号、投诉号码，后续外呼与短信自动跳过。",
    triggers: ["勿扰", "拒访", "拉黑"],
    status: "ready",
    requiresConfirm: true,
  },
  {
    id: "tool_fd_protocol",
    name: "生成家医续约协议草稿",
    category: "家医",
    description: "按团队与服务包生成续约协议草稿，供到站签字或电子签确认。",
    triggers: ["续约协议", "服务包", "签约草稿"],
    status: "ready",
    requiresConfirm: true,
  },
  {
    id: "tool_quota",
    name: "线路额度查询",
    category: "运维",
    description: "查询主叫并发、日额度与短信余量，避免超额外呼。",
    triggers: ["额度", "并发", "剩余名额"],
    status: "ready",
    requiresConfirm: false,
  },
  {
    id: "tool_knowledge",
    name: "检索知识库",
    category: "知识",
    description: "按随访场景检索国家规范、本中心制度与服务包目录，辅助话术边界。",
    triggers: ["查规范", "知识库", "服务包说明"],
    status: "ready",
    requiresConfirm: false,
  },
];

export function callerStatusLabel(s: CallerLineStatus): string {
  switch (s) {
    case "active":
      return "使用中";
    case "idle":
      return "空闲";
    case "maintenance":
      return "维护中";
  }
}

export function toolStatusLabel(s: AgentToolStatus): string {
  switch (s) {
    case "ready":
      return "可用";
    case "degraded":
      return "降级";
    case "disabled":
      return "停用";
  }
}

/** 医生音色克隆（演示：本地录制/上传后标记为外呼可用声线） */
export type VoiceCloneStatus = "ready" | "training" | "failed";

export interface VoiceClone {
  id: string;
  name: string;
  doctorName: string;
  sampleSec: number;
  status: VoiceCloneStatus;
  createdAt: string;
  /** 是否作为小康外呼默认声线 */
  isDefault: boolean;
  note?: string;
}

export const INITIAL_VOICE_CLONES: VoiceClone[] = [
  {
    id: "vc_xiaokang",
    name: "小康标准女声",
    doctorName: "系统预置",
    sampleSec: 0,
    status: "ready",
    createdAt: "2026-08-01",
    isDefault: true,
    note: "适老化慢速 · 公卫外呼默认",
  },
];

export function voiceCloneStatusLabel(s: VoiceCloneStatus): string {
  switch (s) {
    case "ready":
      return "可用";
    case "training":
      return "克隆中";
    case "failed":
      return "失败";
  }
}
