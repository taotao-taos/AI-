import { AgentPlan, Skill, SkillVariableDef } from "./types";

export type { SkillVariableDef };

/** 各随访技能的可配置话术变量（二次确认前可编辑） */
const SKILL_VARIABLE_DEFS: Record<string, SkillVariableDef[]> = {
  sk_exam: [
    { key: "self_intro", label: "自我介绍", defaultValue: "文新街道社区卫生服务中心李医生", maxLength: 50 },
    { key: "exam_unit", label: "体检单位", defaultValue: "文新街道社区卫生服务中心", maxLength: 20 },
    { key: "exam_time", label: "体检时间", defaultValue: "每周一至周五上午 8:00", maxLength: 25 },
    { key: "exam_type", label: "体检类型", defaultValue: "辖区建档居民免费健康体检", maxLength: 45 },
    { key: "items_to_bring", label: "携带物品", defaultValue: "身份证", maxLength: 20 },
    { key: "unit_address", label: "单位地址", defaultValue: "文新街道社区卫生服务中心二楼公卫体检中心", maxLength: 30 },
    { key: "age_reply", label: "年龄回复", defaultValue: "辖区建档居民均可参加，请按通知时间前来", maxLength: 50 },
  ],
  sk_education: [
    { key: "self_intro", label: "自我介绍", defaultValue: "文新街道社区卫生服务中心李医生", maxLength: 50 },
    { key: "exam_unit", label: "通知单位", defaultValue: "文新街道社区卫生服务中心", maxLength: 20 },
    { key: "exam_time", label: "活动时间", defaultValue: "本周内工作日白天", maxLength: 25 },
    { key: "exam_type", label: "宣教主题", defaultValue: "慢病防控与健康生活方式", maxLength: 45 },
    { key: "items_to_bring", label: "携带物品", defaultValue: "无需携带，留意短信通知即可", maxLength: 20 },
    { key: "unit_address", label: "单位地址", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
    { key: "age_reply", label: "适用人群", defaultValue: "辖区建档居民均可参加，65 岁以上优先提醒", maxLength: 50 },
  ],
  sk_chronic: [
    { key: "service_center", label: "社区中心名称", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
    { key: "visit_place", label: "随访地点", defaultValue: "文新居委会", maxLength: 30 },
    { key: "visit_time", label: "随访时间（含时段）", defaultValue: "本周工作日上午 8:00–10:00", maxLength: 40 },
    { key: "disease_type", label: "随访病种类型", defaultValue: "慢病（高血压/糖尿病）", maxLength: 30 },
    { key: "doctor_in_charge", label: "责任医生", defaultValue: "李健医生", maxLength: 20 },
    { key: "contact_phone", label: "咨询电话", defaultValue: "0571-87654321", maxLength: 20 },
  ],
  sk_diabetes: [
    { key: "service_center", label: "社区中心名称", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
    { key: "visit_place", label: "随访地点", defaultValue: "文新居委会", maxLength: 30 },
    { key: "visit_time", label: "随访时间（含时段）", defaultValue: "本周工作日上午，请尽量 10 点前到", maxLength: 40 },
    { key: "disease_type", label: "随访病种类型", defaultValue: "2型糖尿病", maxLength: 30 },
    { key: "doctor_in_charge", label: "责任医生", defaultValue: "李健医生", maxLength: 20 },
    { key: "contact_phone", label: "咨询电话", defaultValue: "0571-87654321", maxLength: 20 },
  ],
  sk_hypertension: [
    { key: "service_center", label: "社区中心名称", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
    { key: "visit_place", label: "随访地点", defaultValue: "文新居委会", maxLength: 30 },
    { key: "visit_time", label: "随访时间（含时段）", defaultValue: "本周工作日下午 14:30–17:00", maxLength: 40 },
    { key: "disease_type", label: "随访病种类型", defaultValue: "原发性高血压", maxLength: 30 },
    { key: "doctor_in_charge", label: "责任医生", defaultValue: "张梅医生", maxLength: 20 },
    { key: "contact_phone", label: "咨询电话", defaultValue: "0571-87654321", maxLength: 20 },
  ],
  sk_vaccine: [
    { key: "vaccine_name", label: "疫苗名称", defaultValue: "三价流感病毒裂解疫苗", maxLength: 30 },
    { key: "clinic_hours", label: "接种门诊时间", defaultValue: "每周二、四上午 8:00 - 11:00", maxLength: 35 },
    { key: "contact_phone", label: "接种预约电话", defaultValue: "0571-87654322", maxLength: 20 },
  ],
  sk_abnormal: [
    { key: "abnormal_detail", label: "异常指标明细", defaultValue: "空腹血糖 9.2 mmol/L 偏高", maxLength: 40 },
    { key: "clinic_hours", label: "复诊门诊时间", defaultValue: "周一至周五全天慢病专科门诊", maxLength: 35 },
    { key: "contact_phone", label: "咨询预约电话", defaultValue: "0571-87654321", maxLength: 20 },
  ],
  sk_child: [
    { key: "service_center", label: "儿保门诊", defaultValue: "文新街道社区卫生服务中心妇儿保科", maxLength: 30 },
    { key: "clinic_hours", label: "开诊时间", defaultValue: "每周一至周五上午", maxLength: 25 },
    { key: "contact_phone", label: "咨询电话", defaultValue: "0571-87654323", maxLength: 20 },
  ],
  sk_postpartum: [
    { key: "service_center", label: "访视单位", defaultValue: "文新街道社区卫生服务中心妇保科", maxLength: 30 },
    { key: "doctor_in_charge", label: "责任医生", defaultValue: "王芳医生", maxLength: 20 },
    { key: "contact_phone", label: "咨询电话", defaultValue: "0571-87654324", maxLength: 20 },
  ],
  sk_family_doctor: [
    { key: "self_intro", label: "自我介绍", defaultValue: "文新街道社区卫生服务中心李医生", maxLength: 50 },
    { key: "service_center", label: "签约机构", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
    { key: "team_name", label: "家庭医生团队", defaultValue: "李健家庭医生团队", maxLength: 30 },
    { key: "package_name", label: "服务包名称", defaultValue: "重点人群个性化服务包", maxLength: 40 },
    { key: "package_rights", label: "服务包权益摘要", defaultValue: "健康咨询、慢病随访、预约转诊、用药指导", maxLength: 60 },
    { key: "sign_action", label: "本次动作", defaultValue: "续约确认", maxLength: 20 },
    { key: "clinic_hours", label: "到站确认时间", defaultValue: "周一至周五上午家庭医生工作室", maxLength: 40 },
    { key: "contact_phone", label: "团队联系电话", defaultValue: "0571-87654321", maxLength: 20 },
  ],
};

const FALLBACK_DEFS = SKILL_VARIABLE_DEFS.sk_education;

/** 对话增补时可用的通用字段库 */
export const VARIABLE_CATALOG: SkillVariableDef[] = [
  { key: "self_intro", label: "自我介绍", defaultValue: "文新街道社区卫生服务中心李医生", maxLength: 50 },
  { key: "service_center", label: "社区中心名称", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
  { key: "visit_place", label: "随访地点", defaultValue: "文新居委会", maxLength: 30 },
  { key: "visit_time", label: "随访时间（含时段）", defaultValue: "本周工作日上午", maxLength: 40 },
  { key: "disease_type", label: "随访病种类型", defaultValue: "慢病随访", maxLength: 30 },
  { key: "exam_unit", label: "体检单位", defaultValue: "文新街道社区卫生服务中心", maxLength: 20 },
  { key: "exam_time", label: "体检时间", defaultValue: "每周一至周五上午 8:00", maxLength: 25 },
  { key: "exam_type", label: "体检类型", defaultValue: "辖区建档居民免费健康体检", maxLength: 45 },
  { key: "items_to_bring", label: "携带物品", defaultValue: "身份证", maxLength: 20 },
  { key: "unit_address", label: "单位地址", defaultValue: "文新街道社区卫生服务中心", maxLength: 30 },
  { key: "age_reply", label: "适用人群说明", defaultValue: "辖区建档居民均可参加", maxLength: 50 },
  { key: "doctor_in_charge", label: "责任医生", defaultValue: "李健医生", maxLength: 20 },
  { key: "contact_phone", label: "回拨咨询电话", defaultValue: "0571-87654321", maxLength: 20 },
  { key: "vaccine_name", label: "疫苗名称", defaultValue: "三价流感病毒裂解疫苗", maxLength: 30 },
  { key: "clinic_hours", label: "门诊时间", defaultValue: "周一至周五上午", maxLength: 35 },
  { key: "abnormal_detail", label: "异常指标明细", defaultValue: "空腹血糖偏高", maxLength: 40 },
  { key: "team_name", label: "家庭医生团队", defaultValue: "李健家庭医生团队", maxLength: 30 },
  { key: "package_name", label: "服务包名称", defaultValue: "重点人群个性化服务包", maxLength: 40 },
  { key: "package_rights", label: "服务包权益摘要", defaultValue: "健康咨询、慢病随访、预约转诊", maxLength: 60 },
  { key: "sign_action", label: "签约动作", defaultValue: "续约确认", maxLength: 20 },
  { key: "note", label: "补充说明", defaultValue: "", maxLength: 80 },
];

export function getSkillVariableDefs(skillId: string): SkillVariableDef[] {
  return (SKILL_VARIABLE_DEFS[skillId] ?? FALLBACK_DEFS).map((d) => ({ ...d }));
}

export function defaultSkillVariables(skillId: string): Record<string, string> {
  return Object.fromEntries(
    getSkillVariableDefs(skillId).map((d) => [d.key, d.defaultValue])
  );
}

export function slugKey(label: string): string {
  const base = label
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^\u4e00-\u9fa5a-zA-Z0-9_]/g, "")
    .slice(0, 24);
  return `custom_${base || Date.now()}`;
}

/** 从用户指令里抽取可填入的变量值，并按提及内容增补字段 */
export function enrichPlanVariablesFromCommand(
  text: string,
  skillId: string
): { defs: SkillVariableDef[]; variables: Record<string, string> } {
  const defs = getSkillVariableDefs(skillId);
  const variables = defaultSkillVariables(skillId);
  const defMap = new Map(defs.map((d) => [d.key, d]));

  const ensure = (key: string, label?: string, value?: string) => {
    const catalog = VARIABLE_CATALOG.find((c) => c.key === key);
    if (!defMap.has(key)) {
      const def: SkillVariableDef = catalog
        ? { ...catalog }
        : {
            key,
            label: label || key,
            defaultValue: value ?? "",
            maxLength: 50,
          };
      defs.push(def);
      defMap.set(key, def);
      variables[key] = value ?? def.defaultValue;
    } else if (value != null && value.trim()) {
      variables[key] = value.trim();
    }
  };

  const setIf = (key: string, re: RegExp) => {
    const m = text.match(re);
    if (m?.[1]) ensure(key, undefined, m[1].trim());
  };

  setIf("exam_time", /(?:体检时间|活动时间|时间)[为是:：]?\s*([^\s，,。；;]{2,25})/);
  setIf("exam_time", /(?:安排在|定在)\s*([^\s，,。；;]{2,25})/);
  setIf("unit_address", /(?:地址|地点|单位地址)[为是:：]?\s*([^\s，,。；;]{2,30})/);
  setIf("exam_unit", /(?:体检单位|通知单位|主办)[为是:：]?\s*([^\s，,。；;]{2,20})/);
  setIf("exam_type", /(?:体检类型|宣教主题|主题)[为是:：]?\s*([^\s，,。；;]{2,45})/);
  setIf("items_to_bring", /(?:携带|带上|携带物品)[为是:：]?\s*([^\s，,。；;]{1,20})/);
  setIf("self_intro", /(?:自我介绍|我是)[为是:：]?\s*([^\s，,。；;]{2,50})/);
  setIf("doctor_in_charge", /(?:责任医生|医生)[为是:：]?\s*([^\s，,。；;]{2,20})/);
  setIf("contact_phone", /(?:电话|回拨|咨询电话)[为是:：]?\s*(1\d{10}|0\d{2,3}-?\d{7,8})/);
  setIf("vaccine_name", /(?:疫苗(?:名称)?|接种)\s*([^\s，,。；;]{2,30}疫苗)/);
  setIf("clinic_hours", /(?:门诊时间|开诊|接种时间)[为是:：]?\s*([^\s，,。；;]{2,35})/);
  setIf("abnormal_detail", /(?:异常|指标)[为是:：]?\s*([^\s，,。；;]{2,40})/);
  setIf("service_center", /(?:服务中心|社区站|社区中心)[为是:：]?\s*([^\s，,。；;]{2,30})/);
  setIf("visit_place", /(?:到|去)?\s*([^\s，,。；;]{2,20}(?:居委会|卫生站|随访点|服务站))/);
  setIf("visit_time", /(?:第?[一二三四1-4]季度|[本这]周|下周)[^\s，,。；;]{0,20}/);
  setIf("disease_type", /(?:高血压|糖尿病|慢病)[患者随访]*/);

  const placeM = text.match(/(?:到|去|在)\s*([^\s，,。；;]{2,20}(?:居委会|卫生站|随访点))/);
  if (placeM?.[1]) ensure("visit_place", "随访地点", placeM[1]);
  const timeM = text.match(
    /((?:本周|下周|第[一二三四]季度)[^\s，,。；;]{0,24}(?:上午|下午|随访)?)/
  );
  if (timeM?.[1]) ensure("visit_time", "随访时间（含时段）", timeM[1]);
  if (/糖尿病/.test(text)) ensure("disease_type", "随访病种类型", "2型糖尿病");
  else if (/高血压/.test(text)) ensure("disease_type", "随访病种类型", "原发性高血压");

  if (/空腹/.test(text) && defMap.has("items_to_bring")) {
    variables.items_to_bring = variables.items_to_bring.includes("空腹")
      ? variables.items_to_bring
      : `空腹 · ${variables.items_to_bring}`;
  }

  return { defs, variables };
}

export type VariableChatEdit =
  | { kind: "add"; label: string; value?: string; key?: string }
  | { kind: "remove"; label: string }
  | { kind: "set"; label: string; value: string };

/** 识别「给方案加/删/改话术变量」的对话意图 */
export function parseVariableChatEdit(text: string): VariableChatEdit | null {
  const t = text.trim();

  let m =
    t.match(/^(?:帮我)?(?:给方案)?(?:再)?(?:加|增加|新增|补上|加上)(?:一个)?(?:话术)?(?:变量|字段|项)?[：:]?\s*[「"']?([^「"':：=到为]+)[」"']?(?:[到为是:：]\s*(.+))?$/i) ||
    t.match(/^(?:帮我)?(?:把)?[「"']?([^「"']+)[」"']?\s*(?:加到|补进)(?:话术)?(?:变量|配置|方案)/);
  if (m) {
    return { kind: "add", label: m[1].trim(), value: m[2]?.trim() };
  }

  m = t.match(
    /^(?:帮我)?(?:把)?(?:话术)?(?:变量|字段|配置)?[「"']?([^「"':：]+)[」"']?\s*(?:删掉|删除|去掉|移除)(?:吧)?$/
  );
  if (m) {
    return { kind: "remove", label: m[1].trim() };
  }

  m = t.match(
    /^(?:帮我)?(?:把)?(?:话术)?(?:变量|字段)?[「"']?([^「"':：]+)[」"']?\s*(?:改成|改为|改成|设为|设成|更新为)[：:]?\s*(.+)$/
  );
  if (m) {
    return { kind: "set", label: m[1].trim(), value: m[2].trim() };
  }

  return null;
}

function findDefByLabel(defs: SkillVariableDef[], label: string): SkillVariableDef | undefined {
  const n = label.replace(/\s/g, "");
  return (
    defs.find((d) => d.label === label || d.label.replace(/\s/g, "") === n) ||
    VARIABLE_CATALOG.find((d) => d.label === label || d.label.replace(/\s/g, "") === n)
  );
}

export function applyVariableChatEdit(
  plan: AgentPlan,
  edit: VariableChatEdit
): { plan: AgentPlan; reply: string } | null {
  const defs = [...(plan.variableDefs?.length ? plan.variableDefs : getSkillVariableDefs(plan.skill.id))];
  const variables = { ...plan.variables };

  if (edit.kind === "add") {
    const catalog = findDefByLabel(VARIABLE_CATALOG, edit.label);
    const key = catalog?.key ?? edit.key ?? slugKey(edit.label);
    if (defs.some((d) => d.key === key || d.label === edit.label)) {
      if (edit.value) variables[key] = edit.value;
      const next = { ...plan, variableDefs: defs, variables };
      next.scriptPreview = buildScriptFromVariables(
        plan.skill,
        variables,
        plan.audienceLabel,
        plan.timeLabel,
        defs
      );
      return {
        plan: next,
        reply: `「${edit.label}」本来就在配置里了${edit.value ? `，我已更新为「${edit.value}」` : "，您直接改数值即可"}。`,
      };
    }
    const def: SkillVariableDef = catalog
      ? { ...catalog, defaultValue: edit.value ?? catalog.defaultValue }
      : {
          key,
          label: edit.label,
          defaultValue: edit.value ?? "",
          maxLength: 50,
          placeholder: `请填写${edit.label}`,
        };
    defs.push(def);
    variables[key] = edit.value ?? def.defaultValue;
    const next = { ...plan, variableDefs: defs, variables };
    next.scriptPreview = buildScriptFromVariables(
      plan.skill,
      variables,
      plan.audienceLabel,
      plan.timeLabel,
      defs
    );
    return {
      plan: next,
      reply: `好的，已在话术配置里加上「${edit.label}」${edit.value ? `：${edit.value}` : ""}，您可在方案卡里继续改。`,
    };
  }

  if (edit.kind === "remove") {
    const hit = findDefByLabel(defs, edit.label) || defs.find((d) => d.key === edit.label);
    if (!hit) {
      return {
        plan,
        reply: `当前方案里没有「${edit.label}」这项，现有字段是：${defs.map((d) => d.label).join("、")}。`,
      };
    }
    const nextDefs = defs.filter((d) => d.key !== hit.key);
    delete variables[hit.key];
    const next = { ...plan, variableDefs: nextDefs, variables };
    next.scriptPreview = buildScriptFromVariables(
      plan.skill,
      variables,
      plan.audienceLabel,
      plan.timeLabel,
      nextDefs
    );
    return {
      plan: next,
      reply: `已从话术配置里去掉「${hit.label}」。`,
    };
  }

  // set
  const hit = findDefByLabel(defs, edit.label) || defs.find((d) => d.key === edit.label);
  if (!hit) {
    // 没有则当作新增
    return applyVariableChatEdit(plan, { kind: "add", label: edit.label, value: edit.value });
  }
  variables[hit.key] = edit.value;
  const next = { ...plan, variableDefs: defs, variables };
  next.scriptPreview = buildScriptFromVariables(
    plan.skill,
    variables,
    plan.audienceLabel,
    plan.timeLabel,
    defs
  );
  return {
    plan: next,
    reply: `已将「${hit.label}」更新为「${edit.value}」。`,
  };
}

export function buildScriptFromVariables(
  skill: Skill,
  variables: Record<string, string>,
  audienceLabel: string,
  timeLabel: string,
  defs?: SkillVariableDef[]
): string {
  const v = variables;
  const intro = v.self_intro || v.service_center || "文新街道社区卫生服务中心的健康助理";

  let core = "";
  switch (skill.id) {
    case "sk_exam":
      core = `您好，我是${intro}。${v.exam_unit || "社区医院"}正在开展${v.exam_type || "免费体检"}，时间${v.exam_time || timeLabel}，请携带${v.items_to_bring || "身份证"}，地址：${v.unit_address || "卫生服务中心"}。${v.age_reply || ""}`;
      break;
    case "sk_education":
      core = `您好，我是${intro}。${v.exam_unit || "社区医院"}通知：${v.exam_type || "健康宣教"}，时间${v.exam_time || timeLabel}。${v.age_reply || `面向${audienceLabel}`}。地址：${v.unit_address || "卫生服务中心"}。`;
      break;
    case "sk_chronic":
      core = `您好，我是${v.service_center || intro}的健康助理。打个招呼，您最近血压血糖感觉还好吗？这是${v.disease_type || "慢病"}定期随访季，想请您${v.visit_time || timeLabel}到${v.visit_place || "社区随访点"}面访一下，现场测一测、填一下表就好，很快的。责任医生${v.doctor_in_charge || ""}，有事可打 ${v.contact_phone || "社区站电话"}。`;
      break;
    case "sk_diabetes":
      core = `您好，我是${v.service_center || intro}的健康助理。您最近血糖控制还顺利吗？本季度${v.disease_type || "糖尿病"}随访该做了，请您${v.visit_time || "上午尽量 10 点前"}到${v.visit_place || "社区随访点"}，方便测空腹血糖。责任医生${v.doctor_in_charge || ""}，咨询 ${v.contact_phone || "社区站电话"}。`;
      break;
    case "sk_hypertension":
      core = `您好，我是${v.service_center || intro}的健康助理。您最近血压感觉怎么样？本季度${v.disease_type || "高血压"}随访该做了，请您${v.visit_time || "下午"}到${v.visit_place || "社区随访点"}面访测血压、完善随访表。责任医生${v.doctor_in_charge || ""}，咨询 ${v.contact_phone || "社区站电话"}。`;
      break;
    case "sk_vaccine":
      core = `您好，我是社区接种门诊。${v.vaccine_name || "疫苗"}已到货，开诊时间 ${v.clinic_hours || timeLabel}，预约咨询 ${v.contact_phone || "社区站"}。`;
      break;
    case "sk_abnormal":
      core = `您好，我是社区医生。您近期检查${v.abnormal_detail || "有个别指标需复核"}，请不要担心，建议 ${v.clinic_hours || timeLabel} 来门诊复查，咨询 ${v.contact_phone || "社区站"}。`;
      break;
    case "sk_child":
      core = `您好，我是${v.service_center || intro}。想和您确认儿童保健/免疫接种安排，开诊 ${v.clinic_hours || timeLabel}，咨询 ${v.contact_phone || "社区站"}。`;
      break;
    case "sk_postpartum":
      core = `您好，我是${v.service_center || intro}，${v.doctor_in_charge || "妇保医生"}团队。想和您做一次产后/孕期关怀随访，咨询 ${v.contact_phone || "社区站"}。`;
      break;
    case "sk_family_doctor":
      core = `您好，我是${v.self_intro || intro}。按国家家庭医生签约服务要求，想和您做一次「${v.sign_action || "签约/续约"}」确认：责任团队为${v.team_name || "家庭医生团队"}，服务包「${v.package_name || "个性化服务包"}」包含${v.package_rights || "健康咨询、随访与转诊协助"}。方便时请到${v.clinic_hours || "家庭医生工作室"}确认，咨询 ${v.contact_phone || "社区站"}。`;
      break;
    default:
      core = `您好，我是${intro}。面向${audienceLabel}开展${skill.name}，${timeLabel}联系。`;
  }

  const known = new Set([
    "self_intro",
    "service_center",
    "visit_place",
    "visit_time",
    "disease_type",
    "exam_unit",
    "exam_time",
    "exam_type",
    "items_to_bring",
    "unit_address",
    "age_reply",
    "doctor_in_charge",
    "contact_phone",
    "vaccine_name",
    "clinic_hours",
    "abnormal_detail",
    "team_name",
    "package_name",
    "package_rights",
    "sign_action",
  ]);
  const extras = (defs ?? [])
    .filter((d) => !known.has(d.key) && (v[d.key] ?? "").trim())
    .map((d) => `${d.label}：${v[d.key]}`);
  if (v.note?.trim() && !extras.some((e) => e.startsWith("补充说明"))) {
    extras.push(`补充说明：${v.note.trim()}`);
  }
  if (extras.length === 0) return core.replace(/\s+/g, " ").trim();
  return `${core} ${extras.join("；")}`.replace(/\s+/g, " ").trim();
}
