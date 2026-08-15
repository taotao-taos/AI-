/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { OutboundTemplate, Resident, SavedScheme } from "./types";

export const TEMPLATE_CATEGORIES = [
  { id: "all", label: "全部", count: 152 },
  { id: "exam", label: "体检预约类", count: 9 },
  { id: "notice", label: "通知宣教类", count: 9 },
  { id: "chronic", label: "慢病随访", count: 18 },
  { id: "dept", label: "科室随访", count: 2 },
  { id: "other", label: "其他类", count: 6 },
  { id: "assessment", label: "基层考核类", count: 25 },
  { id: "maternal", label: "妇保科随访", count: 17 },
];

export const DEFAULT_SAVED_SCHEMES: SavedScheme[] = [
  {
    id: "scheme_1",
    name: "老年人体检",
    templateId: "exam_appointment_formal",
    variables: {
      self_intro: "天津空港医院李思晨",
      exam_unit: "智慧社区",
      exam_time: "每周周一至周五上午8点",
      exam_type: "家庭医生签约免费体检或者65岁以上老年人免费体检",
      items_to_bring: "身份证或者医保卡",
      unit_address: "路与路交口",
      age_reply: "年龄65岁以上签约家庭医生的居民，可以享受免费体检",
    },
  },
  {
    id: "scheme_2",
    name: "糖尿病季度随访",
    templateId: "diabetes_followup",
    variables: {
      service_center: "文新街道社区卫生服务中心",
      doctor_in_charge: "李健医生",
      contact_phone: "0571-87654321",
    },
  },
];

export const DAILY_CALL_QUOTA = { total: 5000, remaining: 5000 };

export const DEFAULT_TEMPLATES: OutboundTemplate[] = [
  {
    id: "exam_appointment_formal",
    name: "居民体检预约",
    displayName: "居民体检预约-声音正式",
    category: "exam",
    scene: "体检通知",
    description: "推荐用于家庭医生签约免费体检或者65岁以上老年人免费体检",
    defaultPrompt: "你是一个热情、表达清晰的通知员。通知老人家来做社区年度免费体检。",
    requiredVariables: [
      { key: "self_intro", label: "自我介绍", placeholder: "例如：天津空港医院李思晨", defaultValue: "天津空港医院李思晨", maxLength: 50 },
      { key: "exam_unit", label: "体检单位", placeholder: "例如：智慧社区", defaultValue: "智慧社区", maxLength: 20 },
      { key: "exam_time", label: "体检时间", placeholder: "例如：每周周一至周五上午8点", defaultValue: "每周周一至周五上午8点", maxLength: 25 },
      { key: "exam_type", label: "体检类型", placeholder: "例如：家庭医生签约免费体检", defaultValue: "家庭医生签约免费体检或者65岁以上老年人免费体检", maxLength: 45 },
      { key: "items_to_bring", label: "携带物品", placeholder: "例如：身份证或者医保卡", defaultValue: "身份证或者医保卡", maxLength: 20 },
      { key: "unit_address", label: "单位地址", placeholder: "例如：路与路交口", defaultValue: "路与路交口", maxLength: 30 },
      { key: "age_reply", label: "年龄回复", placeholder: "例如：年龄65岁以上签约家庭医生的居民", defaultValue: "年龄65岁以上签约家庭医生的居民，可以享受免费体检", maxLength: 50 },
    ],
    standardScript: `1. 自我介绍并表明社区医生身份
2. 告知体检单位、时间及体检类型
3. 提醒携带身份证或医保卡
4. 说明单位地址
5. 解答年龄相关疑问`,
  },
  {
    id: "exam_appointment_slow",
    name: "居民体检预约",
    displayName: "居民体检预约-声音正式-慢速",
    category: "exam",
    scene: "体检通知",
    description: "推荐用于家庭医生签约免费体检或者65岁以上老年人免费体检，语速较慢适合耳背老人",
    defaultPrompt: "你是一个热情、表达清晰的通知员，语速要慢、吐字清晰。",
    requiredVariables: [
      { key: "self_intro", label: "自我介绍", placeholder: "例如：天津空港医院李思晨", defaultValue: "天津空港医院李思晨", maxLength: 50 },
      { key: "exam_unit", label: "体检单位", placeholder: "例如：智慧社区", defaultValue: "智慧社区", maxLength: 20 },
      { key: "exam_time", label: "体检时间", placeholder: "例如：每周周一至周五上午8点", defaultValue: "每周周一至周五上午8点", maxLength: 25 },
      { key: "exam_type", label: "体检类型", placeholder: "例如：家庭医生签约免费体检", defaultValue: "家庭医生签约免费体检或者65岁以上老年人免费体检", maxLength: 45 },
      { key: "items_to_bring", label: "携带物品", placeholder: "例如：身份证或者医保卡", defaultValue: "身份证或者医保卡", maxLength: 20 },
      { key: "unit_address", label: "单位地址", placeholder: "例如：路与路交口", defaultValue: "路与路交口", maxLength: 30 },
      { key: "age_reply", label: "年龄回复", placeholder: "例如：年龄65岁以上签约家庭医生的居民", defaultValue: "年龄65岁以上签约家庭医生的居民，可以享受免费体检", maxLength: 50 },
    ],
    standardScript: `1. 自我介绍并表明社区医生身份（慢速）
2. 告知体检单位、时间及体检类型
3. 提醒携带身份证或医保卡
4. 说明单位地址
5. 解答年龄相关疑问`,
  },
  {
    id: "exam_appointment_female",
    name: "居民体检预约",
    displayName: "居民体检预约-声音亲切",
    category: "exam",
    scene: "体检通知",
    description: "推荐用于家庭医生签约免费体检或者65岁以上老年人免费体检",
    defaultPrompt: "你是一个亲切温柔的女医生，语气温和有耐心。",
    requiredVariables: [
      { key: "self_intro", label: "自我介绍", placeholder: "例如：天津空港医院李思晨", defaultValue: "天津空港医院李思晨", maxLength: 50 },
      { key: "exam_unit", label: "体检单位", placeholder: "例如：智慧社区", defaultValue: "智慧社区", maxLength: 20 },
      { key: "exam_time", label: "体检时间", placeholder: "例如：每周周一至周五上午8点", defaultValue: "每周周一至周五上午8点", maxLength: 25 },
      { key: "exam_type", label: "体检类型", placeholder: "例如：家庭医生签约免费体检", defaultValue: "家庭医生签约免费体检或者65岁以上老年人免费体检", maxLength: 45 },
      { key: "items_to_bring", label: "携带物品", placeholder: "例如：身份证或者医保卡", defaultValue: "身份证或者医保卡", maxLength: 20 },
      { key: "unit_address", label: "单位地址", placeholder: "例如：路与路交口", defaultValue: "路与路交口", maxLength: 30 },
      { key: "age_reply", label: "年龄回复", placeholder: "例如：年龄65岁以上签约家庭医生的居民", defaultValue: "年龄65岁以上签约家庭医生的居民，可以享受免费体检", maxLength: 50 },
    ],
    standardScript: `1. 自我介绍并表明社区医生身份
2. 告知体检单位、时间及体检类型
3. 提醒携带身份证或医保卡`,
  },
  {
    id: "diabetes_followup",
    name: "2型糖尿病季度随访",
    displayName: "2型糖尿病季度随访-声音正式",
    category: "chronic",
    scene: "慢病随访",
    description: "面向社区糖尿病建档管理患者的季度随访。评估日常血糖、用药依从、异常症状、宣教饮食运动，引导建立健康习惯。",
    defaultPrompt: "你是一个温柔专业的慢病管理护士。向糖尿病患者核对空腹血糖与餐后血糖、服药情况、手脚麻木或视物模糊等并发症，并给予低糖饮食、规律运动指导。",
    requiredVariables: [
      { key: "service_center", label: "随访服务中心", placeholder: "例如：西湖区文新社区卫生服务中心", defaultValue: "文新街道社区卫生服务中心" },
      { key: "doctor_in_charge", label: "责任医生", placeholder: "例如：李医生", defaultValue: "李健医生" },
      { key: "contact_phone", label: "回拨咨询电话", placeholder: "例如：0571-88888888", defaultValue: "0571-87654321" },
    ],
    standardScript: `1. 确认身份：核对居民姓名，表明身份（社区服务中心慢病管理小组）。
2. 了解近期健康：询问空腹血糖控制情况，最近有没有出现多饮多尿、手脚发麻、视力模糊或胸闷等不适。
3. 评估生活方式及用药：询问降糖药是否每天规律服用，有没有漏服，饮食是否清淡、最近有没有规律散步运动。
4. 叮嘱与复诊：提醒注意清淡饮食，控制精制面食，定期到门诊复查。
5. 告知回拨电话：如有疑问，可随时回拨咨询。`,
  },
  {
    id: "hypertension_followup",
    name: "原发性高血压季度随访",
    displayName: "原发性高血压季度随访-声音正式",
    category: "chronic",
    scene: "慢病随访",
    description: "面向社区高血压患者的定期随访。询问日常血压监测、服药副作用、心悸头晕症状，并进行控盐和生活常识教育。",
    defaultPrompt: "你是一个经验丰富的社区公卫护士，语气亲切温柔。向高血压患者询问日常量血压数值，最近有没有头晕、头痛、心慌，有没有规律服用降压药，并进行低盐膳食宣教。",
    requiredVariables: [
      { key: "service_center", label: "随访服务中心", placeholder: "例如：西湖区文新社区卫生服务中心", defaultValue: "文新街道社区卫生服务中心" },
      { key: "doctor_in_charge", label: "责任医生", placeholder: "例如：张医生", defaultValue: "张梅医生" },
      { key: "contact_phone", label: "回拨咨询电话", placeholder: "例如：0571-88888888", defaultValue: "0571-87654321" },
    ],
    standardScript: `1. 确认身份：核对居民姓名，表明身份。
2. 询问血压状况：询问最近日常测量的血压是多少，有没有头晕、脖子发硬、头痛、胸闷不适。
3. 询问用药及依从：是否按医嘱每天定时定量服药，吃完有没有脚踝水肿或干咳等副作用。
4. 生活干预宣教：叮嘱低盐饮食（每天限盐5克以内），不要猛烈起床或剧烈运动。
5. 预约下次复查：告知如有不适随时来门诊测量。`,
  },
  {
    id: "physical_exam",
    name: "城乡居民免费健康体检通知",
    displayName: "城乡居民免费健康体检通知-声音正式",
    category: "exam",
    scene: "体检通知",
    description: "用于通知社区65岁以上老年人、慢病患者及建档居民参加年度免费健康体检。详细说明时间、地点、注意事项（空腹等）。",
    defaultPrompt: "你是一个热情、表达清晰的通知员。通知老人家来做社区年度免费体检。重点强调：必须空腹（不吃早饭、不喝水）、带上身份证、有高血压药的需要清晨少量水送服。",
    requiredVariables: [
      { key: "exam_time", label: "体检时间段", placeholder: "例如：下周一至周五早晨7:30 - 9:30", defaultValue: "7月15日（下周三）早晨 7:30 - 9:30" },
      { key: "exam_location", label: "体检具体地点", placeholder: "例如：卫生服务中心一楼体检科", defaultValue: "卫生服务中心二楼公卫体检中心" },
      { key: "service_center", label: "主办单位", placeholder: "例如：文新街道卫生中心", defaultValue: "文新街道社区卫生服务中心" },
      { key: "contact_phone", label: "咨询电话", placeholder: "例如：0571-88888888", defaultValue: "0571-87654321" },
    ],
    standardScript: `1. 确认身份与告知福利：告知今年国家免费年度健康体检已经开始，老人家是符合条件的免费对象。
2. 明确时间地点：口齿清晰地告知体检的时间、具体二楼体检中心地址。
3. 讲解体检前注意事项：
   - 必须空腹：体检前一天晚上十点后不吃东西，体检当天早上不吃早饭，不喝水。
   - 携带证件：带上身份证、医保卡。
   - 慢病药物：高血压患者早上起床后，用一小口白开水把降压药照常吃下，糖尿病降糖药和胰岛素带到体检中心空腹抽血后再用。
4. 确认居民意愿：询问“您下周三早上方便过来吗？”，并做记录。
5. 结语：叮嘱注意路上安全。`
  },
  {
    id: "vaccination_remind",
    name: "适龄儿童/老年人疫苗接种通知",
    displayName: "疫苗接种通知-声音正式",
    category: "notice",
    scene: "疫苗接种提醒",
    description: "疫苗到货接种提醒。如流感疫苗、肺炎疫苗、儿童百白破、九价、新冠等。提示注意事项及开诊时间。",
    defaultPrompt: "你是一个细心、耐心的预防接种医生。通知家长或老人来接种疫苗，解答疫苗禁忌和反应，指导接种后留观30分钟等要求。",
    requiredVariables: [
      { key: "vaccine_name", label: "疫苗名称", placeholder: "例如：老年人23价肺炎疫苗", defaultValue: "三价流感病毒裂解疫苗" },
      { key: "clinic_hours", label: "接种门诊时间", placeholder: "例如：每周二、四、六下午 13:30 - 16:30", defaultValue: "每周二、四上午 8:00 - 11:00" },
      { key: "contact_phone", label: "接种预约咨询电话", placeholder: "例如：0571-88888888", defaultValue: "0571-87654322" },
    ],
    standardScript: `1. 表明身份：接种门诊通知。
2. 告知疫苗到货：告知定制的流感/肺炎/儿童疫苗已经到货，提醒符合条件接种。
3. 接种前禁忌排查：询问最近一周有没有发烧、感冒、挂盐水或吃抗生素，有没有严重过敏。
4. 告知时间、地点及携带物品：告知门诊时间、携带接种本/身份证，接种完毕需在门诊就地留观30分钟。
5. 提供回拨电话：方便疑问咨询。`
  },
  {
    id: "abnormal_outcome",
    name: "体检异常结果告知与复诊建议",
    displayName: "异常结果告知-声音正式",
    category: "notice",
    scene: "异常结果告知",
    description: "体检发现明显指标异常（如血压极高、空腹血糖超标、血脂极高），以温和不惊慌的语气告知居民，劝导其带上报告单回院复查或转诊。",
    defaultPrompt: "你是一个极其沉稳、温柔且体贴的医生。告知居民体检报告有些指标（如血压或血糖）偏高，不要慌张，叮嘱其下周抽空回门诊复查，由医生当面评估。",
    requiredVariables: [
      { key: "abnormal_detail", label: "异常指标明细", placeholder: "例如：空腹血糖 9.2 mmol/L 偏高", defaultValue: "空腹血糖 9.2 mmol/L 偏高" },
      { key: "clinic_hours", label: "专家/普通复诊门诊时间", placeholder: "例如：周一至周五全天", defaultValue: "周一至周五全天慢病专科门诊" },
      { key: "contact_phone", label: "咨询预约电话", placeholder: "例如：0571-88888888", defaultValue: "0571-87654321" },
    ],
    standardScript: `1. 确认身份与情绪安抚：说明是社区服务中心医生，告知体检结果已出。首先安抚居民“请您不要太担心，只是一些指标需要我们进一步复核”。
2. 明确指出异常：告知具体的异常指标，并通俗解释其意义（如血糖高了需要注意）。
3. 建议复诊安排：建议带上体检报告，到门诊来找主治医生复查。
4. 日常临时叮嘱：在复查前，少吃甜食、油腻，保持睡眠。
5. 预约协助：询问是否需要帮其预约门诊时间。`
  }
];

export const DEFAULT_RESIDENTS: Resident[] = [
  {
    id: "r1",
    name: "张大寿",
    phone: "13912345678",
    gender: "male",
    age: 72,
    diseaseType: "原发性高血压",
    customNotes: "平时血压控制在 145/90 左右，有点健忘。喜欢和人聊天，喜欢中医养生，偶尔会漏服硝苯地平。"
  },
  {
    id: "r2",
    name: "李秀兰",
    phone: "15288889999",
    gender: "female",
    age: 65,
    diseaseType: "2型糖尿病",
    customNotes: "建档管理5年。每日按时打胰岛素，非常注重饮食，血糖控制较好。这次随访需要核对空腹血糖。"
  },
  {
    id: "r3",
    name: "王建国",
    phone: "13566667777",
    gender: "male",
    age: 48,
    diseaseType: "高血脂、疑似高血压",
    customNotes: "工作忙碌，经常熬夜加班，应酬多。觉得量血压麻烦，依从性一般。随访语气建议更加干练直接，打消其抗拒情绪。"
  },
  {
    id: "r4",
    name: "陈阿囡",
    phone: "13011112222",
    gender: "female",
    age: 81,
    diseaseType: "高血压、冠心病",
    customNotes: "耳朵有点重听（耳背），需要极大的音量和非常温和缓慢的语气（TTS调低速、高音量）。独居，平时由女儿照顾。"
  },
  {
    id: "r5",
    name: "林小宇（由妈妈接听）",
    phone: "18633334444",
    gender: "male",
    age: 3,
    diseaseType: "适龄儿童（计划免疫管理）",
    customNotes: "应接种流感疫苗及百白破加强针。妈妈工作细心，比较关心疫苗的副作用和国产进口区别。"
  }
];
