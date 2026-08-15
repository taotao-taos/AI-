import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Lock, Trash2 } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Textarea } from "@/src/components/ui/textarea";
import { cn } from "@/src/lib/utils";
import {
  OnlinePageHeader,
  OnlineSectionHeader,
  SegmentedTabBar,
} from "@/src/lib/js-ui";
import { Skill } from "../types";
import { moduleStyles } from "./moduleUI";
import { SkillIcon } from "./SkillIcon";
import AddSkillDialog from "./AddSkillDialog";

interface SkillLibraryProps {
  skills: Skill[];
  onAdd: (skill: Skill) => void;
  onDelete: (skillId: string) => void;
}

/** 技能库：紧凑列表 + 新建 / 删除 */
export default function SkillLibrary({ skills, onAdd, onDelete }: SkillLibraryProps) {
  const categories = useMemo(
    () => ["全部", ...Array.from(new Set(skills.map((s) => s.category)))],
    [skills]
  );
  const [filter, setFilter] = useState("全部");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Skill | null>(null);

  useEffect(() => {
    if (filter !== "全部" && !categories.includes(filter)) {
      setFilter("全部");
    }
  }, [categories, filter]);

  const visible = filter === "全部" ? skills : skills.filter((s) => s.category === filter);
  const existingCategories = useMemo(
    () => Array.from(new Set(skills.map((s) => s.category))),
    [skills]
  );

  const confirmDelete = () => {
    if (!pendingDelete) return;
    onDelete(pendingDelete.id);
    if (expandedId === pendingDelete.id) setExpandedId(null);
    setPendingDelete(null);
  };

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-0">
      <OnlinePageHeader title="技能库">
        <p className="font-mono text-[12px] tabular-nums text-neutral-500">
          共 <span className="font-medium text-neutral-800">{skills.length}</span> 个
        </p>
        <AddSkillDialog categories={existingCategories} onAdd={onAdd} />
      </OnlinePageHeader>

      <SegmentedTabBar
        value={filter}
        onChange={setFilter}
        items={categories.map((cat) => {
          const count =
            cat === "全部" ? skills.length : skills.filter((s) => s.category === cat).length;
          return { id: cat, label: `${cat} · ${count}` };
        })}
        ariaLabel="技能分类"
      />

      <OnlineSectionHeader title={filter === "全部" ? "全部技能" : filter} />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {visible.length === 0 ? (
          <div
            className={cn(
              moduleStyles.tileFlat,
              "px-4 py-12 text-center text-[12px] text-muted-foreground"
            )}
          >
            暂无技能，可点击右上角新建
          </div>
        ) : (
          <ul className={cn(moduleStyles.tileFlat, "stagger-children divide-y divide-border/50")}>
            {visible.map((s) => {
              const open = expandedId === s.id;
              return (
                <li key={s.id}>
                  <div className="flex items-start gap-3 px-3 py-3 sm:px-4">
                    <SkillIcon skill={s} size="sm" />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h2 className="text-[13px] font-medium text-foreground">{s.name}</h2>
                        <span className="text-[11px] text-muted-foreground">{s.category}</span>
                        {s.id.startsWith("sk_custom_") && (
                          <span className="text-[10px] text-muted-foreground">自建</span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                        {s.goal}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {s.collects.slice(0, open ? s.collects.length : 4).map((c) => (
                          <span
                            key={c}
                            className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                          >
                            {c}
                          </span>
                        ))}
                        {!open && s.collects.length > 4 && (
                          <span className="px-1 text-[10px] text-muted-foreground">
                            +{s.collects.length - 4}
                          </span>
                        )}
                      </div>

                      {open && (
                        <div className="mt-3 space-y-3 border-t border-border/50 pt-3">
                          {s.keywords.length > 0 && (
                            <div>
                              <p className={moduleStyles.sectionTitle}>匹配词</p>
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {s.keywords.map((k) => (
                                  <Badge
                                    key={k}
                                    variant="outline"
                                    className="h-5 px-1.5 text-[10px] font-normal"
                                  >
                                    {k}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          <p className="text-[11px] leading-relaxed text-muted-foreground">
                            话术按居民画像逐人生成，同一技能对不同居民表达不同。
                          </p>
                          <details className="group">
                            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                              <Lock className="size-3" />
                              管理员话术微调
                              <ChevronDown className="size-3 transition-transform group-open:rotate-180" />
                            </summary>
                            <div className="mt-2 space-y-1.5 rounded-lg bg-muted/40 p-2.5">
                              <Textarea
                                rows={2}
                                readOnly
                                placeholder="演示环境暂不支持保存"
                                className="min-h-0 cursor-not-allowed text-[11px] opacity-80"
                              />
                              <p className="text-[10px] text-muted-foreground">
                                正式版可配置技能级系统指令
                              </p>
                            </div>
                          </details>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Button
                        size="sm"
                        variant="destructive"
                        className="h-8 px-2.5 text-[12px]"
                        onClick={() => setPendingDelete(s)}
                      >
                        <Trash2 className="size-3.5" data-icon="inline-start" />
                        删除
                      </Button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                        onClick={() => setExpandedId(open ? null : s.id)}
                        aria-expanded={open}
                      >
                        {open ? "收起" : "详情"}
                        <ChevronDown
                          className={cn("size-3 transition-transform", open && "rotate-180")}
                        />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent className="max-w-sm gap-0 p-0 sm:max-w-sm">
          <DialogHeader className="border-b border-border/60 px-4 py-3">
            <DialogTitle className="text-sm">删除技能</DialogTitle>
            <DialogDescription className="text-[11px]">
              确定删除「{pendingDelete?.name}」？删除后无法从技能库选用，已创建的任务不受影响。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 px-5 py-3 sm:justify-end">
            <Button variant="secondary" size="sm" onClick={() => setPendingDelete(null)}>
              取消
            </Button>
            <Button variant="destructive" size="sm" onClick={confirmDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
