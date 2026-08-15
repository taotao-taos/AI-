import React from "react";
import { cn } from "@/src/lib/utils";
import { SCENE_ICONS, SKILL_ICONS } from "../assets";
import { Skill } from "../types";

const ICON_SIZE = {
  xs: "size-4",
  sm: "size-10",
  md: "size-12",
  lg: "size-14",
} as const;

export function SkillIcon({
  skill,
  className,
  size = "md",
}: {
  skill: Pick<Skill, "id" | "emoji">;
  className?: string;
  size?: keyof typeof ICON_SIZE;
}) {
  const src = SKILL_ICONS[skill.id];
  const dim = ICON_SIZE[size];

  if (!src) {
    return (
      <span
        className={cn(
          "select-none leading-none",
          size === "xs" ? "text-sm" : size === "sm" ? "text-xl" : size === "md" ? "text-2xl" : "text-3xl",
          className
        )}
      >
        {skill.emoji}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={cn(dim, "shrink-0 object-contain", className)}
      draggable={false}
      onError={(e) => {
        const el = e.target as HTMLImageElement;
        el.outerHTML = `<span class="select-none text-2xl leading-none">${skill.emoji}</span>`;
      }}
    />
  );
}

export function SceneIcon({
  sceneKey,
  emoji,
  className,
  size = "lg",
}: {
  sceneKey: keyof typeof SCENE_ICONS;
  emoji: string;
  className?: string;
  size?: keyof typeof ICON_SIZE;
}) {
  const src = SCENE_ICONS[sceneKey];
  const dim = ICON_SIZE[size];

  if (!src) {
    return (
      <span
        className={cn(
          "leading-none",
          size === "xs" ? "text-sm" : size === "sm" ? "text-xl" : size === "md" ? "text-2xl" : "text-3xl",
          className
        )}
      >
        {emoji}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={cn(dim, "shrink-0 object-contain", className)}
      draggable={false}
      onError={(e) => {
        (e.target as HTMLImageElement).outerHTML = `<span class="text-2xl leading-none">${emoji}</span>`;
      }}
    />
  );
}
