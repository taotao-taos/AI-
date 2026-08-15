import React, { useMemo, useState } from "react";
import { cn } from "@/src/lib/utils";
import { OnlinePageHeader, SegmentedTabBar } from "@/src/lib/js-ui";
import { AgentResident, AgentTask, TaskResult } from "../types";
import {
  buildTrendFromTasks,
  computeInviteFunnel,
} from "../utils/stats";
import { moduleStyles } from "./moduleUI";

/** 克制色板：与其它模块前景/图表语义一致，避免装饰紫 */
const BAR_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "oklch(0.65 0.12 200)",
  "oklch(0.7 0.1 80)",
];

interface DataBoardProps {
  tasks: AgentTask[];
  results: TaskResult[];
  residents: AgentResident[];
}

function TrendChart({ data }: { data: { date: string; calls: number; appointments: number }[] }) {
  const w = 560;
  const h = 168;
  const pad = { t: 12, r: 12, b: 24, l: 36 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;
  const maxY = Math.max(40, ...data.map((d) => Math.max(d.calls, d.appointments))) + 20;
  const toX = (i: number) => pad.l + (i / Math.max(1, data.length - 1)) * cw;
  const toY = (v: number) => pad.t + ch - (v / maxY) * ch;

  const callPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(d.calls)}`).join(" ");
  const apptPath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(d.appointments)}`)
    .join(" ");
  const area = data.length
    ? `${callPath} L ${toX(data.length - 1)} ${pad.t + ch} L ${toX(0)} ${pad.t + ch} Z`
    : "";

  const callStroke = "var(--foreground)";
  const apptStroke = "var(--chart-2)";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      <defs>
        <linearGradient id="board-call-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.08" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((r) => {
        const v = Math.round(maxY * r);
        return (
          <g key={r}>
            <line
              x1={pad.l}
              y1={toY(v)}
              x2={w - pad.r}
              y2={toY(v)}
              className="stroke-border"
              strokeWidth="1"
              strokeOpacity={0.6}
            />
            <text
              x={pad.l - 6}
              y={toY(v) + 3}
              textAnchor="end"
              fontSize="9"
              className="fill-muted-foreground"
            >
              {v}
            </text>
          </g>
        );
      })}
      {area && <path d={area} fill="url(#board-call-grad)" className="text-foreground" />}
      {data.length > 1 && (
        <>
          <path d={callPath} fill="none" stroke={callStroke} strokeWidth="1.75" />
          <path
            d={apptPath}
            fill="none"
            stroke={apptStroke}
            strokeWidth="1.75"
            strokeDasharray="4 3"
          />
        </>
      )}
      {data.map((d, i) => (
        <g key={d.date}>
          <circle cx={toX(i)} cy={toY(d.calls)} r="2.5" fill={callStroke} />
          <circle cx={toX(i)} cy={toY(d.appointments)} r="2.5" fill={apptStroke} />
          <text
            x={toX(i)}
            y={h - 6}
            textAnchor="middle"
            fontSize="9"
            className="fill-muted-foreground"
          >
            {d.date}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function DataBoard({ tasks, results, residents }: DataBoardProps) {
  const [type, setType] = useState("all");
  const [range, setRange] = useState("7d");

  const filteredTasks = useMemo(() => {
    let list = [...tasks];
    if (type !== "all") list = list.filter((t) => t.skillName.includes(type) || t.name.includes(type));
    if (range === "30d") list = list.filter((t) => t.type === "manual" || t.status !== "scheduled");
    return list;
  }, [tasks, type, range]);

  const filteredResults = useMemo(() => {
    if (type === "all") return results;
    return results.filter((r) => r.taskName.includes(type));
  }, [results, type]);

  const trend = useMemo(
    () => buildTrendFromTasks(filteredTasks, range === "30d" ? 14 : range === "quarter" ? 7 : 7),
    [filteredTasks, range]
  );

  const invite = useMemo(() => computeInviteFunnel(filteredResults), [filteredResults]);
  const arrivedFromRoster = residents.filter((r) => r.arrivalStatus === "arrived").length;
  const arrived = Math.max(invite.arrived, arrivedFromRoster);
  const arriveRate =
    invite.agreed > 0 ? Math.round((arrived / invite.agreed) * 100) : invite.arriveRate;

  const doneTasks = filteredTasks.filter((t) => t.status === "done").length;
  const completionRate =
    filteredTasks.length > 0 ? `${Math.round((doneTasks / filteredTasks.length) * 100)}%` : "—";

  const reasonRows = [
    { label: "忙", value: invite.reasonDist.busy },
    { label: "在家自测", value: invite.reasonDist.self_test_home },
    { label: "不想来", value: invite.reasonDist.unwilling },
    { label: "其他", value: invite.reasonDist.other },
  ];
  const reasonMax = Math.max(1, ...reasonRows.map((r) => r.value));

  const kpis = [
    {
      label: "触达率",
      value: `${invite.reachRate}%`,
      sub: `接通 ${invite.connected} / 已拨 ${invite.dialed}`,
    },
    {
      label: "答应率",
      value: `${invite.agreeRate}%`,
      sub: `答应来 ${invite.agreed} 人`,
    },
    {
      label: "实际到场率",
      value: `${arriveRate}%`,
      sub: `到场 ${arrived} / 答应 ${invite.agreed}`,
    },
    {
      label: "任务完成率",
      value: completionRate,
      sub: `${doneTasks}/${filteredTasks.length} 任务`,
    },
  ];

  const typeOptions = useMemo(() => {
    const names = new Set(tasks.map((t) => t.skillName));
    return [...names];
  }, [tasks]);

  const ranges = [
    { id: "7d", label: "近 7 天" },
    { id: "30d", label: "近 30 天" },
    { id: "quarter", label: "本季度" },
  ] as const;

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <OnlinePageHeader title="数据看板">
        <p className="font-mono text-[12px] tabular-nums text-neutral-500">
          任务 <span className="font-medium text-neutral-800">{filteredTasks.length}</span> / {tasks.length}
        </p>
      </OnlinePageHeader>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <SegmentedTabBar
          value={type}
          onChange={setType}
          items={[
            { id: "all", label: "全部类型" },
            ...typeOptions.map((t) => ({ id: t, label: t })),
          ]}
          ariaLabel="任务类型"
        />
        <SegmentedTabBar
          value={range}
          onChange={(id) => setRange(id as typeof range)}
          items={ranges.map((r) => ({ id: r.id, label: r.label }))}
          ariaLabel="时间范围"
        />
      </div>

      {/* ③ KPI */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-md bg-muted/30 px-2.5 py-2 ring-1 ring-border/50 transition-all duration-200 hover:-translate-y-px hover:bg-muted/45"
          >
            <div className="text-[10px] text-muted-foreground">{k.label}</div>
            <div className="mt-0.5 font-mono text-[18px] font-semibold tabular-nums leading-none">
              {k.value}
            </div>
            <div className="mt-1 truncate text-[10px] text-muted-foreground">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 未接/拒接快捷数 */}
      <div className="flex shrink-0 flex-wrap gap-2 text-[12px] text-muted-foreground">
        <span className="rounded-md bg-muted/40 px-2.5 py-1 ring-1 ring-border/45">
          未接 <span className="font-mono font-medium text-foreground">{invite.noAnswer}</span>
        </span>
        <span className="rounded-md bg-muted/40 px-2.5 py-1 ring-1 ring-border/45">
          拒接 <span className="font-mono font-medium text-foreground">{invite.rejected}</span>
        </span>
        <span className="rounded-md bg-muted/40 px-2.5 py-1 ring-1 ring-border/45">
          拒绝来 <span className="font-mono font-medium text-foreground">{invite.refused}</span>
        </span>
        <span className="text-[11px]">明细请到「任务结果」导出</span>
      </div>

      {/* ④ 图表区 */}
      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-12 xl:items-stretch">
        <section
          className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden xl:col-span-7")}
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/40 px-3 py-2.5">
            <h2 className="text-[12px] font-medium text-foreground">外呼量与答应趋势</h2>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded bg-foreground" />
                外呼量
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded bg-[var(--chart-2)]" />
                答应来
              </span>
            </div>
          </div>
          <div className="min-h-0 flex-1 px-2 py-2 sm:px-3">
            <TrendChart data={trend} />
          </div>
        </section>

        <section
          className={cn(moduleStyles.tileFlat, "flex min-h-0 flex-col overflow-hidden xl:col-span-5")}
        >
          <div className="shrink-0 border-b border-border/40 px-3 py-2.5">
            <h2 className="text-[12px] font-medium text-foreground">未到 / 拒绝原因分布</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">明确拒绝时的归类汇总</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2.5">
            {reasonRows.every((r) => r.value === 0) ? (
              <p className="py-8 text-center text-[12px] text-muted-foreground">
                暂无拒绝原因（跑一轮邀约任务后可见）
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {reasonRows.map((t, i) => (
                  <li key={t.label} className="flex items-center gap-2.5">
                    <span className="w-[5.5rem] shrink-0 truncate text-[11px] text-muted-foreground">
                      {t.label}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(t.value / reasonMax) * 100}%`,
                          background: BAR_COLORS[i % BAR_COLORS.length],
                        }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                      {t.value}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
