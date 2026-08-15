import React from "react";
import {
  Bell,
  ChartPie,
  ClipboardCheck,
  Home,
  Layers,
  Puzzle,
  UserRound,
} from "lucide-react";
import AppLogo from "@/src/components/AppLogo";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/src/components/ui/hover-card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { cn } from "@/src/lib/utils";
import type { AppPage } from "../../hooks/usePageRoute";
import OrgWorkspaceCard from "../OrgWorkspaceCard";

export type { AppPage };

const NAV: { id: AppPage; label: string; icon: React.ElementType }[] = [
  { id: "workbench", label: "工作台", icon: Home },
  { id: "skills", label: "技能库", icon: Puzzle },
  { id: "results", label: "任务结果", icon: ClipboardCheck },
  { id: "residents", label: "居民画像", icon: UserRound },
  { id: "dashboard", label: "数据看板", icon: ChartPie },
];

const BOTTOM_NAV: { id: AppPage; label: string; icon: React.ElementType }[] = [
  { id: "resources", label: "资源中心", icon: Layers },
];

interface AppSideNavProps {
  page: AppPage;
  onNavigate: (page: AppPage) => void;
  pendingCount?: number;
  statusChip?: { label: string; tone: "warn" | "live" } | null;
  /** 对话任务栏已收起时，点 Logo 可展开 */
  threadRailCollapsed?: boolean;
  onExpandThreadRail?: () => void;
}

function NavTip({
  label,
  children,
}: {
  label: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

/** 侧栏：图标 + 文字标签 */
export default function AppSideNav({
  page,
  onNavigate,
  pendingCount = 0,
  statusChip,
  threadRailCollapsed = false,
  onExpandThreadRail,
}: AppSideNavProps) {
  return (
    <aside className="flex h-full w-[72px] shrink-0 flex-col border-r border-neutral-200 bg-white">
      <div className="relative flex items-center justify-center py-3.5">
        <NavTip label={threadRailCollapsed ? "展开对话任务" : "AI康享家"}>
          <button
            type="button"
            className="rounded-lg p-0.5 transition-colors hover:bg-muted/60"
            onClick={() => {
              if (threadRailCollapsed) onExpandThreadRail?.();
              onNavigate("workbench");
            }}
            aria-label={threadRailCollapsed ? "展开对话任务" : "AI康享家"}
          >
            <AppLogo size={38} />
          </button>
        </NavTip>
      </div>

      <nav className="flex flex-1 flex-col px-1.5 py-3">
        <div className="flex flex-1 flex-col items-center justify-center gap-1">
          {NAV.map((item) => {
            const active = page === item.id;
            const Icon = item.icon;
            const tip =
              item.id === "results" && pendingCount > 0
                ? `${item.label} · ${pendingCount} 项待处理`
                : statusChip && item.id === "workbench"
                  ? `${item.label} · ${statusChip.label}`
                  : item.label;

            return (
              <NavTip key={item.id} label={tip}>
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onNavigate(item.id)}
                className={cn(
                  "relative flex w-full flex-col items-center gap-1 rounded-[7px] px-1 py-2",
                  "transition-[background-color,color] duration-200 ease-out",
                  active
                    ? "bg-neutral-100 text-neutral-900"
                    : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
                )}
                >
                  {active && (
                    <span className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-neutral-800" aria-hidden />
                  )}
                  <Icon className="size-[18px]" strokeWidth={active ? 2.1 : 1.7} />
                  <span
                    className={cn(
                      "max-w-full truncate text-[12px] leading-none",
                      active ? "font-medium text-neutral-900" : "font-normal"
                    )}
                  >
                    {item.label}
                  </span>
                  {item.id === "results" && pendingCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500" />
                  )}
                </button>
              </NavTip>
            );
          })}
        </div>

        <div className="mt-auto flex flex-col items-center gap-1 border-t border-neutral-200 pt-2">
          {BOTTOM_NAV.map((item) => {
            const active = page === item.id;
            const Icon = item.icon;
            return (
              <NavTip key={item.id} label={item.label}>
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onNavigate(item.id)}
                className={cn(
                  "relative flex w-full flex-col items-center gap-1 rounded-[7px] px-1 py-2",
                  "transition-[background-color,color] duration-200 ease-out",
                  active
                    ? "bg-neutral-100 text-neutral-900"
                    : "text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800"
                )}
                >
                  {active && (
                    <span className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-neutral-800" aria-hidden />
                  )}
                  <Icon className="size-[18px]" strokeWidth={active ? 2.1 : 1.7} />
                  <span
                    className={cn(
                      "max-w-full truncate text-[12px] leading-none",
                      active ? "font-medium text-neutral-900" : "font-normal"
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              </NavTip>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto flex flex-col items-center gap-2 px-2 py-3">
        <NavTip label={pendingCount > 0 ? `查看 ${pendingCount} 项待处理` : "暂无待办"}>
          <Button
            size="icon-sm"
            variant="ghost"
            className="relative size-9"
            onClick={() => pendingCount > 0 && onNavigate("results")}
            aria-label="待办"
          >
            <Bell className="size-4" />
            {pendingCount > 0 && (
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-destructive" />
            )}
          </Button>
        </NavTip>

        <HoverCard openDelay={120} closeDelay={80}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="查看组织工作空间"
            >
              <Avatar size="sm" className="size-8 cursor-pointer">
                <AvatarFallback className="bg-muted text-[13px] text-foreground">李</AvatarFallback>
              </Avatar>
            </button>
          </HoverCardTrigger>
          <HoverCardContent side="right" align="end" className="w-[280px] p-0">
            <OrgWorkspaceCard />
          </HoverCardContent>
        </HoverCard>
      </div>
    </aside>
  );
}
