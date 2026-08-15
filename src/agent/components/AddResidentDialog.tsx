import React, { useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { AgentResident } from "../types";

const DEFAULT_DISTRICTS = ["文新东片区", "文新西片区", "文新南片区", "文新北片区"];

const FOLLOW_CYCLES = ["每月", "每季度", "每两周", "按免疫程序", "按需"];

interface AddResidentDialogProps {
  districts?: string[];
  onAdd: (resident: AgentResident) => void;
}

type FormState = {
  name: string;
  phone: string;
  gender: "male" | "female";
  age: string;
  district: string;
  diseases: string;
  followCycle: string;
  tags: string;
  preference: string;
};

const EMPTY: FormState = {
  name: "",
  phone: "",
  gender: "male",
  age: "",
  district: DEFAULT_DISTRICTS[0],
  diseases: "",
  followCycle: "每月",
  tags: "",
  preference: "",
};

function splitList(text: string) {
  return text
    .split(/[,，、]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function AddResidentDialog({ districts, onAdd }: AddResidentDialogProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const districtOptions = useMemo(() => {
    const merged = new Set([...(districts ?? []), ...DEFAULT_DISTRICTS]);
    return [...merged];
  }, [districts]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const reset = () => {
    setForm({ ...EMPTY, district: districtOptions[0] ?? DEFAULT_DISTRICTS[0] });
    setError(null);
  };

  const submit = () => {
    const name = form.name.trim();
    const phone = form.phone.trim().replace(/\s/g, "");
    const age = Number(form.age);

    if (!name) {
      setError("请填写居民姓名");
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      setError("请填写 11 位手机号");
      return;
    }
    if (!Number.isFinite(age) || age < 0 || age > 120) {
      setError("请填写有效年龄");
      return;
    }

    const diseases = splitList(form.diseases);
    const resident: AgentResident = {
      id: `r_${Date.now()}`,
      name,
      phone,
      gender: form.gender,
      age,
      district: form.district,
      diseases: diseases.length > 0 ? diseases : ["建档居民"],
      followCycle: form.followCycle,
      tags: splitList(form.tags),
      preference: form.preference.trim() || "正常语速 · 白天拨打",
      history: [],
    };

    onAdd(resident);
    setOpen(false);
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus className="size-3.5" data-icon="inline-start" />
          新增居民
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border/60 px-4 py-3">
          <DialogTitle className="text-sm">新增居民建档</DialogTitle>
          <DialogDescription className="text-[11px]">
            录入后将加入本社区建档名单，可用于外呼筛选与画像积累
          </DialogDescription>
        </DialogHeader>

        <div className="grid max-h-[min(60vh,520px)] gap-3 overflow-y-auto px-4 py-4 sm:grid-cols-2">
          <Field label="姓名 *" className="sm:col-span-2">
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="如：周明华"
              className="h-8 text-[11px]"
            />
          </Field>
          <Field label="手机号 *">
            <Input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="11 位手机号"
              className="h-8 text-[11px]"
            />
          </Field>
          <Field label="年龄 *">
            <Input
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => set("age", e.target.value)}
              placeholder="岁"
              className="h-8 text-[11px]"
            />
          </Field>
          <Field label="性别">
            <Select value={form.gender} onValueChange={(v) => set("gender", v as "male" | "female")}>
              <SelectTrigger className="h-8 w-full text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">男</SelectItem>
                <SelectItem value="female">女</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="所在片区">
            <Select value={form.district} onValueChange={(v) => set("district", v)}>
              <SelectTrigger className="h-8 w-full text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {districtOptions.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="疾病 / 管理类型" className="sm:col-span-2">
            <Input
              value={form.diseases}
              onChange={(e) => set("diseases", e.target.value)}
              placeholder="多个用逗号分隔，如：2型糖尿病, 原发性高血压"
              className="h-8 text-[11px]"
            />
          </Field>
          <Field label="随访周期">
            <Select value={form.followCycle} onValueChange={(v) => set("followCycle", v)}>
              <SelectTrigger className="h-8 w-full text-[11px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOW_CYCLES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="画像标签">
            <Input
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="如：独居老人, 依从性一般"
              className="h-8 text-[11px]"
            />
          </Field>
          <Field label="沟通偏好" className="sm:col-span-2">
            <Input
              value={form.preference}
              onChange={(e) => set("preference", e.target.value)}
              placeholder="如：语速放慢 · 称呼「周大伯」· 上午拨打"
              className="h-8 text-[11px]"
            />
          </Field>
        </div>

        {error && <p className="px-4 pb-1 text-[11px] text-destructive">{error}</p>}

        <DialogFooter className="border-t border-border/60 px-4 py-3">
          <Button variant="outline" size="sm" className="h-8 text-[11px]" onClick={() => setOpen(false)}>
            取消
          </Button>
          <Button size="sm" className="h-8 text-[11px]" onClick={submit}>
            确认建档
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 text-[10px] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
