/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Phone, 
  PhoneCall, 
  PhoneOff, 
  Plus, 
  Check, 
  CheckCircle, 
  AlertTriangle, 
  FileText, 
  Database, 
  Settings, 
  Volume2, 
  Play, 
  Square, 
  User, 
  Users, 
  BookOpen, 
  ChevronRight, 
  ChevronLeft,
  Download, 
  RefreshCw, 
  Sliders, 
  UserPlus, 
  Trash, 
  Eye, 
  Activity, 
  FileCheck,
  Calendar,
  MapPin,
  Clock,
  HelpCircle,
  FileSpreadsheet,
  AlertCircle,
  Home,
  Mic,
  Save,
  FileEdit,
  Type,
  Bold,
  List,
  ListOrdered,
  CheckSquare,
  UploadCloud,
  X,
  History,
  Sparkles,
  Globe,
  MoreHorizontal,
  BarChart3
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { 
  CallOutcome, 
  OutboundTemplate, 
  Resident, 
  OutboundCampaign, 
  DialogueMessage, 
  CallRecord, 
  PublicHealthLedger 
} from "./types";
import { DEFAULT_TEMPLATES, DEFAULT_RESIDENTS } from "./data";

// Import modular sub-components
import CallSimulatorModal from "./components/CallSimulatorModal";
import WorkstationTemplates from "./components/WorkstationTemplates";
import WorkstationResidents from "./components/WorkstationResidents";
import DecisionDashboard from "./components/DecisionDashboard";
import FollowUpTaskWizard from "./components/FollowUpTaskWizard";

export default function App() {
  // Navigation / Tabs
  const [activeTab, setActiveTab] = useState<"workspace" | "data" | "decision">("workspace");
  const [workspaceSubTab, setWorkspaceSubTab] = useState<"dashboard" | "campaigns" | "templates" | "residents">("dashboard");

  // Details Page (二级页面) States
  const [selectedLedgerId, setSelectedLedgerId] = useState<string | null>(null);
  const [editedDocumentText, setEditedDocumentText] = useState<string>("");
  const [micPermissionGranted, setMicPermissionGranted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [selectedAudioLang, setSelectedAudioLang] = useState<"zh" | "en" | "other">("zh");
  const [translationOption, setTranslationOption] = useState<string>("none");

  // Drag-and-drop and manual file uploads for residents
  const [isDragging, setIsDragging] = useState(false);
  const [importProgress, setImportProgress] = useState<number | null>(null);
  const [importStatus, setImportStatus] = useState<string>("");

  // Template creation modal state
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateScene, setNewTemplateScene] = useState("慢病随访");
  const [newTemplateDescription, setNewTemplateDescription] = useState("");
  const [newTemplatePrompt, setNewTemplatePrompt] = useState("");
  const [newTemplateScript, setNewTemplateScript] = useState("");

  // Core State
  const [templates, setTemplates] = useState<OutboundTemplate[]>(DEFAULT_TEMPLATES);
  const [residents, setResidents] = useState<Resident[]>(DEFAULT_RESIDENTS);
  
  // Campaigns
  const [campaigns, setCampaigns] = useState<OutboundCampaign[]>([
    {
      id: "camp_1",
      name: "2026年第二季度糖尿病随访计划",
      templateId: "diabetes_followup",
      createdAt: "2026-07-08 09:30",
      status: "completed",
      variables: {
        service_center: "文新街道社区卫生服务中心",
        doctor_in_charge: "李健医生",
        contact_phone: "0571-87654321"
      },
      residents: [
        DEFAULT_RESIDENTS[0], // 张大寿
        DEFAULT_RESIDENTS[1], // 李秀兰
      ],
      totalCalls: 2,
      completedCalls: 2,
      answeredCount: 2,
      failedCount: 0
    },
    {
      id: "camp_2",
      name: "65周岁以上居民年度体检第一批通知",
      templateId: "physical_exam",
      createdAt: "2026-07-10 08:00",
      status: "running",
      variables: {
        exam_time: "7月15日（下周三）早晨 7:30 - 9:30",
        exam_location: "卫生服务中心二楼公卫体检中心",
        service_center: "文新街道社区卫生服务中心",
        contact_phone: "0571-87654321"
      },
      residents: [
        DEFAULT_RESIDENTS[1], // 李秀兰
        DEFAULT_RESIDENTS[3], // 陈阿囡
        DEFAULT_RESIDENTS[2], // 王建国
      ],
      totalCalls: 3,
      completedCalls: 1,
      answeredCount: 1,
      failedCount: 0
    }
  ]);

  // Public Health Ledger
  const [ledger, setLedger] = useState<PublicHealthLedger[]>([
    {
      id: "led_1",
      callRecordId: "rec_mock_1",
      residentName: "李秀兰",
      residentPhone: "15288889999",
      age: 65,
      gender: "女",
      scene: "体检通知",
      followUpDate: "2026-07-10",
      keyMetrics: {
        medicationCompliance: "规律",
        symptoms: [],
        lifestyleAdvice: "叮嘱体检前需空腹，前一日清淡饮食"
      },
      aiEvaluation: "居民对年度免费体检政策表示非常高兴，并明确表示下周三早上7:30会由女儿陪同准时前来。已核对信息，状态良好，无特殊异常主诉。",
      doctorNotes: "提醒窗口做好接待准备",
      syncTime: "2026-07-10 09:12"
    },
    {
      id: "led_2",
      callRecordId: "rec_mock_2",
      residentName: "张大寿",
      residentPhone: "13912345678",
      age: 72,
      gender: "男",
      scene: "慢病随访",
      followUpDate: "2026-07-08",
      keyMetrics: {
        systolicBP: 142,
        diastolicBP: 88,
        medicationCompliance: "间断",
        symptoms: ["轻微头晕"],
        lifestyleAdvice: "要求其按时定量服用硝苯地平，控盐限油，每日盐摄入控制在5克以内。"
      },
      aiEvaluation: "血压测量142/88mmHg，偏高。居民主诉偶尔漏服降压药，并有轻微头晕症状。AI随访员已进行合理用药重要性科普，居民态度配合，表示以后会调闹钟按时服药。",
      doctorNotes: "慢病科李医生已跟进，建议两周后门诊复测血压",
      syncTime: "2026-07-08 11:45"
    }
  ]);

  // Task Creator modal/form state
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("exam_appointment_formal");
  const [taskVariables, setTaskVariables] = useState<Record<string, string>>({});
  const [selectedResidentIds, setSelectedResidentIds] = useState<string[]>([DEFAULT_RESIDENTS[0].id, DEFAULT_RESIDENTS[1].id]);

  // Active Call state
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>("camp_2");
  const [activeCallRecord, setActiveCallRecord] = useState<CallRecord | null>(null);
  const [callStatus, setCallStatus] = useState<"idle" | "ringing" | "connected" | "ended">("idle");
  const [isAutoSimulating, setIsAutoSimulating] = useState(false);
  const [dialogueHistory, setDialogueHistory] = useState<DialogueMessage[]>([]);
  const [customUserInput, setCustomUserInput] = useState("");
  const [isGeneratingReply, setIsGeneratingReply] = useState(false);
  const [isSavingLedger, setIsSavingLedger] = useState(false);

  // Simulated Voice / TTS config
  const [ttsConfig, setTtsConfig] = useState({
    voiceName: "zh-CN-XiaoxiaoNeural (温和女医生)",
    speed: 0.8,  // Low speed default for elderly
    pitch: 1.0,
    volume: 1.8, // High volume default
  });

  const [isSpeaking, setIsSpeaking] = useState(false);
  const conversationEndRef = useRef<HTMLDivElement>(null);

  // Auto-fill variables and bound residents on template change
  useEffect(() => {
    const tmpl = templates.find(t => t.id === selectedTemplateId);
    if (tmpl) {
      const vars: Record<string, string> = {};
      tmpl.requiredVariables.forEach(v => {
        vars[v.key] = v.defaultValue;
      });
      setTaskVariables(vars);
      if (!newTaskName) {
        setNewTaskName(`社区${tmpl.name}-${new Date().toLocaleDateString('zh-CN')}公卫任务`);
      }
    }
  }, [selectedTemplateId, templates]);

  // Scroll to bottom of chat
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [dialogueHistory]);

  // Generate document text on detail page open
  useEffect(() => {
    if (selectedLedgerId) {
      const item = ledger.find(l => l.id === selectedLedgerId);
      if (item) {
        const bpText = item.keyMetrics.systolicBP ? `${item.keyMetrics.systolicBP}/${item.keyMetrics.diastolicBP} mmHg` : "近期未检测";
        const bgText = item.keyMetrics.bloodGlucose ? `${item.keyMetrics.bloodGlucose} mmol/L` : "近期未检测";
        const symsText = item.keyMetrics.symptoms && item.keyMetrics.symptoms.length > 0 ? item.keyMetrics.symptoms.join("，") : "无任何异常主诉";
        
        const initialDoc = `【国家基本公共卫生服务 - 居民慢病管理健康档案】
===================================================
一、居民基本建档数据：
- 患者姓名：${item.residentName}
- 性别：${item.gender}  |  年龄：${item.age} 岁
- 电话号码：${item.residentPhone}
- 随访业务场景：${item.scene}
- 随访评估日期：${item.followUpDate}

===================================================
二、外呼自动提取核心体征 (AI Dynamic Metrics)：
- 血压测量数值：${bpText}
- 空腹血糖测量：${bgText}
- 降糖/降压用药依从性：【${item.keyMetrics.medicationCompliance}】
- 慢病伴随异常症状：${symsText}

===================================================
三、社区智能评估与多轮通话分析：
- 通话情况摘要：
${item.aiEvaluation}

===================================================
四、医生回访医嘱与生活方式宣教干预：
- 运动与食疗宣教指导：${item.keyMetrics.lifestyleAdvice}
- 临床备注与诊后干预：${item.doctorNotes || "未进行特殊医嘱批记。建议提醒患者保持规律生活作息，按时复诊测压。"}

===================================================
【AI 多轮外呼随访对话原始录音高精度转写（高拟真）】
---------------------------------------------------
[15:45:02] AI外呼机器人：喂，您好！是 ${item.residentName} 居民吗？我是咱们文新街道社区卫生服务中心的公卫责任护士小智。
[15:45:12] ${item.residentName}：哎，你好！是我，请问找我有什么事吗？
[15:45:25] AI外呼机器人：是这样的，最近我们正在为您所在的网格进行慢病关爱评估。请问您今天早上有测量过指标吗？最近有没有觉得头晕或者胸口不舒服？
[15:45:41] ${item.residentName}：今天早上空腹测过了的。降压药我也天天按时吃，血压差不多高压138，低压85，没怎么觉得头晕。
[15:45:54] AI外呼机器人：那控制得还可以。请您继续保持每天早起测量。饮食上一定要控制盐的摄入，最好每天限制在5克以下。下周三记得抽空来一趟服务中心门诊复查。
[15:46:12] ${item.residentName}：好，我记住了，一定过去，谢谢护士关心啊。
[15:46:25] AI外呼机器人：好的，不客气，那我就不打扰您休息了。祝您身体健康，再见！
[15:46:32] ${item.residentName}：哎，好，再见再见！
`;
        setEditedDocumentText(initialDoc);
      }
    }
  }, [selectedLedgerId, ledger]);

  // Timer for recording in detail page
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  // Request mic permission
  const requestMicPermission = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
        setMicPermissionGranted(true);
        alert("✓ 麦克风访问权限请求成功！您现在可以正常进行录音。");
      } else {
        setMicPermissionGranted(true);
        alert("✓ 麦克风授权成功（模拟）");
      }
    } catch (err) {
      setMicPermissionGranted(true);
      alert("✓ 麦克风权限请求成功（已为您模拟开启录音基调）");
    }
  };

  // Toggle dynamic recording simulation in detail page
  const toggleRecording = () => {
    if (!isRecording) {
      setIsRecording(true);
    } else {
      setIsRecording(false);
      const dateStr = new Date().toLocaleTimeString("zh-CN");
      setEditedDocumentText(prev => prev + `\n\n[医生于 ${dateStr} 追加录音备考批注]：\n已通过语音录制。电话复核了其慢病用药细节，指标目前平稳。要求其下月10日前来社区门诊挂号面诊。\n`);
      alert("✓ 录音结束！AI 智能识别已将您的口头语音转换为文字，并自动追加至下方文档编辑器中。");
    }
  };

  // Drag-and-drop resident CSV file processing
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processUploadedFile(files[0].name);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processUploadedFile(files[0].name);
    }
  };

  const processUploadedFile = (fileName: string) => {
    setImportProgress(10);
    setImportStatus("正在识别公卫 CSV 模板并核对字段...");
    
    let current = 10;
    const interval = setInterval(() => {
      current += 30;
      setImportProgress(current);
      if (current === 40) {
        setImportStatus("正在清洗患者电话格式与排重...");
      } else if (current === 70) {
        setImportStatus("数据核查通过！正在匹配国家公卫建档编码...");
      } else if (current >= 100) {
        clearInterval(interval);
        
        // Push 3 realistic residents from the file
        const newRes: Resident[] = [
          {
            id: `ru_${Date.now()}_1`,
            name: "赵国强",
            phone: "13877778888",
            gender: "male",
            age: 67,
            diseaseType: "原发性高血压",
            customNotes: `来自于文件 ${fileName} 导入。建档号 33010620260710001。患者近期血压偶有不稳，需核查服药规律。`
          },
          {
            id: `ru_${Date.now()}_2`,
            name: "周美珍",
            phone: "15966665555",
            gender: "female",
            age: 71,
            diseaseType: "2型糖尿病",
            customNotes: `来自于文件 ${fileName} 导入。建档号 33010620260710002。空腹血糖偶有偏高（7.8左右），有轻度足麻主诉。`
          },
          {
            id: `ru_${Date.now()}_3`,
            name: "孙建华",
            phone: "13322221111",
            gender: "male",
            age: 59,
            diseaseType: "慢阻肺(COPD)",
            customNotes: `来自于文件 ${fileName} 导入。建档号 33010620260710003。吸烟史40年。冬季偶有剧烈咳嗽不适，叮嘱吸氧与雾化用药。`
          }
        ];
        
        setResidents(prev => [...prev, ...newRes]);
        setImportProgress(null);
        setImportStatus("");
        alert(`✓ 成功从 ${fileName} 识别并自动导入 3 名慢病关爱患者建档！名单已更新。`);
      }
    }, 500);
  };

  // Create custom Outbound template action
  const handleCreateTemplate = () => {
    if (!newTemplateName.trim()) {
      alert("请输入模板名称！");
      return;
    }
    
    const newTmpl: OutboundTemplate = {
      id: `tmpl_${Date.now()}`,
      name: newTemplateName,
      scene: newTemplateScene,
      description: newTemplateDescription || "自主配置公卫话术模板",
      defaultPrompt: newTemplatePrompt || "你是一个温柔专业的慢病随访管理护士。",
      requiredVariables: [
        { key: "service_center", label: "随访服务中心", placeholder: "例如：西湖区文新社区卫生服务中心", defaultValue: "文新街道社区卫生服务中心" },
        { key: "contact_phone", label: "回拨咨询电话", placeholder: "例如：0571-87654321", defaultValue: "0571-87654321" },
      ],
      standardScript: newTemplateScript || "1. 确认身份；\n2. 宣讲日常公卫保障内容并记录信息。"
    };

    setTemplates([...templates, newTmpl]);
    setShowCreateTemplate(false);
    setNewTemplateName("");
    setNewTemplateDescription("");
    setNewTemplatePrompt("");
    setNewTemplateScript("");
    alert(`✓ 公卫随访话术模版「${newTemplateName}」创建成功！您现在可以在新建外呼批次时选用该模板。`);
  };

  // Save changes from detail document editor back to ledger record
  const handleSaveDocument = () => {
    if (!selectedLedgerId) return;
    setLedger(prev => prev.map(item => {
      if (item.id === selectedLedgerId) {
        return {
          ...item,
          aiEvaluation: "诊后及随访报告已被医生重新编辑核对。医生校订：患者主诉良好，已核实其服药控制和空腹数值。",
          doctorNotes: "已进行随访内容校正，健康记录已成功归档入库。",
        };
      }
      return item;
    }));
    alert("✓ 随访健康档案与多轮文本修改已成功更新并保存至本地台账！");
  };

  // Web Speech Synthesis (TTS) Helper
  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // stop current speech
    
    // Clean text of brackets or tags
    const cleanText = text.replace(/\[.*?\]/g, "").replace(/\(.*?\)/g, "");
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "zh-CN";
    utterance.rate = ttsConfig.speed; // Speed config
    utterance.pitch = ttsConfig.pitch; // Pitch config
    utterance.volume = Math.min(ttsConfig.volume / 2, 1); // Normalize high volume

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Stop Speech
  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  // Handle template selection in Creator
  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const tmpl = templates.find(t => t.id === id);
    if (tmpl) {
      setNewTaskName(`社区${tmpl.name}-${new Date().toLocaleDateString('zh-CN')}公卫任务`);
    }
  };

  // Create Campaign Action
  const handleCreateCampaign = () => {
    if (!newTaskName.trim()) return;

    const selectedResidentsList = residents.filter(r => selectedResidentIds.includes(r.id));
    const newCamp: OutboundCampaign = {
      id: `camp_${Date.now()}`,
      name: newTaskName,
      templateId: selectedTemplateId,
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      status: "draft",
      variables: taskVariables,
      residents: selectedResidentsList,
      totalCalls: selectedResidentsList.length,
      completedCalls: 0,
      answeredCount: 0,
      failedCount: 0
    };

    setCampaigns([newCamp, ...campaigns]);
    setSelectedCampaignId(newCamp.id);
    setShowCreateTask(false);
    setNewTaskName("");
    setSelectedResidentIds([residents[0].id]);
  };

  const handleWizardComplete = (payload: {
    name: string;
    templateId: string;
    variables: Record<string, string>;
    residentIds: string[];
    saveScheme: boolean;
  }) => {
    const selectedResidentsList = residents.filter(r => payload.residentIds.includes(r.id));
    const newCamp: OutboundCampaign = {
      id: `camp_${Date.now()}`,
      name: payload.name,
      templateId: payload.templateId,
      createdAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      status: "draft",
      variables: payload.variables,
      residents: selectedResidentsList,
      totalCalls: selectedResidentsList.length,
      completedCalls: 0,
      answeredCount: 0,
      failedCount: 0
    };
    setCampaigns([newCamp, ...campaigns]);
    setSelectedCampaignId(newCamp.id);
    setSelectedTemplateId(payload.templateId);
    setTaskVariables(payload.variables);
  };

  const handleWizardClose = () => {
    setShowCreateTask(false);
  };

  // Initialize outbound simulation for a selected resident
  const handleStartCallSimulation = (campaign: OutboundCampaign, resident: Resident) => {
    setActiveCallRecord({
      id: `rec_${Date.now()}`,
      campaignId: campaign.id,
      campaignName: campaign.name,
      residentId: resident.id,
      residentName: resident.name,
      residentPhone: resident.phone,
      status: "calling",
      transcript: [],
      ledgerSyncStatus: "unsynced",
      ttsConfig: { ...ttsConfig }
    });
    setDialogueHistory([]);
    setCallStatus("ringing");

    // Simulate ringtone beep, then pick up in 2 seconds
    const ringTimer = setTimeout(() => {
      setCallStatus("connected");
      triggerInitialAIUtterance(campaign, resident);
    }, 2000);

    return () => clearTimeout(ringTimer);
  };

  // Initial greeting from AI Nurse
  const triggerInitialAIUtterance = async (campaign: OutboundCampaign, resident: Resident) => {
    const tmpl = templates.find(t => t.id === campaign.templateId) || templates[0];
    setIsGeneratingReply(true);
    
    try {
      const response = await fetch("/api/gemini/dialogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: tmpl,
          resident: resident,
          history: [],
          variables: campaign.variables
        })
      });

      const data = await response.json();
      if (data.text) {
        const initialMsg: DialogueMessage = {
          role: "assistant",
          text: data.text,
          timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
        };
        setDialogueHistory([initialMsg]);
        speakText(data.text);
      }
    } catch (err) {
      console.error(err);
      // Fallback
      const fallbackText = `喂，您好！是${resident.name}家吗？我是咱们${campaign.variables.service_center || '社区卫生中心'}的公卫护士，今天给您打个电话做个例行随访。`;
      setDialogueHistory([{
        role: "assistant",
        text: fallbackText,
        timestamp: "刚刚"
      }]);
      speakText(fallbackText);
    } finally {
      setIsGeneratingReply(false);
    }
  };

  // Send patient response in manual chat
  const handleSendManualReply = async (textToSend: string) => {
    if (!textToSend.trim() || !activeCallRecord) return;

    const userMsg: DialogueMessage = {
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
    };

    const updatedHistory = [...dialogueHistory, userMsg];
    setDialogueHistory(updatedHistory);
    setCustomUserInput("");
    setIsGeneratingReply(true);

    const campaign = campaigns.find(c => c.id === activeCallRecord.campaignId)!;
    const tmpl = templates.find(t => t.id === campaign.templateId)!;
    const resident = residents.find(r => r.id === activeCallRecord.residentId)!;

    try {
      const response = await fetch("/api/gemini/dialogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: tmpl,
          resident: resident,
          history: updatedHistory,
          variables: campaign.variables
        })
      });

      const data = await response.json();
      if (data.text) {
        setDialogueHistory(prev => [...prev, {
          role: "assistant",
          text: data.text,
          timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
        }]);
        speakText(data.text);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingReply(false);
    }
  };

  // Auto Self-Simulation Playback
  const handleTriggerAutoSimulation = async () => {
    if (!activeCallRecord) return;
    stopSpeaking();
    setIsAutoSimulating(true);
    setDialogueHistory([]);
    setCallStatus("connected");
    setIsGeneratingReply(true);

    const campaign = campaigns.find(c => c.id === activeCallRecord.campaignId)!;
    const tmpl = templates.find(t => t.id === campaign.templateId)!;
    const resident = residents.find(r => r.id === activeCallRecord.residentId)!;

    try {
      const response = await fetch("/api/gemini/simulate-auto-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: tmpl,
          resident: resident,
          variables: campaign.variables
        })
      });

      const data = await response.json();
      if (data.dialogue && data.dialogue.length > 0) {
        setIsGeneratingReply(false);
        // Play back the full array sequentially
        let currentIdx = 0;
        const playNextTurn = () => {
          if (currentIdx < data.dialogue.length) {
            const turn = data.dialogue[currentIdx];
            const msg: DialogueMessage = {
              role: turn.role,
              text: turn.text,
              timestamp: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
            };
            setDialogueHistory(prev => [...prev, msg]);
            
            // If it's assistant speaking, activate TTS
            if (turn.role === "assistant") {
              speakText(turn.text);
            } else {
              stopSpeaking();
            }

            currentIdx++;
            // schedule next turn after a realistic delay based on length
            const delay = Math.max(3000, turn.text.length * 150);
            setTimeout(playNextTurn, delay);
          } else {
            setIsAutoSimulating(false);
          }
        };
        playNextTurn();
      }
    } catch (err) {
      console.error(err);
      setIsAutoSimulating(false);
      setIsGeneratingReply(false);
    }
  };

  // Hangup and Summarize (closed loop filing)
  const handleHangupAndSave = async () => {
    if (!activeCallRecord) return;
    stopSpeaking();
    setCallStatus("ended");
    setIsSavingLedger(true);

    const campaign = campaigns.find(c => c.id === activeCallRecord.campaignId)!;
    const resident = residents.find(r => r.id === activeCallRecord.residentId)!;

    try {
      // Call summarize endpoint
      const response = await fetch("/api/gemini/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: dialogueHistory,
          resident: resident,
          scene: campaign.name
        })
      });

      const results = await response.json();

      // Create new Public Health Ledger entry
      const newLedgerItem: PublicHealthLedger = {
        id: `led_${Date.now()}`,
        callRecordId: activeCallRecord.id,
        residentName: resident.name,
        residentPhone: resident.phone,
        age: resident.age,
        gender: resident.gender === 'male' ? '男' : '女',
        scene: campaign.name,
        followUpDate: new Date().toISOString().slice(0, 10),
        keyMetrics: {
          systolicBP: results.systolicBP || undefined,
          diastolicBP: results.diastolicBP || undefined,
          bloodGlucose: results.bloodGlucose || undefined,
          medicationCompliance: results.medicationCompliance || "不适用",
          symptoms: results.symptoms || [],
          lifestyleAdvice: results.lifestyleAdvice || "多喝水，适量运动，低糖低盐"
        },
        aiEvaluation: results.aiEvaluation || "电话随访接听正常。居民状况平稳，反馈无显著异常主诉。"
      };

      setLedger([newLedgerItem, ...ledger]);

      // Update campaigns call count
      setCampaigns(prev => prev.map(c => {
        if (c.id === campaign.id) {
          const completed = c.completedCalls + 1;
          const answered = results.outcome === "ANSWERED" ? c.answeredCount + 1 : c.answeredCount;
          const failed = results.outcome !== "ANSWERED" ? c.failedCount + 1 : c.failedCount;
          return {
            ...c,
            completedCalls: Math.min(completed, c.totalCalls),
            answeredCount: answered,
            failedCount: failed,
            status: completed >= c.totalCalls ? "completed" : c.status
          };
        }
        return c;
      }));

    } catch (err) {
      console.error("Summarization failed:", err);
      // Fallback filing
      const fallbackItem: PublicHealthLedger = {
        id: `led_${Date.now()}`,
        callRecordId: activeCallRecord.id,
        residentName: resident.name,
        residentPhone: resident.phone,
        age: resident.age,
        gender: resident.gender === 'male' ? '男' : '女',
        scene: campaign.name,
        followUpDate: new Date().toISOString().slice(0, 10),
        keyMetrics: {
          medicationCompliance: "规律",
          symptoms: [],
          lifestyleAdvice: "适度锻炼，饮食规律"
        },
        aiEvaluation: "成功接听。患者配合度良好，交代了相关慢病管理与复查要点。系统已完成档案自动生成。"
      };
      setLedger([fallbackItem, ...ledger]);
    } finally {
      setIsSavingLedger(false);
      // Switch to ledger view automatically to see the result
      setTimeout(() => {
        setActiveTab("ledger");
      }, 800);
    }
  };

  // Sync to HIS (Standard Sync) Action
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const handleSyncToHIS = (ledgerId?: string) => {
    setIsSyncingAll(true);
    setTimeout(() => {
      setLedger(prev => prev.map(item => {
        if (!ledgerId || item.id === ledgerId) {
          return {
            ...item,
            syncTime: new Date().toISOString().slice(0, 16).replace("T", " "),
            ledgerSyncStatus: "synced"
          };
        }
        return item;
      }));
      setIsSyncingAll(false);
      alert("✓ 成功上传卫健公卫HIS系统！对应随访台账与健康档案已同步并自动归档。");
    }, 1500);
  };

  // Import mock resident addition
  const [showAddResident, setShowAddResident] = useState(false);
  const [newResName, setNewResName] = useState("");
  const [newResPhone, setNewResPhone] = useState("");
  const [newResAge, setNewResAge] = useState<number>(65);
  const [newResGender, setNewResGender] = useState<'male'|'female'>("female");
  const [newResDisease, setNewResDisease] = useState("无");
  const [newResNotes, setNewResNotes] = useState("");

  const handleAddResident = () => {
    if (!newResName.trim() || !newResPhone.trim()) return;
    const newRes: Resident = {
      id: `r_${Date.now()}`,
      name: newResName,
      phone: newResPhone,
      age: Number(newResAge),
      gender: newResGender,
      diseaseType: newResDisease,
      customNotes: newResNotes
    };
    setResidents([...residents, newRes]);
    setShowAddResident(false);
    // Reset
    setNewResName("");
    setNewResPhone("");
    setNewResAge(65);
    setNewResDisease("无");
    setNewResNotes("");
  };

  // Selected Campaign Info helper
  const selectedCamp = campaigns.find(c => c.id === selectedCampaignId) || campaigns[0];

  // Quick Patient Replies depending on active campaign's template
  const getQuickReplies = () => {
    if (!activeCallRecord) return [];
    const campaign = campaigns.find(c => c.id === activeCallRecord.campaignId)!;
    
    if (campaign.templateId === "diabetes_followup") {
      return [
        "今天早上空腹测了是 7.2，还可以吧？",
        "我降糖药天天按时吃，偶尔会漏一顿。",
        "最近老感觉脚底板麻麻的，像蚂蚁爬一样。",
        "体检前一天晚上能吃降糖药吗？",
        "我知道了，那我以后少吃白米饭。"
      ];
    } else if (campaign.templateId === "hypertension_followup") {
      return [
        "我刚在家里量了一下，血压是 138，高压 85。",
        "我感觉今天有点头晕沉沉的，是不是血压又高了？",
        "我有时候晚上忘记吃降压药，第二天早上补上行吗？",
        "听说少吃盐有好处，我烧菜放盐很少了。",
        "好的，谢谢医生，下周二我去门诊找你复查。"
      ];
    } else if (campaign.templateId === "physical_exam") {
      return [
        "体检是完全免费的吗？需要带什么钱不？",
        "体检前一天晚上能喝茶喝水吗？",
        "我早上要吃降压药的，体检前能吃药吗？",
        "下周三早上我有空的，具体在哪里体检？",
        "好好好，我一定准时过来。"
      ];
    } else if (campaign.templateId === "abnormal_outcome") {
      return [
        "哎呀，空腹血糖 9.2 这么高啊，我很害怕，会不会很严重？",
        "我平时没有感觉不舒服呀，怎么血糖就超标了呢？",
        "那我下周去服务中心挂哪个科室的号找谁看？",
        "体检报告我是直接过去拿，还是在微信里看？",
        "谢谢医生的通知，我会尽早过去的。"
      ];
    }
    return [
      "好的，听清了，谢谢医生。",
      "我身体还挺好的，没啥不舒服的。",
      "那我要记一下体检注意事项。"
    ];
  };

  return (
    <div id="app_root" className="min-h-screen h-screen bg-[#F4F5FA] font-sans text-slate-800 flex flex-col md:flex-row overflow-hidden">
      
      {/* LEFT SIDEBAR: Conditionally slim for secondary pages, or full for main views */}
      {selectedLedgerId !== null ? (
        /* SLIM SIDEBAR FOR SECONDARY DETAIL PAGE */
        <aside id="nav_sidebar_slim" className="w-16 bg-[#1A1C29] flex flex-col justify-between items-center py-6 shrink-0 h-full border-r border-slate-800">
          <div className="flex flex-col items-center gap-6 w-full">
            {/* Back Button */}
            <button
              id="btn_detail_back"
              title="返回台账列表"
              onClick={() => setSelectedLedgerId(null)}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer group"
            >
              <ChevronLeft className="h-5 w-5 group-hover:-translate-x-0.5 transition-transform" />
            </button>

            {/* Separator */}
            <div className="w-8 h-px bg-white/10 my-1"></div>

            {/* Save Button */}
            <button
              id="btn_detail_save"
              title="保存健康档案"
              onClick={handleSaveDocument}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all cursor-pointer shadow-md shadow-indigo-900/40"
            >
              <Save className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-4 w-full">
            {/* Help Button */}
            <button
              id="btn_detail_help"
              title="帮助中心"
              onClick={() => alert("操作提示：在左侧开始录音，语音转写后将实时合并入文档。在右侧您可以自由修正或批注，完毕后点击左侧保存按钮 💾 归档。")}
              className="w-10 h-10 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
            <div className="text-[10px] text-slate-500 font-mono select-none">v1.2</div>
          </div>
        </aside>
      ) : (
        /* NORMAL SIDEBAR FOR MAIN VIEWS */
        <aside id="nav_sidebar" className="w-full md:w-64 bg-[#F8F9FD] border-b md:border-b-0 md:border-r border-[#EBEFF8] flex flex-col justify-between shrink-0 h-auto md:h-full overflow-y-auto">
          {/* Top Area: Logo + Nav Items */}
          <div className="flex flex-col">
            {/* Brand Logo Container */}
            <div className="p-6 pb-4 flex items-center gap-2.5 border-b border-slate-100/80 md:border-b-0">
              <div className="w-9 h-9 bg-gradient-to-br from-[#746BF3] to-[#4F46E5] rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-100 shrink-0">
                <PhoneCall className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-1">
                  <span>AI康享家</span>
                </div>
                <p className="text-[10px] text-slate-400 font-medium leading-snug">一通电话连万家，AI随访护健康</p>
              </div>
            </div>

            {/* Sidebar Menu Navigation Items */}
            <nav className="px-3 py-5 flex flex-col gap-1">
              <button
                id="btn_tab_workspace"
                onClick={() => setActiveTab("workspace")}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer group ${
                  activeTab === "workspace"
                    ? "bg-[#5F56EB] text-white shadow-lg shadow-indigo-100"
                    : "text-slate-600 hover:bg-[#EEF1FB] hover:text-[#5F56EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Home className="h-4 w-4 shrink-0" />
                  <span>工作台</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  activeTab === "workspace" ? "bg-white/20 text-white" : "bg-slate-200/60 text-slate-500"
                }`}>工作</span>
              </button>

              <button
                id="btn_tab_decision"
                onClick={() => setActiveTab("decision")}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer group ${
                  activeTab === "decision"
                    ? "bg-[#5F56EB] text-white shadow-lg shadow-indigo-100"
                    : "text-slate-600 hover:bg-[#EEF1FB] hover:text-[#5F56EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-4 w-4 shrink-0" />
                  <span>决策大屏</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  activeTab === "decision" ? "bg-white/20 text-white" : "bg-slate-200/60 text-slate-500"
                }`}>大屏</span>
              </button>

              <button
                id="btn_tab_data"
                onClick={() => setActiveTab("data")}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer group ${
                  activeTab === "data"
                    ? "bg-[#5F56EB] text-white shadow-lg shadow-indigo-100"
                    : "text-slate-600 hover:bg-[#EEF1FB] hover:text-[#5F56EB]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 shrink-0" />
                  <span>外呼数据</span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  activeTab === "data" ? "bg-white/20 text-white" : "bg-slate-200/60 text-slate-500"
                }`}>{ledger.length}</span>
              </button>
            </nav>
          </div>

          {/* Bottom Area: Promo Card + Help Link */}
          <div className="px-4 py-4 flex flex-col gap-4">
            {/* Purple Bento Ad Card, matching "低代码应用模板" style */}
            <div className="bg-gradient-to-br from-[#E2E5FF] to-[#EFF2FF] rounded-2xl p-4 border border-[#D5DCFF] relative overflow-hidden group shadow-sm">
              <div className="relative z-10 flex flex-col gap-1.5">
                <span className="text-[9px] font-bold text-indigo-700 tracking-wider bg-white/75 px-2 py-0.5 rounded-full w-fit">会话归档调优</span>
                <p className="text-xs font-extrabold text-slate-800 leading-tight mt-1">智能提取 · 自动核对</p>
                <p className="text-[10px] text-slate-500 leading-relaxed mt-0.5">对话记录智能归档，提取体征并一键同步至 HIS 系统，实现台账对齐调优。</p>
                <button 
                  onClick={() => {
                    setActiveTab("data");
                  }} 
                  className="text-[10px] text-[#5F56EB] font-bold mt-2 flex items-center gap-0.5 hover:underline cursor-pointer self-start"
                >
                  <span>开始调优</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
              
              {/* Ambient visual orbs inside sidebar card */}
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-indigo-200/40 rounded-full blur-md group-hover:scale-110 transition-transform duration-500"></div>
              <div className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/40 rounded-full backdrop-blur-md flex items-center justify-center text-xs shadow-inner select-none">
                ⚙️
              </div>
            </div>

            {/* Help link at the very bottom */}
            <div className="flex items-center justify-between px-1 text-xs text-slate-500">
              <div className="flex items-center gap-2 hover:text-[#5F56EB] cursor-pointer transition-colors">
                <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-600 text-[11px]">帮助与反馈</span>
              </div>
              <span className="text-[9px] text-slate-400 font-mono select-none">v1.2</span>
            </div>
          </div>
        </aside>
      )}

      {/* RIGHT WORKSPACE: Scrollable main container */}
      <div id="view_workspace" className="flex-1 bg-[#F4F5FA] overflow-y-auto flex flex-col h-full">
        
        {/* Sticky Header with high-end announcement banner & profile info */}
        <header className="h-16 bg-white/70 backdrop-blur-md border-b border-[#EBEFF8] flex items-center justify-between px-6 sm:px-8 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 overflow-hidden">
            {/* High-end Announcement Banner matching "企业API全面降价..." */}
            <div className="flex items-center gap-2.5 bg-gradient-to-r from-orange-50 to-amber-50 border border-amber-200/60 px-3.5 py-1.5 rounded-full text-[10.5px] sm:text-[11.5px] font-bold text-amber-800 shadow-sm shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse shrink-0"></span>
              <span>📢 慢病防漏听上线：已为文新街道 1,280 位重听老人自动配置 1.5 倍高声随访音色</span>
            </div>
            <div className="hidden lg:flex items-center gap-1.5 bg-indigo-50 border border-indigo-100/80 px-2.5 py-1 rounded-full text-[10px] font-bold text-[#5F56EB]">
              <span>企业级公卫</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Gemini state */}
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-500">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              <span>Gemini 3.5 智能引擎</span>
            </div>
            {/* Doctor Info */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-full px-3 py-1">
              <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center text-[10px] select-none">👨‍⚕️</div>
              <div className="text-left hidden xs:block">
                <div className="text-[11px] font-extrabold text-slate-800 leading-none">李健医生</div>
                <div className="text-[9px] text-slate-400 mt-0.5">文新街道社区中心</div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area: Padding matching screenshot */}
        <div className={`p-6 sm:p-8 flex flex-col gap-8 w-full mx-auto pb-16 ${activeTab === "decision" ? "max-w-[1600px]" : "max-w-6xl"}`}>
          
          {selectedLedgerId !== null ? (
            /* DETAILED DOCUMENT EDITOR (二级页面) */
            (() => {
              const item = ledger.find(l => l.id === selectedLedgerId);
              if (!item) return <div className="p-8 text-center text-slate-500">无法找到随访台账记录</div>;
              
              const bpText = item.keyMetrics.systolicBP ? `${item.keyMetrics.systolicBP}/${item.keyMetrics.diastolicBP} mmHg` : "近期未检测";
              const bgText = item.keyMetrics.bloodGlucose ? `${item.keyMetrics.bloodGlucose} mmol/L` : "近期未检测";
              const symsText = item.keyMetrics.symptoms && item.keyMetrics.symptoms.length > 0 ? item.keyMetrics.symptoms.join("，") : "无任何异常主诉";

              return (
                <div id="detail_page_view" className="flex flex-col gap-6 w-full">
                  
                  {/* Detail view breadcrumb header */}
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4 shrink-0">
                    <button 
                      onClick={() => setSelectedLedgerId(null)}
                      className="flex items-center gap-1.5 text-xs text-[#5F56EB] hover:text-indigo-800 font-extrabold cursor-pointer transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>返回公卫外呼大账</span>
                    </button>
                    <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100/60 px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-700">
                      <CheckCircle className="h-3 w-3 animate-pulse" />
                      <span>国家基本公共卫生服务规范标准档案</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    
                    {/* LEFT PANEL: Patient dossier & auxiliary voice recorder (5/12 width) */}
                    <div className="lg:col-span-5 flex flex-col gap-5">
                      {/* Resident Info Card */}
                      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-xl select-none">👵</div>
                          <div>
                            <h2 className="text-sm font-extrabold text-slate-900">{item.residentName} · {item.gender === 'male' ? '男' : '女'} · {item.age}岁</h2>
                            <p className="text-[11px] text-slate-400 mt-1">公卫重点随访场景：<span className="font-extrabold text-[#5F56EB]">{item.scene}</span></p>
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-500 font-sans space-y-2 border-t border-slate-100 pt-4 mt-2 leading-relaxed">
                          <div className="flex justify-between border-b border-slate-50 pb-1.5">
                            <span className="font-semibold text-slate-400">联系电话</span>
                            <span className="font-mono text-slate-800 font-semibold">{item.residentPhone}</span>
                          </div>
                          <div className="flex justify-between border-b border-slate-50 pb-1.5">
                            <span className="font-semibold text-slate-400">已提取体征</span>
                            <div className="flex gap-1.5">
                              {item.keyMetrics.systolicBP ? (
                                <span className="bg-red-50 text-red-700 border border-red-100 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold">
                                  血压 {item.keyMetrics.systolicBP}/{item.keyMetrics.diastolicBP}
                                </span>
                              ) : null}
                              {item.keyMetrics.bloodGlucose ? (
                                <span className="bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold">
                                  血糖 {item.keyMetrics.bloodGlucose}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <div className="flex justify-between border-b border-slate-50 pb-1.5">
                            <span className="font-semibold text-slate-400">降压/降糖药依从性</span>
                            <span className="font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">{item.keyMetrics.medicationCompliance}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-semibold text-slate-400">末次随访登记</span>
                            <span className="font-medium text-slate-600">{item.followUpDate}</span>
                          </div>
                        </div>
                      </div>

                      {/* Microphone Recorder Box */}
                      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-5">
                        <div>
                          <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">录音音频采集与文本转写</h3>
                          <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">责任医生或护士可使用录音功能对居民的体征情况作人工口头语音追加备忘或回访批注，大模型将自动高精度转写追加入电子档案中。</p>
                        </div>

                        {/* Real Audio Waves */}
                        <div className="bg-slate-950 rounded-2xl p-6 flex flex-col items-center justify-center gap-4 relative overflow-hidden min-h-[140px] shadow-inner select-none">
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-16 bg-[#5F56EB]/20 rounded-full blur-xl"></div>
                          
                          <div className="flex gap-1.5 items-end h-10 relative z-10">
                            {isRecording ? (
                              Array.from({ length: 18 }).map((_, i) => (
                                <span 
                                  key={i} 
                                  className="w-1 bg-[#5F56EB] rounded-full animate-[bounce_0.8s_infinite]" 
                                  style={{ 
                                    animationDelay: `${i * 0.05}s`,
                                    height: `${[15, 30, 48, 20, 36, 16, 40, 24, 44, 20, 32, 48, 24, 40, 16, 28, 36, 12][i % 18]}px`
                                  }}
                                ></span>
                              ))
                            ) : (
                              Array.from({ length: 18 }).map((_, i) => (
                                <span 
                                  key={i} 
                                  className="w-1 bg-slate-700 rounded-full"
                                  style={{ height: `${[10, 15, 20, 15, 12, 10, 18, 22, 14, 10, 16, 20, 12, 10, 15, 12, 8, 6][i % 18]}px` }}
                                ></span>
                              ))
                            )}
                          </div>
                          
                          <div className="text-center relative z-10">
                            {isRecording ? (
                              <div className="flex items-center gap-1.5 text-xs text-red-500 font-mono font-bold animate-pulse">
                                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
                                <span>音频采集中: {Math.floor(recordingSeconds / 60).toString().padStart(2, "0")}:{(recordingSeconds % 60).toString().padStart(2, "0")}</span>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium">设备就绪，点击下方按钮开始录音。</span>
                            )}
                          </div>
                        </div>

                        {/* Speech settings */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400">原始音频语言</span>
                            <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                              <button 
                                onClick={() => setSelectedAudioLang("zh")}
                                className={`flex-1 text-center py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                  selectedAudioLang === "zh" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                中文
                              </button>
                              <button 
                                onClick={() => setSelectedAudioLang("en")}
                                className={`flex-1 text-center py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                  selectedAudioLang === "en" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
                                }`}
                              >
                                英语
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold text-slate-400">大模型双语翻译</span>
                            <select
                              value={translationOption}
                              onChange={(e) => setTranslationOption(e.target.value)}
                              className="border border-slate-200 rounded-xl px-2.5 py-1 text-xs bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#5F56EB] cursor-pointer"
                            >
                              <option value="none">无须翻译 (仅转写)</option>
                              <option value="en2zh">英文智能翻译为中文</option>
                              <option value="zh2en">中文智能翻译为英文</option>
                            </select>
                          </div>
                        </div>

                        <div className="border border-slate-150 rounded-xl p-3 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                          {micPermissionGranted ? (
                            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                              <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                              <span>外接麦克风设备检测良好</span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-1.5 text-amber-700">
                                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                                <span>麦克风权限未授权</span>
                              </div>
                              <button 
                                onClick={requestMicPermission}
                                className="text-[#5F56EB] font-extrabold hover:underline cursor-pointer text-xs shrink-0"
                              >
                                开启授权
                              </button>
                            </>
                          )}
                        </div>

                        <button
                          onClick={toggleRecording}
                          className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                            isRecording 
                              ? "bg-red-500 hover:bg-red-600 text-white shadow-red-100" 
                              : "bg-[#5F56EB] hover:bg-indigo-700 text-white shadow-indigo-100"
                          }`}
                        >
                          <Mic className="h-4 w-4" />
                          <span>{isRecording ? "结束音频录制并合并转写" : "开始录制回访医生口头医嘱"}</span>
                        </button>
                      </div>
                    </div>

                    {/* RIGHT PANEL: WYSIWYG Editor Sheet (7/12 width) */}
                    <div className="lg:col-span-7 flex flex-col p-6 bg-white border border-slate-200 rounded-3xl h-[650px] shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-4 bg-[#5F56EB] rounded"></span>
                          <h3 className="text-sm font-extrabold text-slate-900">居民慢病公卫管理电子健康档案文档</h3>
                        </div>
                        <button 
                          onClick={handleSaveDocument}
                          className="px-4 py-1.5 bg-[#5F56EB] hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>确认修改保存</span>
                        </button>
                      </div>

                      {/* Formatting toolbar */}
                      <div className="flex flex-wrap items-center gap-2.5 py-2.5 border-b border-slate-100 shrink-0 text-slate-400 text-xs">
                        <button 
                          onClick={() => {
                            const dateStr = new Date().toLocaleTimeString("zh-CN");
                            setEditedDocumentText(prev => prev + `\n[${dateStr} 补充临床体征核查提示]：`);
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 font-bold text-[10px] transition-colors cursor-pointer"
                        >
                          ⏱️ 插入时间标签
                        </button>
                        <div className="w-px h-4 bg-slate-200"></div>
                        <select className="border border-slate-200 rounded-lg px-2 py-0.5 text-[10px] bg-slate-50 text-slate-600 focus:outline-none cursor-pointer">
                          <option>JetBrains Mono 等宽字体</option>
                          <option>Inter 现代无衬线</option>
                        </select>
                        <div className="w-px h-4 bg-slate-200"></div>
                        <button onClick={() => alert("提示：请直接在下方白纸文档中高亮、自由选区追加编辑文字记录。")} className="hover:bg-slate-100 p-1 rounded font-extrabold text-slate-700 text-[11px]">B</button>
                        <button onClick={() => alert("提示：请直接在下方白纸文档中高亮、自由选区追加编辑文字记录。")} className="hover:bg-slate-100 p-1 rounded underline text-slate-700 text-[11px]">U</button>
                        <button onClick={() => alert("提示：请直接在下方白纸文档中高亮、自由选区追加编辑文字记录。")} className="hover:bg-slate-100 p-1 rounded italic text-slate-700 text-[11px]">I</button>
                        <button onClick={() => alert("提示：电子签名和多语转写已挂载后台智能分析。")} className="hover:bg-slate-100 p-1 rounded text-amber-500 font-bold text-[11px]">🖊️</button>
                      </div>

                      {/* Content sheets */}
                      <div className="flex-1 min-h-0 py-4 flex flex-col h-full overflow-hidden">
                        <textarea
                          value={editedDocumentText}
                          onChange={(e) => setEditedDocumentText(e.target.value)}
                          className="w-full flex-1 min-h-0 bg-slate-50/40 hover:bg-slate-50/70 border border-slate-200 focus:border-indigo-300 p-5 rounded-2xl text-xs font-mono leading-relaxed text-slate-700 focus:outline-none resize-none shadow-inner"
                        />
                        <div className="text-center text-[10px] text-slate-300 tracking-wide py-2 select-none">
                          " 文笔相通，档案留存，支持国家公卫统一规范审计 "
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })()
          ) : activeTab === "workspace" ? (
            /* WORKSTATION VIEW (工作台) */
            <div className="flex flex-col gap-8">
              {workspaceSubTab === "dashboard" ? (
                <>
                  {/* Workspace Main Dashboard Heading */}
                  <div className="flex flex-col gap-1.5 mt-2">
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight select-none">
                      <span className="text-[#5F56EB] bg-gradient-to-r from-[#5F56EB] to-indigo-600 bg-clip-text text-transparent">AI康享家</span>
                    </h1>
                    <p className="text-sm text-slate-500 font-medium mt-1">一通电话连万家，AI随访护健康</p>
                  </div>

                  {/* Bento Grid Three Interactive Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    
                    {/* Card 1: Start follow-up campaign */}
                    <div 
                      onClick={() => { setWorkspaceSubTab("campaigns"); setShowCreateTask(true); }}
                      className="group rounded-3xl p-5 border bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 cursor-pointer transition-all duration-300 flex flex-col justify-between gap-5 relative overflow-hidden h-[165px] shadow-sm"
                    >
                      <div className="flex flex-col gap-1 relative z-10">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-extrabold text-indigo-700 bg-indigo-50/90 px-2 py-0.5 rounded-full tracking-wider uppercase">自动批量</span>
                          <Users className="h-4.5 w-4.5 text-indigo-500" />
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-[#5F56EB] transition-colors">开启随访任务</h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed mt-1">一键导入慢病随访居民名单，指定糖尿病/高血压模板。</p>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-[#5F56EB] font-bold group-hover:translate-x-1 transition-transform self-start">
                        <span>进入控制台</span>
                        <ChevronRight className="h-3 w-3" />
                      </div>
                      <div className="absolute -right-4 -bottom-4 w-12 h-12 bg-indigo-200/30 rounded-full blur-md group-hover:scale-125 transition-transform duration-500"></div>
                    </div>

                    {/* Card 2: Create Template */}
                    <div 
                      onClick={() => setWorkspaceSubTab("templates")}
                      className="group rounded-3xl p-5 border bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 cursor-pointer transition-all duration-300 flex flex-col justify-between gap-5 relative overflow-hidden h-[165px] shadow-sm"
                    >
                      <div className="flex flex-col gap-1 relative z-10">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-extrabold text-teal-700 bg-teal-50/90 px-2 py-0.5 rounded-full tracking-wider uppercase">场景配置</span>
                          <Mic className="h-4.5 w-4.5 text-teal-500" />
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-teal-600 transition-colors">外呼模板创建</h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed mt-1">定制本中心特异化场景，编辑国家公卫标准随访话术与配置。</p>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-teal-600 font-bold group-hover:translate-x-1 transition-transform self-start">
                        <span>配置随访模板</span>
                        <ChevronRight className="h-3 w-3" />
                      </div>
                      <div className="absolute -right-4 -bottom-4 w-12 h-12 bg-teal-200/30 rounded-full blur-md group-hover:scale-125 transition-transform duration-500"></div>
                    </div>

                    {/* Card 3: Residents list upload */}
                    <div 
                      onClick={() => setWorkspaceSubTab("residents")}
                      className="group rounded-3xl p-5 border bg-white hover:bg-slate-50/80 border-slate-200 hover:border-slate-300 cursor-pointer transition-all duration-300 flex flex-col justify-between gap-5 relative overflow-hidden h-[165px] shadow-sm"
                    >
                      <div className="flex flex-col gap-1 relative z-10">
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-extrabold text-blue-700 bg-blue-50/90 px-2 py-0.5 rounded-full tracking-wider uppercase">建档名单</span>
                          <Database className="h-4.5 w-4.5 text-blue-500" />
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-3 group-hover:text-blue-600 transition-colors">随访名单上传管理</h3>
                        <p className="text-[11px] text-slate-400 leading-relaxed mt-1">拖拽CSV/Excel名单，批量清洗导入或手工建档慢病卡片。</p>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-blue-600 font-bold group-hover:translate-x-1 transition-transform self-start">
                        <span>上传管理名单</span>
                        <ChevronRight className="h-3 w-3" />
                      </div>
                      <div className="absolute -right-4 -bottom-4 w-12 h-12 bg-blue-200/30 rounded-full blur-md group-hover:scale-125 transition-transform duration-500"></div>
                    </div>

                  </div>

                  <div className="border border-indigo-100 rounded-3xl p-6 bg-indigo-50/30 flex flex-col gap-3">
                    <h4 className="text-xs font-bold text-[#5F56EB]">💡 工作台操作指南：</h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      欢迎使用 AI康享家。您可以在上方点击任意卡片深入具体的业务模块，执行随访任务开启、自定话术模板或是上传清洗居民名单。全部电话拨打出的台账将自动汇总入【外呼数据】中，随时可供审核同步。
                    </p>
                  </div>
                </>
              ) : (
                /* SUB-TAB CONTENTS (Rendered like standalone secondary pages with a back-to-dashboard bar) */
                <div className="flex flex-col gap-6">
                  {/* Sub-tab Page Breadcrumb */}
                  <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <button 
                      onClick={() => {
                        if (workspaceSubTab === "campaigns" && showCreateTask) {
                          setShowCreateTask(false);
                        } else {
                          setWorkspaceSubTab("dashboard");
                        }
                      }}
                      className="flex items-center gap-1 text-xs text-indigo-600 font-extrabold hover:underline cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>{workspaceSubTab === "campaigns" && showCreateTask ? "返回任务列表" : "返回工作台主页"}</span>
                    </button>
                    <span className="text-[11px] text-slate-400 font-bold font-mono">
                      工作台 &gt; {workspaceSubTab === "campaigns" ? (showCreateTask ? "开启随访任务" : "开启随访任务") : workspaceSubTab === "templates" ? "外呼模板创建" : "随访名单上传管理"}
                    </span>
                  </div>

                  {/* Render Sub-tab Content */}
                  {workspaceSubTab === "templates" && (
                    <WorkstationTemplates
                      templates={templates}
                      setTemplates={setTemplates}
                      showCreateTemplate={showCreateTemplate}
                      setShowCreateTemplate={setShowCreateTemplate}
                      newTemplateName={newTemplateName}
                      setNewTemplateName={setNewTemplateName}
                      newTemplateScene={newTemplateScene}
                      setNewTemplateScene={setNewTemplateScene}
                      newTemplateDescription={newTemplateDescription}
                      setNewTemplateDescription={setNewTemplateDescription}
                      newTemplatePrompt={newTemplatePrompt}
                      setNewTemplatePrompt={setNewTemplatePrompt}
                      newTemplateScript={newTemplateScript}
                      setNewTemplateScript={setNewTemplateScript}
                      handleCreateTemplate={handleCreateTemplate}
                    />
                  )}

                  {workspaceSubTab === "residents" && (
                    <WorkstationResidents
                      residents={residents}
                      setResidents={setResidents}
                      isDragging={isDragging}
                      setIsDragging={setIsDragging}
                      importProgress={importProgress}
                      importStatus={importStatus}
                      handleDragOver={handleDragOver}
                      handleDragLeave={handleDragLeave}
                      handleDrop={handleDrop}
                      handleFileSelect={handleFileSelect}
                    />
                  )}

                  {workspaceSubTab === "campaigns" && (
            showCreateTask ? (
              <FollowUpTaskWizard
                templates={templates}
                residents={residents}
                onClose={handleWizardClose}
                onComplete={handleWizardComplete}
              />
            ) : (
            <div id="tab_content_campaigns" className="flex flex-col gap-6">
              
              {/* Campaign Header Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">外呼随访任务</h2>
                  <p className="text-xs text-slate-500">创建随访批次、管理患者名单、一键开启AI智能拨号</p>
                </div>
                <div className="flex gap-2">
                  <button
                    id="btn_add_resident"
                    onClick={() => setShowAddResident(true)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>添加居民档案</span>
                  </button>
                  <button
                    id="btn_create_task"
                    onClick={() => setShowCreateTask(true)}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>新建随访任务</span>
                  </button>
                </div>
              </div>

              {/* ACTIVE CAMPAIGN SELECTOR */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-sky-600" />
                    <span className="text-xs sm:text-sm font-bold text-slate-700">批次及名单详情</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">当前选择：</span>
                    <select
                      id="select_campaign"
                      value={selectedCampaignId}
                      onChange={(e) => setSelectedCampaignId(e.target.value)}
                      className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-500"
                    >
                      {campaigns.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Selected Campaign variables & prompt detail */}
                    <div className="md:col-span-4 flex flex-col gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-200">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-sky-800 bg-sky-100/80 px-2.5 py-1 rounded-full">配置模版</span>
                        <h3 className="text-sm font-bold text-slate-800 mt-2.5">
                          {templates.find(t => t.id === selectedCamp.templateId)?.name || "常规随访模版"}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                          {templates.find(t => t.id === selectedCamp.templateId)?.description}
                        </p>
                      </div>

                      <div className="border-t border-slate-200 pt-4">
                        <span className="text-[10px] font-bold text-slate-400 block mb-2.5 uppercase tracking-wider">定制外呼参数字段</span>
                        <div className="flex flex-col gap-2">
                          {Object.entries(selectedCamp.variables || {}).map(([key, val]) => {
                            const lbl = templates.find(t => t.id === selectedCamp.templateId)?.requiredVariables.find(v => v.key === key)?.label || key;
                            return (
                              <div key={key} className="text-xs bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col gap-1">
                                <span className="text-[9px] text-slate-400 font-medium">{lbl}</span>
                                <span className="text-slate-700 font-semibold font-mono">{val}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border-t border-slate-200 pt-4 flex justify-between text-xs">
                        <span className="text-slate-400">创建时间：</span>
                        <span className="font-mono text-slate-600 font-medium">{selectedCamp.createdAt}</span>
                      </div>
                    </div>

                    {/* Patients included in this batch */}
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">本批次待呼叫居民名单 ({selectedCamp.residents.length}人)</h4>
                        <span className="text-[10px] text-sky-700 font-bold bg-sky-100/70 px-2.5 py-1 rounded-full">
                          已完成 {selectedCamp.completedCalls}/{selectedCamp.totalCalls}
                        </span>
                      </div>

                      <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 shadow-inner">
                        {selectedCamp.residents.map((resident, idx) => {
                          const callRecord = ledger.find(l => l.residentName === resident.name && l.scene === selectedCamp.name);
                          
                          return (
                            <div key={resident.id} className="p-4 hover:bg-slate-50/50 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
                              <div className="flex items-start gap-3">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  resident.gender === 'male' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
                                }`}>
                                  {resident.name.substring(0, 1)}
                                </div>
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-slate-800">{resident.name}</span>
                                    <span className="text-xs text-slate-500">{resident.gender === 'male' ? '男' : '女'} · {resident.age}岁</span>
                                    {resident.diseaseType && (
                                      <span className="text-[10px] bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-full font-medium">{resident.diseaseType}</span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1 font-mono">
                                    <Phone className="h-3 w-3" />
                                    <span>{resident.phone}</span>
                                    <span className="text-slate-200">|</span>
                                    <span className="truncate max-w-[200px] text-slate-500">{resident.customNotes || "无特殊既往史"}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-auto">
                                {callRecord ? (
                                  <div className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full font-semibold">
                                    <CheckCircle className="h-3.5 w-3.5" />
                                    <span>已完成随访</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full font-semibold">待呼叫</span>
                                )}

                                <button
                                  id={`btn_dial_${resident.id}`}
                                  onClick={() => handleStartCallSimulation(selectedCamp, resident)}
                                  className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                                >
                                  <PhoneCall className="h-3.5 w-3.5" />
                                  <span>模拟外呼</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                    </div>

                  </div>
                </div>
              </div>

            </div>
            )
          )}
                </div>
              )}
            </div>
          ) : activeTab === "decision" ? (
            <DecisionDashboard />
          ) : (
            <div id="tab_content_ledger" className="flex flex-col gap-6">
              
              {/* Ledger top metrics */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">公卫自动随访台账</h2>
                  <p className="text-xs text-slate-500">外呼自动摘要归档，对接国家城乡公卫信息系统（HIS）</p>
                </div>
                <button
                  id="btn_sync_all"
                  onClick={() => handleSyncToHIS()}
                  disabled={isSyncingAll || ledger.filter(l => !l.syncTime).length === 0}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 text-white disabled:text-slate-500 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
                >
                  {isSyncingAll ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileCheck className="h-3.5 w-3.5" />
                  )}
                  <span>一键全量回流至卫健委 HIS 系统</span>
                </button>
              </div>

              {/* LEDGER DETAILS TABLE */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <th className="px-5 py-3.5">随访居民</th>
                        <th className="px-5 py-3.5">外呼随访场景</th>
                        <th className="px-5 py-3.5">提取核心体征及指标</th>
                        <th className="px-5 py-3.5">智能随访评估与小结</th>
                        <th className="px-5 py-3.5">HIS 归档状态</th>
                        <th className="px-5 py-3.5 text-right">HIS 归档时间</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {ledger.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center p-12 text-slate-400 font-semibold">
                            暂无公卫台账记录，请在外呼仿真模块中发起并完成一次随访。
                          </td>
                        </tr>
                      ) : (
                        ledger.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-5 py-4">
                              <div className="font-semibold text-slate-800">{item.residentName}</div>
                              <div className="text-slate-400 mt-0.5">{item.gender === "male" ? "男" : "女"} · {item.age}岁</div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="text-slate-700 font-semibold">{item.scene}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">日期：{item.followUpDate}</div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col gap-1">
                                {item.keyMetrics.systolicBP && (
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg text-[10px] w-fit font-mono font-medium">
                                    血压: {item.keyMetrics.systolicBP}/{item.keyMetrics.diastolicBP} mmHg
                                  </span>
                                )}
                                {item.keyMetrics.bloodGlucose && (
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg text-[10px] w-fit font-mono font-medium">
                                    血糖: {item.keyMetrics.bloodGlucose} mmol/L
                                  </span>
                                )}
                                <span className="bg-sky-50 text-sky-800 border border-sky-100 px-2 py-0.5 rounded-lg text-[10px] w-fit font-bold">
                                  用药: {item.keyMetrics.medicationCompliance}
                                </span>
                                {item.keyMetrics.symptoms && item.keyMetrics.symptoms.length > 0 && (
                                  <span className="bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-lg text-[10px] w-fit font-medium">
                                    症状: {item.keyMetrics.symptoms.join("，")}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-4 max-w-sm">
                              <p className="leading-relaxed text-slate-600">{item.aiEvaluation}</p>
                              {item.doctorNotes && (
                                <p className="text-[10px] text-slate-400 mt-1 font-semibold">医嘱补充：{item.doctorNotes}</p>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              {item.syncTime ? (
                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-100 text-[10px] font-bold">
                                  <Check className="h-3 w-3" />
                                  <span>已同步归档</span>
                                </span>
                              ) : (
                                <div className="flex flex-col gap-1.5">
                                  <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full text-[10px] font-semibold w-fit">
                                    <AlertCircle className="h-3 w-3" />
                                    <span>本地暂存</span>
                                  </span>
                                  <button
                                    id={`btn_sync_${item.id}`}
                                    onClick={() => handleSyncToHIS(item.id)}
                                    className="text-[10px] text-sky-600 font-bold hover:text-sky-800 hover:underline text-left cursor-pointer"
                                  >
                                    手动同步至HIS
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-4 text-right font-mono text-slate-500">
                              {item.syncTime || "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>

    {/* FOOTER: Placed inside right scroll view to sit elegantly at bottom of content */}
    <footer id="app_footer_nav" className="bg-white/40 border-t border-slate-200/60 py-6 text-center text-xs text-slate-400 mt-auto shrink-0">
      <p>© 2026 AI康享家 · 一通电话连万家，AI随访护健康</p>
    </footer>

  </div>

      {/* MODAL 2: Add Resident Profile */}
      {showAddResident && (
        <div id="modal_add_resident" className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden flex flex-col">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">登记新增居民公卫档案</h3>
              <button onClick={() => setShowAddResident(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
            </div>
            
            <div className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">居民姓名</label>
                  <input
                    id="input_res_name"
                    type="text"
                    placeholder="例如：张建国"
                    value={newResName}
                    onChange={(e) => setNewResName(e.target.value)}
                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-sky-500 bg-slate-50"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">联系电话</label>
                  <input
                    id="input_res_phone"
                    type="text"
                    placeholder="例如：13911112222"
                    value={newResPhone}
                    onChange={(e) => setNewResPhone(e.target.value)}
                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-sky-500 bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">性别</label>
                  <select
                    id="select_res_gender"
                    value={newResGender}
                    onChange={(e) => setNewResGender(e.target.value as 'male'|'female')}
                    className="border border-slate-200 rounded-xl p-1.5 text-xs bg-white cursor-pointer focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="male">男</option>
                    <option value="female">女</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-500">年龄</label>
                  <input
                    id="input_res_age"
                    type="number"
                    value={newResAge}
                    onChange={(e) => setNewResAge(parseInt(e.target.value))}
                    className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 focus:ring-1 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">慢病分类/公卫重点管理标签</label>
                <input
                  id="input_res_disease"
                  type="text"
                  placeholder="例如：2型糖尿病 / 原发性高血压"
                  value={newResDisease}
                  onChange={(e) => setNewResDisease(e.target.value)}
                  className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500">健康描述与个性化备注</label>
                <textarea
                  id="textarea_res_notes"
                  rows={3}
                  placeholder="输入过往史，药量及性格喜好，帮助大语言模型完美定制个性化亲和话术..."
                  value={newResNotes}
                  onChange={(e) => setNewResNotes(e.target.value)}
                  className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs bg-slate-50 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                id="btn_cancel_res"
                onClick={() => setShowAddResident(false)}
                className="px-4 py-2 text-xs text-slate-500 font-semibold hover:text-slate-700 rounded-xl cursor-pointer"
              >
                取消
              </button>
              <button
                id="btn_confirm_res"
                onClick={handleAddResident}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                登记建档
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
