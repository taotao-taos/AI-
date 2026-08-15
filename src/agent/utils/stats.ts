import { AgentTask, TaskResult } from "../types";

export function todayLabel() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function computeCallStats(tasks: AgentTask[]) {
  const today = todayLabel();
  const totalCompleted = tasks.reduce((sum, t) => sum + t.completed, 0);
  const todayCompleted = tasks
    .filter((t) => t.createdAt.includes(today))
    .reduce((sum, t) => sum + t.completed, 0);
  const running = tasks.filter((t) => t.status === "running").length;
  const manualRunning = tasks.filter((t) => t.status === "running" && t.type === "manual").length;
  return { totalCompleted, todayCompleted, running, manualRunning };
}

export function computeInviteFunnel(results: TaskResult[]) {
  const dialed = results.length;
  const connected = results.filter(
    (r) =>
      r.callOutcome === "agreed" ||
      r.callOutcome === "refused" ||
      r.callOutcome === "other" ||
      (!r.callOutcome && (r.tier === "done" || r.tier === "appointment" || r.tier === "followup"))
  ).length;
  const noAnswer = results.filter((r) => r.callOutcome === "no_answer").length;
  const rejected = results.filter((r) => r.callOutcome === "rejected_call").length;
  const agreed = results.filter(
    (r) => r.callOutcome === "agreed" || (!r.callOutcome && r.tier === "appointment")
  ).length;
  const arrived = results.filter((r) => r.arrivalStatus === "arrived").length;
  const refused = results.filter((r) => r.callOutcome === "refused").length;
  const reasonDist = {
    busy: results.filter((r) => r.refuseReason === "busy").length,
    self_test_home: results.filter((r) => r.refuseReason === "self_test_home").length,
    unwilling: results.filter((r) => r.refuseReason === "unwilling").length,
    other: results.filter((r) => r.refuseReason === "other").length,
  };
  const reachRate = dialed > 0 ? Math.round((connected / dialed) * 100) : 0;
  const agreeRate = connected > 0 ? Math.round((agreed / connected) * 100) : 0;
  const arriveRate = agreed > 0 ? Math.round((arrived / agreed) * 100) : 0;
  return {
    dialed,
    connected,
    noAnswer,
    rejected,
    agreed,
    arrived,
    refused,
    reasonDist,
    reachRate,
    agreeRate,
    arriveRate,
  };
}

export function computeResultStats(results: TaskResult[]) {
  const followups = results.filter((r) => r.tier === "followup" && !r.handled);
  const pendingAppointments = results.filter(
    (r) => r.tier === "appointment" && r.appointment && !r.appointment.confirmed
  );
  const done = results.filter((r) => r.tier === "done").length;
  const appointment = results.filter((r) => r.tier === "appointment").length;
  const followupAll = results.filter((r) => r.tier === "followup").length;
  const handledFollowups = results.filter((r) => r.tier === "followup" && r.handled).length;
  const confirmedAppointments = results.filter(
    (r) => r.tier === "appointment" && r.appointment?.confirmed
  ).length;
  return {
    followups,
    pendingAppointments,
    done,
    appointment,
    followupAll,
    handledFollowups,
    confirmedAppointments,
    total: results.length,
  };
}

/** 按每一次医疗随访任务汇总结果分层数据 */
export function aggregateResultsByTask(results: TaskResult[]) {
  const map = new Map<
    string,
    {
      taskName: string;
      total: number;
      followup: number;
      appointment: number;
      done: number;
      handled: number;
      confirmed: number;
      latestTime: string;
      highlights: string[];
    }
  >();

  for (const r of results) {
    const cur = map.get(r.taskName) ?? {
      taskName: r.taskName,
      total: 0,
      followup: 0,
      appointment: 0,
      done: 0,
      handled: 0,
      confirmed: 0,
      latestTime: r.time,
      highlights: [] as string[],
    };
    cur.total += 1;
    if (r.tier === "followup") {
      cur.followup += 1;
      if (r.handled) cur.handled += 1;
    } else if (r.tier === "appointment") {
      cur.appointment += 1;
      if (r.appointment?.confirmed) cur.confirmed += 1;
    } else {
      cur.done += 1;
    }
    if (r.time > cur.latestTime) cur.latestTime = r.time;
    for (const k of r.keyInfo) {
      if (cur.highlights.length < 4 && !cur.highlights.includes(k)) cur.highlights.push(k);
    }
    map.set(r.taskName, cur);
  }

  return [...map.values()].sort((a, b) => {
    if (b.followup !== a.followup) return b.followup - a.followup;
    return b.latestTime.localeCompare(a.latestTime);
  });
}


export function skillDistribution(tasks: AgentTask[]) {
  const map = new Map<string, number>();
  tasks.forEach((t) => {
    map.set(t.skillName, (map.get(t.skillName) ?? 0) + t.completed);
  });
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function buildTrendFromTasks(tasks: AgentTask[], days = 7) {
  const buckets: { date: string; calls: number; appointments: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const p = (n: number) => String(n).padStart(2, "0");
    const key = `${p(d.getMonth() + 1)}.${p(d.getDate())}`;
    const full = `${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const dayTasks = tasks.filter((t) => t.createdAt.includes(full));
    buckets.push({
      date: key,
      calls: dayTasks.reduce((s, t) => s + t.completed, 0),
      appointments: Math.round(dayTasks.reduce((s, t) => s + t.completed, 0) * 0.22),
    });
  }
  return buckets;
}
