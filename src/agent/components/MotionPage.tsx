import React from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** 模块页切换入场：轻上移 + 淡入 */
export function MotionPage({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={cn("flex h-full min-h-0 flex-col", className)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.32, ease }}
    >
      {children}
    </motion.div>
  );
}

/** 首页问候区等区块错落入场 */
export function MotionRise({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay, ease }}
    >
      {children}
    </motion.div>
  );
}
