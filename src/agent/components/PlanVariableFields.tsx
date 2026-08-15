import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { cn } from "@/src/lib/utils";
import { SkillVariableDef, slugKey, VARIABLE_CATALOG } from "../skillVariables";

interface PlanVariableFieldsProps {
  defs: SkillVariableDef[];
  values: Record<string, string>;
  editable?: boolean;
  onChange?: (key: string, value: string) => void;
  onDefsChange?: (defs: SkillVariableDef[], values: Record<string, string>) => void;
  className?: string;
}

/** 外呼方案话术变量配置（按模板不同；可增删字段） */
export default function PlanVariableFields({
  defs,
  values,
  editable = false,
  onChange,
  onDefsChange,
  className,
}: PlanVariableFieldsProps) {
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newValue, setNewValue] = useState("");

  const removeDef = (key: string) => {
    const nextDefs = defs.filter((d) => d.key !== key);
    const nextValues = { ...values };
    delete nextValues[key];
    onDefsChange?.(nextDefs, nextValues);
  };

  const addDef = () => {
    const label = newLabel.trim();
    if (!label) return;
    const catalog = VARIABLE_CATALOG.find((c) => c.label === label);
    const key = catalog?.key ?? slugKey(label);
    if (defs.some((d) => d.key === key || d.label === label)) {
      setAdding(false);
      setNewLabel("");
      setNewValue("");
      return;
    }
    const def: SkillVariableDef = catalog
      ? { ...catalog, defaultValue: newValue.trim() || catalog.defaultValue }
      : {
          key,
          label,
          defaultValue: newValue.trim(),
          maxLength: 50,
          placeholder: `请填写${label}`,
        };
    const nextDefs = [...defs, def];
    const nextValues = {
      ...values,
      [key]: newValue.trim() || def.defaultValue,
    };
    onDefsChange?.(nextDefs, nextValues);
    setAdding(false);
    setNewLabel("");
    setNewValue("");
  };

  const suggestions = VARIABLE_CATALOG.filter(
    (c) => !defs.some((d) => d.key === c.key || d.label === c.label)
  ).slice(0, 6);

  return (
    <div className={cn("overflow-hidden rounded-lg ring-1 ring-border/50", className)}>
      <div className="border-b border-border/40 bg-muted/30 px-2.5 py-2">
        <div className="text-[13px] font-medium text-foreground">话术变量配置</div>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
          随随访技能与您的指令自动生成；也可增删字段，或跟小康说「加上体检时间」
        </p>
      </div>
      <div className="divide-y divide-border/40">
        {defs.length === 0 ? (
          <p className="px-2.5 py-3 text-center text-[13px] text-muted-foreground">暂无变量，请添加</p>
        ) : (
          defs.map((def, idx) => {
            const value = values[def.key] ?? def.defaultValue;
            const maxLen = def.maxLength ?? 50;
            return (
              <div
                key={def.key}
                className={cn(
                  "flex items-start gap-2.5 px-2.5 py-2.5",
                  idx % 2 === 0 ? "bg-background/90" : "bg-muted/15"
                )}
              >
                <span className="mt-2 w-4 shrink-0 text-right font-mono text-[12px] text-muted-foreground">
                  {idx + 1}
                </span>
                <label className="mt-2 w-[5.5rem] shrink-0 text-[13px] font-medium text-foreground/90">
                  {def.label}
                </label>
                {editable ? (
                  <textarea
                    value={value}
                    maxLength={maxLen}
                    rows={2}
                    placeholder={def.placeholder}
                    onChange={(e) => onChange?.(def.key, e.target.value)}
                    className="min-h-[2.75rem] flex-1 resize-none rounded-md border border-dashed border-primary/25 bg-background px-2.5 py-1.5 text-[13px] leading-relaxed text-foreground outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                  />
                ) : (
                  <p className="flex-1 rounded-md border border-dashed border-border/50 bg-muted/20 px-2.5 py-1.5 text-[13px] leading-relaxed text-foreground">
                    {value}
                  </p>
                )}
                <div className="mt-2 flex shrink-0 flex-col items-end gap-1">
                  <span className="w-10 text-right font-mono text-[11px] text-muted-foreground">
                    {value.length}/{maxLen}
                  </span>
                  {editable && onDefsChange && (
                    <button
                      type="button"
                      className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="删除此变量"
                      onClick={() => removeDef(def.key)}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      {editable && onDefsChange && (
        <div className="border-t border-border/40 bg-muted/20 px-2.5 py-2.5">
          {!adding ? (
            <Button
              size="sm"
              variant="outline"
              className="h-9 w-full text-[13px]"
              onClick={() => setAdding(true)}
            >
              <Plus className="size-3.5" data-icon="inline-start" />
              新增话术变量
            </Button>
          ) : (
            <div className="space-y-2">
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="变量名称，如：体检时间"
                className="h-9 text-[13px]"
              />
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="默认内容（可选）"
                className="h-9 text-[13px]"
              />
              {suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      className="rounded-md bg-background px-2 py-1 text-[12px] text-primary ring-1 ring-border/50 hover:bg-primary/5"
                      onClick={() => {
                        setNewLabel(s.label);
                        setNewValue(s.defaultValue);
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-1.5">
                <Button size="sm" className="h-9 flex-1 text-[13px]" onClick={addDef}>
                  确认添加
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 text-[13px]"
                  onClick={() => {
                    setAdding(false);
                    setNewLabel("");
                    setNewValue("");
                  }}
                >
                  取消
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
