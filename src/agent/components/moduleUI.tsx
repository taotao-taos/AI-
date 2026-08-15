import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { cn } from "@/src/lib/utils";
import { CARD, CARD_HOVER, PANEL } from "@/src/lib/js-ui";

/** 京小灵：白底卡、13px 圆角、轻描边 */
export const moduleStyles = {
  page: "flex flex-col gap-4 animate-page-enter bg-white text-neutral-800",
  pageCompact: "flex flex-col gap-3 animate-page-enter bg-white text-neutral-800",
  header: cn(PANEL, "py-0"),
  hero: cn(PANEL, "relative shrink-0"),
  tile: cn(CARD, CARD_HOVER, "overflow-hidden"),
  tileFlat: cn(PANEL, "transition-all duration-200"),
  card: "rounded-[13px] py-0",
  sectionTitle: "text-[12px] font-medium tracking-wide text-neutral-500",
  chip: "rounded-[7px] border border-neutral-200 px-3 py-1.5 text-left transition-all duration-200 hover:border-neutral-300",
  chipActive: "border-neutral-300 bg-neutral-100 font-medium text-neutral-900",
  chipIdle: "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50",
  inset: "rounded-[7px] border border-neutral-200 bg-neutral-50",
  callout: "rounded-[7px] border border-neutral-200 px-3 py-2",
  feedItem: "rounded-[7px] border border-transparent px-2 py-1",
  empty: "rounded-[13px] border border-dashed border-neutral-200 py-10",
  stageNode: "rounded-[7px] border border-neutral-200",
  panel: cn(PANEL, "flex h-full min-h-0 flex-col overflow-hidden"),
  panelScroll: cn(PANEL, "flex h-full min-h-0 flex-col overflow-hidden"),
  panelHeader:
    "flex h-11 shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4",
  panelBody: "min-h-0 flex-1 px-4 py-3",
  panelBodyScroll: "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3",
  kpiTile:
    "flex h-[72px] flex-col justify-between p-3 text-left transition-all duration-200 hover:bg-neutral-50",
} as const;

interface ModulePageProps {
  children: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function ModulePage({ children, compact, className }: ModulePageProps) {
  return (
    <div className={cn(compact ? moduleStyles.pageCompact : moduleStyles.page, className)}>
      {children}
    </div>
  );
}

interface ModuleHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  variant?: "glass" | "accent";
}

export function ModuleHeader({
  title,
  description,
  action,
  className,
  variant = "glass",
}: ModuleHeaderProps) {
  return (
    <Card
      className={cn(
        variant === "glass"
          ? moduleStyles.header
          : cn(PANEL, "overflow-hidden py-0"),
        className
      )}
    >
      <CardHeader
        className={cn(
          "flex flex-col gap-2 px-4 py-3.5",
          action && "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="min-w-0">
          <CardTitle className="text-[16px] font-semibold tracking-tight">{title}</CardTitle>
          {description && (
            <CardDescription className={cn("mt-1 text-[13px]", typeof description === "string" && "max-w-xl")}>
              {description}
            </CardDescription>
          )}
        </div>
        {action}
      </CardHeader>
    </Card>
  );
}

type ModuleTileProps = React.ComponentProps<"div"> & {
  size?: "default" | "sm";
  children: React.ReactNode;
};

export function ModuleTile({ children, className, size = "sm", ...props }: ModuleTileProps) {
  return (
    <Card className={cn(moduleStyles.tile, moduleStyles.card, className)} size={size} {...props}>
      {children}
    </Card>
  );
}

interface ModuleSectionProps {
  title: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function ModuleSection({ title, meta, children, className }: ModuleSectionProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {typeof title === "string" ? (
          <h3 className={moduleStyles.sectionTitle}>{title}</h3>
        ) : (
          title
        )}
        {meta}
      </div>
      {children}
    </div>
  );
}

type ModuleChipProps = React.ComponentPropsWithoutRef<"button"> & {
  active?: boolean;
};

export function ModuleChip({ active, className, children, type = "button", ...props }: ModuleChipProps) {
  return (
    <button
      type={type}
      className={cn(
        moduleStyles.chip,
        active ? moduleStyles.chipActive : moduleStyles.chipIdle,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

interface ModuleEmptyProps {
  children: React.ReactNode;
  className?: string;
}

export function ModuleEmpty({ children, className }: ModuleEmptyProps) {
  return (
    <Card className={cn(moduleStyles.empty, "py-0", className)}>
      <CardContent className="py-10 text-center text-[13px] text-neutral-500">{children}</CardContent>
    </Card>
  );
}

interface ModulePanelProps {
  title: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  bodyRef?: React.RefObject<HTMLDivElement | null>;
  scrollBody?: boolean;
  style?: React.CSSProperties;
}

export function ModulePanel({
  title,
  action,
  children,
  className,
  bodyClassName,
  bodyRef,
  scrollBody = false,
  style,
}: ModulePanelProps) {
  return (
    <section className={cn(moduleStyles.panel, className)} style={style}>
      <div className={moduleStyles.panelHeader}>
        <div className="min-w-0 text-[13px] font-medium leading-none">{title}</div>
        {action && <div className="flex shrink-0 items-center gap-1">{action}</div>}
      </div>
      <div
        ref={bodyRef}
        className={cn(scrollBody ? moduleStyles.panelBodyScroll : moduleStyles.panelBody, bodyClassName)}
      >
        {children}
      </div>
    </section>
  );
}
