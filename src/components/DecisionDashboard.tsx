import React, { useState, useEffect } from "react";
import {
  BP_ACTIVITY_TREND,
  BP_CONTROL_TREND,
  CHRONIC_BP_STATS,
  CHRONIC_OUTBOUND,
  COMMUNITY_RANKING,
  DASHBOARD_SUMMARY,
  EPIDEMIC_STATS,
  SCENE_DISTRIBUTION,
  TREND_7_DAYS,
  formatNumber,
} from "../data/dashboard";

type TimeRange = "all" | "year" | "month";
type RankFilter = "all" | "phone" | "sms";

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-lg shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
      <span className="w-1 h-4 bg-[#1890ff] rounded-full" />
      {children}
    </h3>
  );
}

function FilterTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`px-3 py-1 text-xs rounded cursor-pointer transition-colors ${
            value === opt.id
              ? "bg-[#13c2c2] text-white font-medium"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function KpiCard({
  title,
  value,
  delta,
  accent,
}: {
  title: string;
  value: number;
  delta: number;
  accent: string;
}) {
  return (
    <div className="relative bg-white border border-slate-200 rounded-lg px-6 py-5 shadow-sm overflow-hidden flex-1 min-w-0">
      <div className={`absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 ${accent} opacity-60`} />
      <div className={`absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 ${accent} opacity-60`} />
      <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 ${accent} opacity-60`} />
      <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 ${accent} opacity-60`} />
      <div className="text-center relative z-10">
        <div className="text-sm text-slate-500 mb-2">{title}</div>
        <div className="text-3xl sm:text-4xl font-bold text-slate-800 tracking-tight font-mono">
          {formatNumber(value)}
        </div>
        <div className="text-xs text-emerald-600 mt-2 font-medium">
          今日 <span className="font-bold">+{formatNumber(delta)}</span>
        </div>
      </div>
    </div>
  );
}

function TrendChart() {
  const w = 480;
  const h = 180;
  const pad = { t: 20, r: 20, b: 30, l: 40 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;
  const maxY = 10000;

  const toX = (i: number) => pad.l + (i / (TREND_7_DAYS.length - 1)) * cw;
  const toY = (v: number) => pad.t + ch - (v / maxY) * ch;

  const phonePath = TREND_7_DAYS.map((d, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(d.phone)}`).join(" ");
  const smsPath = TREND_7_DAYS.map((d, i) => `${i === 0 ? "M" : "L"} ${toX(i)} ${toY(d.sms)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
      {[0, 2000, 4000, 6000, 8000, 10000].map((v) => (
        <g key={v}>
          <line x1={pad.l} y1={toY(v)} x2={w - pad.r} y2={toY(v)} stroke="#f0f0f0" strokeWidth="1" />
          <text x={pad.l - 6} y={toY(v) + 4} textAnchor="end" fontSize="9" fill="#94a3b8">
            {v === 0 ? "0" : `${v / 1000}k`}
          </text>
        </g>
      ))}
      <path d={phonePath} fill="none" stroke="#1890ff" strokeWidth="2" />
      <path d={smsPath} fill="none" stroke="#52c41a" strokeWidth="2" />
      {TREND_7_DAYS.map((d, i) => (
        <g key={d.date}>
          <circle cx={toX(i)} cy={toY(d.phone)} r="3" fill="#1890ff" />
          <circle cx={toX(i)} cy={toY(d.sms)} r="3" fill="#52c41a" />
          <text x={toX(i)} y={h - 8} textAnchor="middle" fontSize="9" fill="#94a3b8">
            {d.date}
          </text>
        </g>
      ))}
    </svg>
  );
}

function DonutChart() {
  const size = 140;
  const cx = size / 2;
  const cy = size / 2;
  const r = 52;
  const stroke = 16;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {SCENE_DISTRIBUTION.map((item) => {
          const dash = (item.percent / 100) * circumference;
          const circle = (
            <circle
              key={item.label}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={item.color}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return circle;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold text-slate-800">531万</span>
        <span className="text-[10px] text-slate-400">总外呼量</span>
      </div>
    </div>
  );
}

function AreaChart({ data, color, id }: { data: number[]; color: string; id: string }) {
  const w = 200;
  const h = 80;
  const pad = 4;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${h} L ${points[0].x} ${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-20">
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#grad-${id})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

export default function DecisionDashboard() {
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const [rankFilter, setRankFilter] = useState<RankFilter>("all");
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const weekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const dateStr = `${now.getFullYear()}年${String(now.getMonth() + 1).padStart(2, "0")}月${String(now.getDate()).padStart(2, "0")}日 ${weekdays[now.getDay()]}`;
  const timeStr = now.toLocaleTimeString("zh-CN", { hour: "numeric", minute: "2-digit", hour12: true });

  const ranked = [...COMMUNITY_RANKING]
    .map((c) => ({
      ...c,
      score: rankFilter === "phone" ? c.phone : rankFilter === "sms" ? c.sms : c.total,
    }))
    .sort((a, b) => b.score - a.score);
  const maxScore = ranked[0]?.score || 1;

  const rankBadge = (i: number) => {
    if (i === 0) return "bg-amber-400 text-white";
    if (i === 1) return "bg-slate-400 text-white";
    if (i === 2) return "bg-amber-700 text-white";
    return "bg-slate-100 text-slate-500";
  };

  return (
    <div id="decision_dashboard_view" className="flex flex-col gap-4 w-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm text-slate-600">
          <span className="font-medium text-slate-800">{dateStr}</span>
          <span className="mx-2 text-slate-300">|</span>
          <span>{timeStr}</span>
        </div>
        <FilterTabs
          options={[
            { id: "all" as TimeRange, label: "全部" },
            { id: "year" as TimeRange, label: "近一年" },
            { id: "month" as TimeRange, label: "近一月" },
          ]}
          value={timeRange}
          onChange={setTimeRange}
        />
      </div>

      {/* Top KPI cards */}
      <div className="flex flex-col sm:flex-row gap-4">
        <KpiCard
          title="服务总人次"
          value={DASHBOARD_SUMMARY.totalService.value}
          delta={DASHBOARD_SUMMARY.totalService.todayDelta}
          accent="border-[#1890ff]"
        />
        <KpiCard
          title="电话人次"
          value={DASHBOARD_SUMMARY.phoneCalls.value}
          delta={DASHBOARD_SUMMARY.phoneCalls.todayDelta}
          accent="border-[#36cfc9]"
        />
        <KpiCard
          title="短信人次"
          value={DASHBOARD_SUMMARY.smsCount.value}
          delta={DASHBOARD_SUMMARY.smsCount.todayDelta}
          accent="border-[#52c41a]"
        />
      </div>

      {/* Three-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Community ranking */}
        <Panel className="xl:col-span-3 p-4 flex flex-col gap-3 min-h-[520px]">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <PanelTitle>社区使用次数排名</PanelTitle>
            <FilterTabs
              options={[
                { id: "all" as RankFilter, label: "全部" },
                { id: "phone" as RankFilter, label: "电话" },
                { id: "sms" as RankFilter, label: "短信" },
              ]}
              value={rankFilter}
              onChange={setRankFilter}
            />
          </div>
          <div className="flex flex-col gap-2.5 flex-1 overflow-y-auto pr-1">
            {ranked.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2">
                <span
                  className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${rankBadge(idx)}`}
                >
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-slate-700 truncate mb-1">{item.name}</div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-[#1890ff] rounded-l-full"
                      style={{ width: `${(item.score / maxScore) * 70}%` }}
                    />
                    <div
                      className="h-full bg-[#52c41a] rounded-r-full"
                      style={{ width: `${(item.score / maxScore) * 30}%` }}
                    />
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-600 shrink-0 w-14 text-right">
                  {formatNumber(item.score)}
                </span>
              </div>
            ))}
          </div>
        </Panel>

        {/* Center: Trend + Scene + Epidemic */}
        <div className="xl:col-span-6 flex flex-col gap-4">
          <Panel className="p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <PanelTitle>电话及短信使用近7日数据趋势</PanelTitle>
              <div className="flex items-center gap-4 text-[10px]">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <span className="w-3 h-0.5 bg-[#1890ff] rounded" /> 电话
                </span>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <span className="w-3 h-0.5 bg-[#52c41a] rounded" /> 短信
                </span>
              </div>
            </div>
            <div className="h-[180px]">
              <TrendChart />
            </div>
          </Panel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            <Panel className="p-4 flex flex-col gap-3">
              <PanelTitle>外呼场景应用</PanelTitle>
              <div className="flex items-center gap-4">
                <DonutChart />
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  {SCENE_DISTRIBUTION.map((s) => (
                    <div key={s.label} className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-slate-600 truncate">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
                        {s.label}
                      </span>
                      <span className="font-mono text-slate-500 shrink-0 ml-2">{s.percent}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel className="p-4 flex flex-col gap-3">
              <PanelTitle>疫情防控</PanelTitle>
              <div className="flex flex-col gap-4 flex-1 justify-center">
                {EPIDEMIC_STATS.map((s) => (
                  <div key={s.label} className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                    <span className="text-[11px] text-slate-500 leading-snug max-w-[60%]">{s.label}</span>
                    <span className="text-lg font-bold text-[#1890ff] font-mono">{formatNumber(s.value)}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>

        {/* Right: Chronic disease */}
        <div className="xl:col-span-3 flex flex-col gap-4">
          <Panel className="p-4 flex flex-col gap-3">
            <PanelTitle>慢病血压计数据</PanelTitle>
            <div className="grid grid-cols-3 gap-2">
              {CHRONIC_BP_STATS.map((s) => (
                <div key={s.label} className="bg-slate-50 rounded-lg p-2.5 text-center border border-slate-100">
                  <div className="text-[10px] text-slate-400 mb-1 leading-tight">{s.label}</div>
                  <div className="text-sm font-bold text-slate-800 font-mono">{formatNumber(s.value)}</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-bold text-slate-700 mb-1">慢病血压控制率</div>
                <AreaChart data={BP_CONTROL_TREND} color="#1890ff" id="control" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-700 mb-1">慢病血压活跃率</div>
                <AreaChart data={BP_ACTIVITY_TREND} color="#52c41a" id="activity" />
              </div>
            </div>
          </Panel>

          <Panel className="p-4 flex flex-col gap-3 flex-1">
            <PanelTitle>慢病外呼数据</PanelTitle>
            <div className="grid grid-cols-2 gap-3">
              {[CHRONIC_OUTBOUND.hypertension, CHRONIC_OUTBOUND.diabetes].map((d) => (
                <div key={d.label} className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <div className="text-xs font-bold text-slate-800 mb-2 pb-2 border-b border-slate-200">
                    {d.label}
                  </div>
                  <div className="flex flex-col gap-1.5 text-[10px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">外呼数</span>
                      <span className="font-mono text-slate-700">{formatNumber(d.outbound)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">接通数</span>
                      <span className="font-mono text-slate-700">{formatNumber(d.connected)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">异常数</span>
                      <span className="font-mono text-red-500">{formatNumber(d.abnormal)}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-100">
                      <span className="text-slate-400">接通率</span>
                      <span className="font-mono font-bold text-[#1890ff]">{d.rate}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
