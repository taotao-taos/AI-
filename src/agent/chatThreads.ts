import { PERSONA } from "./persona";
import { ChatMessage, ChatThread } from "./types";

export function makeWelcomeMessage(id = "m_welcome"): ChatMessage {
  return {
    id,
    role: "agent",
    kind: "text",
    text: `${PERSONA.nurseName}，我在呢。今天想先打哪一批？跟我说就行，名单和外呼我来弄，您只管拍板——剩下的交给我们，您不用操心。`,
  };
}

export function formatThreadTime(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function titleFromMessages(messages: ChatMessage[], fallback = "新对话"): string {
  const firstUser = messages.find((m): m is Extract<ChatMessage, { role: "user" }> => m.role === "user");
  if (!firstUser) return fallback;
  const t = firstUser.text.trim().replace(/\s+/g, " ");
  return t.length > 28 ? `${t.slice(0, 28)}…` : t;
}

export function previewFromMessages(messages: ChatMessage[]): string | undefined {
  const firstUser = messages.find((m): m is Extract<ChatMessage, { role: "user" }> => m.role === "user");
  return firstUser?.text.trim();
}

export function deriveThreadStatus(_messages: ChatMessage[]): ChatThread["status"] {
  // 外呼结案后仍留在「当前」，不自动归档消失
  return "open";
}

export function createEmptyThread(id?: string): ChatThread {
  const tid = id ?? `chat_${Date.now()}`;
  return {
    id: tid,
    title: "新对话",
    status: "open",
    updatedAt: formatThreadTime(),
    messages: [makeWelcomeMessage(`m_welcome_${tid}`)],
  };
}

export function patchThreadMessages(
  thread: ChatThread,
  nextMessages: ChatMessage[],
  opts?: { forceStatus?: ChatThread["status"] }
): ChatThread {
  return {
    ...thread,
    messages: nextMessages,
    title: titleFromMessages(nextMessages, thread.title),
    preview: previewFromMessages(nextMessages),
    status: opts?.forceStatus ?? deriveThreadStatus(nextMessages),
    updatedAt: formatThreadTime(),
  };
}

/** 演示用：当前对话 + 若干历史对话任务 */
export function createInitialThreads(): { threads: ChatThread[]; activeId: string } {
  const current = createEmptyThread("chat_current");

  const hist1: ChatThread = {
    id: "chat_hist_1",
    title: "通知张大寿、李秀兰做慢病随访",
    status: "closed",
    updatedAt: "08-08 10:22",
    preview: "帮我给张大寿和李秀兰做一次慢病随访",
    messages: [
      makeWelcomeMessage("m_h1_w"),
      { id: "m_h1_u", role: "user", text: "帮我给张大寿和李秀兰做一次慢病随访" },
      {
        id: "m_h1_a",
        role: "agent",
        kind: "text",
        text: "好的，名单和话术我整理好了，那次您已确认开始外呼。",
      },
      {
        id: "m_h1_s",
        role: "agent",
        kind: "summary",
        taskName: "慢病随访 · 张大寿等 2 人",
        total: 2,
        done: 1,
        appointment: 0,
        followup: 1,
      },
    ],
  };

  const hist2: ChatThread = {
    id: "chat_hist_2",
    title: "提醒本月该体检的老年人",
    status: "closed",
    updatedAt: "08-06 15:40",
    preview: "提醒本月该体检的老年人来站体检",
    messages: [
      makeWelcomeMessage("m_h2_w"),
      { id: "m_h2_u", role: "user", text: "提醒本月该体检的老年人来站体检" },
      {
        id: "m_h2_a",
        role: "agent",
        kind: "text",
        text: "体检通知已跑完，结果在任务台账里。",
      },
      {
        id: "m_h2_s",
        role: "agent",
        kind: "summary",
        taskName: "体检通知 · 65岁以上老年人",
        total: 18,
        done: 15,
        appointment: 2,
        followup: 1,
      },
    ],
  };

  const hist3: ChatThread = {
    id: "chat_hist_3",
    title: "流感疫苗到货通知适龄居民",
    status: "closed",
    updatedAt: "08-05 09:12",
    preview: "通知适龄居民流感疫苗到货了",
    messages: [
      makeWelcomeMessage("m_h3_w"),
      { id: "m_h3_u", role: "user", text: "通知适龄居民流感疫苗到货了，周二周四上午可接种" },
      {
        id: "m_h3_a",
        role: "agent",
        kind: "text",
        text: "那轮通知已完成。",
      },
      {
        id: "m_h3_s",
        role: "agent",
        kind: "summary",
        taskName: "疫苗接种提醒 · 适龄居民",
        total: 5,
        done: 5,
        appointment: 0,
        followup: 0,
      },
    ],
  };

  return {
    threads: [current, hist1, hist2, hist3],
    activeId: current.id,
  };
}
