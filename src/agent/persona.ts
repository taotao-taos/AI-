import { AgentResident } from "./types";

/** 小康当前「心情 / 工作状态」——驱动头像动画与文案语气 */
export type PersonaMood = "idle" | "thinking" | "planning" | "calling" | "done" | "alert";

export const PERSONA = {
  name: "小康",
  title: "社区随访专员",
  nurseName: "李医生",
} as const;

export const MOOD_LABEL: Record<PersonaMood, string> = {
  idle: "在线",
  thinking: "稍等下",
  planning: "等你确认",
  calling: "打电话中",
  done: "刚忙完",
  alert: "有几件事",
};

export const THINKING_LINES = [
  "嗯…让我想想怎么筛人群最合适",
  "正在翻居民健康档案，马上就好",
  "对照随访技能库里找最匹配的方案",
  "稍等，我帮您把外呼规划理一理",
];

export const ACK_LINES = [
  "好的李医生，我这就帮您安排！",
  "收到，交给我来处理～",
  "明白，我先帮您把人群和话术理清楚",
];

export const PLAN_READY_LINES = [
  "规划好啦，您过目确认后我就开始打电话",
  "名单和话术我都准备好了，等您点头",
  "这是我拟的外呼方案，觉得 OK 就确认吧",
];

export const CONFIRM_LINES = (total: number, taskName: string) => [
  `好嘞！我现在就开始外呼，一共 ${total} 位居民`,
  `「${taskName}」已启动，我会逐一联系并记录`,
  `电话打出去了，有异常我会第一时间告诉您`,
];

export const DONE_LINES = (agreed: number, needRetry: number) => {
  if (needRetry > 0) {
    return `本轮 ${agreed} 人已答应到站，另有 ${needRetry} 位未接/拒接或拒绝来，可进下一轮追打`;
  }
  return `本轮邀约完成！${agreed} 位居民已答应到站，到场后请在居民画像确认并填表`;
};

export function pickLine(lines: string[], seed = 0) {
  return lines[Math.abs(seed) % lines.length];
}

export function honorific(r: AgentResident) {
  if (r.age >= 70) return r.gender === "male" ? "大伯" : "阿姨";
  if (r.age >= 50) return r.gender === "male" ? "叔叔" : "阿姨";
  if (r.age <= 6) return "家长";
  return r.gender === "male" ? "先生" : "女士";
}

/** 外呼进行中轮换展示的「通话片段」，增强干活感 */
export function getCallSnippet(r: AgentResident, skillName: string, phase: number): string {
  const h = honorific(r);
  const isFd = /家庭医生|家医|签约/.test(skillName);
  const team = r.familyDoctor?.teamName ?? "社区家庭医生团队";
  const lines = isFd
    ? [
        `「${r.name.slice(0, 1)}${h}您好，我是社区医院的小康，代表${team}跟您说两句…」`,
        `「想跟您确认一下家庭医生签约服务，看看您是否方便续约或新签。」`,
        `「签约后我们会按服务包做好随访、用药指导和转诊衔接，不额外收费基础包。」`,
        `「您看本周方便到站签个字确认吗？也可以线上授权续约。」`,
        `「好的，我都记下了，有问题随时找社区站，祝您健康！」`,
      ]
    : [
        `「${r.name.slice(0, 1)}${h}您好，我是社区医院的小康，打扰您半分钟…」`,
        `「看到您有${r.diseases[0] ?? "慢病"}档案，本季度该到站面访随访了。」`,
        `「就问您最近血压血糖感觉还好吗？方便哪天来社区测一测、填个表？」`,
        `「${r.preference.split("·")[0]?.trim() || "我慢慢说"}，面访很快，测完就能走。」`,
        `「好的，我帮您记下了，到了跟工作人员说一声，祝您健康！」`,
      ];
  return lines[phase % lines.length];
}

/** 居民侧轮换应答（演示实时对话感） */
export function getResidentReply(r: AgentResident, phase: number): string {
  const lines = [
    `「嗯，您说。」`,
    `「最近还行，感觉还好。」`,
    `「可以，我抽空到社区。」`,
    `「明天下午我方便。」`,
    `「好，谢谢小康啊。」`,
  ];
  return lines[phase % lines.length];
}

/** 模拟外呼进度：整轮约 20 秒，按人数均分每通间隔 */
export function outboundStepIntervalMs(residentCount: number): number {
  const TARGET_MS = 20_000;
  const MIN_STEP_MS = 4_000;
  const MAX_STEP_MS = 20_000;
  if (residentCount <= 0) return TARGET_MS;
  return Math.min(MAX_STEP_MS, Math.max(MIN_STEP_MS, Math.round(TARGET_MS / residentCount)));
}

export function personaMonologue(mood: PersonaMood, ctx?: { residentName?: string; count?: number }): string {
  switch (mood) {
    case "thinking":
      return pickLine(THINKING_LINES);
    case "planning":
      return pickLine(PLAN_READY_LINES);
    case "alert":
      return ctx?.residentName
        ? `${ctx.residentName} 的情况我先记下了，请您帮忙看一眼`
        : "刚梳理完待办，有几位居民的情况想请您把关";
    case "calling":
      return ctx?.residentName
        ? `嗯，${ctx.residentName} 这边我接着聊，按 TA 的偏好慢慢说`
        : "线路通了，我这就逐一打过去，打完跟您汇报";
    case "done":
      return "刚完成一轮外呼，结果都整理好了";
    default:
      return "有需要随时吩咐，我 24 小时在岗";
  }
}
