import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Skill } from "../types";
import {
  BTN_INK,
  BTN_SOFT,
  FIELD,
  FIELD_CTRL,
  LABEL,
  Modal,
  SELECT_TRIGGER,
  cn,
} from "@/src/lib/js-ui";

const DEFAULT_CATEGORIES = ["慢病管理", "公卫通知", "妇幼保健", "临床协同"];

interface AddSkillDialogProps {
  categories?: string[];
  onAdd: (skill: Skill) => void;
}

type FormState = {
  name: string;
  category: string;
  goal: string;
  collects: string;
  keywords: string;
  emoji: string;
};

const EMPTY: FormState = {
  name: "",
  category: DEFAULT_CATEGORIES[0],
  goal: "",
  collects: "",
  keywords: "",
  emoji: "📋",
};

function splitList(text: string) {
  return text
    .split(/[,，、；;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function AddSkillDialog({ categories, onAdd }: AddSkillDialogProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const merged = new Set([...(categories ?? []), ...DEFAULT_CATEGORIES]);
    return [...merged].filter(Boolean);
  }, [categories]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const reset = () => {
    setForm({ ...EMPTY, category: categoryOptions[0] ?? DEFAULT_CATEGORIES[0] });
    setError(null);
  };

  const close = () => {
    setOpen(false);
    reset();
  };

  const submit = () => {
    const name = form.name.trim();
    const goal = form.goal.trim();
    const category = form.category.trim() || DEFAULT_CATEGORIES[0];

    if (!name) {
      setError("请填写技能名称");
      return;
    }
    if (!goal) {
      setError("请填写随访目标");
      return;
    }

    const collects = splitList(form.collects);
    const keywords = splitList(form.keywords);
    const id = `sk_custom_${Date.now()}`;

    const skill: Skill = {
      id,
      name,
      category,
      goal,
      collects: collects.length > 0 ? collects : ["核心随访信息"],
      keywords: keywords.length > 0 ? keywords : [name],
      loaded: true,
      emoji: form.emoji.trim() || "📋",
    };

    onAdd(skill);
    close();
  };

  return (
    <>
      <button type="button" className={BTN_INK} onClick={() => setOpen(true)}>
        <Plus className="size-3.5" />
        新建技能
      </button>
      <Modal
        open={open}
        onClose={close}
        title="新建技能"
        maxWidth="max-w-md"
        footer={
          <>
            <button type="button" className={BTN_SOFT} onClick={close}>
              取消
            </button>
            <button type="button" className={BTN_INK} onClick={submit}>
              创建
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-[11px] text-neutral-500">
            创建后即可被小康开方案时按名称与匹配词自动选用
          </p>
          <div>
            <label className={LABEL}>技能名称</label>
            <input
              className={cn(FIELD, FIELD_CTRL)}
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="如：骨质疏松随访"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>分类</label>
              <Select value={form.category} onValueChange={(v) => set("category", v)}>
                <SelectTrigger className={cn(SELECT_TRIGGER, "w-full")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((c) => (
                    <SelectItem key={c} value={c} className="text-xs">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className={LABEL}>图标（可选）</label>
              <input
                className={cn(FIELD, FIELD_CTRL)}
                value={form.emoji}
                onChange={(e) => set("emoji", e.target.value)}
                placeholder="📋"
                maxLength={4}
              />
            </div>
          </div>
          <div>
            <label className={LABEL}>随访目标</label>
            <textarea
              className={cn(FIELD, "min-h-[80px] py-2")}
              value={form.goal}
              onChange={(e) => set("goal", e.target.value)}
              placeholder="一句话说明外呼要达成什么"
              rows={2}
            />
          </div>
          <div>
            <label className={LABEL}>采集项</label>
            <input
              className={cn(FIELD, FIELD_CTRL)}
              value={form.collects}
              onChange={(e) => set("collects", e.target.value)}
              placeholder="用顿号或逗号分隔，如：用药情况、不适症状"
            />
          </div>
          <div>
            <label className={LABEL}>匹配词</label>
            <input
              className={cn(FIELD, FIELD_CTRL)}
              value={form.keywords}
              onChange={(e) => set("keywords", e.target.value)}
              placeholder="自然语言触发词，如：骨质疏松、骨密度"
            />
          </div>
          {error ? <p className="text-[11px] text-rose-600">{error}</p> : null}
        </div>
      </Modal>
    </>
  );
}
