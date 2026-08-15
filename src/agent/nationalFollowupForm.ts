/** 国家基本公卫 · 高血压 / 2型糖尿病随访服务记录表（可编辑表格模型） */

export type NationalFormType = "hypertension" | "diabetes";

export type FormCellKind = "text" | "checks" | "choice" | "pair";

export interface FormFieldDef {
  key: string;
  label: string;
  /** 左侧大类（症状 / 体征…） */
  section: string;
  kind: FormCellKind;
  /** checks / choice 选项：code + 文案 */
  options?: { code: string; label: string }[];
  unit?: string;
  /** 电话可预填 */
  phonePrefill?: boolean;
  /** 需医生面访/测量 */
  doctorRequired?: boolean;
  placeholder?: string;
}

export interface FollowupVisitColumn {
  id: string;
  /** 随访日期展示 */
  dateLabel: string;
  cells: Record<string, string>;
  /** 该次随访确认到场时间（按列独立，第2次可再确认） */
  arrivedAt?: string;
}

export interface FollowupFormSheet {
  id: string;
  formType: NationalFormType;
  title: string;
  recordNo: string;
  createdAt: string;
  updatedAt: string;
  visits: FollowupVisitColumn[];
  /** 医生自定义追加行 */
  customRows: { id: string; label: string; values: string[] }[];
}

export const HTN_SYMPTOMS = [
  { code: "1", label: "无症状" },
  { code: "2", label: "头痛头晕" },
  { code: "3", label: "恶心呕吐" },
  { code: "4", label: "眼花耳鸣" },
  { code: "5", label: "呼吸困难" },
  { code: "6", label: "心悸胸闷" },
  { code: "7", label: "鼻衄出血不止" },
  { code: "8", label: "四肢发麻" },
  { code: "9", label: "下肢水肿" },
] as const;

export const DM_SYMPTOMS = [
  { code: "1", label: "无症状" },
  { code: "2", label: "多饮" },
  { code: "3", label: "多食" },
  { code: "4", label: "多尿" },
  { code: "5", label: "视力模糊" },
  { code: "6", label: "感染" },
  { code: "7", label: "手脚麻木" },
  { code: "8", label: "下肢浮肿" },
  { code: "9", label: "体重明显下降" },
] as const;

const CHOICE_GOOD = [
  { code: "1", label: "良好" },
  { code: "2", label: "一般" },
  { code: "3", label: "差" },
];

const CHOICE_ADHERE = [
  { code: "1", label: "规律" },
  { code: "2", label: "间断" },
  { code: "3", label: "不服药" },
];

const CHOICE_CLASS = [
  { code: "1", label: "控制满意" },
  { code: "2", label: "控制不满意" },
  { code: "3", label: "不良反应" },
  { code: "4", label: "并发症" },
];

const CHOICE_METHOD = [
  { code: "1", label: "门诊" },
  { code: "2", label: "家庭" },
  { code: "3", label: "电话" },
];

const CHOICE_ADR = [
  { code: "1", label: "无" },
  { code: "2", label: "有" },
];

const CHOICE_HYPO = [
  { code: "1", label: "无" },
  { code: "2", label: "偶尔" },
  { code: "3", label: "频繁" },
];

const CHOICE_PEDIS = [
  { code: "1", label: "触及正常" },
  { code: "2", label: "减弱" },
  { code: "3", label: "消失" },
];

export const HYPERTENSION_FIELDS: FormFieldDef[] = [
  { key: "followup_date", label: "随访日期", section: "基本", kind: "text", phonePrefill: true, placeholder: "年 / 月 / 日" },
  { key: "followup_method", label: "随访方式", section: "基本", kind: "choice", options: [...CHOICE_METHOD], phonePrefill: true },
  { key: "symptoms", label: "症状", section: "症状", kind: "checks", options: [...HTN_SYMPTOMS], phonePrefill: true },
  { key: "symptoms_other", label: "其他症状", section: "症状", kind: "text", phonePrefill: true },
  { key: "blood_pressure", label: "血压", section: "体征", kind: "text", unit: "mmHg", phonePrefill: true, doctorRequired: true, placeholder: "收缩压/舒张压" },
  { key: "weight", label: "体重", section: "体征", kind: "text", unit: "kg", phonePrefill: true, doctorRequired: true },
  { key: "bmi", label: "体质指数", section: "体征", kind: "text", unit: "kg/m²", doctorRequired: true },
  { key: "heart_rate", label: "心率", section: "体征", kind: "text", unit: "次/分钟", phonePrefill: true, doctorRequired: true },
  { key: "signs_other", label: "其他体征", section: "体征", kind: "text", doctorRequired: true },
  { key: "smoking", label: "日吸烟量", section: "生活方式指导", kind: "text", unit: "支", phonePrefill: true },
  { key: "drinking", label: "日饮酒量", section: "生活方式指导", kind: "text", unit: "两", phonePrefill: true },
  { key: "exercise", label: "运动", section: "生活方式指导", kind: "text", phonePrefill: true, placeholder: "次/周 · 分钟/次" },
  { key: "salt", label: "摄盐情况", section: "生活方式指导", kind: "choice", options: [{ code: "轻", label: "轻" }, { code: "中", label: "中" }, { code: "重", label: "重" }], phonePrefill: true },
  { key: "psych_adjust", label: "心理调整", section: "生活方式指导", kind: "choice", options: [...CHOICE_GOOD], phonePrefill: true },
  { key: "compliance_behavior", label: "遵医行为", section: "生活方式指导", kind: "choice", options: [...CHOICE_GOOD], phonePrefill: true },
  { key: "aux_exam", label: "辅助检查", section: "评估", kind: "text", phonePrefill: true },
  { key: "adherence", label: "服药依从性", section: "评估", kind: "choice", options: [...CHOICE_ADHERE], phonePrefill: true },
  { key: "side_effects", label: "药物不良反应", section: "评估", kind: "choice", options: [...CHOICE_ADR], phonePrefill: true },
  { key: "side_effects_detail", label: "不良反应说明", section: "评估", kind: "text", phonePrefill: true },
  { key: "followup_class", label: "此次随访分类", section: "评估", kind: "choice", options: [...CHOICE_CLASS], phonePrefill: true },
  { key: "med1_name", label: "药物名称1", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med1_dose", label: "用法用量1", section: "用药情况", kind: "text", phonePrefill: true, placeholder: "每日□次 每次□mg" },
  { key: "med2_name", label: "药物名称2", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med2_dose", label: "用法用量2", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med3_name", label: "药物名称3", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med3_dose", label: "用法用量3", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med_other", label: "其他药物", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "referral_reason", label: "转诊原因", section: "转诊", kind: "text", phonePrefill: true },
  { key: "referral_org", label: "机构及科别", section: "转诊", kind: "text", phonePrefill: true },
  { key: "next_followup", label: "下次随访日期", section: "收尾", kind: "text", phonePrefill: true },
  { key: "doctor_sign", label: "随访医生签名", section: "收尾", kind: "text", doctorRequired: true },
];

export const DIABETES_FIELDS: FormFieldDef[] = [
  { key: "followup_date", label: "随访日期", section: "基本", kind: "text", phonePrefill: true, placeholder: "年 / 月 / 日" },
  { key: "followup_method", label: "随访方式", section: "基本", kind: "choice", options: [...CHOICE_METHOD], phonePrefill: true },
  { key: "symptoms", label: "症状", section: "症状", kind: "checks", options: [...DM_SYMPTOMS], phonePrefill: true },
  { key: "symptoms_other", label: "其他症状", section: "症状", kind: "text", phonePrefill: true },
  { key: "blood_pressure", label: "血压", section: "体征", kind: "text", unit: "mmHg", phonePrefill: true, doctorRequired: true },
  { key: "weight", label: "体重", section: "体征", kind: "text", unit: "kg", phonePrefill: true, doctorRequired: true },
  { key: "bmi", label: "体质指数", section: "体征", kind: "text", unit: "kg/m²", doctorRequired: true },
  { key: "dorsalis_pedis", label: "足背动脉搏动", section: "体征", kind: "choice", options: [...CHOICE_PEDIS], doctorRequired: true },
  { key: "signs_other", label: "其他体征", section: "体征", kind: "text", doctorRequired: true },
  { key: "smoking", label: "日吸烟量", section: "生活方式指导", kind: "text", unit: "支", phonePrefill: true },
  { key: "drinking", label: "日饮酒量", section: "生活方式指导", kind: "text", unit: "两", phonePrefill: true },
  { key: "exercise", label: "运动", section: "生活方式指导", kind: "text", phonePrefill: true, placeholder: "次/周 · 分钟/次" },
  { key: "staple_food", label: "主食", section: "生活方式指导", kind: "text", unit: "克/天", phonePrefill: true },
  { key: "psych_adjust", label: "心理调整", section: "生活方式指导", kind: "choice", options: [...CHOICE_GOOD], phonePrefill: true },
  { key: "compliance_behavior", label: "遵医行为", section: "生活方式指导", kind: "choice", options: [...CHOICE_GOOD], phonePrefill: true },
  { key: "fasting_glucose", label: "空腹血糖值", section: "辅助检查", kind: "text", unit: "mmol/L", phonePrefill: true },
  { key: "hba1c", label: "糖化血红蛋白", section: "辅助检查", kind: "text", unit: "%", doctorRequired: true },
  { key: "aux_exam_other", label: "其他检查", section: "辅助检查", kind: "text", doctorRequired: true },
  { key: "adherence", label: "服药依从性", section: "评估", kind: "choice", options: [...CHOICE_ADHERE], phonePrefill: true },
  { key: "side_effects", label: "药物不良反应", section: "评估", kind: "choice", options: [...CHOICE_ADR], phonePrefill: true },
  { key: "hypoglycemia", label: "低血糖反应", section: "评估", kind: "choice", options: [...CHOICE_HYPO], phonePrefill: true },
  { key: "followup_class", label: "此次随访分类", section: "评估", kind: "choice", options: [...CHOICE_CLASS], phonePrefill: true },
  { key: "med1_name", label: "药物名称1", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med1_dose", label: "用法用量1", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med2_name", label: "药物名称2", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med2_dose", label: "用法用量2", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med3_name", label: "药物名称3", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "med3_dose", label: "用法用量3", section: "用药情况", kind: "text", phonePrefill: true },
  { key: "insulin", label: "胰岛素", section: "用药情况", kind: "text", phonePrefill: true, placeholder: "种类与用法用量" },
  { key: "referral_reason", label: "转诊原因", section: "转诊", kind: "text", phonePrefill: true },
  { key: "referral_org", label: "机构及科别", section: "转诊", kind: "text", phonePrefill: true },
  { key: "next_followup", label: "下次随访日期", section: "收尾", kind: "text", phonePrefill: true },
  { key: "doctor_sign", label: "随访医生签名", section: "收尾", kind: "text", doctorRequired: true },
];

export function fieldsForFormType(type: NationalFormType): FormFieldDef[] {
  return type === "diabetes" ? DIABETES_FIELDS : HYPERTENSION_FIELDS;
}

export function formTitle(type: NationalFormType): string {
  return type === "diabetes"
    ? "2型糖尿病患者随访服务记录表"
    : "高血压患者随访服务记录表";
}

export function inferFormType(diseases: string[]): NationalFormType {
  const blob = diseases.join(" ");
  if (/糖尿病/.test(blob) && !/高血压/.test(blob)) return "diabetes";
  if (/高血压/.test(blob) && !/糖尿病/.test(blob)) return "hypertension";
  // 双慢病默认高血压表，可再建糖尿病表
  if (/糖尿病/.test(blob)) return "diabetes";
  return "hypertension";
}

function uid(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyVisit(partial?: Partial<FollowupVisitColumn>): FollowupVisitColumn {
  return {
    id: uid("vis"),
    dateLabel: "",
    cells: {},
    ...partial,
  };
}

export function createFormSheet(
  formType: NationalFormType,
  opts?: { recordNo?: string; prefill?: Record<string, string> }
): FollowupFormSheet {
  const now = new Date();
  const stamp = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const visit = emptyVisit({
    dateLabel: stamp.slice(0, 5),
    cells: { ...(opts?.prefill ?? {}), followup_method: opts?.prefill?.followup_method ?? "1" },
  });
  // 默认 4 列（与纸质表一致），其余空列供医生续填
  const visits = [visit, emptyVisit(), emptyVisit(), emptyVisit()];
  return {
    id: uid("form"),
    formType,
    title: formTitle(formType),
    recordNo: opts?.recordNo ?? "",
    createdAt: stamp,
    updatedAt: stamp,
    visits,
    customRows: [],
  };
}

/** 将电话提取字段映射到表单 cell */
export function mapPhoneFieldsToCells(extracted: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  const map: Record<string, string> = {
    blood_pressure: "blood_pressure",
    fasting_glucose: "fasting_glucose",
    weight: "weight",
    heart_rate: "heart_rate",
    smoking: "smoking",
    drinking: "drinking",
    exercise: "exercise",
    salt: "salt",
    adherence: "adherence",
    side_effects: "side_effects",
    medications: "med1_name",
    followup_class: "followup_class",
    referral: "referral_reason",
    next_followup: "next_followup",
    symptoms: "symptoms_other",
    staple_food: "staple_food",
    psych_adjust: "psych_adjust",
    compliance_behavior: "compliance_behavior",
    hypoglycemia: "hypoglycemia",
    insulin: "insulin",
    dorsalis_pedis: "dorsalis_pedis",
  };
  for (const [src, dst] of Object.entries(map)) {
    const v = extracted[src]?.trim();
    if (!v) continue;
    if (dst === "adherence") {
      if (/规律|按时|天天/.test(v)) out[dst] = "1";
      else if (/间断|漏服/.test(v)) out[dst] = "2";
      else if (/不服/.test(v)) out[dst] = "3";
      else out[dst] = v;
    } else if (dst === "followup_class") {
      if (/满意|良好|控制良好/.test(v)) out[dst] = "1";
      else if (/不满|偏高|不达标/.test(v)) out[dst] = "2";
      else if (/不良反应/.test(v)) out[dst] = "3";
      else if (/并发症/.test(v)) out[dst] = "4";
      else out[dst] = v;
    } else if (dst === "salt") {
      if (/轻/.test(v)) out[dst] = "轻";
      else if (/重/.test(v)) out[dst] = "重";
      else if (/中/.test(v)) out[dst] = "中";
      else out[dst] = v;
    } else {
      out[dst] = v;
    }
  }
  if (extracted.symptoms && !out.symptoms) {
    // 尝试勾选症状码
    const codes: string[] = [];
    const blob = extracted.symptoms;
    const pairs = [
      [/无症状|无明显/, "1"],
      [/头痛|头晕/, "2"],
      [/恶心|呕吐/, "3"],
      [/眼花|耳鸣|视力/, "4"],
      [/呼吸困难|气促/, "5"],
      [/心悸|胸闷/, "6"],
      [/鼻衄|鼻出血/, "7"],
      [/发麻|麻木/, "8"],
      [/水肿|浮肿/, "9"],
      [/多饮/, "2"],
      [/多食/, "3"],
      [/多尿/, "4"],
    ] as const;
    for (const [re, code] of pairs) {
      if (re.test(blob) && !codes.includes(code)) codes.push(code);
    }
    if (codes.length) out.symptoms = codes.join(",");
    else out.symptoms_other = blob;
  }
  out.followup_method = out.followup_method || "3";
  return out;
}

export function parseChecks(value: string | undefined): Set<string> {
  if (!value?.trim()) return new Set();
  return new Set(
    value
      .split(/[,，、/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

export function serializeChecks(set: Set<string>): string {
  return [...set].join(",");
}
