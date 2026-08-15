import React, { useMemo, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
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
import { cn } from "@/src/lib/utils";
import { AgentResident } from "../types";

const DEFAULT_DISTRICTS = ["文新东片区", "文新西片区", "文新南片区", "文新北片区"];

const TEMPLATE_HEADERS = [
  "姓名",
  "手机号",
  "性别",
  "年龄",
  "片区",
  "疾病",
  "随访周期",
  "标签",
  "沟通偏好",
] as const;

const TEMPLATE_SAMPLE = [
  ["周明华", "13800001111", "女", "68", "文新东片区", "高血压,糖尿病", "每月", "依从性好", "正常语速 · 白天拨打"],
  ["王建国", "13900002222", "男", "72", "文新西片区", "高血压", "每季度", "需家属协助", "慢速 · 上午拨打"],
];

interface ImportResidentsDialogProps {
  districts?: string[];
  onImport: (residents: AgentResident[]) => void;
}

type ParseIssue = { line: number; message: string };

function splitList(text: string) {
  return text
    .split(/[,，、;/；]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseGender(raw: string): "male" | "female" | null {
  const t = raw.trim();
  if (/^(男|male|m)$/i.test(t)) return "male";
  if (/^(女|female|f)$/i.test(t)) return "female";
  return null;
}

/** 简易 CSV 行解析（支持引号包裹） */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if ((ch === "," || ch === "\t") && !inQuotes) {
      out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function downloadTemplate() {
  const lines = [
    TEMPLATE_HEADERS.join(","),
    ...TEMPLATE_SAMPLE.map((row) =>
      row.map((cell) => (cell.includes(",") ? `"${cell}"` : cell)).join(",")
    ),
  ];
  const bom = "\uFEFF";
  const blob = new Blob([bom + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "居民批量导入模板.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function parseImportText(
  text: string,
  fallbackDistrict: string
): { residents: AgentResident[]; issues: ParseIssue[] } {
  const rawLines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    return { residents: [], issues: [{ line: 0, message: "文件为空" }] };
  }

  const headerCells = splitCsvLine(rawLines[0]!);
  const looksLikeHeader = headerCells.some((c) => /姓名|手机|电话|name|phone/i.test(c));
  const dataLines = looksLikeHeader ? rawLines.slice(1) : rawLines;
  const headerOffset = looksLikeHeader ? 2 : 1;

  const headerMap = new Map<string, number>();
  if (looksLikeHeader) {
    headerCells.forEach((h, i) => {
      const key = h.replace(/\s/g, "");
      if (/姓名|name/i.test(key)) headerMap.set("name", i);
      else if (/手机|电话|phone/i.test(key)) headerMap.set("phone", i);
      else if (/性别|gender/i.test(key)) headerMap.set("gender", i);
      else if (/年龄|age/i.test(key)) headerMap.set("age", i);
      else if (/片区|社区|district/i.test(key)) headerMap.set("district", i);
      else if (/疾病|病种|disease/i.test(key)) headerMap.set("diseases", i);
      else if (/随访周期|周期|cycle/i.test(key)) headerMap.set("followCycle", i);
      else if (/标签|tag/i.test(key)) headerMap.set("tags", i);
      else if (/沟通|偏好|preference/i.test(key)) headerMap.set("preference", i);
    });
  } else {
    // 无表头：按模板列序
    TEMPLATE_HEADERS.forEach((_, i) => {
      const keys = [
        "name",
        "phone",
        "gender",
        "age",
        "district",
        "diseases",
        "followCycle",
        "tags",
        "preference",
      ] as const;
      headerMap.set(keys[i]!, i);
    });
  }

  if (!headerMap.has("name") || !headerMap.has("phone")) {
    return {
      residents: [],
      issues: [{ line: 1, message: "未识别到「姓名」「手机号」列，请先下载模板" }],
    };
  }

  const residents: AgentResident[] = [];
  const issues: ParseIssue[] = [];
  const seenPhones = new Set<string>();
  const stamp = Date.now();

  dataLines.forEach((line, idx) => {
    const rowNo = idx + headerOffset;
    const cells = splitCsvLine(line);
    const get = (key: string) => {
      const i = headerMap.get(key);
      return i == null ? "" : (cells[i] ?? "").trim();
    };

    const name = get("name");
    const phone = get("phone").replace(/\s|-/g, "");
    if (!name && !phone) return;

    if (!name) {
      issues.push({ line: rowNo, message: "缺少姓名" });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      issues.push({ line: rowNo, message: `手机号无效：${phone || "空"}` });
      return;
    }
    if (seenPhones.has(phone)) {
      issues.push({ line: rowNo, message: `手机号重复：${phone}` });
      return;
    }

    const gender = parseGender(get("gender")) ?? "female";
    const ageRaw = get("age");
    const age = ageRaw ? Number(ageRaw) : 65;
    if (!Number.isFinite(age) || age < 0 || age > 120) {
      issues.push({ line: rowNo, message: `年龄无效：${ageRaw}` });
      return;
    }

    const diseases = splitList(get("diseases"));
    seenPhones.add(phone);
    residents.push({
      id: `r_imp_${stamp}_${idx}`,
      name,
      phone,
      gender,
      age,
      district: get("district") || fallbackDistrict,
      diseases: diseases.length > 0 ? diseases : ["建档居民"],
      followCycle: get("followCycle") || "每月",
      tags: splitList(get("tags")),
      preference: get("preference") || "正常语速 · 白天拨打",
      history: [],
    });
  });

  return { residents, issues };
}

export default function ImportResidentsDialog({
  districts,
  onImport,
}: ImportResidentsDialogProps) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<AgentResident[]>([]);
  const [issues, setIssues] = useState<ParseIssue[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fallbackDistrict = useMemo(
    () => districts?.[0] ?? DEFAULT_DISTRICTS[0],
    [districts]
  );

  const reset = () => {
    setFileName(null);
    setPreview([]);
    setIssues([]);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const applyText = (text: string, name?: string) => {
    const { residents, issues: nextIssues } = parseImportText(text, fallbackDistrict);
    setFileName(name ?? "粘贴内容");
    setPreview(residents);
    setIssues(nextIssues);
    setError(
      residents.length === 0
        ? nextIssues[0]?.message ?? "未解析到有效居民，请检查表格"
        : null
    );
  };

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    if (!/\.(csv|txt|tsv)$/i.test(file.name) && !file.type.includes("text") && file.type !== "") {
      // 仍尝试读取；Excel 需另存 CSV
      if (/\.(xlsx|xls)$/i.test(file.name)) {
        setError("暂请另存为 CSV 后导入（可用「下载模板」）");
        return;
      }
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      applyText(text, file.name);
    };
    reader.onerror = () => setError("读取文件失败");
    reader.readAsText(file, "UTF-8");
  };

  const submit = () => {
    if (preview.length === 0) {
      setError("请先上传 CSV 或粘贴表格内容");
      return;
    }
    onImport(preview);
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
        <Button size="sm" variant="outline" className="h-7 text-[12px]">
          <Upload className="size-3.5" data-icon="inline-start" />
          批量导入
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg gap-0 p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border/60 px-4 py-3">
          <DialogTitle className="text-sm">批量导入居民</DialogTitle>
          <DialogDescription className="text-[11px]">
            上传医院/社区导出的 CSV，或粘贴表格；导入后加入建档名单与画像库
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 px-4 py-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 text-[12px]"
              onClick={downloadTemplate}
            >
              <Download className="size-3.5" data-icon="inline-start" />
              下载模板
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-7 text-[12px]"
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="size-3.5" data-icon="inline-start" />
              选择 CSV
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.txt,.tsv,text/csv,text/plain"
              className="hidden"
              onChange={(e) => {
                onPickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <textarea
            className="min-h-[88px] w-full resize-y rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-[12px] leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            placeholder={"也可直接粘贴表格内容，首行建议含：姓名,手机号,性别,年龄,片区…"}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (text && text.includes("\n")) {
                e.preventDefault();
                applyText(text, "粘贴表格");
              }
            }}
            onBlur={(e) => {
              const text = e.target.value.trim();
              if (text) applyText(text, "粘贴表格");
            }}
          />

          {fileName && (
            <p className="text-[11px] text-muted-foreground">
              来源：{fileName}
              {preview.length > 0 && (
                <>
                  {" "}
                  · 可导入{" "}
                  <span className="font-medium text-foreground">{preview.length}</span> 人
                </>
              )}
              {issues.length > 0 && (
                <>
                  {" "}
                  · 跳过{" "}
                  <span className="font-medium text-amber-700">{issues.length}</span> 行
                </>
              )}
            </p>
          )}

          {error && <p className="text-[11px] text-destructive">{error}</p>}

          {preview.length > 0 && (
            <div className="max-h-[200px] overflow-y-auto rounded-lg ring-1 ring-border/50">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-muted/80 text-muted-foreground">
                  <tr>
                    <th className="px-2.5 py-1.5 font-medium">姓名</th>
                    <th className="px-2.5 py-1.5 font-medium">手机</th>
                    <th className="px-2.5 py-1.5 font-medium">片区</th>
                    <th className="px-2.5 py-1.5 font-medium">疾病</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {preview.slice(0, 40).map((r) => (
                    <tr key={r.id}>
                      <td className="px-2.5 py-1.5 font-medium">{r.name}</td>
                      <td className="px-2.5 py-1.5 font-mono tabular-nums text-muted-foreground">
                        {r.phone}
                      </td>
                      <td className="px-2.5 py-1.5 text-muted-foreground">{r.district}</td>
                      <td className="truncate px-2.5 py-1.5 text-muted-foreground">
                        {r.diseases.join("、")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 40 && (
                <p className="border-t border-border/40 px-2.5 py-1.5 text-[10px] text-muted-foreground">
                  仅预览前 40 条，导入将包含全部 {preview.length} 人
                </p>
              )}
            </div>
          )}

          {issues.length > 0 && (
            <div
              className={cn(
                "max-h-[88px] overflow-y-auto rounded-md bg-amber-50 px-2.5 py-2 text-[10px] text-amber-900"
              )}
            >
              {issues.slice(0, 8).map((it, i) => (
                <p key={`${it.line}-${i}`}>
                  第 {it.line} 行：{it.message}
                </p>
              ))}
              {issues.length > 8 && <p>…另有 {issues.length - 8} 条问题已跳过</p>}
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-border/60 px-4 py-3">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 text-[12px]"
            onClick={() => setOpen(false)}
          >
            取消
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-7 text-[12px]"
            disabled={preview.length === 0}
            onClick={submit}
          >
            导入 {preview.length > 0 ? `${preview.length} 人` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
