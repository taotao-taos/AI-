# AI康享家 · 社区公卫 AI 外呼云平台

面向社区卫生服务中心的 **随访数字员工工作台**：护士用自然语言交代任务，数字员工「小康」负责筛人、拟方案、外呼、记结果；护士保留确认权，并对异常与预约做最终处置。

> 一通电话连万家，AI 随访护健康。

---

## 别人拿到这份代码后怎么跑

### 环境要求

- **Node.js** 18+（建议 20 LTS）
- macOS / Windows / Linux 均可

### 三步启动

```bash
# 1. 解压后进入项目目录
cd 社区公卫-ai-外呼云平台

# 2. 安装依赖
npm install

# 3. 启动（默认 http://localhost:3000）
npm run dev
```

浏览器打开：**http://localhost:3000**

### （可选）配置 Gemini API

演示数据下界面可完整浏览；若要用到服务端大模型能力，复制环境变量并填入密钥：

```bash
cp .env.example .env.local
# 编辑 .env.local，将 GEMINI_API_KEY 换成你的密钥
```

没有 API Key 时应用仍可启动，部分 AI 调用会提示未配置。

### 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发模式（Express + Vite） |
| `npm run build` | 生产构建 |
| `npm start` | 运行构建产物 |
| `npm run lint` | TypeScript 检查 |

---

## 产品结构（给接手的人）

| Tab | 作用 |
|-----|------|
| **工作台** | 顶栏搜场景 → 左侧小康对话 → 右侧工作现场（流水线 / 动态 / 待办 / 任务） |
| **技能库** | 医疗随访技能加载与浏览 |
| **任务结果** | 跟进 / 预约 / 完成结果处置 |
| **居民画像** | 区域名单 + 体征读数 / 采集覆盖 / 一句话摘要 |
| **数据看板** | 随访数据总览 |

核心入口：`src/main.tsx` → `src/AgentApp.tsx`

---

## 技术栈

- React 19 + TypeScript + Vite
- Tailwind CSS 4 + shadcn/ui
- Express（`server.ts`）
- Lucide Icons · Motion

---

## 分享包说明

请把 **不含** `node_modules`、`dist`、`.env.local` 的源码包发给对方。  
对方只需 `npm install` + `npm run dev` 即可得到当前应用。

若希望用 AI **从零生成** 同类应用，请一并附上仓库内的 [`RECREATE.md`](./RECREATE.md)。
