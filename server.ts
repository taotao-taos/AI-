/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import os from "os";
import { createHash } from "crypto";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const execFileAsync = promisify(execFile);
const TTS_CACHE = new Map<string, Buffer>();
const TTS_CACHE_MAX = 48;

function ttsCacheKey(text: string, role: string, engine: string) {
  return createHash("sha1").update(`${engine}|${role}|${text}`).digest("hex");
}

function rememberTts(key: string, buf: Buffer) {
  if (TTS_CACHE.size >= TTS_CACHE_MAX) {
    const first = TTS_CACHE.keys().next().value;
    if (first) TTS_CACHE.delete(first);
  }
  TTS_CACHE.set(key, buf);
}

async function synthesizeMacSay(text: string, role: "agent" | "resident"): Promise<Buffer | null> {
  if (process.platform !== "darwin") return null;
  const voice = role === "agent" ? "Tingting" : "Eddy";
  const rate = role === "agent" ? "168" : "178";
  const id = createHash("md5").update(`${voice}|${text}`).digest("hex").slice(0, 12);
  const aiff = path.join(os.tmpdir(), `aikxj-tts-${id}.aiff`);
  const wav = path.join(os.tmpdir(), `aikxj-tts-${id}.wav`);
  try {
    await execFileAsync("say", ["-v", voice, "-r", rate, "-o", aiff, text], { timeout: 20000 });
    await execFileAsync("afconvert", ["-f", "WAVE", "-d", "LEI16@24000", aiff, wav], {
      timeout: 15000,
    });
    const buf = await fs.readFile(wav);
    return buf.length > 64 ? buf : null;
  } catch (err) {
    console.warn("[tts] macOS say failed:", (err as Error).message);
    return null;
  } finally {
    await fs.unlink(aiff).catch(() => {});
    await fs.unlink(wav).catch(() => {});
  }
}

async function synthesizeEdge(text: string, role: "agent" | "resident"): Promise<Buffer | null> {
  try {
    const { Communicate } = await import("@travisvn/edge-tts");
    const voice = role === "agent" ? "zh-CN-XiaoxiaoNeural" : "zh-CN-YunxiNeural";
    const rate = role === "agent" ? "-8%" : "-2%";
    const communicate = new Communicate(text, { voice, rate, pitch: "+0Hz" });
    const chunks: Buffer[] = [];
    const started = Date.now();
    for await (const chunk of communicate.stream()) {
      if (Date.now() - started > 10000) break;
      if (chunk.type === "audio" && chunk.data) chunks.push(chunk.data);
    }
    if (!chunks.length) return null;
    return Buffer.concat(chunks);
  } catch (err) {
    console.warn("[tts] edge-tts unavailable:", (err as Error).message);
    return null;
  }
}

app.use(express.json());

// Initialize GoogleGenAI SDK server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper: Ensure API key is configured
function checkApiKey() {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
    console.warn("Warning: GEMINI_API_KEY is not set or using placeholder.");
  }
}
checkApiKey();

// API Route: Smart Dialogue generation for the AI Voice Call
app.post("/api/gemini/dialogue", async (req, res) => {
  try {
    const { template, resident, history, variables } = req.body;

    if (!resident || !template) {
      res.status(400).json({ error: "Missing required fields: resident or template" });
      return;
    }

    // Prepare variable strings
    const varStrings = Object.entries(variables || {})
      .map(([k, v]) => `- ${k}: ${v}`)
      .join("\n");

    const systemInstruction = `
你是一位来自【社区卫生服务中心】的智能公卫随访护士，正在给社区居民拨打随访电话。
你的性格：温和亲切、细心、耐心、具备专业医学关怀。
随访场景：${template.scene}
本次随访任务的核心信息：
${varStrings}

正在接听的居民背景：
- 姓名：${resident.name}
- 性别：${resident.gender === 'male' ? '男' : '女'}
- 年龄：${resident.age}岁
- 慢病分类/重点标签：${resident.diseaseType || '无'}
- 既往史/备注：${resident.customNotes || '无'}

国家卫健委规范及标准话术指引：
${template.standardScript}

【对话核心规则】：
1. 语言表达：用极为亲近、通俗易懂的中文进行电话交流。由于针对的是中老年群体，语速设定为【低速】。你的措辞应当口语化，不要用过于生硬的书面词汇。
2. 引导交互：不能一次性说完所有内容。每次回答控制在【80字以内】。一步一步引导居民，比如“先向居民问好，确认身份”、“核实身体状况（最近头晕吗/血压量了吗等）”、“告知近期社区的体检通知/接种服务/慢病用药提醒”、“听取反馈并表达关怀”。
3. 动态应答：支持居民自由提问（如“体检要不要空腹”、“疫苗有什么禁忌”、“可以开什么药”），你需要根据专业公卫常识温和、简洁地解答。
4. 结尾规范：提醒居民注意健康，并礼貌挂断。

根据目前的通话记录，给出你（AI随访员）的下一句中文外呼应答。
`;

    // Map frontend history format to contents for generateContent
    const formattedContents = history.map((msg: any) => {
      return {
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.text }]
      };
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const replyText = response.text || "喂，您好，听得清吗？";
    res.json({ text: replyText });
  } catch (error: any) {
    console.error("Dialogue error:", error);
    res.status(500).json({ error: error.message || "Failed to generate dialogue" });
  }
});

// API Route: AI Call Transcript Auto-Summarization (Auto Filing / 公卫台账生成)
app.post("/api/gemini/summarize", async (req, res) => {
  try {
    const { transcript, resident, scene } = req.body;

    if (!transcript || transcript.length === 0) {
      res.status(400).json({ error: "No transcript provided" });
      return;
    }

    const transcriptText = transcript
      .map((msg: any) => `${msg.role === 'assistant' ? 'AI护士' : '居民'}: ${msg.text}`)
      .join("\n");

    const prompt = `
请仔细阅读以下【社区公卫外呼随访通话记录】，将其结构化并提取居民的健康关键数据、随访结果及反馈。

居民背景信息：
- 姓名：${resident.name}
- 年龄：${resident.age}
- 慢病：${resident.diseaseType || '无'}

通话记录：
${transcriptText}

请按照以下JSON格式返回：
1. outcome: 呼叫结果，只能是以下之一: "ANSWERED"（有效随访）, "REJECTED"（居民拒接/中途挂断）, "NO_ANSWER"（无人接听）
2. systolicBP: 提取到的收缩压（高压，如130），若没有提到则留空
3. diastolicBP: 提取到的舒张压（低压，如80），若没有提到则留空
4. bloodGlucose: 提取到的血糖数值（mmol/L，如6.5），若没有提到则留空
5. medicationCompliance: 服药依从性，只能是以下之一: "规律"（按时服药）, "间断"（偶尔漏药/减少用药）, "不服药"（擅自停药）, "不适用"（无需服药）
6. symptoms: 居民反馈的异常症状数组（例如 ["头晕", "视物模糊"], 若无则为空数组）
7. lifestyleAdvice: 提取在对话中护士给予或居民同意的生活方式建议（如：少盐、多喝水、保持运动）
8. aiEvaluation: 综合随访评估小结。包含居民目前状态、主诉、配合度、随访结论（80字左右）
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            outcome: {
              type: Type.STRING,
              description: "随访结果分类: ANSWERED, REJECTED, NO_ANSWER"
            },
            systolicBP: {
              type: Type.INTEGER,
              description: "收缩压(mmHg)"
            },
            diastolicBP: {
              type: Type.INTEGER,
              description: "舒张压(mmHg)"
            },
            bloodGlucose: {
              type: Type.NUMBER,
              description: "血糖(mmol/L)"
            },
            medicationCompliance: {
              type: Type.STRING,
              description: "服药依从性: 规律, 间断, 不服药, 不适用"
            },
            symptoms: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "提取的不适症状列表"
            },
            lifestyleAdvice: {
              type: Type.STRING,
              description: "生活方式建议与指导要点"
            },
            aiEvaluation: {
              type: Type.STRING,
              description: "AI 综合随访随记小结"
            }
          },
          required: ["outcome", "medicationCompliance", "symptoms", "aiEvaluation"]
        },
        temperature: 0.2,
      },
    });

    const parsedResult = JSON.parse(response.text || "{}");
    res.json(parsedResult);
  } catch (error: any) {
    console.error("Summarize error:", error);
    res.status(500).json({ error: error.message || "Failed to generate health ledger summary" });
  }
});

// API Route: Auto Call Simulator (Gemini dialogues with itself to simulate a patient call in batch mode)
app.post("/api/gemini/simulate-auto-call", async (req, res) => {
  try {
    const { template, resident, variables } = req.body;

    if (!template || !resident) {
      res.status(400).json({ error: "Missing required parameters" });
      return;
    }

    const varStrings = Object.entries(variables || {})
      .map(([k, v]) => `- ${k}: ${v}`)
      .join("\n");

    const prompt = `
请模拟一次【社区卫生服务中心 AI 智能随访外呼】的完整电话对话过程。
你需要扮演两个角色进行动态交互：
1. 【AI护士】：来自社区卫生服务中心的随访机器人，温和专业，使用简短温和的语句引导。
2. 【居民】：一个符合背景的中老年人（名字叫${resident.name}，年龄${resident.age}岁，健康状况是${resident.diseaseType || '普通居民'}）。他/她可能会有些唠叨、偶尔有些疑问、健忘，或者非常配合。

本次通话的核心背景：
${varStrings}
国家公卫标准话术指引：
${template.standardScript}

请模拟一个真实、生动且完整的电话对话（大约5到8个回合），必须包含：
- 开始：AI护士问候并核实身份，居民应答
- 过程：AI护士询问健康细节（血压/血糖/用药/最近身体感觉如何），居民具体反馈（给出具体数值，如血压138/85，偶尔漏服药，或者按时服药等）
- 回答疑问：居民向护士询问一些公卫相关问题（例如：体检空腹、疫苗接种等），AI护士给予亲切解答
- 结束：AI护士告知随访完毕，宣教叮嘱并礼貌挂断。

请输出一个JSON数组，格式如下：
[
  { "role": "assistant", "text": "话术内容" },
  { "role": "user", "text": "居民回答内容" },
  ...
]
请确保只返回纯JSON数组，不用任何Markdown代码块包裹。
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              role: {
                type: Type.STRING,
                description: "角色：'assistant'（AI护士）或 'user'（居民）"
              },
              text: {
                type: Type.STRING,
                description: "对话的台词内容"
              }
            },
            required: ["role", "text"]
          }
        },
        temperature: 0.8,
      },
    });

    const parsedDialogue = JSON.parse(response.text || "[]");
    res.json({ dialogue: parsedDialogue });
  } catch (error: any) {
    console.error("Auto-simulate error:", error);
    res.status(500).json({ error: error.message || "Failed to auto-simulate dialogue" });
  }
});

/**
 * 本地神经 TTS（无需第三方 API Key）
 * - macOS：系统 `say`（婷婷等）→ 听感最接近真人，完全本机
 * - 其他环境：尝试 Edge 免费神经声线；失败由浏览器 Web Speech 兜底
 */
app.post("/api/tts", async (req, res) => {
  try {
    const text = String(req.body?.text ?? "")
      .replace(/[「」""]/g, "")
      .trim()
      .slice(0, 280);
    const role = req.body?.role === "resident" ? "resident" : "agent";
    if (!text) {
      res.status(400).json({ error: "text required" });
      return;
    }

    const macKey = ttsCacheKey(text, role, "mac-say");
    const edgeKey = ttsCacheKey(text, role, "edge");
    const cached = TTS_CACHE.get(macKey) ?? TTS_CACHE.get(edgeKey);
    if (cached) {
      const isWav = cached.length > 12 && cached.toString("ascii", 0, 4) === "RIFF";
      res.setHeader("Content-Type", isWav ? "audio/wav" : "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-TTS-Engine", "cache");
      res.send(cached);
      return;
    }

    const mac = await synthesizeMacSay(text, role);
    if (mac) {
      rememberTts(macKey, mac);
      res.setHeader("Content-Type", "audio/wav");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-TTS-Engine", "macos-say");
      res.send(mac);
      return;
    }

    const edge = await synthesizeEdge(text, role);
    if (edge) {
      rememberTts(edgeKey, edge);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-TTS-Engine", "edge-neural");
      res.send(edge);
      return;
    }

    res.status(503).json({ error: "no_local_tts", fallback: "webspeech" });
  } catch (error: any) {
    console.error("TTS error:", error);
    res.status(500).json({ error: error.message || "tts failed" });
  }
});

// Configure Vite or Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Support SPA router fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] AI康享家 running on port ${PORT}`);
  });
}

startServer();
