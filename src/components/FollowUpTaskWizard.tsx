import React, { useState, useEffect } from "react";
import { CheckCircle, ChevronRight, Plus, Search, X } from "lucide-react";
import {
  DAILY_CALL_QUOTA,
  DEFAULT_SAVED_SCHEMES,
  TEMPLATE_CATEGORIES,
} from "../data";
import { OutboundTemplate, Resident, SavedScheme } from "../types";

interface FollowUpTaskWizardProps {
  templates: OutboundTemplate[];
  residents: Resident[];
  onClose: () => void;
  onComplete: (payload: {
    name: string;
    templateId: string;
    variables: Record<string, string>;
    residentIds: string[];
    saveScheme: boolean;
  }) => void;
}

const STEPS = ["选择随访内容", "确认随访居民", "任务创建成功"];

export default function FollowUpTaskWizard({
  templates,
  residents,
  onClose,
  onComplete,
}: FollowUpTaskWizardProps) {
  const [step, setStep] = useState(0);
  const [schemeName, setSchemeName] = useState("老年人体检");
  const [saveScheme, setSaveScheme] = useState(false);
  const [followUpRounds, setFollowUpRounds] = useState([{ id: "round_1", label: "第1次随访" }]);
  const [activeRoundId, setActiveRoundId] = useState("round_1");
  const [selectedTemplateId, setSelectedTemplateId] = useState("exam_appointment_formal");
  const [taskVariables, setTaskVariables] = useState<Record<string, string>>({});
  const [selectedResidentIds, setSelectedResidentIds] = useState<string[]>([]);
  const [showSchemePicker, setShowSchemePicker] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [templateCategory, setTemplateCategory] = useState("all");
  const [templateSearch, setTemplateSearch] = useState("");
  const [savedSchemes] = useState<SavedScheme[]>(DEFAULT_SAVED_SCHEMES);

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  useEffect(() => {
    const tmpl = templates.find((t) => t.id === selectedTemplateId);
    if (tmpl) {
      const vars: Record<string, string> = {};
      tmpl.requiredVariables.forEach((v) => {
        vars[v.key] = v.defaultValue;
      });
      setTaskVariables(vars);
    }
  }, [selectedTemplateId, templates]);

  const applyScheme = (scheme: SavedScheme) => {
    setSchemeName(scheme.name);
    setSelectedTemplateId(scheme.templateId);
    setTaskVariables({ ...scheme.variables });
    setShowSchemePicker(false);
  };

  const selectTemplate = (id: string) => {
    setSelectedTemplateId(id);
    setShowTemplatePicker(false);
  };

  const filteredTemplates = templates.filter((t) => {
    const matchCategory =
      templateCategory === "all" || t.category === templateCategory;
    const displayName = t.displayName || t.name;
    const matchSearch =
      !templateSearch ||
      displayName.includes(templateSearch) ||
      t.description.includes(templateSearch);
    return matchCategory && matchSearch;
  });

  const handleNext = () => {
    if (step === 0) {
      if (!schemeName.trim()) {
        alert("请输入方案名称！");
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (selectedResidentIds.length === 0) {
        alert("请至少选择一名随访居民！");
        return;
      }
      onComplete({
        name: schemeName,
        templateId: selectedTemplateId,
        variables: taskVariables,
        residentIds: selectedResidentIds,
        saveScheme,
      });
      setStep(2);
    }
  };

  const addFollowUpRound = () => {
    const next = followUpRounds.length + 1;
    const id = `round_${next}`;
    setFollowUpRounds([...followUpRounds, { id, label: `第${next}次随访` }]);
    setActiveRoundId(id);
  };

  return (
    <div className="flex flex-col gap-0 bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden min-h-[calc(100vh-180px)]">
      {/* Step progress bar */}
      <div className="flex items-center justify-center gap-0 py-6 px-4 bg-white border-b border-slate-100">
        {STEPS.map((label, idx) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                  idx <= step
                    ? "bg-[#1890ff] border-[#1890ff] text-white"
                    : "bg-white border-slate-300 text-slate-400"
                }`}
              >
                {idx < step ? <CheckCircle className="h-4 w-4" /> : idx + 1}
              </div>
              <span
                className={`text-sm font-medium whitespace-nowrap ${
                  idx === step ? "text-[#1890ff]" : idx < step ? "text-slate-600" : "text-slate-400"
                }`}
              >
                {idx + 1}、{label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`w-16 sm:w-24 h-0.5 mx-3 ${idx < step ? "bg-[#1890ff]" : "bg-slate-200"}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step content */}
      <div className="flex-1 p-6 sm:p-8 overflow-y-auto">
        {step === 0 && (
          <div className="max-w-4xl mx-auto flex flex-col gap-5">
            {/* Scheme name row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-sm text-slate-700 whitespace-nowrap shrink-0">
                <span className="text-orange-500 mr-0.5">*</span>方案名称
              </label>
              <input
                type="text"
                value={schemeName}
                onChange={(e) => setSchemeName(e.target.value)}
                className="flex-1 border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#1890ff] max-w-md"
              />
              <button
                type="button"
                onClick={() => setShowSchemePicker(true)}
                className="px-4 py-2 border border-slate-300 rounded text-sm text-slate-600 hover:border-[#1890ff] hover:text-[#1890ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                从我的方案选择
              </button>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer w-fit">
              <input
                type="checkbox"
                checked={saveScheme}
                onChange={(e) => setSaveScheme(e.target.checked)}
                className="rounded border-slate-300 text-[#1890ff] focus:ring-[#1890ff]"
              />
              保存到我的方案，以便下次直接使用
            </label>

            {/* Follow-up round tabs */}
            <div className="flex items-center gap-0 border-b border-slate-200">
              {followUpRounds.map((round) => (
                <button
                  key={round.id}
                  type="button"
                  onClick={() => setActiveRoundId(round.id)}
                  className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                    activeRoundId === round.id
                      ? "border-[#1890ff] text-[#1890ff]"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {round.label}
                </button>
              ))}
              <button
                type="button"
                onClick={addFollowUpRound}
                className="px-3 py-2.5 text-slate-400 hover:text-[#1890ff] cursor-pointer"
                title="添加随访轮次"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Phone template row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="text-sm text-slate-700 whitespace-nowrap shrink-0">
                <span className="text-orange-500 mr-0.5">*</span>电话模板
              </label>
              <div
                onClick={() => setShowTemplatePicker(true)}
                className="flex-1 max-w-lg border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 cursor-pointer hover:border-[#1890ff] flex items-center justify-between bg-white"
              >
                <span>{selectedTemplate?.displayName || selectedTemplate?.name || "请选择电话模板"}</span>
                <ChevronRight className="h-4 w-4 text-slate-400 rotate-90" />
              </div>
              <div className="flex items-center gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => alert("电话模板预览功能开发中")}
                  className="text-[#1890ff] hover:underline cursor-pointer"
                >
                  预览电话模板
                </button>
                <button
                  type="button"
                  onClick={() => alert("试呼功能开发中，将拨打您的测试号码")}
                  className="text-[#1890ff] hover:underline cursor-pointer"
                >
                  试呼
                </button>
              </div>
            </div>

            {/* Daily quota notice */}
            <div className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded px-4 py-2.5">
              注：每个单位电话每天限额 {DAILY_CALL_QUOTA.total} 人，当日剩余{" "}
              <span className="font-bold text-amber-800">{DAILY_CALL_QUOTA.remaining}</span>{" "}
              人，请您合理使用。
            </div>

            {/* Script variable fields */}
            <div className="flex flex-col gap-0 border border-slate-200 rounded overflow-hidden">
              {selectedTemplate?.requiredVariables.map((v, idx) => {
                const value = taskVariables[v.key] || "";
                const maxLen = v.maxLength || 100;
                return (
                  <div
                    key={v.key}
                    className={`flex items-center gap-4 px-4 py-3 ${
                      idx % 2 === 0 ? "bg-white" : "bg-slate-50/80"
                    } ${idx < (selectedTemplate.requiredVariables.length - 1) ? "border-b border-slate-100" : ""}`}
                  >
                    <span className="text-sm text-slate-500 w-6 shrink-0 text-right">{idx + 1}</span>
                    <label className="text-sm text-slate-700 w-20 shrink-0">{v.label}</label>
                    <input
                      type="text"
                      value={value}
                      maxLength={maxLen}
                      onChange={(e) =>
                        setTaskVariables({ ...taskVariables, [v.key]: e.target.value })
                      }
                      placeholder={v.placeholder}
                      className="flex-1 border border-slate-200 rounded px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-[#1890ff] bg-white"
                    />
                    <span className="text-xs text-slate-400 w-12 text-right shrink-0 font-mono">
                      {value.length}/{maxLen}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="max-w-3xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800">确认随访居民名单</h3>
                <p className="text-xs text-slate-500 mt-1">
                  方案「{schemeName}」· 模板「{selectedTemplate?.displayName || selectedTemplate?.name}」
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedResidentIds(residents.map((r) => r.id))}
                  className="text-[#1890ff] hover:underline cursor-pointer"
                >
                  全选
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResidentIds([])}
                  className="text-slate-400 hover:underline cursor-pointer"
                >
                  清空
                </button>
                <span className="text-slate-500">
                  已选 <span className="font-bold text-[#1890ff]">{selectedResidentIds.length}</span> / {residents.length} 人
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <th className="px-4 py-3 text-left w-10">
                      <input
                        type="checkbox"
                        checked={selectedResidentIds.length === residents.length && residents.length > 0}
                        onChange={(e) =>
                          setSelectedResidentIds(
                            e.target.checked ? residents.map((r) => r.id) : []
                          )
                        }
                        className="rounded text-[#1890ff]"
                      />
                    </th>
                    <th className="px-4 py-3 text-left">姓名</th>
                    <th className="px-4 py-3 text-left">性别</th>
                    <th className="px-4 py-3 text-left">年龄</th>
                    <th className="px-4 py-3 text-left">慢病类型</th>
                    <th className="px-4 py-3 text-left">联系电话</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {residents.map((r) => (
                    <tr
                      key={r.id}
                      className={`hover:bg-slate-50 cursor-pointer ${
                        selectedResidentIds.includes(r.id) ? "bg-blue-50/40" : ""
                      }`}
                      onClick={() => {
                        if (selectedResidentIds.includes(r.id)) {
                          setSelectedResidentIds(selectedResidentIds.filter((id) => id !== r.id));
                        } else {
                          setSelectedResidentIds([...selectedResidentIds, r.id]);
                        }
                      }}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedResidentIds.includes(r.id)}
                          onChange={() => {}}
                          className="rounded text-[#1890ff]"
                        />
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{r.name}</td>
                      <td className="px-4 py-3 text-slate-600">{r.gender === "male" ? "男" : "女"}</td>
                      <td className="px-4 py-3 text-slate-600">{r.age}岁</td>
                      <td className="px-4 py-3 text-slate-600">{r.diseaseType || "—"}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono">{r.phone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded px-4 py-2.5">
              本次计划外呼 {selectedResidentIds.length} 人，当日剩余额度 {DAILY_CALL_QUOTA.remaining} 人。
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="max-w-md mx-auto flex flex-col items-center gap-6 py-12">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-emerald-500" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-slate-800">任务创建成功！</h3>
              <p className="text-sm text-slate-500 mt-2">
                随访方案「{schemeName}」已创建，共 {selectedResidentIds.length} 名居民待外呼。
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-8 py-2.5 bg-[#13c2c2] hover:bg-[#36cfc9] text-white rounded text-sm font-medium cursor-pointer transition-colors"
            >
              返回任务列表
            </button>
          </div>
        )}
      </div>

      {/* Footer actions */}
      {step < 2 && (
        <div className="px-6 sm:px-8 py-4 border-t border-slate-100 flex items-center justify-between bg-white">
          <button
            type="button"
            onClick={step === 0 ? onClose : () => setStep(step - 1)}
            className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 cursor-pointer"
          >
            {step === 0 ? "取消" : "上一步"}
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="px-8 py-2 bg-[#13c2c2] hover:bg-[#36cfc9] text-white rounded text-sm font-medium cursor-pointer transition-colors shadow-sm"
          >
            {step === 0 ? "下一步" : "确认创建"}
          </button>
        </div>
      )}

      {/* Scheme picker modal */}
      {showSchemePicker && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-800">我的方案</h4>
              <button onClick={() => setShowSchemePicker(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-2 max-h-[300px] overflow-y-auto">
              {savedSchemes.map((scheme) => (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => applyScheme(scheme)}
                  className="w-full text-left px-4 py-3 hover:bg-blue-50 rounded text-sm text-slate-700 cursor-pointer flex items-center justify-between"
                >
                  <span className="font-medium">{scheme.name}</span>
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Template picker panel - matches screenshot 2 */}
      {showTemplatePicker && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h4 className="text-sm font-bold text-slate-800">选择电话模板</h4>
              <button onClick={() => setShowTemplatePicker(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 min-h-0">
              {/* Category sidebar */}
              <div className="w-40 shrink-0 border-r border-slate-100 bg-slate-50/50 overflow-y-auto">
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTemplateCategory(cat.id)}
                    className={`w-full text-left px-4 py-2.5 text-xs cursor-pointer transition-colors ${
                      templateCategory === cat.id
                        ? "bg-white text-[#1890ff] font-bold border-r-2 border-[#1890ff]"
                        : "text-slate-600 hover:bg-white/80"
                    }`}
                  >
                    {cat.label}
                    <span className="text-slate-400 ml-1">({cat.count})</span>
                  </button>
                ))}
              </div>

              {/* Template list */}
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="搜索模板名称"
                      value={templateSearch}
                      onChange={(e) => setTemplateSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:border-[#1890ff]"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                  {filteredTemplates.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">暂无匹配模板</p>
                  ) : (
                    filteredTemplates.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => selectTemplate(t.id)}
                        className={`w-full text-left px-4 py-3 rounded mb-1 cursor-pointer transition-colors ${
                          selectedTemplateId === t.id
                            ? "bg-blue-50 border border-blue-200"
                            : "hover:bg-slate-50 border border-transparent"
                        }`}
                      >
                        <div className="text-sm font-medium text-slate-800">
                          {t.displayName || t.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {t.description}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
