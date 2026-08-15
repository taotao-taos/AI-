import { AgentPlan, AgentResident, Skill, SkillVariableDef, TaskResult } from "./types";
import {
  buildScriptFromVariables,
  enrichPlanVariablesFromCommand,
} from "./skillVariables";

// 轻量自然语言解析：人群筛选 + 技能匹配 + 时间提取
// 生产环境由大模型完成，此处为可离线运行的规则引擎

interface AudienceRule {
  test: (text: string) => boolean;
  label: string;
  filter: (r: AgentResident) => boolean;
}

const AUDIENCE_RULES: AudienceRule[] = [
  {
    test: (t) => /全部建档|所有建档|辖区(内)?所有(居民|人)|全辖区|全体居民/.test(t),
    label: "全部建档居民",
    filter: () => true,
  },
  {
    test: (t) => /慢病建档|慢病随访|慢病患者|慢病管理|慢性病建档/.test(t),
    label: "慢病建档患者",
    filter: (r) => r.diseases.some((d) => /高血压|糖尿病|冠心病|高血脂|慢阻肺/.test(d)),
  },
  {
    test: (t) => /糖尿病|血糖/.test(t),
    label: "糖尿病建档患者",
    filter: (r) => r.diseases.some((d) => d.includes("糖尿病")),
  },
  {
    test: (t) => /高血压|血压/.test(t),
    label: "高血压建档患者",
    filter: (r) => r.diseases.some((d) => d.includes("高血压")),
  },
  {
    test: (t) => /慢病|慢性病/.test(t),
    label: "慢病建档患者",
    filter: (r) => r.diseases.some((d) => /高血压|糖尿病|冠心病|高血脂|慢阻肺/.test(d)),
  },
  {
    test: (t) => /老人|老年|65岁|适老/.test(t),
    label: "65岁以上老年人",
    filter: (r) => r.age >= 65,
  },
  {
    test: (t) => /儿童|小孩|宝宝|适龄/.test(t),
    label: "适龄儿童（家长代接）",
    filter: (r) => r.age <= 14,
  },
  {
    test: (t) => /孕|产妇|产后/.test(t),
    label: "孕产期妇女",
    filter: (r) => r.diseases.some((d) => d.includes("孕产")) || r.tags.some((tag) => tag.includes("孕")),
  },
  {
    test: (t) => /异常|偏高|超标/.test(t),
    label: "近期指标异常居民",
    filter: (r) => r.tags.some((tag) => /波动|异常|偏高|重点/.test(tag)),
  },
  {
    test: (t) => /家庭医生|家医|续约|新签|未签约|服务包/.test(t),
    label: "家庭医生签约重点人群",
    filter: (r) =>
      !!r.familyDoctor ||
      r.age >= 65 ||
      r.diseases.some((d) => /高血压|糖尿病|冠心病|孕产|免疫/.test(d)),
  },
];

const TIME_PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/明天(上午|下午|晚上)?/, (m) => `明天${m[1] || ""}`],
  [/今天(上午|下午|晚上)?/, (m) => `今天${m[1] || ""}`],
  [/后天(上午|下午|晚上)?/, (m) => `后天${m[1] || ""}`],
  [/下周([一二三四五六日天])?/, (m) => `下周${m[1] || ""}`],
  [/本周([一二三四五六日天])?/, (m) => `本周${m[1] || ""}`],
  [/(\d{1,2})月(\d{1,2})[日号]/, (m) => `${m[1]}月${m[2]}日`],
  [/周([一二三四五六日天])/, (m) => `周${m[1]}`],
];

function matchSkill(text: string, skills: Skill[]): Skill {
  const pool = skills.length > 0 ? skills : [];
  let best: Skill | undefined;
  let bestScore = 0;
  for (const s of pool) {
    const score = s.keywords.reduce((acc, k) => acc + (text.includes(k) ? k.length : 0), 0);
    if (score > bestScore) {
      best = s;
      bestScore = score;
    }
  }
  if (best) return best;
  // 兜底：宣教/通知
  return pool.find((s) => s.id === "sk_education") || pool[0];
}

function extractTime(text: string): string {
  for (const [re, fmt] of TIME_PATTERNS) {
    const m = text.match(re);
    if (m) return fmt(m);
  }
  return "今日内尽快执行";
}

function buildScript(
  skill: Skill,
  audienceLabel: string,
  timeLabel: string,
  variables?: Record<string, string>,
  defs?: SkillVariableDef[]
): string {
  if (variables && Object.keys(variables).length > 0) {
    return buildScriptFromVariables(skill, variables, audienceLabel, timeLabel, defs);
  }
  const opening = "您好，我是文新街道社区卫生服务中心的健康助理。";
  switch (skill.id) {
    case "sk_exam":
      return `${opening}我们的免费健康体检安排在${timeLabel}，想和您确认参检时间，并提醒您空腹、携带身份证或医保卡…（Agent 将按居民画像动态展开）`;
    case "sk_vaccine":
      return `${opening}疫苗已到货，想和您确认接种意愿，并做接种前健康排查…（Agent 将按居民画像动态展开）`;
    case "sk_abnormal":
      return `${opening}您近期的检查有个别指标需要复核，请您不要担心，想和您约个时间来门诊复查…（Agent 将按居民画像动态展开）`;
    case "sk_diabetes":
    case "sk_hypertension":
      return `${opening}给您做定期健康随访，想了解一下您最近的${skill.id === "sk_diabetes" ? "血糖" : "血压"}和服药情况…（Agent 将按居民画像动态展开）`;
    case "sk_chronic":
      return `${opening}给您做慢病定期随访，想了解一下您最近的血压/血糖监测、服药情况，以及有没有头晕、乏力等不适…（Agent 将按居民画像动态展开）`;
    case "sk_family_doctor":
      return `${opening}按家庭医生签约服务要求，想和您确认签约/续约意愿、服务包内容与近期履约感受…（Agent 将按居民画像动态展开）`;
    default:
      return `${opening}面向${audienceLabel}的健康通知与宣教…（Agent 将按居民画像动态展开）`;
  }
}

export function parseCommand(
  text: string,
  residents: AgentResident[],
  skills: Skill[]
): AgentPlan {
  const rule = AUDIENCE_RULES.find((r) => r.test(text));
  const matched = rule ? residents.filter(rule.filter) : residents;
  const audienceLabel = rule ? rule.label : "全部建档居民";
  const skill = matchSkill(text, skills);
  const timeLabel = extractTime(text);
  const { defs: variableDefs, variables } = enrichPlanVariablesFromCommand(text, skill.id);

  const specialCount = matched.filter((r) =>
    r.tags.some((t) => /重听|独居|重点|代接|妈妈/.test(t)) || r.age >= 80
  ).length;

  return {
    audienceLabel,
    residents: matched,
    skill,
    timeLabel,
    variables,
    variableDefs,
    scriptPreview: buildScript(skill, audienceLabel, timeLabel, variables, variableDefs),
    personalization:
      specialCount > 0
        ? `已识别 ${specialCount} 位特殊画像居民（重听/高龄/儿童代接），将自动调整音量、语速与称呼`
        : "将结合每位居民的健康画像与历史随访记忆动态生成个性化话术",
  };
}

// ============ 执行完成后的结果生成（模拟外呼产出） ============

function nowLabel(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function metaOf(r: AgentResident): string {
  return `${r.gender === "male" ? "男" : "女"} · ${r.age}岁 · ${r.diseases.join("、")}`;
}

export function generateResults(plan: AgentPlan, taskName: string): TaskResult[] {
  const time = nowLabel();
  const results: TaskResult[] = [];
  let refusedUsed = false;
  let unreachableUsed = 0;
  let appointmentUsed = 0;

  const isChronic =
    plan.skill.id === "sk_chronic" ||
    plan.skill.id === "sk_hypertension" ||
    plan.skill.id === "sk_diabetes";

  const visitTime =
    plan.variables.visit_time ||
    plan.timeLabel ||
    (plan.skill.id === "sk_diabetes"
      ? "本周上午（请 10 点前到）"
      : plan.skill.id === "sk_hypertension"
        ? "本周下午"
        : "本周工作日");
  const visitPlace = plan.variables.visit_place || "社区随访点";

  plan.residents.forEach((r, idx) => {
    const uid = `res_${Date.now()}_${idx}`;
    const h = r.gender === "male" ? "大伯" : "阿姨";
    const greet = `${r.name.substring(0, 1)}${h}您好`;

    // 慢病邀约漏斗：未接 / 拒接 / 拒绝来 / 答应来
    if (isChronic) {
      if (idx % 7 === 0 && unreachableUsed < 2) {
        unreachableUsed += 1;
        results.push({
          id: uid,
          taskName,
          residentName: r.name,
          residentMeta: metaOf(r),
          tier: "followup",
          followupKind: "unreachable",
          callOutcome: "no_answer",
          arrivalStatus: "not_applicable",
          reason: "振铃未接听，需下一轮追打",
          keyInfo: ["未接听", `轮次可追打`, visitPlace],
          suggestion: "纳入下一轮未打优先队列，换时段再拨",
          transcript: [
            { role: "agent", text: `${greet}，我是社区卫生服务中心的小康…` },
            { role: "resident", text: "（未接听）" },
          ],
          time,
        });
        return;
      }

      if (idx % 7 === 3 && unreachableUsed < 3) {
        unreachableUsed += 1;
        results.push({
          id: uid,
          taskName,
          residentName: r.name,
          residentMeta: metaOf(r),
          tier: "followup",
          followupKind: "unreachable",
          callOutcome: "rejected_call",
          arrivalStatus: "not_applicable",
          reason: "拒接来电",
          keyInfo: ["拒接", "需人工或短信补触达"],
          suggestion: "可改短信提醒或家属号码，纳入下一轮",
          transcript: [
            { role: "agent", text: `${greet}，我是社区…` },
            { role: "resident", text: "（拒接）" },
          ],
          time,
        });
        return;
      }

      if (!refusedUsed && r.tags.some((t) => /独居|重听|重点/.test(t))) {
        refusedUsed = true;
        const refuseReason =
          /独居/.test(r.tags.join("")) ? "busy" : /重听/.test(r.tags.join("")) ? "unwilling" : "self_test_home";
        const reasonText =
          refuseReason === "busy"
            ? "表示这段时间忙，暂不方便来"
            : refuseReason === "self_test_home"
              ? "表示在家自测过了，不想再跑一趟"
              : "明确表示不想来站";
        results.push({
          id: uid,
          taskName,
          residentName: r.name,
          residentMeta: metaOf(r),
          tier: "followup",
          followupKind: "refused",
          callOutcome: "refused",
          refuseReason,
          arrivalStatus: "not_applicable",
          reason: reasonText,
          keyInfo: ["已接通", "拒绝到站", `原因：${reasonText}`],
          suggestion: "已做不超过两轮柔性劝导；仍拒绝则记入未到原因，供领导汇总",
          transcript: [
            {
              role: "agent",
              text: `${greet}，最近血压血糖还好吗？本季度该到${visitPlace}做个随访面访，${visitTime}方便吗？`,
            },
            { role: "resident", text: reasonText + "。" },
            {
              role: "agent",
              text: "理解您。面访很快，也是为您好，站里季度工作也要达标。您再考虑一下？",
            },
            { role: "resident", text: "还是先不来了，谢谢。" },
            {
              role: "agent",
              text: "好的，不打扰了。以后有需要随时打社区电话。",
            },
          ],
          time,
        });
        return;
      }

      // 默认：答应来站（部分只答应、未约具体时段）
      appointmentUsed += 1;
      const hasSlot = Boolean(visitTime?.trim()) && idx % 5 !== 0;
      results.push({
        id: uid,
        taskName,
        residentName: r.name,
        residentMeta: metaOf(r),
        tier: "appointment",
        callOutcome: "agreed",
        arrivalStatus: "awaiting",
        ...(hasSlot ? { agreedSlot: visitTime } : {}),
        reason: hasSlot
          ? `已答应到${visitPlace}面访（${visitTime}）`
          : `已答应到${visitPlace}面访（时段待定）`,
        keyInfo: hasSlot
          ? ["已接通", "答应到站", visitTime, visitPlace]
          : ["已接通", "答应到站", "时段待定", visitPlace],
        suggestion: "到站后在居民画像点「确认到场」并填写国家随访表",
        transcript: [
          {
            role: "agent",
            text: hasSlot
              ? `${greet}，我是社区小康。最近身体还好吗？本季度随访想请您${visitTime}到${visitPlace}面访测一测、填个表。`
              : `${greet}，我是社区小康。最近身体还好吗？本季度随访想请您到${visitPlace}面访测一测、填个表，具体时间您方便再定。`,
          },
          {
            role: "resident",
            text: hasSlot ? "可以，我抽空过去。" : "行，我尽量过来，时间回头说。",
          },
          {
            role: "agent",
            text: hasSlot
              ? "好的，我帮您记下了。到了跟工作人员说一声就行，祝您健康。"
              : "好的，您定好时间跟我们说一声，到了跟工作人员说一声就行。",
          },
        ],
        time,
        ...(hasSlot
          ? {
              appointment: {
                date: visitTime,
                dept: visitPlace,
                confirmed: false,
              },
            }
          : {}),
      });
      return;
    }

    const wantsAppointment =
      (plan.skill.id === "sk_exam" || plan.skill.id === "sk_vaccine" || plan.skill.id === "sk_abnormal") &&
      appointmentUsed < 2;

    if (wantsAppointment && idx % 2 === 0) {
      appointmentUsed += 1;
      results.push({
        id: uid,
        taskName,
        residentName: r.name,
        residentMeta: metaOf(r),
        tier: "appointment",
        callOutcome: "agreed",
        arrivalStatus: "awaiting",
        reason: `已达成${plan.skill.id === "sk_vaccine" ? "接种" : "就诊"}预约意向，待同步挂号系统确认`,
        keyInfo: ["意愿明确", `预约 ${plan.timeLabel}`, "已宣教注意事项"],
        suggestion: "确认预约后自动推送提醒短信",
        transcript: [
          { role: "agent", text: plan.scriptPreview.replace("…（Agent 将按居民画像动态展开）", "") },
          { role: "resident", text: "可以的，那就帮我约这个时间吧。" },
          { role: "agent", text: "好的，已为您登记，届时请携带身份证和医保卡。" },
        ],
        time,
        appointment: {
          date: plan.timeLabel,
          dept: plan.skill.id === "sk_vaccine" ? "预防接种门诊" : "公卫体检中心",
          confirmed: false,
        },
      });
      return;
    }

    results.push({
      id: uid,
      taskName,
      residentName: r.name,
      residentMeta: metaOf(r),
      tier: "done",
      callOutcome: "other",
      arrivalStatus: "not_applicable",
      keyInfo: ["外呼顺利完成", "已完成通知"],
      suggestion: "无需跟进",
      transcript: [
        { role: "agent", text: plan.scriptPreview.replace("…（Agent 将按居民画像动态展开）", "") },
        { role: "resident", text: "好的，我知道了，谢谢提醒。" },
      ],
      time,
    });
  });

  return results;
}
