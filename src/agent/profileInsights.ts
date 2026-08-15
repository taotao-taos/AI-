import { AgentResident, TaskResult } from "./types";

/** 单条外呼对话提取出的画像维度 */
export interface ProfileDimension {
  label: string;
  value: string;
  source: "dialogue" | "inference";
}

/** 一次外呼对话对画像的贡献 */
export interface CallProfileExtraction {
  id: string;
  callTime: string;
  taskName: string;
  tier?: TaskResult["tier"];
  dimensions: ProfileDimension[];
  transcript: TaskResult["transcript"];
  appointment?: TaskResult["appointment"];
  suggestion?: string;
}

/** 区域名单汇总 */
export interface RegionalRoster {
  district: string;
  rosterCount: number;
  profiledCount: number;
  lastCallAt?: string;
}

/** enriched 居民画像视图 */
export interface EnrichedResidentProfile {
  resident: AgentResident;
  extractions: CallProfileExtraction[];
  derivedTags: string[];
  lastCallAt?: string;
  /** 0–100，基于对话提取覆盖度 */
  profileScore: number;
}

/** 画像快照中的单条可展示指标 */
export interface ProfileMetric {
  label: string;
  value: string;
  source: "dialogue" | "inference" | "record";
  updatedAt: string;
}

/** 需护士关注的事项 */
export interface ProfileFocus {
  level: "info" | "watch" | "urgent";
  title: string;
  detail: string;
  from: string;
}

/** 一页看清的完整画像快照 */
export interface ResidentProfileSnapshot {
  riskLevel: "normal" | "watch" | "urgent";
  riskLabel: string;
  metrics: ProfileMetric[];
  focusItems: ProfileFocus[];
  pendingAppointment?: { date: string; dept: string; confirmed: boolean; taskName: string };
  callCount: number;
  recordCount: number;
  tagCount: number;
  latestSummary?: string;
  latestSuggestion?: string;
}

function matchResultToResident(resident: AgentResident, result: TaskResult): boolean {
  const base = result.residentName.replace(/（.*?）|\(.*?\)/g, "").trim();
  return base === resident.name || result.residentName.startsWith(resident.name);
}

function keyInfoToDimensions(keyInfo: string[], reason?: string): ProfileDimension[] {
  const dims: ProfileDimension[] = keyInfo.map((k) => {
    const sep = k.indexOf(" ");
    if (sep > 0 && /[\d.]/.test(k)) {
      return { label: k.slice(0, sep), value: k.slice(sep + 1), source: "dialogue" as const };
    }
    return { label: "随访要点", value: k, source: "dialogue" as const };
  });
  if (reason) {
    dims.unshift({ label: "主诉/结论", value: reason, source: "inference" });
  }
  return dims;
}

function historyToExtraction(
  resident: AgentResident,
  h: AgentResident["history"][number],
  idx: number
): CallProfileExtraction {
  return {
    id: `hist_${resident.id}_${idx}`,
    callTime: h.date,
    taskName: h.skill,
    dimensions: [{ label: "随访摘要", value: h.summary, source: "dialogue" }],
    transcript: [
      { role: "agent", text: `（历史归档）${h.skill}随访记录` },
      { role: "resident", text: h.summary },
    ],
  };
}

function resultToExtraction(result: TaskResult): CallProfileExtraction {
  return {
    id: result.id,
    callTime: result.time,
    taskName: result.taskName,
    tier: result.tier,
    dimensions: keyInfoToDimensions(result.keyInfo, result.reason),
    transcript: result.transcript,
    appointment: result.appointment,
    suggestion: result.suggestion,
  };
}

export function buildRegionalRosters(
  residents: AgentResident[],
  results: TaskResult[]
): RegionalRoster[] {
  const districts = Array.from(new Set(residents.map((r) => r.district)));
  return districts.map((district) => {
    const roster = residents.filter((r) => r.district === district);
    const profiled = roster.filter((r) =>
      results.some((res) => matchResultToResident(r, res))
    );
    const times = profiled
      .flatMap((r) => results.filter((res) => matchResultToResident(r, res)).map((x) => x.time))
      .sort()
      .reverse();
    return {
      district,
      rosterCount: roster.length,
      profiledCount: profiled.length,
      lastCallAt: times[0],
    };
  });
}

export function enrichResidentProfile(
  resident: AgentResident,
  results: TaskResult[]
): EnrichedResidentProfile {
  const callResults = results
    .filter((r) => matchResultToResident(resident, r))
    .sort((a, b) => b.time.localeCompare(a.time));

  const fromCalls = callResults.map(resultToExtraction);
  const fromHistory = resident.history.map((h, i) => historyToExtraction(resident, h, i));

  const extractions = [...fromCalls, ...fromHistory].sort((a, b) =>
    b.callTime.localeCompare(a.callTime)
  );

  const derivedTags = Array.from(
    new Set([
      ...callResults.flatMap((r) => r.keyInfo),
      ...(callResults.some((r) => r.tier === "followup") ? ["需重点关注"] : []),
      ...(callResults.some((r) => r.tier === "appointment") ? ["有预约意向"] : []),
    ])
  ).slice(0, 8);

  const dimCount = extractions.reduce((n, e) => n + e.dimensions.length, 0);
  const profileScore = Math.min(
    100,
    extractions.length === 0 ? 15 : 20 + dimCount * 8 + (fromCalls.length > 0 ? 20 : 0)
  );

  return {
    resident,
    extractions,
    derivedTags,
    lastCallAt: fromCalls[0]?.callTime ?? extractions[0]?.callTime,
    profileScore,
  };
}

export function enrichAllProfiles(
  residents: AgentResident[],
  results: TaskResult[]
): EnrichedResidentProfile[] {
  return residents.map((r) => enrichResidentProfile(r, results));
}

const METRIC_LABEL_PRIORITY = [
  /血压|血糖|糖化|体重|心率|体温|血红蛋白|胆固醇/i,
  /主诉|结论|摘要|症状|用药|依从/i,
];

function metricSortScore(label: string): number {
  const idx = METRIC_LABEL_PRIORITY.findIndex((re) => re.test(label));
  return idx === -1 ? 99 : idx;
}

function mergeLatestMetrics(extractions: CallProfileExtraction[]): ProfileMetric[] {
  const map = new Map<string, ProfileMetric>();
  for (const ext of extractions) {
    for (const d of ext.dimensions) {
      if (!map.has(d.label)) {
        map.set(d.label, {
          label: d.label,
          value: d.value,
          source: d.source,
          updatedAt: ext.callTime,
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => metricSortScore(a.label) - metricSortScore(b.label));
}

function inferRiskLevel(resident: AgentResident, extractions: CallProfileExtraction[]): {
  level: ResidentProfileSnapshot["riskLevel"];
  label: string;
} {
  if (extractions.some((e) => e.tier === "followup")) {
    return { level: "urgent", label: "需人工跟进" };
  }
  if (
    resident.tags.some((t) => /重点|波动|高危|独居|重听/.test(t)) ||
    extractions.some((e) => e.tier === "appointment" && !e.id.startsWith("hist_"))
  ) {
    return { level: "watch", label: "持续关注" };
  }
  return { level: "normal", label: "状态平稳" };
}

function buildFocusItems(extractions: CallProfileExtraction[]): ProfileFocus[] {
  const items: ProfileFocus[] = [];
  for (const ext of extractions) {
    const reason = ext.dimensions.find((d) => d.label === "主诉/结论")?.value;
    if (ext.tier === "followup" && reason) {
      items.push({
        level: "urgent",
        title: "需跟进",
        detail: reason,
        from: `${ext.callTime} · ${ext.taskName}`,
      });
      break;
    }
  }
  for (const ext of extractions) {
    if (ext.tier === "appointment") {
      const appt = ext.dimensions.find((d) => /预约/.test(d.label) || /预约/.test(d.value));
      items.push({
        level: "info",
        title: "预约事项",
        detail: appt?.value ?? ext.dimensions.map((d) => d.value).slice(0, 2).join("；"),
        from: `${ext.callTime} · ${ext.taskName}`,
      });
      break;
    }
  }
  const latest = extractions.find((e) => !e.id.startsWith("hist_")) ?? extractions[0];
  if (latest && items.length === 0) {
    const summary = latest.dimensions.find((d) => /摘要|结论|主诉/.test(d.label))?.value;
    if (summary) {
      items.push({
        level: "info",
        title: "最近随访",
        detail: summary,
        from: `${latest.callTime} · ${latest.taskName}`,
      });
    }
  }
  return items.slice(0, 3);
}

/** 聚合为「一页看清」的完整画像快照 */
export function buildProfileSnapshot(profile: EnrichedResidentProfile): ResidentProfileSnapshot {
  const { resident, extractions, derivedTags } = profile;
  const callExtractions = extractions.filter((e) => !e.id.startsWith("hist_"));
  const historyExtractions = extractions.filter((e) => e.id.startsWith("hist_"));
  const { level, label } = inferRiskLevel(resident, extractions);

  const recordMetrics: ProfileMetric[] = historyExtractions.slice(0, 2).map((h) => ({
    label: h.taskName,
    value: h.dimensions[0]?.value ?? "—",
    source: "record" as const,
    updatedAt: h.callTime,
  }));

  const dialogueMetrics = mergeLatestMetrics(callExtractions.length > 0 ? callExtractions : extractions);
  const fd = resident.familyDoctor;
  const fdMetrics: ProfileMetric[] = fd
    ? [
        {
          label: "家医签约",
          value:
            fd.status === "signed"
              ? "已签约"
              : fd.status === "pending_renew"
                ? "待续约"
                : "未签约",
          source: "record",
          updatedAt: fd.lastServiceAt ?? fd.expireAt ?? fd.signedAt ?? "—",
        },
        {
          label: "责任团队",
          value: fd.teamName,
          source: "record",
          updatedAt: fd.signedAt ?? "—",
        },
        {
          label: "服务包",
          value: fd.packageName,
          source: "record",
          updatedAt: fd.expireAt ? `有效期至 ${fd.expireAt}` : "—",
        },
      ]
    : [];

  const metrics = [
    ...fdMetrics,
    ...dialogueMetrics,
    ...recordMetrics.filter((r) => !dialogueMetrics.some((d) => d.label === r.label)),
  ]
    .filter((m, i, arr) => arr.findIndex((x) => x.label === m.label) === i)
    .slice(0, 8);

  const latestCall = callExtractions[0];
  const pendingApptExt = callExtractions.find((e) => e.appointment && !e.appointment.confirmed);

  const fdFocus =
    fd?.status === "pending_renew"
      ? [
          {
            level: "watch" as const,
            title: "家庭医生待续约",
            detail: `${fd.packageName}将于 ${fd.expireAt ?? "近期"} 到期，建议纳入续约回访`,
            from: fd.teamName,
          },
        ]
      : fd?.status === "unsigned" &&
          (resident.age >= 65 || resident.diseases.some((d) => /高血压|糖尿病|冠心病/.test(d)))
        ? [
            {
              level: "watch" as const,
              title: "重点人群未签约",
              detail: "属国家家医重点人群口径，建议动员有效签约并匹配责任团队",
              from: "家庭医生签约",
            },
          ]
        : [];

  return {
    riskLevel: level,
    riskLabel: label,
    metrics,
    focusItems: [...fdFocus, ...buildFocusItems(extractions)].slice(0, 4),
    pendingAppointment: pendingApptExt?.appointment
      ? {
          date: pendingApptExt.appointment.date,
          dept: pendingApptExt.appointment.dept,
          confirmed: pendingApptExt.appointment.confirmed,
          taskName: pendingApptExt.taskName,
        }
      : undefined,
    callCount: callExtractions.length,
    recordCount: historyExtractions.length,
    tagCount: derivedTags.length + resident.tags.length,
    latestSummary: latestCall?.dimensions.find((d) => /主诉|结论|摘要/.test(d.label))?.value,
    latestSuggestion: latestCall?.suggestion,
  };
}

/** 体征读数状态 */
export type VitalStatus = "good" | "watch" | "alert" | "unknown";

/** Apple Health 式体征卡片数据 */
export interface VitalCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  status: VitalStatus;
  statusText: string;
  comparison?: string;
  trend: number[];
  normalRange: string;
}

/** 公卫采集维度覆盖 */
export interface CollectCoverageItem {
  dimension: string;
  collected: boolean;
  lastValue?: string;
  lastAt?: string;
}

/** 一句话画像叙事 */
export interface ProfileNarrative {
  headline: string;
  subline: string;
}

const DISEASE_SKILL_COLLECTS: Record<string, string[]> = {
  糖尿病: ["空腹/餐后血糖", "用药依从性", "并发症症状", "饮食运动情况"],
  高血压: ["血压数值", "服药依从性", "药物副作用", "头晕/心悸症状"],
  高血脂: ["血压数值", "服药依从性", "饮食运动情况"],
  计划免疫: ["接种意愿", "近期健康状况", "过敏史"],
  孕产: ["产妇恢复情况", "情绪状态", "母乳喂养"],
  家医: ["签约/续约意愿", "服务包知晓", "责任团队确认", "近次履约感受", "满意度"],
};

function matchCollectDimensions(resident: AgentResident): string[] {
  const dims = new Set<string>();
  for (const d of resident.diseases) {
    if (/糖尿病/.test(d)) DISEASE_SKILL_COLLECTS.糖尿病.forEach((x) => dims.add(x));
    if (/高血压/.test(d)) DISEASE_SKILL_COLLECTS.高血压.forEach((x) => dims.add(x));
    if (/高血脂/.test(d)) DISEASE_SKILL_COLLECTS.高血脂.forEach((x) => dims.add(x));
    if (/免疫|疫苗/.test(d)) DISEASE_SKILL_COLLECTS.计划免疫.forEach((x) => dims.add(x));
    if (/孕|产/.test(d)) DISEASE_SKILL_COLLECTS.孕产.forEach((x) => dims.add(x));
  }
  // 重点人群或已有家医档案时，纳入签约履约采集维度
  if (
    resident.familyDoctor ||
    resident.age >= 65 ||
    resident.diseases.some((d) => /高血压|糖尿病|冠心病|孕产|免疫/.test(d))
  ) {
    DISEASE_SKILL_COLLECTS.家医.forEach((x) => dims.add(x));
  }
  if (dims.size === 0) {
    ["随访配合", "用药依从", "主诉症状", "生活方式"].forEach((x) => dims.add(x));
  }
  return Array.from(dims);
}

function dimMatchesCollect(collect: string, label: string, value: string): boolean {
  const text = `${label} ${value}`;
  const keys: Record<string, RegExp> = {
    "空腹/餐后血糖": /血糖|糖化/i,
    用药依从性: /用药|服药|依从/i,
    并发症症状: /并发症|症状|胸闷|头晕|足麻|憋醒/i,
    饮食运动情况: /饮食|运动|胃口|食疗/i,
    血压数值: /血压|\d+\/\d+/i,
    服药依从性: /用药|服药|依从|规律/i,
    药物副作用: /副作用|不适/i,
    "头晕/心悸症状": /头晕|心悸|胸闷|憋醒/i,
    接种意愿: /接种|疫苗|意愿/i,
    近期健康状况: /健康|发热|感冒/i,
    过敏史: /过敏/i,
    产妇恢复情况: /恢复|恶露/i,
    情绪状态: /情绪|抑郁/i,
    母乳喂养: /母乳|喂养/i,
    "签约/续约意愿": /签约|续约|意愿/i,
    服务包知晓: /服务包|知晓|权益/i,
    责任团队确认: /团队|责任医生|家医/i,
    近次履约感受: /履约|服务感受|上门|咨询/i,
    满意度: /满意|评价/i,
  };
  return keys[collect]?.test(text) ?? collect.split(/[/、]/).some((k) => text.includes(k.trim()));
}

function parseGlucose(text: string): number | null {
  const m = text.match(/血糖\s*([\d.]+)/);
  return m ? parseFloat(m[1]) : null;
}

function parseBp(text: string): { sys: number; dia: number } | null {
  const m = text.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
  return m ? { sys: parseInt(m[1], 10), dia: parseInt(m[2], 10) } : null;
}

function glucoseStatus(v: number): { status: VitalStatus; text: string } {
  if (v < 7) return { status: "good", text: "控制良好" };
  if (v < 10) return { status: "watch", text: "偏高需关注" };
  return { status: "alert", text: "明显偏高" };
}

function bpStatus(sys: number): { status: VitalStatus; text: string } {
  if (sys < 140) return { status: "good", text: "达标" };
  if (sys < 160) return { status: "watch", text: "偏高" };
  return { status: "alert", text: "明显偏高" };
}

/** 从外呼记录提取体征卡片（大数字 + 对比 + 趋势） */
export function buildVitalCards(profile: EnrichedResidentProfile): VitalCard[] {
  const cards: VitalCard[] = [];
  const texts = profile.extractions.flatMap((e) =>
    e.dimensions.map((d) => ({ text: `${d.label} ${d.value}`, time: e.callTime }))
  );

  const glucoseSeries: { v: number; time: string }[] = [];
  const bpSeries: { sys: number; dia: number; time: string }[] = [];

  for (const { text, time } of texts) {
    const g = parseGlucose(text);
    if (g != null) glucoseSeries.push({ v: g, time });
    const bp = parseBp(text);
    if (bp) bpSeries.push({ sys: bp.sys, dia: bp.dia, time });
  }

  if (glucoseSeries.length > 0) {
    const latest = glucoseSeries[0];
    const prev = glucoseSeries[1];
    const { status, text } = glucoseStatus(latest.v);
    cards.push({
      id: "glucose",
      label: "空腹血糖",
      value: String(latest.v),
      unit: "mmol/L",
      status,
      statusText: text,
      comparison: prev
        ? `${latest.v > prev.v ? "较上次升高" : latest.v < prev.v ? "较上次下降" : "与上次持平"} ${Math.abs(latest.v - prev.v).toFixed(1)}`
        : glucoseSeries.length > 1
          ? `共采集 ${glucoseSeries.length} 次`
          : undefined,
      trend: [...glucoseSeries].reverse().slice(-6).map((x) => x.v),
      normalRange: "个人目标 < 7.0",
    });
  }

  if (bpSeries.length > 0) {
    const latest = bpSeries[0];
    const { status, text } = bpStatus(latest.sys);
    const prev = bpSeries[1];
    cards.push({
      id: "bp",
      label: "血压",
      value: `${latest.sys}/${latest.dia}`,
      unit: "mmHg",
      status,
      statusText: text,
      comparison: prev
        ? `收缩压较上次${prev.sys > latest.sys ? "下降" : prev.sys < latest.sys ? "上升" : "持平"} ${Math.abs(latest.sys - prev.sys)}`
        : undefined,
      trend: [...bpSeries].reverse().slice(-6).map((x) => x.sys),
      normalRange: "目标 < 140/90",
    });
  }

  const complianceText = texts.find((t) => /规律|按时|依从|漏服/.test(t.text))?.text;
  if (complianceText) {
    const good = /规律|按时|良好|天天/.test(complianceText);
    const bad = /漏服|不规律|抗拒/.test(complianceText);
    cards.push({
      id: "compliance",
      label: "用药依从",
      value: good ? "规律" : bad ? "待改善" : "一般",
      status: good ? "good" : bad ? "alert" : "watch",
      statusText: good ? "配合良好" : bad ? "需重点宣教" : "持续关注",
      comparison: complianceText.slice(0, 24),
      trend: [],
      normalRange: "每日按时服药",
    });
  }

  return cards.slice(0, 3);
}

/** 采集维度覆盖清单（百度灵医 / 公卫档案思路） */
export function buildCollectCoverage(profile: EnrichedResidentProfile): CollectCoverageItem[] {
  const expected = matchCollectDimensions(profile.resident);
  return expected.map((dimension) => {
    let lastValue: string | undefined;
    let lastAt: string | undefined;
    for (const ext of profile.extractions) {
      for (const d of ext.dimensions) {
        if (dimMatchesCollect(dimension, d.label, d.value)) {
          lastValue = d.value;
          lastAt = ext.callTime;
          break;
        }
      }
      if (lastValue) break;
    }
    return { dimension, collected: !!lastValue, lastValue, lastAt };
  });
}

/** 一句话摘要（Apple Health Daily Summary 思路） */
export function buildProfileNarrative(
  profile: EnrichedResidentProfile,
  snapshot: ResidentProfileSnapshot
): ProfileNarrative {
  const vitals = buildVitalCards(profile);
  const coverage = buildCollectCoverage(profile);
  const collected = coverage.filter((c) => c.collected).length;
  const total = coverage.length;

  const parts: string[] = [];
  if (snapshot.riskLevel === "urgent") {
    parts.push(snapshot.latestSummary ?? "有异常需护士跟进");
  } else if (vitals.some((v) => v.status === "alert")) {
    parts.push(vitals.find((v) => v.status === "alert")!.label + "需关注");
  } else if (vitals.some((v) => v.status === "good")) {
    parts.push("主要指标控制尚可");
  } else if (profile.extractions.length === 0) {
    parts.push("档案已建，等待首次外呼采集");
  } else {
    parts.push("随访信息已更新");
  }

  if (snapshot.pendingAppointment) parts.push("有待确认预约");
  if (vitals.find((v) => v.id === "compliance")?.status === "good") parts.push("用药依从良好");

  const headline = parts.slice(0, 2).join("，") + "。";
  const subline =
    profile.extractions.length === 0
      ? `画像完整度 ${profile.profileScore}% · 建议安排首次 AI 随访`
      : `已采集 ${collected}/${total} 项维度 · 画像完整度 ${profile.profileScore}% · ${snapshot.riskLabel}`;

  return { headline, subline };
}
