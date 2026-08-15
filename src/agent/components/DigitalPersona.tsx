import React from "react";
import { cn } from "@/src/lib/utils";
import { PERSONA_CALL_LIVE } from "../assets";
import { PERSONA } from "../persona";

/** 小康对外头像：与首页 / 现场一致的 call-live 图 */
export const PERSONA_AVATAR_SRC = PERSONA_CALL_LIVE;
const PERSONA_AVATAR_FALLBACK = "/avatars/xiaokang.png";

const SIZE = {
  xs: "size-7",
  sm: "size-8",
  md: "size-14",
  lg: "size-[72px]",
  xl: "size-[112px]",
} as const;

export function PersonaAvatar({
  size = "sm",
  className,
  src = PERSONA_AVATAR_SRC,
}: {
  size?: keyof typeof SIZE;
  className?: string;
  src?: string;
}) {
  return (
    <div className={cn("relative shrink-0", SIZE[size], className)}>
      <div className="relative size-full overflow-hidden rounded-full bg-muted ring-1 ring-border/70">
        <img
          src={src}
          alt={PERSONA.name}
          className="block size-full object-cover object-[center_18%]"
          draggable={false}
          loading="eager"
          onError={(e) => {
            const el = e.target as HTMLImageElement;
            if (!el.src.includes("xiaokang.png")) el.src = PERSONA_AVATAR_FALLBACK;
          }}
        />
      </div>
    </div>
  );
}

/** 对话顶栏等：头像 + 名称 */
export default function DigitalPersona({
  name = PERSONA.name,
  className,
  showAvatar = true,
}: {
  name?: string;
  className?: string;
  showAvatar?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      {showAvatar && <PersonaAvatar size="sm" />}
      <span className="truncate text-[14px] font-semibold text-foreground">{name}</span>
    </div>
  );
}
