import React from "react";
import { Plus, Sliders, ChevronRight, Check, Trash2, FileText, Star } from "lucide-react";
import { OutboundTemplate } from "../types";

interface WorkstationTemplatesProps {
  templates: OutboundTemplate[];
  setTemplates: React.Dispatch<React.SetStateAction<OutboundTemplate[]>>;
  showCreateTemplate: boolean;
  setShowCreateTemplate: (show: boolean) => void;
  newTemplateName: string;
  setNewTemplateName: (v: string) => void;
  newTemplateScene: string;
  setNewTemplateScene: (v: string) => void;
  newTemplateDescription: string;
  setNewTemplateDescription: (v: string) => void;
  newTemplatePrompt: string;
  setNewTemplatePrompt: (v: string) => void;
  newTemplateScript: string;
  setNewTemplateScript: (v: string) => void;
  handleCreateTemplate: () => void;
}

export default function WorkstationTemplates({
  templates,
  setTemplates,
  showCreateTemplate,
  setShowCreateTemplate,
  newTemplateName,
  setNewTemplateName,
  newTemplateScene,
  setNewTemplateScene,
  newTemplateDescription,
  setNewTemplateDescription,
  newTemplatePrompt,
  setNewTemplatePrompt,
  newTemplateScript,
  setNewTemplateScript,
  handleCreateTemplate
}: WorkstationTemplatesProps) {

  const deleteTemplate = (id: string) => {
    if (confirm("您确定要删除此公卫随访模板吗？这可能影响相关未启动的任务批次。")) {
      setTemplates(prev => prev.filter(t => t.id !== id));
    }
  };

  return (
    <div id="templates_manager_view" className="flex flex-col gap-6">
      
      {/* Templates Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">社区自主外呼随访话术模板库</h2>
          <p className="text-xs text-slate-500">定制针对高血压、糖尿病、疫苗或异常结果等细分公卫业务的话术与系统提示设定</p>
        </div>
        <button
          onClick={() => setShowCreateTemplate(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>新建随访话术模板</span>
        </button>
      </div>

      {/* Templates Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {templates.map((tmpl) => (
          <div 
            key={tmpl.id} 
            className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between gap-5 relative group overflow-hidden"
          >
            {/* Template Top Tag & Scene */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full tracking-wider uppercase">
                {tmpl.scene}
              </span>
              <div className="flex items-center gap-1">
                {tmpl.id.startsWith("tmpl_") && (
                  <button 
                    onClick={() => deleteTemplate(tmpl.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all cursor-pointer"
                    title="删除自定义模板"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <span className="text-[10px] text-slate-400 font-mono">ID: {tmpl.id.substring(0, 8)}</span>
              </div>
            </div>

            {/* Template Body */}
            <div>
              <h3 className="text-base font-extrabold text-slate-800 tracking-tight group-hover:text-indigo-600 transition-colors">
                {tmpl.name}
              </h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {tmpl.description}
              </p>

              {/* Standard Script Snippet */}
              <div className="mt-4 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <FileText className="h-3 w-3 text-indigo-500" />
                  <span>国家公卫规范对齐话术（机器人核心指导）</span>
                </span>
                <p className="text-[11px] text-slate-600 mt-2 font-mono whitespace-pre-line leading-relaxed max-h-[140px] overflow-y-auto">
                  {tmpl.standardScript}
                </p>
              </div>
            </div>

            {/* Template Variables & Controls */}
            <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3 mt-1">
              <div className="flex items-center gap-1">
                <Sliders className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[10px] text-slate-400 font-semibold">支持动态替换变量：</span>
                <div className="flex flex-wrap gap-1">
                  {tmpl.requiredVariables.map(v => (
                    <span key={v.key} className="bg-slate-100 px-2 py-0.5 rounded text-[9px] font-mono font-bold text-slate-500">
                      {v.label}
                    </span>
                  ))}
                </div>
              </div>
              <span className="text-xs text-indigo-600 font-extrabold group-hover:translate-x-1 transition-transform flex items-center gap-0.5">
                <span>模板可用</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>

            {/* Decorative background visual */}
            <div className="absolute -right-6 -bottom-6 w-16 h-16 bg-indigo-50/40 rounded-full blur-md group-hover:scale-125 transition-transform duration-500"></div>
          </div>
        ))}
      </div>

      {/* CREATE TEMPLATE DIALOG MODAL */}
      {showCreateTemplate && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 max-w-xl w-full overflow-hidden flex flex-col h-[90vh]">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-sm font-extrabold text-slate-800">新建公卫随访智能话术模板</h3>
              <button onClick={() => setShowCreateTemplate(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-5">
              {/* Template Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-extrabold text-slate-600">随访模板名称 *</label>
                <input
                  type="text"
                  placeholder="例如：老年重度高血压季度复查关爱模板"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50 text-slate-800"
                />
              </div>

              {/* Scene & Tags */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-extrabold text-slate-600">所属公卫场景</label>
                <select
                  value={newTemplateScene}
                  onChange={(e) => setNewTemplateScene(e.target.value)}
                  className="border border-slate-200 rounded-xl p-2.5 text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="慢病随访">慢病随访 (糖尿病/高血压)</option>
                  <option value="体检通知">体检通知 (年度国家免费筛查)</option>
                  <option value="疫苗接种提醒">疫苗接种提醒 (流感/肺炎疫苗到货)</option>
                  <option value="健康宣教">健康宣教 (慢病营养控盐宣教)</option>
                  <option value="复诊回访">复诊回访 (复查跟进与药物配送)</option>
                  <option value="异常结果告知">异常结果告知 (血糖/血压临界告警劝诊)</option>
                </select>
              </div>

              {/* Template Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-extrabold text-slate-600">模板针对客群描述 *</label>
                <textarea
                  placeholder="简单描述本话术的目标客群，方便社区卫生院其他医护人员辨识选用"
                  value={newTemplateDescription}
                  onChange={(e) => setNewTemplateDescription(e.target.value)}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50 text-slate-800 min-h-[60px] resize-none"
                />
              </div>

              {/* AI Prompt */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-extrabold text-slate-600">大模型扮演设定 (AI System Prompt)</label>
                <textarea
                  placeholder="例如：你是一个经验丰富且特别有耐心的社区全科医生，语气温和。要通过询问用药情况，督促其规律吃药，少吃咸菜。"
                  value={newTemplatePrompt}
                  onChange={(e) => setNewTemplatePrompt(e.target.value)}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50 text-slate-800 min-h-[70px] resize-none font-mono"
                />
              </div>

              {/* Standard Script */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-extrabold text-slate-600">卫健委标准对话提纲与对齐话术 (Standard Script)</label>
                <textarea
                  placeholder="请在此输入本中心/卫健委规范标准话术要求。格式推荐：&#10;1. 确认身份与表明社区医生身份&#10;2. 询问近日血压血糖及用药&#10;3. 开展控油膳食知识科普"
                  value={newTemplateScript}
                  onChange={(e) => setNewTemplateScript(e.target.value)}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50 text-slate-800 min-h-[100px] resize-none font-mono"
                />
              </div>
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => setShowCreateTemplate(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleCreateTemplate}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                确认创建模板
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
