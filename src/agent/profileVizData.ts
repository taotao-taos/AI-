import { EnrichedResidentProfile } from "./profileInsights";

export interface SunburstSegment {
  id: string;
  label: string;
  value: number;
  color: string;
  depth: 0 | 1 | 2;
  startAngle: number;
  endAngle: number;
  r0: number;
  r1: number;
}

export interface RadarAxis {
  label: string;
  value: number;
}

const PALETTE = [
  "var(--primary)",
  "oklch(0.65 0.15 180)",
  "oklch(0.72 0.14 250)",
  "oklch(0.75 0.12 145)",
  "oklch(0.68 0.16 55)",
  "oklch(0.62 0.12 320)",
];

function clamp(n: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, n));
}

/** 从画像数据生成雷达图维度 */
export function buildRadarAxes(profile: EnrichedResidentProfile): RadarAxis[] {
  const { resident, extractions, profileScore } = profile;
  const dims = extractions.flatMap((e) => e.dimensions);
  const hasFollowup = extractions.some((e) => e.tier === "followup");
  const hasAppt = extractions.some((e) => e.tier === "appointment");
  const complianceHint = dims.some((d) => /依从|规律|按时/.test(d.value));

  return [
    { label: "画像完整度", value: profileScore },
    {
      label: "对话覆盖",
      value: clamp(extractions.length * 22 + (extractions.length > 0 ? 12 : 0)),
    },
    {
      label: "指标采集",
      value: clamp(18 + dims.length * 10),
    },
    {
      label: "随访配合",
      value: clamp(hasAppt ? 88 : hasFollowup ? 45 : extractions.length ? 72 : 30),
    },
    {
      label: "用药依从",
      value: clamp(complianceHint ? 85 : resident.tags.some((t) => /用药/.test(t)) ? 60 : 50),
    },
    {
      label: "健康稳定",
      value: clamp(hasFollowup ? 35 : hasAppt ? 70 : extractions.length ? 78 : 55),
    },
  ];
}

interface TreeNode {
  id: string;
  label: string;
  color: string;
  children?: { id: string; label: string; value: number }[];
}

/** 构建旭日图层级 */
export function buildSunburstTree(profile: EnrichedResidentProfile): TreeNode[] {
  const { resident, extractions, derivedTags } = profile;
  const latest = extractions[0];

  return [
    {
      id: "base",
      label: "建档基础",
      color: PALETTE[0],
      children: [
        ...resident.diseases.map((d, i) => ({ id: `dis_${i}`, label: d, value: 1 })),
        { id: "cycle", label: `随访${resident.followCycle}`, value: 1 },
        ...resident.tags.slice(0, 3).map((t, i) => ({ id: `tag_${i}`, label: t, value: 1 })),
      ],
    },
    {
      id: "dialogue",
      label: "对话提取",
      color: PALETTE[1],
      children:
        latest?.dimensions.slice(0, 6).map((d, i) => ({
          id: `dim_${i}`,
          label: d.label.length > 6 ? `${d.label.slice(0, 5)}…` : d.label,
          value: 1,
        })) ?? [{ id: "empty", label: "待外呼积累", value: 1 }],
    },
    {
      id: "ai",
      label: "AI 标签",
      color: PALETTE[2],
      children:
        derivedTags.length > 0
          ? derivedTags.slice(0, 5).map((t, i) => ({
              id: `ai_${i}`,
              label: t.length > 8 ? `${t.slice(0, 7)}…` : t,
              value: 1,
            }))
          : [{ id: "ai_empty", label: "暂无", value: 1 }],
    },
  ];
}

export function flattenSunburst(
  tree: TreeNode[],
  cx: number,
  cy: number,
  rInner: number,
  rMid: number,
  rOuter: number
): SunburstSegment[] {
  const segments: SunburstSegment[] = [];
  const totalBranches = tree.length;
  const full = Math.PI * 2;

  tree.forEach((branch, bi) => {
    const branchStart = (bi / totalBranches) * full - Math.PI / 2;
    const branchEnd = ((bi + 1) / totalBranches) * full - Math.PI / 2;

    segments.push({
      id: branch.id,
      label: branch.label,
      value: branch.children?.length ?? 1,
      color: branch.color,
      depth: 1,
      startAngle: branchStart,
      endAngle: branchEnd,
      r0: rInner,
      r1: rMid,
    });

    const leaves = branch.children ?? [];
    const leafTotal = leaves.reduce((s, l) => s + l.value, 0) || 1;
    let cursor = branchStart;

    leaves.forEach((leaf) => {
      const span = ((leaf.value / leafTotal) * (branchEnd - branchStart));
      segments.push({
        id: `${branch.id}_${leaf.id}`,
        label: leaf.label,
        value: leaf.value,
        color: branch.color,
        depth: 2,
        startAngle: cursor,
        endAngle: cursor + span,
        r0: rMid,
        r1: rOuter,
      });
      cursor += span;
    });
  });

  segments.push({
    id: "core",
    label: "画像",
    value: 1,
    color: "oklch(0.97 0.01 250)",
    depth: 0,
    startAngle: 0,
    endAngle: full,
    r0: 0,
    r1: rInner,
  });

  return segments;
}

export function sunburstPath(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
): string {
  if (r1 <= r0 + 0.5) {
    return "";
  }
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const x0 = cx + r0 * Math.cos(a0);
  const y0 = cy + r0 * Math.sin(a0);
  const x1 = cx + r1 * Math.cos(a0);
  const y1 = cy + r1 * Math.sin(a0);
  const x2 = cx + r1 * Math.cos(a1);
  const y2 = cy + r1 * Math.sin(a1);
  const x3 = cx + r0 * Math.cos(a1);
  const y3 = cy + r0 * Math.sin(a1);

  if (r0 < 1) {
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2} Z`;
  }

  return `M ${x0} ${y0} L ${x1} ${y1} A ${r1} ${r1} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${r0} ${r0} 0 ${large} 0 ${x0} ${y0} Z`;
}

export function radarPolygon(
  cx: number,
  cy: number,
  radius: number,
  axes: RadarAxis[],
  scale = 1
): string {
  const n = axes.length;
  if (n === 0) return "";
  const step = (Math.PI * 2) / n;
  const points = axes.map((a, i) => {
    const ang = i * step - Math.PI / 2;
    const r = (a.value / 100) * radius * scale;
    return `${cx + r * Math.cos(ang)},${cy + r * Math.sin(ang)}`;
  });
  return points.join(" ");
}

export { PALETTE };
