/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum CallOutcome {
  ANSWERED = 'ANSWERED',       // 已接听（有效随访）
  REJECTED = 'REJECTED',       // 拒接
  NO_ANSWER = 'NO_ANSWER',     // 无人接听
  DEAD_NUMBER = 'DEAD_NUMBER', // 空号/停机
}

export interface OutboundTemplate {
  id: string;
  name: string;
  scene: string; // 慢病随访, 体检通知, 疫苗接种提醒, 健康宣教, 复诊回访, 异常结果告知
  description: string;
  defaultPrompt: string; // Used for Gemini system instructions
  requiredVariables: {
    key: string;
    label: string;
    placeholder: string;
    defaultValue: string;
    maxLength?: number;
  }[];
  standardScript: string; // 卫健委规范标准话术
  category?: string; // 模板分类：体检预约类、慢病随访 等
  displayName?: string; // 电话模板展示名，如「居民体检预约-声音正式」
}

export interface SavedScheme {
  id: string;
  name: string;
  templateId: string;
  variables: Record<string, string>;
}

export interface Resident {
  id: string;
  name: string;
  phone: string;
  gender: 'male' | 'female';
  age: number;
  diseaseType?: string; // e.g. 高血压, 2型糖尿病, 无
  customNotes?: string; // 既往史, 个性化备注等
}

export interface OutboundCampaign {
  id: string;
  name: string;
  templateId: string;
  createdAt: string;
  status: 'draft' | 'running' | 'completed' | 'paused';
  variables: Record<string, string>; // { exam_time: '...', address: '...' }
  residents: Resident[];
  totalCalls: number;
  completedCalls: number;
  answeredCount: number;
  failedCount: number;
}

export interface DialogueMessage {
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
}

export interface CallRecord {
  id: string;
  campaignId: string;
  campaignName: string;
  residentId: string;
  residentName: string;
  residentPhone: string;
  status: 'pending' | 'calling' | 'completed' | 'failed';
  outcome?: CallOutcome;
  startTime?: string;
  duration?: number; // seconds
  transcript: DialogueMessage[];
  summary?: string; // AI generated summary
  ledgerSyncStatus: 'unsynced' | 'synced';
  ttsConfig: {
    voiceName: string; // Kore, Puck, Zephyr, etc. / or local speech synthesis settings
    speed: number;     // 0.5 to 1.5
    pitch: number;     // 0.5 to 1.5
    volume: number;    // 1 to 10
  };
}

export interface PublicHealthLedger {
  id: string;
  callRecordId: string;
  residentName: string;
  residentPhone: string;
  age: number;
  gender: string;
  scene: string; // e.g. 慢病随访
  followUpDate: string;
  keyMetrics: {
    systolicBP?: number;  // 收缩压
    diastolicBP?: number; // 舒张压
    bloodGlucose?: number; // 血糖
    medicationCompliance?: string; // 服药依从性: 规律、间断、不服药
    symptoms?: string[];  // 症状
    lifestyleAdvice?: string; // 生活方式指导
  };
  aiEvaluation: string; // AI 随访评估与小结
  doctorNotes?: string; // 医生补充备注
  syncTime?: string;
}
