export const DASHBOARD_SUMMARY = {
  totalService: { value: 12205608, todayDelta: 10308 },
  phoneCalls: { value: 5299115, todayDelta: 4720 },
  smsCount: { value: 6906493, todayDelta: 5588 },
};

export const COMMUNITY_RANKING = [
  { name: "向阳社区卫生服务中心", phone: 82111, sms: 65200, total: 147311 },
  { name: "同和社区卫生服务中心", phone: 80798, sms: 62100, total: 142898 },
  { name: "京溪社区卫生服务中心", phone: 79654, sms: 59800, total: 139454 },
  { name: "永平社区卫生服务中心", phone: 78543, sms: 57200, total: 135743 },
  { name: "嘉禾社区卫生服务中心", phone: 77432, sms: 55100, total: 132532 },
  { name: "新市社区卫生服务中心", phone: 76321, sms: 53400, total: 129721 },
  { name: "黄石社区卫生服务中心", phone: 75210, sms: 51800, total: 127010 },
  { name: "棠景社区卫生服务中心", phone: 74109, sms: 50200, total: 124309 },
  { name: "景泰社区卫生服务中心", phone: 73008, sms: 48600, total: 121608 },
  { name: "云城社区卫生服务中心", phone: 71907, sms: 47100, total: 119007 },
];

export const TREND_7_DAYS = [
  { date: "05.06", phone: 7200, sms: 8100 },
  { date: "05.07", phone: 6800, sms: 7500 },
  { date: "05.08", phone: 7500, sms: 8200 },
  { date: "05.09", phone: 8200, sms: 8800 },
  { date: "05.10", phone: 7800, sms: 8500 },
  { date: "05.11", phone: 8500, sms: 9200 },
  { date: "05.12", phone: 9000, sms: 9500 },
];

export const SCENE_DISTRIBUTION = [
  { label: "通知宣教类", percent: 69.8, color: "#1890ff" },
  { label: "体检预约类", percent: 16.5, color: "#36cfc9" },
  { label: "计免科随访", percent: 7.2, color: "#597ef7" },
  { label: "慢病随访", percent: 3.2, color: "#73d13d" },
  { label: "基层筛查", percent: 2.2, color: "#ffc53d" },
  { label: "疫情防控", percent: 1.2, color: "#ff7a45" },
];

export const EPIDEMIC_STATS = [
  { label: "重点人群电话随访人次", value: 128560 },
  { label: "短信通知人次", value: 256320 },
  { label: "疫苗接种提醒人次", value: 89450 },
];

export const CHRONIC_BP_STATS = [
  { label: "服务总人次", value: 122 },
  { label: "现服务人数", value: 94 },
  { label: "采集次数", value: 52618 },
  { label: "预警次数", value: 259 },
  { label: "AI干预", value: 46740 },
  { label: "医生干预", value: 111 },
];

export const BP_CONTROL_TREND = [52, 58, 55, 62, 68, 72, 78, 82, 88, 92, 90, 95];
export const BP_ACTIVITY_TREND = [55, 52, 58, 60, 65, 62, 68, 72, 75, 78, 80, 82];

export const CHRONIC_OUTBOUND = {
  hypertension: {
    label: "高血压",
    outbound: 10836,
    connected: 2271,
    abnormal: 9883,
    rate: 20.96,
  },
  diabetes: {
    label: "糖尿病",
    outbound: 8520,
    connected: 1896,
    abnormal: 7624,
    rate: 22.25,
  },
};

export function formatNumber(n: number): string {
  return n.toLocaleString("zh-CN");
}
