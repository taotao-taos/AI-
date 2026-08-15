import { AgentTask, TaskResult } from "./types";

/** 字段来源：国家公卫台账必填 / 医生临床决策关注 / 电话可采集 */
export type FieldAudience = "national" | "doctor" | "both";
export type FieldChannel = "phone" | "visit" | "either";

export interface FollowupFieldDef {
  key: string;
  label: string;
  /** 国家公卫规范用途说明 */
  nationalNote?: string;
  /** 医生关注点 */
  doctorNote?: string;
  audience: FieldAudience;
  channel: FieldChannel;
  /** 示例取值，便于演示 */
  unit?: string;
}

export interface FollowupTaskSchema {
  id: string;
  /** 匹配 skillId 或任务名关键词 */
  match: (taskName: string, skillId?: string) => boolean;
  title: string;
  /** 规范依据简述 */
  basis: string;
  summary: string;
  fields: FollowupFieldDef[];
}

/** 国家基本公卫 · 高血压/糖尿病随访核心字段（电话可采 + 需面访标注） */
const CHRONIC_FIELDS: FollowupFieldDef[] = [
  {
    key: "symptoms",
    label: "目前症状",
    nationalNote: "随访表必填：头晕、头痛、恶心、胸闷、心悸、多饮多尿等",
    doctorNote: "识别危急症状，决定是否紧急转诊",
    audience: "both",
    channel: "phone",
  },
  {
    key: "blood_pressure",
    label: "血压（自测）",
    nationalNote: "高血压随访核心体征；控制目标一般 <140/90，≥65 岁可 <150/90",
    doctorNote: "判断控制是否满意，决定随访间隔或调药",
    audience: "both",
    channel: "phone",
    unit: "mmHg",
  },
  {
    key: "fasting_glucose",
    label: "空腹血糖（自测）",
    nationalNote: "糖尿病随访核心指标；控制目标一般空腹 <7.0 mmol/L",
    doctorNote: "连续不达标需评估调药或面诊",
    audience: "both",
    channel: "phone",
    unit: "mmol/L",
  },
  {
    key: "weight",
    label: "体重 / BMI",
    nationalNote: "规范要求测量体重并计算 BMI；电话可采集自报体重",
    doctorNote: "超重肥胖与控压控糖相关",
    audience: "both",
    channel: "either",
    unit: "kg",
  },
  {
    key: "heart_rate",
    label: "心率",
    nationalNote: "高血压随访查体项",
    doctorNote: "评估药物反应与心血管风险",
    audience: "both",
    channel: "either",
    unit: "次/分",
  },
  {
    key: "smoking",
    label: "日吸烟量",
    nationalNote: "生活方式询问必填",
    doctorNote: "心血管危险因素干预",
    audience: "both",
    channel: "phone",
  },
  {
    key: "drinking",
    label: "日饮酒量",
    nationalNote: "生活方式询问必填",
    doctorNote: "与血压、血糖控制相关",
    audience: "both",
    channel: "phone",
  },
  {
    key: "exercise",
    label: "运动情况",
    nationalNote: "次/周 × 分钟/次",
    doctorNote: "生活方式处方依据",
    audience: "both",
    channel: "phone",
  },
  {
    key: "salt",
    label: "摄盐情况",
    nationalNote: "轻 / 中 / 重；斜线后写下次目标",
    doctorNote: "高血压控盐宣教重点",
    audience: "both",
    channel: "phone",
  },
  {
    key: "staple_food",
    label: "主食（克/天）",
    nationalNote: "糖尿病随访生活方式 · 主食量",
    doctorNote: "饮食处方与控糖评估",
    audience: "both",
    channel: "phone",
    unit: "g/天",
  },
  {
    key: "psych_adjust",
    label: "心理调整",
    nationalNote: "良好 / 一般 / 差",
    doctorNote: "情绪与遵医评估",
    audience: "both",
    channel: "phone",
  },
  {
    key: "compliance_behavior",
    label: "遵医行为",
    nationalNote: "良好 / 一般 / 差",
    doctorNote: "生活方式依从性",
    audience: "both",
    channel: "phone",
  },
  {
    key: "adherence",
    label: "服药依从性",
    nationalNote: "规律 / 间断 / 不服药",
    doctorNote: "依从性差是控制不佳首要排查项",
    audience: "both",
    channel: "phone",
  },
  {
    key: "side_effects",
    label: "药物不良反应",
    nationalNote: "有则描述药名与表现",
    doctorNote: "决定是否换药或转诊",
    audience: "both",
    channel: "phone",
  },
  {
    key: "hypoglycemia",
    label: "低血糖反应",
    nationalNote: "无 / 偶尔 / 频繁（糖尿病随访）",
    doctorNote: "调药与安全教育",
    audience: "both",
    channel: "phone",
  },
  {
    key: "medications",
    label: "当前用药",
    nationalNote: "药名、用法、用量须写清",
    doctorNote: "核对处方与实际服用是否一致",
    audience: "both",
    channel: "phone",
  },
  {
    key: "insulin",
    label: "胰岛素",
    nationalNote: "种类与用法用量（糖尿病）",
    doctorNote: "核对注射方案",
    audience: "both",
    channel: "phone",
  },
  {
    key: "followup_class",
    label: "此次随访分类",
    nationalNote: "控制满意 / 不满意 / 不良反应 / 并发症",
    doctorNote: "决定下次随访时间（满意约3月，不达标2周内）",
    audience: "both",
    channel: "phone",
  },
  {
    key: "complications",
    label: "并发症 / 不适加重",
    nationalNote: "新发或原有并发症加重须记录",
    doctorNote: "评估转诊与上门必要性",
    audience: "doctor",
    channel: "phone",
  },
  {
    key: "referral",
    label: "转诊 / 上门建议",
    nationalNote: "需转诊时写明机构科室与原因",
    doctorNote: "闭环责任到人",
    audience: "doctor",
    channel: "phone",
  },
  {
    key: "next_followup",
    label: "下次随访日期",
    nationalNote: "规范要求告知患者并记录",
    doctorNote: "排程与漏访防控",
    audience: "national",
    channel: "phone",
  },
  {
    key: "dorsalis_pedis",
    label: "足背动脉搏动",
    nationalNote: "糖尿病随访查体项 · 需面访触诊",
    doctorNote: "周围血管病变筛查",
    audience: "national",
    channel: "visit",
  },
];

const EXAM_FIELDS: FollowupFieldDef[] = [
  {
    key: "intent",
    label: "参检意愿",
    nationalNote: "体检通知触达与意愿确认",
    doctorNote: "评估覆盖率与未参检原因",
    audience: "both",
    channel: "phone",
  },
  {
    key: "appt_time",
    label: "预约时间",
    nationalNote: "便于排班与短信提醒",
    doctorNote: "同步挂号/体检系统",
    audience: "both",
    channel: "phone",
  },
  {
    key: "fasting_aware",
    label: "空腹要求知晓",
    nationalNote: "体检质量保障",
    doctorNote: "减少无效到检",
    audience: "both",
    channel: "phone",
  },
  {
    key: "id_card",
    label: "证件携带提醒",
    nationalNote: "身份证/医保卡",
    doctorNote: "现场核验",
    audience: "national",
    channel: "phone",
  },
  {
    key: "med_guidance",
    label: "慢病用药交代",
    nationalNote: "降压药少量水送服、降糖药抽血后再用等",
    doctorNote: "避免体检日用药差错",
    audience: "doctor",
    channel: "phone",
  },
];

const VACCINE_FIELDS: FollowupFieldDef[] = [
  {
    key: "intent",
    label: "接种意愿",
    nationalNote: "计免/流感等接种触达",
    doctorNote: "评估接种覆盖",
    audience: "both",
    channel: "phone",
  },
  {
    key: "contraindication",
    label: "禁忌排查",
    nationalNote: "近期发热感冒、过敏史等",
    doctorNote: "保障接种安全",
    audience: "both",
    channel: "phone",
  },
  {
    key: "appt_time",
    label: "预约开诊时间",
    nationalNote: "对接接种门诊排班",
    doctorNote: "减少现场排队冲突",
    audience: "both",
    channel: "phone",
  },
  {
    key: "observation",
    label: "留观告知",
    nationalNote: "接种后留观 30 分钟",
    doctorNote: "不良反应处置预案",
    audience: "national",
    channel: "phone",
  },
];

const ABNORMAL_FIELDS: FollowupFieldDef[] = [
  {
    key: "awareness",
    label: "异常知晓确认",
    nationalNote: "结果告知闭环",
    doctorNote: "避免居民误解或恐慌",
    audience: "both",
    channel: "phone",
  },
  {
    key: "indicator",
    label: "异常指标明细",
    nationalNote: "记录告知内容",
    doctorNote: "复诊评估依据",
    audience: "both",
    channel: "phone",
  },
  {
    key: "revisit_intent",
    label: "复诊意愿",
    nationalNote: "劝导到位率",
    doctorNote: "是否需要加强随访",
    audience: "both",
    channel: "phone",
  },
  {
    key: "appt_time",
    label: "复诊预约",
    nationalNote: "协助预约记录",
    doctorNote: "对接门诊号源",
    audience: "doctor",
    channel: "phone",
  },
];

const MATERNAL_FIELDS: FollowupFieldDef[] = [
  {
    key: "recovery",
    label: "产妇恢复情况",
    nationalNote: "产后访视规范",
    doctorNote: "识别产褥感染等风险",
    audience: "both",
    channel: "phone",
  },
  {
    key: "newborn",
    label: "新生儿状况",
    nationalNote: "喂养、黄疸、脐带等",
    doctorNote: "决定是否上门/转诊",
    audience: "both",
    channel: "phone",
  },
  {
    key: "mood",
    label: "情绪状态",
    nationalNote: "产后抑郁筛查线索",
    doctorNote: "心理干预与转介",
    audience: "doctor",
    channel: "phone",
  },
  {
    key: "breastfeeding",
    label: "母乳喂养",
    nationalNote: "喂养指导记录",
    doctorNote: "喂养问题辅导",
    audience: "both",
    channel: "phone",
  },
];

const FAMILY_DOCTOR_FIELDS: FollowupFieldDef[] = [
  {
    key: "sign_intent",
    label: "签约/续约意愿",
    nationalNote: "有效签约与续签率核心采集项",
    doctorNote: "决定是否生成协议 / 二次动员",
    audience: "both",
    channel: "phone",
  },
  {
    key: "package_aware",
    label: "服务包知晓",
    nationalNote: "服务包执行与完成的前提（知情）",
    doctorNote: "核对基础包 / 个性化包匹配是否合适",
    audience: "both",
    channel: "phone",
  },
  {
    key: "team_confirm",
    label: "责任团队确认",
    nationalNote: "签约对象与团队绑定留痕",
    doctorNote: "更新家医信息系统团队归属",
    audience: "both",
    channel: "phone",
  },
  {
    key: "service_feel",
    label: "近次履约感受",
    nationalNote: "信息系统履约行为之外的居民侧感受",
    doctorNote: "改进随访频次与沟通方式",
    audience: "doctor",
    channel: "phone",
  },
  {
    key: "satisfaction",
    label: "满意度",
    nationalNote: "签约居民满意度（考核常用 ≥80%–85%）",
    doctorNote: "纳入团队绩效考核",
    audience: "both",
    channel: "phone",
  },
  {
    key: "primary_care_intent",
    label: "基层首诊意愿",
    nationalNote: "与基层门急诊人次占比等导向衔接",
    doctorNote: "引导常见病优先社区就诊",
    audience: "doctor",
    channel: "phone",
  },
  {
    key: "next_action",
    label: "后续动作",
    nationalNote: "到站确认 / 二次回访 / 资料推送",
    doctorNote: "闭环到协议签署或转介",
    audience: "doctor",
    channel: "phone",
  },
];

export const FOLLOWUP_SCHEMAS: FollowupTaskSchema[] = [
  {
    id: "chronic",
    match: (name, skillId) =>
      skillId === "sk_chronic" ||
      skillId === "sk_hypertension" ||
      skillId === "sk_diabetes" ||
      /慢病|高血压|糖尿病|血糖|血压/.test(name),
    title: "慢病随访台账（高血压 / 糖尿病）",
    basis: "《国家基本公共卫生服务规范》高血压、2型糖尿病患者健康管理服务规范",
    summary:
      "对齐高血压 / 2型糖尿病患者随访服务记录表。电话外呼可预填症状、自测指标、生活方式与用药；血压/体重/心率等以医生现场测量为准，足背动脉等查体项需面访；表单最终由公卫医生完善并归档。",
    fields: CHRONIC_FIELDS,
  },
  {
    id: "exam",
    match: (name, skillId) => skillId === "sk_exam" || /体检|筛查/.test(name),
    title: "健康体检通知台账",
    basis: "居民健康档案 / 老年人健康管理 · 年度体检组织要求",
    summary: "围绕参检意愿、预约排期、空腹与证件提醒、慢病用药交代形成可回流公卫系统的通知闭环数据。",
    fields: EXAM_FIELDS,
  },
  {
    id: "vaccine",
    match: (name, skillId) => skillId === "sk_vaccine" || /疫苗|接种|计免/.test(name),
    title: "疫苗接种提醒台账",
    basis: "预防接种规范 · 禁忌排查与留观要求",
    summary: "采集接种意愿、禁忌排查、预约时间与留观告知，保障安全接种与门诊排班。",
    fields: VACCINE_FIELDS,
  },
  {
    id: "abnormal",
    match: (name, skillId) => skillId === "sk_abnormal" || /异常|复诊|复查/.test(name),
    title: "异常结果告知台账",
    basis: "检验/体检异常随访与复诊劝导",
    summary: "确认居民知晓异常指标，记录复诊意愿与预约，便于医生闭环管理。",
    fields: ABNORMAL_FIELDS,
  },
  {
    id: "maternal",
    match: (name, skillId) => skillId === "sk_postpartum" || skillId === "sk_child" || /孕|产|儿保|妇保/.test(name),
    title: "妇幼保健随访台账",
    basis: "孕产妇健康管理 / 儿童健康管理服务规范",
    summary: "采集恢复、新生儿、情绪与喂养等核心信息，支持产后访视与儿保跟进。",
    fields: MATERNAL_FIELDS,
  },
  {
    id: "family_doctor",
    match: (name, skillId) =>
      skillId === "sk_family_doctor" || /家庭医生|家医|续约|新签|服务包/.test(name),
    title: "家庭医生签约台账",
    basis:
      "《关于推进家庭医生签约服务高质量发展的指导意见》· 有效签约、续签率、重点人群、满意度与履约留痕",
    summary:
      "电话侧采集签约/续约意愿、服务包知晓、责任团队确认、履约感受与满意度；到站后完成协议确认。考核侧常用重点人群签约率、续签率、服务包执行/完成率、居民满意度等指标。",
    fields: FAMILY_DOCTOR_FIELDS,
  },
];

const FALLBACK_SCHEMA: FollowupTaskSchema = {
  id: "general",
  match: () => true,
  title: "通用随访台账",
  basis: "基层公卫电话随访通用采集",
  summary: "汇总本次外呼采集到的关键健康信息与后续建议，供医生查阅。",
  fields: [
    {
      key: "key_points",
      label: "关键采集要点",
      audience: "both",
      channel: "phone",
      nationalNote: "对话提炼信息",
      doctorNote: "人工复核后归档",
    },
    {
      key: "next_action",
      label: "后续动作",
      audience: "doctor",
      channel: "phone",
      doctorNote: "跟进 / 预约 / 结案",
    },
  ],
};

export function resolveFollowupSchema(taskName: string, skillId?: string): FollowupTaskSchema {
  return FOLLOWUP_SCHEMAS.find((s) => s.match(taskName, skillId)) ?? FALLBACK_SCHEMA;
}

/** 从单条结果中解析字段取值（结构化 extracted + keyInfo/reason 启发式） */
export function extractFieldValues(result: TaskResult, schema: FollowupTaskSchema): Record<string, string> {
  const out: Record<string, string> = { ...(result.extractedFields ?? {}) };
  const blob = [result.reason, ...result.keyInfo, ...result.transcript.map((t) => t.text)].join("｜");

  const trySet = (key: string, patterns: RegExp[]) => {
    if (out[key]) return;
    for (const re of patterns) {
      const m = blob.match(re);
      if (m?.[1]) {
        out[key] = m[1].trim();
        return;
      }
    }
  };

  trySet("blood_pressure", [/血压[^\d]{0,6}(\d{2,3}\s*\/\s*\d{2,3})/i, /(\d{2,3}\/\d{2,3})\s*mmHg/i]);
  trySet("fasting_glucose", [/空腹血糖[^\d]{0,4}([\d.]+)/, /血糖[^\d]{0,4}([\d.]+)/, /测的\s*([\d.]+)/]);
  trySet("adherence", [/(规律|按时|间断|漏服|不服药|药是天天吃|服药规律|胰岛素规律)/]);
  trySet("symptoms", [/(胸闷[^｜]{0,12}|头晕[^｜]{0,8}|心悸|多饮|多尿|手脚发麻|视力模糊|憋醒)/]);
  trySet("medications", [/(降压药|降糖药|硝苯地平|胰岛素|二甲双胍)[^｜]{0,20}/]);
  trySet("side_effects", [/(不良反应|干咳|水肿|低血糖)/]);
  trySet("intent", [/(确认参加|愿意|可以的|自行前往|不方便|拒绝)/]);
  trySet("appt_time", [/预约\s*([0-9月日\-：:\s上午下午]+)/, /(\d{2}-\d{2}\s*\d{2}:\d{2})/]);
  trySet("fasting_aware", [/(空腹|空肚子)/]);
  trySet("med_guidance", [/(降压药晨起|少量水送服|抽血后再用)/]);
  trySet("contraindication", [/(无发热|无感冒|无过敏|禁忌)/]);
  trySet("observation", [/(留观\s*\d+\s*分钟)/]);
  trySet("referral", [/(上门|转诊|转人工|家庭医生)/]);
  trySet("complications", [/(胸闷加重|并发症|夜间憋醒)/]);
  trySet("followup_class", [/(控制良好|控制满意|偏高|不达标|需医生评估)/]);

  // 把 keyInfo 未映射的要点挂到通用字段
  if (schema.id === "general" && !out.key_points) {
    out.key_points = result.keyInfo.slice(0, 3).join("；");
  }
  if (!out.next_action && result.suggestion) {
    out.next_action = result.suggestion;
  }

  // 归一化依从性
  if (out.adherence) {
    if (/规律|按时|天天吃/.test(out.adherence)) out.adherence = "规律";
    else if (/间断|漏服/.test(out.adherence)) out.adherence = "间断";
    else if (/不服/.test(out.adherence)) out.adherence = "不服药";
  }

  return out;
}

export interface TaskLedgerBundle {
  taskName: string;
  skillId?: string;
  skillName?: string;
  schema: FollowupTaskSchema;
  results: TaskResult[];
  /** 字段覆盖：已采到至少 1 人的字段 */
  coverage: { field: FollowupFieldDef; filled: number; rate: number; samples: string[] }[];
  phoneFields: FollowupFieldDef[];
  visitFields: FollowupFieldDef[];
  nationalCount: number;
  doctorCount: number;
  filledNational: number;
  filledDoctor: number;
  /** 来自任务表（可无结果） */
  taskId?: string;
  taskStatus?: AgentTask["status"];
  taskType?: AgentTask["type"];
  plannedTotal?: number;
  plannedCompleted?: number;
  category?: string;
}

function taskShortName(name: string) {
  return name.replace(/（.*?）|\(.*?\)/g, "").trim();
}

function resultsMatchTask(taskName: string, resultTaskName: string) {
  if (taskName === resultTaskName) return true;
  const a = taskShortName(taskName);
  const b = taskShortName(resultTaskName);
  return a === b || taskName.includes(resultTaskName) || resultTaskName.includes(a);
}

function buildBundle(
  taskName: string,
  items: TaskResult[],
  meta?: AgentTask
): TaskLedgerBundle {
  const schema = resolveFollowupSchema(taskName, meta?.skillId);
  const rows = items.map((r) => extractFieldValues(r, schema));

  const coverage = schema.fields.map((field) => {
    const samples: string[] = [];
    let filled = 0;
    for (const row of rows) {
      const v = row[field.key]?.trim();
      if (v) {
        filled += 1;
        if (samples.length < 3 && !samples.includes(v)) samples.push(v);
      }
    }
    return {
      field,
      filled,
      rate: items.length ? Math.round((filled / items.length) * 100) : 0,
      samples,
    };
  });

  const nationalFields = schema.fields.filter((f) => f.audience === "national" || f.audience === "both");
  const doctorFields = schema.fields.filter((f) => f.audience === "doctor" || f.audience === "both");
  const filledNational = nationalFields.filter(
    (f) => (coverage.find((c) => c.field.key === f.key)?.filled ?? 0) > 0
  ).length;
  const filledDoctor = doctorFields.filter(
    (f) => (coverage.find((c) => c.field.key === f.key)?.filled ?? 0) > 0
  ).length;

  const category =
    meta?.skillName?.includes("慢病") || meta?.skillId?.startsWith("sk_chronic") || meta?.skillId === "sk_hypertension" || meta?.skillId === "sk_diabetes"
      ? "慢病管理"
      : meta?.skillId === "sk_family_doctor" || schema.id === "family_doctor"
        ? "家医签约"
        : meta?.skillId === "sk_exam" || meta?.skillId === "sk_vaccine" || meta?.skillId === "sk_education"
          ? "公卫通知"
          : meta?.skillId === "sk_postpartum" || meta?.skillId === "sk_child"
            ? "妇幼保健"
            : meta?.skillId === "sk_abnormal"
              ? "临床协同"
              : schema.id === "chronic"
                ? "慢病管理"
                : schema.id === "exam" || schema.id === "vaccine"
                  ? "公卫通知"
                  : schema.id === "maternal"
                    ? "妇幼保健"
                    : "其他";

  return {
    taskName,
    skillId: meta?.skillId,
    skillName: meta?.skillName,
    schema,
    results: items,
    coverage,
    phoneFields: schema.fields.filter((f) => f.channel === "phone" || f.channel === "either"),
    visitFields: schema.fields.filter((f) => f.channel === "visit"),
    nationalCount: nationalFields.length,
    doctorCount: doctorFields.length,
    filledNational,
    filledDoctor,
    taskId: meta?.id,
    taskStatus: meta?.status,
    taskType: meta?.type,
    plannedTotal: meta?.total,
    plannedCompleted: meta?.completed,
    category,
  };
}

const STATUS_RANK: Record<AgentTask["status"], number> = {
  running: 0,
  exception: 1,
  done: 2,
  scheduled: 3,
};

/**
 * 以「随访任务」为主表生成台账：
 * - 有任务的一律列出（即使尚无结果）
 * - 孤儿结果（无对应任务）单独挂上
 */
export function buildTaskLedgers(results: TaskResult[], tasks: AgentTask[] = []): TaskLedgerBundle[] {
  const usedResultIds = new Set<string>();
  const bundles: TaskLedgerBundle[] = [];

  const taskList = [...tasks];
  for (const task of taskList) {
    const items = results.filter((r) => resultsMatchTask(task.name, r.taskName));
    items.forEach((r) => usedResultIds.add(r.id));
    bundles.push(buildBundle(task.name, items, task));
  }

  // 结果里有、任务表没有的批次
  const orphanNames = new Set(
    results.filter((r) => !usedResultIds.has(r.id)).map((r) => r.taskName)
  );
  for (const name of orphanNames) {
    const items = results.filter((r) => r.taskName === name);
    bundles.push(buildBundle(name, items));
  }

  return bundles.sort((a, b) => {
    const sa = a.taskStatus ? STATUS_RANK[a.taskStatus] : 4;
    const sb = b.taskStatus ? STATUS_RANK[b.taskStatus] : 4;
    if (sa !== sb) return sa - sb;
    const fa = a.results.filter((r) => r.tier === "followup" && !r.handled).length;
    const fb = b.results.filter((r) => r.tier === "followup" && !r.handled).length;
    if (fb !== fa) return fb - fa;
    if (b.results.length !== a.results.length) return b.results.length - a.results.length;
    return a.taskName.localeCompare(b.taskName, "zh");
  });
}

