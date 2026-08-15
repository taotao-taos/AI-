import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { TooltipProvider } from "@/src/components/ui/tooltip";
import { AGENT_RESIDENTS, AGENT_SKILLS, INITIAL_RESULTS, INITIAL_TASKS } from "./agent/data";
import {
  createEmptyThread,
  createInitialThreads,
  makeWelcomeMessage,
  patchThreadMessages,
} from "./agent/chatThreads";
import { generateResults, parseCommand } from "./agent/engine";
import {
  applyVariableChatEdit,
  buildScriptFromVariables,
  parseVariableChatEdit,
} from "./agent/skillVariables";
import { usePageRoute } from "./agent/hooks/usePageRoute";
import { ACK_LINES, CONFIRM_LINES, DONE_LINES, outboundStepIntervalMs, pickLine } from "./agent/persona";
import { deriveAgentSessionState } from "./agent/sessionState";
import {
  AgentResident,
  AgentTask,
  ChatAttachment,
  ChatMessage,
  ChatThread,
  Skill,
  SkillVariableDef,
  TaskResult,
} from "./agent/types";
import { FollowUpKickoff } from "./agent/types/voice";
import ChatDock from "./agent/components/ChatDock";
import FieldSidePanel from "./agent/components/FieldSidePanel";
import SkillLibrary from "./agent/components/SkillLibrary";
import TaskResults from "./agent/components/TaskResults";
import ChatThreadRail from "./agent/components/ChatThreadRail";
import ResidentProfiles from "./agent/components/ResidentProfiles";
import DataBoard from "./agent/components/DataBoard";
import ResourceCenter from "./agent/components/ResourceCenter";
import { MotionPage } from "./agent/components/MotionPage";
import AppSideNav from "./agent/components/layout/AppSideNav";

let uid = 0;
const nextId = () => `m_${Date.now()}_${uid++}`;

const INITIAL_CHAT = createInitialThreads();

export default function AgentApp() {
  const [page, setPage, focusTask, clearFocusTask] = usePageRoute("workbench");
  const [typing, setTyping] = useState(false);
  /** 现场侧栏默认收起，仅用户主动展开 */
  const [fieldCollapsed, setFieldCollapsed] = useState(true);
  /** 对话任务栏；收起后点侧导 Logo 展开 */
  const [threadRailCollapsed, setThreadRailCollapsed] = useState(false);

  const [skills, setSkills] = useState<Skill[]>(AGENT_SKILLS);
  const [residents, setResidents] = useState<AgentResident[]>(AGENT_RESIDENTS);
  const [tasks, setTasks] = useState<AgentTask[]>(INITIAL_TASKS);
  const [results, setResults] = useState<TaskResult[]>(INITIAL_RESULTS);
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_CHAT.threads);
  const [activeThreadId, setActiveThreadId] = useState(INITIAL_CHAT.activeId);
  const activeThreadIdRef = useRef(activeThreadId);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const [followUpKickoff, setFollowUpKickoff] = useState<FollowUpKickoff | null>(null);
  const [prefill, setPrefill] = useState("");

  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);

  useEffect(
    () => () => {
      timers.current.forEach(clearInterval);
      timers.current = [];
    },
    []
  );

  const messages = useMemo(
    () => threads.find((t) => t.id === activeThreadId)?.messages ?? [makeWelcomeMessage()],
    [threads, activeThreadId]
  );

  const updateThreadMessages = useCallback(
    (threadId: string, updater: (prev: ChatMessage[]) => ChatMessage[]) => {
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? patchThreadMessages(t, updater(t.messages)) : t))
      );
    },
    []
  );

  const appendMessage = useCallback(
    (m: ChatMessage, threadId?: string) => {
      const tid = threadId ?? activeThreadIdRef.current;
      updateThreadMessages(tid, (prev) => [...prev, m]);
    },
    [updateThreadMessages]
  );

  const openThread = useCallback((threadId: string) => {
    setActiveThreadId(threadId);
    setPage("workbench");
  }, [setPage]);

  const startNewThread = useCallback(() => {
    const emptyOpen = threads.find(
      (t) => t.status === "open" && !t.messages.some((m) => m.role === "user")
    );
    if (emptyOpen) {
      setActiveThreadId(emptyOpen.id);
      setPage("workbench");
      return;
    }
    const t = createEmptyThread();
    setThreads((prev) => [t, ...prev]);
    setActiveThreadId(t.id);
    setPage("workbench");
  }, [setPage, threads]);
  const handleSend = useCallback(
    (text: string, attachment?: ChatAttachment) => {
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;
      const threadId = activeThreadIdRef.current;
      const isChart = !!attachment;

      const pendingPlanMsg = [...messages].reverse().find(
        (m): m is Extract<ChatMessage, { kind: "plan" }> & { status: "pending" } =>
          m.role === "agent" && m.kind === "plan" && m.status === "pending"
      );
      const varEdit = pendingPlanMsg && !isChart ? parseVariableChatEdit(trimmed) : null;

      // 有待确认方案时：对话增删改话术变量，不推翻整份方案
      if (pendingPlanMsg && varEdit) {
        const applied = applyVariableChatEdit(pendingPlanMsg.plan, varEdit);
        updateThreadMessages(threadId, (prev) => [
          ...prev.map((m) =>
            m.id === pendingPlanMsg.id && m.role === "agent" && m.kind === "plan"
              ? { ...m, plan: applied?.plan ?? m.plan }
              : m
          ),
          { id: nextId(), role: "user", text: trimmed },
        ]);
        setTyping(true);
        setTimeout(() => {
          setTyping(false);
          appendMessage(
            {
              id: nextId(),
              role: "agent",
              kind: "text",
              text: applied?.reply ?? "好的，已按您的意思调整话术配置。",
            },
            threadId
          );
        }, 500);
        return;
      }

      // 闸门：仅「待确认方案」阻塞新方案（多路外呼可并行，不挡开新批）
      if (pendingPlanMsg) {
        updateThreadMessages(threadId, (prev) => [
          ...prev,
          { id: nextId(), role: "user", text: trimmed, attachment },
        ]);
        setTyping(true);
        setTimeout(() => {
          setTyping(false);
          appendMessage(
            {
              id: nextId(),
              role: "agent",
              kind: "text",
              text: "您还有一份外呼方案待确认。请先在上方方案卡点「开始外呼」或「取消」。确认后可与正在进行的外呼任务并行执行。话术变量可以直接跟我说调整。",
            },
            threadId
          );
        }, 400);
        return;
      }

      updateThreadMessages(threadId, (prev) => [
        ...prev,
        { id: nextId(), role: "user", text: trimmed, attachment },
      ]);
      setTyping(true);

      // 医院图表 → 识别录入演示路径
      if (isChart) {
        setTimeout(() => {
          appendMessage(
            {
              id: nextId(),
              role: "agent",
              kind: "text",
              text: `收到图表「${attachment.name}」。我正在识读关键指标，马上整理成可录入信息。`,
            },
            threadId
          );
        }, 350);
        setTimeout(() => {
          setTyping(false);
          appendMessage(
            {
              id: nextId(),
              role: "agent",
              kind: "text",
              text: [
                "已从图表中初步提取（演示）：",
                "· 收缩压趋势：近 4 次波动偏高（约 138–152 mmHg）",
                "· 舒张压：相对平稳（约 82–90 mmHg）",
                "· 建议动作：纳入高血压随访复核，并补采服药依从性",
                "",
                "您可以直接说「按这张图表帮我安排随访」，我来生成外呼方案；也可以补充居民姓名/电话后再确认。",
              ].join("\n"),
            },
            threadId
          );
        }, 1200);
        return;
      }

      setTimeout(() => {
        appendMessage(
          {
            id: nextId(),
            role: "agent",
            kind: "text",
            text: pickLine(ACK_LINES, trimmed.length),
          },
          threadId
        );
      }, 400);
      setTimeout(() => {
        const plan = parseCommand(trimmed, residents, skills);
        setTyping(false);
        appendMessage(
          {
            id: nextId(),
            role: "agent",
            kind: "plan",
            plan,
            command: trimmed,
            status: "pending",
          },
          threadId
        );
      }, 1400);
    },
    [appendMessage, messages, residents, skills, updateThreadMessages]
  );

  const handleAddResident = useCallback((resident: AgentResident) => {
    setResidents((prev) => [...prev, resident]);
  }, []);

  const handleImportResidents = useCallback((list: AgentResident[]) => {
    if (list.length === 0) return;
    setResidents((prev) => {
      const phones = new Set(prev.map((r) => r.phone));
      const fresh = list.filter((r) => !phones.has(r.phone));
      return fresh.length > 0 ? [...prev, ...fresh] : prev;
    });
  }, []);

  const handleUpdateResidents = useCallback((updates: AgentResident[]) => {
    if (updates.length === 0) return;
    setResidents((prev) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      return prev.map((r) => map.get(r.id) ?? r);
    });
    // 确认到场时同步结果漏斗「实际到场」
    const arrivedNames = new Set(
      updates.filter((u) => u.arrivalStatus === "arrived").map((u) => u.name)
    );
    if (arrivedNames.size > 0) {
      setResults((rs) =>
        rs.map((r) => {
          const base = r.residentName.replace(/（.*?）|\(.*?\)/g, "").trim();
          if (![...arrivedNames].some((n) => base === n || r.residentName.startsWith(n))) {
            return r;
          }
          return {
            ...r,
            arrivalStatus: "arrived" as const,
            appointment: r.appointment
              ? { ...r.appointment, confirmed: true }
              : r.appointment,
          };
        })
      );
    }
  }, []);

  const handleConfirmPlan = useCallback(
    (
      messageId: string,
      payload: {
        variables: Record<string, string>;
        variableDefs: SkillVariableDef[];
        residents: AgentResident[];
      }
    ) => {
      const threadId = activeThreadIdRef.current;
      const msg = messages.find((m) => m.id === messageId);
      if (!msg || msg.role !== "agent" || msg.kind !== "plan" || msg.status !== "pending") return;
      if (payload.residents.length === 0) return;

      const plan = {
        ...msg.plan,
        residents: payload.residents,
        variables: payload.variables,
        variableDefs: payload.variableDefs,
        scriptPreview: buildScriptFromVariables(
          msg.plan.skill,
          payload.variables,
          msg.plan.audienceLabel,
          msg.plan.timeLabel,
          payload.variableDefs
        ),
      };
      const taskId = `t_${Date.now()}`;
      const taskName = `${plan.skill.name} · ${plan.audienceLabel}`;
      const total = plan.residents.length;
      const p = (n: number) => String(n).padStart(2, "0");
      const d = new Date();

      setTasks((ts) => [
        {
          id: taskId,
          name: taskName,
          type: "manual",
          skillId: plan.skill.id,
          skillName: plan.skill.name,
          status: "running",
          total,
          completed: 0,
          batchSize: Math.min(30, Math.max(20, total)),
          round: 1,
          createdAt: `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`,
          source: msg.command,
        },
        ...ts,
      ]);

      updateThreadMessages(threadId, (prev) => [
        ...prev.map((m) =>
          m.id === messageId && m.role === "agent" && m.kind === "plan"
            ? { ...m, status: "confirmed" as const, taskId, plan }
            : m
        ),
        {
          id: nextId(),
          role: "agent" as const,
          kind: "text" as const,
          text: pickLine(CONFIRM_LINES(total, taskName), total),
        },
      ]);

      let completed = 0;
      const stepMs = outboundStepIntervalMs(total);
      const pendingResults = generateResults(plan, taskName);
      const timer = setInterval(() => {
        completed += 1;
        const justDialed = pendingResults[completed - 1];
        setTasks((ts) => ts.map((t) => (t.id === taskId ? { ...t, completed } : t)));
        if (justDialed) {
          setResults((rs) => [justDialed, ...rs]);
        }
        if (completed >= total) {
          clearInterval(timer);
          setTasks((ts) => ts.map((t) => (t.id === taskId ? { ...t, status: "done" } : t)));
          const newResults = pendingResults;
          // 答应来的居民写入答应时段，便于画像确认到场
          setResidents((prev) =>
            prev.map((res) => {
              const hit = newResults.find((r) => {
                const base = r.residentName.replace(/（.*?）|\(.*?\)/g, "").trim();
                return (
                  (base === res.name || r.residentName.startsWith(res.name)) &&
                  r.callOutcome === "agreed"
                );
              });
              if (!hit) return res;
              return {
                ...res,
                lastAgreedSlot: hit.agreedSlot ?? hit.appointment?.date,
                arrivalStatus: res.arrivalStatus === "arrived" ? "arrived" : "awaiting",
              };
            })
          );
          updateThreadMessages(threadId, (ms) => [
            ...ms,
            {
              id: nextId(),
              role: "agent",
              kind: "text",
              text: DONE_LINES(
                newResults.filter((r) => r.callOutcome === "agreed" || r.tier === "appointment").length,
                newResults.filter(
                  (r) =>
                    r.callOutcome === "no_answer" ||
                    r.callOutcome === "rejected_call" ||
                    r.callOutcome === "refused" ||
                    r.tier === "followup"
                ).length
              ),
            },
            {
              id: nextId(),
              role: "agent",
              kind: "summary",
              taskName,
              total,
              done: newResults.filter((r) => r.tier === "done").length,
              appointment: newResults.filter((r) => r.tier === "appointment").length,
              followup: newResults.filter((r) => r.tier === "followup").length,
            },
          ]);
        }
      }, stepMs);
      timers.current.push(timer);
    },
    [messages, updateThreadMessages]
  );

  const handleCancelPlan = useCallback(
    (messageId: string) => {
      const threadId = activeThreadIdRef.current;
      updateThreadMessages(threadId, (prev) => [
        ...prev.map((m) =>
          m.id === messageId && m.role === "agent" && m.kind === "plan"
            ? { ...m, status: "cancelled" as const }
            : m
        ),
        {
          id: nextId(),
          role: "agent" as const,
          kind: "text" as const,
          text: "好的，这次先不打了。您随时改主意再告诉我就行～",
        },
      ]);
    },
    [updateThreadMessages]
  );

  const handleConfirmAppointment = useCallback((resultId: string) => {
    setResults((rs) =>
      rs.map((r) => {
        if (r.id !== resultId) return r;
        return {
          ...r,
          arrivalStatus: "arrived" as const,
          appointment: r.appointment
            ? { ...r.appointment, confirmed: true }
            : r.appointment ?? {
                date: r.agreedSlot || r.time,
                dept: "社区随访点",
                confirmed: true,
              },
        };
      })
    );
  }, []);

  const handleTransferHuman = useCallback((resultId: string) => {
    setResults((rs) => rs.map((r) => (r.id === resultId ? { ...r, handled: true } : r)));
  }, []);

  const handleCopilotAction = useCallback(
    (text: string, sendNow = false) => {
      setPage("workbench");
      if (sendNow) {
        handleSend(text);
      } else {
        setPrefill(text);
      }
    },
    [handleSend, setPage]
  );

  const handleRecall = useCallback(
    (resultId: string) => {
      const r = results.find((x) => x.id === resultId);
      if (!r) return;
      handleCopilotAction(
        `帮我再次外呼${r.residentName}，跟进${r.reason ?? r.taskName}`,
        true
      );
    },
    [handleCopilotAction, results]
  );

  /** 人工介入：护士通过平台给该居民打电话 */
  const handleHumanCall = useCallback(
    (resultId: string) => {
      const r = results.find((x) => x.id === resultId);
      if (!r) return;
      const baseName = r.residentName.replace(/（.*?）|\(.*?\)/g, "").trim();
      const now = new Date();
      const stamp = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

      setPage("workbench");
      setTasks((prev) => [
        ...prev.map((t) =>
          t.status === "running" && t.type === "manual" ? { ...t, status: "done" as const } : t
        ),
        {
          id: `t_human_${Date.now()}`,
          name: `人工介入 · ${baseName}`,
          type: "manual" as const,
          skillId: "sk_abnormal",
          skillName: "人工介入外呼",
          status: "running" as const,
          total: 1,
          completed: 0,
          createdAt: stamp,
          source: `人工呼入 · ${baseName}`,
        },
      ]);
      appendMessage({
        id: nextId(),
        role: "agent",
        kind: "text",
        text: `好的李医生，已用平台向 ${r.residentName} 发起人工介入外呼。请准备沟通要点：${r.reason ?? r.keyInfo[0] ?? r.taskName}`,
      });
      setFollowUpKickoff({ id: Date.now(), action: { type: "voice", mode: "human" } });
    },
    [appendMessage, results, setPage]
  );

  const addSkill = useCallback((skill: Skill) => {
    setSkills((sk) => [skill, ...sk]);
  }, []);

  const deleteSkill = useCallback((skillId: string) => {
    setSkills((sk) => sk.filter((s) => s.id !== skillId));
  }, []);

  const pendingCount =
    results.filter((r) => r.tier === "followup" && !r.handled).length +
    results.filter((r) => r.tier === "appointment" && r.appointment && !r.appointment.confirmed).length;

  const pendingPlan = [...messages].reverse().find(
    (m): m is Extract<ChatMessage, { kind: "plan" }> =>
      m.role === "agent" && m.kind === "plan" && m.status === "pending"
  );
  const runningCount = tasks.filter((t) => t.status === "running").length;
  const isCalling = runningCount > 0;

  useEffect(() => {
    if (pendingPlan) setFieldCollapsed(false);
  }, [pendingPlan?.id]);

  const session = useMemo(
    () => deriveAgentSessionState(tasks, messages, results, typing),
    [tasks, messages, results, typing]
  );
  const displayMood = session.mood;

  const openFullPage = useCallback(
    (p: "results" | "skills" | "dashboard", taskName?: string) => {
      if (p === "results" && taskName) setPage("results", { task: taskName });
      else setPage(p);
    },
    [setPage]
  );

  const pickModule = useCallback(
    (command: string) => {
      setPage("workbench");
      if (pendingPlan) {
        appendMessage({
          id: nextId(),
          role: "agent",
          kind: "text",
          text: "您有方案还没确认，场景指令我先不带入。请先确认或取消当前方案，再选场景；确认后可与进行中的外呼并行。",
        });
        return;
      }
      setPrefill(command);
    },
    [appendMessage, pendingPlan, setPage]
  );

  const chatDock = (
    <ChatDock
      className="h-full min-h-0"
      tasks={tasks}
      results={results}
      residents={residents}
      skills={skills}
      liveCalls={session.liveCalls}
      messages={messages}
      mood={displayMood}
      typing={typing}
      prefill={prefill}
      followUpKickoff={followUpKickoff}
      onFollowUpKickoffConsumed={() => setFollowUpKickoff(null)}
      onPrefillConsumed={() => setPrefill("")}
      onPickModule={pickModule}
      onSend={handleSend}
      onConfirmPlan={handleConfirmPlan}
      onCancelPlan={handleCancelPlan}
      onGotoResults={() => setPage("results")}
      fieldCollapsed={fieldCollapsed}
      onToggleField={() => setFieldCollapsed((v) => !v)}
      onOpenField={() => setFieldCollapsed(false)}
    />
  );

  const statusChip =
    pendingPlan
      ? ({ label: "待您确认方案", tone: "warn" as const })
      : isCalling
        ? ({
            label: runningCount > 1 ? `${runningCount} 路外呼并行中` : "外呼进行中",
            tone: "live" as const,
          })
        : null;

  return (
    <TooltipProvider>
      <div className="flex h-dvh bg-white text-neutral-800 senior-readable">
        <AppSideNav
          page={page}
          onNavigate={setPage}
          pendingCount={pendingCount}
          statusChip={statusChip}
          threadRailCollapsed={threadRailCollapsed}
          onExpandThreadRail={() => setThreadRailCollapsed(false)}
        />

        <AnimatePresence mode="wait">
          {page === "workbench" ? (
            <motion.div
              key="workbench"
              className="flex min-h-0 min-w-0 flex-1 overflow-hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <ChatThreadRail
                threads={threads}
                activeThreadId={activeThreadId}
                onOpenThread={openThread}
                onNewThread={startNewThread}
                collapsed={threadRailCollapsed}
                onCollapse={() => setThreadRailCollapsed(true)}
              />
              <main className="flex min-h-0 min-w-0 flex-1 overflow-hidden bg-white">
                <div className="flex min-h-0 min-w-0 flex-1">
                  <div className="min-w-0 flex-1">{chatDock}</div>
                  <FieldSidePanel
                    collapsed={fieldCollapsed}
                    tasks={tasks}
                    results={results}
                    messages={messages}
                    session={session}
                    typing={typing}
                    residents={residents}
                    onConfirmAppointment={handleConfirmAppointment}
                    onTransferHuman={handleTransferHuman}
                    onRecall={handleRecall}
                    onHumanCall={handleHumanCall}
                    onReuseCommand={(text) => handleCopilotAction(text, false)}
                    onAskCopilot={(text) => handleCopilotAction(text, true)}
                    onOpenFullPage={openFullPage}
                    onOpenTaskResults={(taskName) => openFullPage("results", taskName)}
                    onConfirmPlan={handleConfirmPlan}
                    onCancelPlan={handleCancelPlan}
                  />
                </div>
              </main>
            </motion.div>
          ) : (
            <motion.main
              key={page}
              className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-white px-5 py-5 sm:px-5 lg:overflow-hidden"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-1 flex-col">
                <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1 lg:h-full">
                  <MotionPage>
                    {page === "skills" && (
                      <SkillLibrary
                        skills={skills}
                        onAdd={addSkill}
                        onDelete={deleteSkill}
                      />
                    )}
                    {page === "results" && (
                      <TaskResults
                        results={results}
                        tasks={tasks}
                        session={session}
                        focusTaskName={focusTask}
                        onFocusTaskConsumed={clearFocusTask}
                        onConfirmAppointment={handleConfirmAppointment}
                        onTransferHuman={handleTransferHuman}
                        onRecall={handleRecall}
                        onHumanCall={handleHumanCall}
                        onAskCopilot={(text) => handleCopilotAction(text, true)}
                        onBackToWorkbench={() => setPage("workbench")}
                      />
                    )}
                    {page === "residents" && (
                      <ResidentProfiles
                        residents={residents}
                        results={results}
                        onAddResident={handleAddResident}
                        onImportResidents={handleImportResidents}
                        onUpdateResidents={handleUpdateResidents}
                        onSelectResident={(id) => {
                          const r = residents.find((x) => x.id === id);
                          if (r) handleCopilotAction(`帮我给${r.name}安排随访`, false);
                        }}
                      />
                    )}
                    {page === "dashboard" && (
                      <DataBoard tasks={tasks} results={results} residents={residents} />
                    )}
                    {page === "resources" && <ResourceCenter />}
                  </MotionPage>
                </section>
              </div>
            </motion.main>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}
