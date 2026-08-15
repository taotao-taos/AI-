import { cn } from "@/src/lib/utils";

export const LOGO_SRC = "/brand/logo.png";

/** 抽象品牌 Logo：心形 + 电话 + 家 */
export default function AppLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={LOGO_SRC}
      alt="AI康享家"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      draggable={false}
    />
  );
}
