import { AGENT_SKILLS, QUICK_COMMANDS } from "./data";
import { Skill } from "./types";

/** 可搜索的业务模块（场景 + 技能） */
export interface WorkbenchModule {
  id: string;
  label: string;
  category: string;
  command: string;
  keywords: string[];
  kind: "scene" | "skill";
  sceneKey?: "chronic" | "exam" | "vaccine" | "abnormal";
  skillId?: string;
}

const SCENE_MODULES: WorkbenchModule[] = [
  {
    id: "scene_chronic",
    label: "慢病随访",
    category: "快捷场景",
    command: QUICK_COMMANDS[1],
    keywords: ["慢病", "高血压", "糖尿病", "随访", "建档"],
    kind: "scene",
    sceneKey: "chronic",
  },
  {
    id: "scene_exam",
    label: "体检通知",
    category: "快捷场景",
    command: QUICK_COMMANDS[0],
    keywords: ["体检", "筛查", "检查", "辖区", "全部", "免费体检"],
    kind: "scene",
    sceneKey: "exam",
  },
  {
    id: "scene_vaccine",
    label: "疫苗提醒",
    category: "快捷场景",
    command: QUICK_COMMANDS[2],
    keywords: ["疫苗", "接种", "流感", "儿童"],
    kind: "scene",
    sceneKey: "vaccine",
  },
  {
    id: "scene_abnormal",
    label: "异常复诊",
    category: "快捷场景",
    command: QUICK_COMMANDS[3],
    keywords: ["异常", "复诊", "血糖", "血压", "复查"],
    kind: "scene",
    sceneKey: "abnormal",
  },
];

const SKILL_COMMANDS: Record<string, string> = {
  sk_chronic: "给辖区内慢病建档患者做一轮定期随访",
  sk_diabetes: "给辖区内糖尿病患者做一轮血糖随访",
  sk_hypertension: "给65岁以上高血压老人做本月随访",
  sk_exam: "通知辖区内所有建档居民来社区参加免费健康体检",
  sk_vaccine: "提醒适龄儿童和老人流感疫苗接种安排",
  sk_child: "跟进本社区儿童保健与免疫接种进度",
  sk_postpartum: "对近期产妇开展产后访视电话随访",
  sk_abnormal: "对检验异常指标的居民发起复诊劝导",
  sk_education: "向目标人群开展慢病健康宣教通知",
  sk_family_doctor: "对即将到期的重点人群做家庭医生续约回访",
};

/** 全部可检索模块 */
export function buildModuleCatalog(skills: Skill[] = AGENT_SKILLS): WorkbenchModule[] {
  const skillModules: WorkbenchModule[] = skills.map((s) => ({
    id: s.id,
    label: s.name,
    category: s.category,
    command: SKILL_COMMANDS[s.id] ?? `使用${s.name}技能安排一轮外呼`,
    keywords: [...s.keywords, s.category, s.name, ...s.collects.slice(0, 2)],
    kind: "skill" as const,
    skillId: s.id,
  }));
  return [...SCENE_MODULES, ...skillModules];
}

function norm(s: string) {
  return s.toLowerCase().replace(/\s/g, "");
}

/** 按关键词检索模块 */
export function searchModules(query: string, skills?: Skill[]): WorkbenchModule[] {
  const q = norm(query.trim());
  if (!q) return [];

  const catalog = buildModuleCatalog(skills);
  const scored = catalog
    .map((m) => {
      let score = 0;
      const label = norm(m.label);
      const category = norm(m.category);
      const command = norm(m.command);

      if (label.includes(q)) score += 10;
      if (label.startsWith(q)) score += 8;
      if (category.includes(q)) score += 5;
      if (command.includes(q)) score += 4;

      for (const kw of m.keywords) {
        const k = norm(kw);
        if (k.includes(q) || q.includes(k)) score += 3;
      }

      return { m, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map(({ m }) => m).slice(0, 8);
}

export { SCENE_MODULES };
