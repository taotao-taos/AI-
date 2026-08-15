import { PersonaMood } from "./persona";

/** 小康形象 —— 按 mood 切图 */
export const PERSONA_IMAGES: Record<PersonaMood, string> = {
  idle: "/avatars/xiaokang-hero.png",
  thinking: "/avatars/xiaokang-working.png",
  planning: "/avatars/xiaokang-listening.png",
  calling: "/avatars/xiaokang-busy.png",
  done: "/avatars/xiaokang.png",
  alert: "/avatars/xiaokang-listening.png",
};

export const PERSONA_LISTENING = "/avatars/xiaokang-listening.png";

/** 工作台外呼氛围条头像 */
export const PERSONA_CALL_LIVE = "/avatars/xiaokang-call-live.jpg?v=2";

/** 现场侧栏：图生视频「干活中」循环（优先 mp4，无则回退静图） */
export const PERSONA_WORK_LOOP_VIDEO = "/avatars/xiaokang-work-loop.mp4?v=3";
export const PERSONA_WORK_LOOP_POSTER = "/avatars/xiaokang-call-live.jpg?v=2";
/** @deprecated 伪动图占位，有 mp4 后不再使用 */
export const PERSONA_WORK_LOOP = PERSONA_WORK_LOOP_POSTER;

export function personaImageForMood(mood: PersonaMood): string {
  const src = PERSONA_IMAGES[mood];
  return src;
}

/** 技能 3D 图标 */
export const SKILL_ICONS: Record<string, string> = {
  sk_chronic: "/skills/sk_hypertension.png",
  sk_diabetes: "/skills/sk_diabetes.png",
  sk_hypertension: "/skills/sk_hypertension.png",
  sk_exam: "/skills/sk_exam.png",
  sk_vaccine: "/skills/sk_vaccine.png",
  sk_child: "/skills/sk_child.png",
  sk_postpartum: "/skills/sk_postpartum.png",
  sk_abnormal: "/skills/sk_abnormal.png",
  sk_education: "/skills/sk_education.png",
  sk_family_doctor: "/skills/sk_education.png",
};

/** Hero 快捷场景 */
export const SCENE_ICONS: Record<string, string> = {
  chronic: "/scenes/scene_chronic.png",
  exam: "/scenes/scene_exam.png",
  vaccine: "/scenes/scene_vaccine.png",
  abnormal: "/scenes/scene_abnormal.png",
};
