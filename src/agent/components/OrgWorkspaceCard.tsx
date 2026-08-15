import React from "react";
import { PERSONA } from "../persona";

/** 当前登录空间的组织上下文（演示数据） */
export const ORG_CONTEXT = {
  platform: "AI康享家",
  hospital: "西湖区第一人民医院",
  hospitalTag: "医联体牵头",
  community: "文新街道社区卫生服务中心",
  dept: "公卫科 · 慢病与家医随访组",
  coverage: "文新东 / 西 / 南 / 北片区",
  operator: {
    name: PERSONA.nurseName,
    role: "责任医生",
  },
  agent: {
    name: PERSONA.name,
    role: PERSONA.title,
  },
} as const;

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-[12px] leading-snug text-foreground">{children}</div>
    </div>
  );
}

/** 顶栏头像悬停：当前组织空间 */
export default function OrgWorkspaceCard() {
  const o = ORG_CONTEXT;
  return (
    <div className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-border/55 px-3.5 py-2.5">
        <p className="text-[13px] font-semibold text-foreground">组织工作空间</p>
        <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {o.platform}
        </span>
      </div>

      <div className="space-y-3 px-3.5 py-3">
        <Field label="医院">
          {o.hospital}
          <span className="ml-1.5 text-[10px] text-muted-foreground">{o.hospitalTag}</span>
        </Field>

        <Field label="站点">
          <p>{o.community}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {o.dept} · {o.coverage}
          </p>
        </Field>

        <div className="rounded-lg bg-muted/40 px-2.5 py-2">
          <p className="text-[12px] text-foreground">
            <span className="font-medium">{o.operator.name}</span>
            <span className="text-muted-foreground"> · {o.operator.role}</span>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {o.agent.name}（{o.agent.role}）协助排程与外呼
          </p>
        </div>

        <div className="border-t border-border/50 pt-2.5">
          <p className="text-[10px] text-muted-foreground">协作流程</p>
          <p className="mt-1 text-[11px] leading-relaxed text-foreground/90">
            下达意图 → 小康拟方案 → 护士确认 → 外呼执行 → 异常回待办
          </p>
        </div>
      </div>
    </div>
  );
}
