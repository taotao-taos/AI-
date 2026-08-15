/**
 * 京小灵 / JoySupport 运行时入口。
 * 业务页优先从此处取常量与组件，勿另造平行按钮/列表壳。
 */
import React from "react";
import { cn } from "@joysupport/ui";

export {
  BTN_INK,
  BTN_SOFT,
  BTN_OUTLINE,
  BTN_DANGER,
  BTN_MD,
  FIELD,
  FIELD_CTRL,
  LABEL,
  SEARCH_FIELD,
  SEARCH_WIDTH,
  SELECT_TRIGGER,
  CARD,
  CARD_HOVER,
  PANEL,
  PAGE,
  ONLINE_PAGE,
  MODAL_OVERLAY,
  MODAL_PANEL,
  SEGMENTED_BAR,
  badgeClass,
  badgeTones,
  onlineTableClass,
  LIST_PAGE_SIZE,
  paginateItems,
  getTotalPages,
  cn,
  Modal,
  PageHeader,
  OnlinePageToolbar,
  OnlineSectionHeader,
  OnlineEmptyRow,
  SegmentedTabBar,
  ListPagination,
  ContentBusy,
  MatrixLoader,
  CardIcon,
  HoverActionMenu,
} from "@joysupport/ui";

/** 列表页顶栏：左标题 + 右工具（搜索/新建） */
export function OnlinePageHeader({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex flex-col gap-3 border-b border-neutral-200/60 pb-3.5 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-neutral-900">{title}</h1>
        {description ? (
          <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-500">{description}</p>
        ) : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{children}</div>
      ) : null}
    </div>
  );
}
