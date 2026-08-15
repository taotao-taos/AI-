/**
 * 万相图生视频（DashScope，国内可通）→ public/avatars/xiaokang-work-loop.mp4
 *
 * 需要：export DASHSCOPE_API_KEY=sk-...
 * 用法：node scripts/generate-work-loop-dashscope.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const apiKey = process.env.DASHSCOPE_API_KEY;
if (!apiKey) {
  console.error("Missing DASHSCOPE_API_KEY");
  process.exit(1);
}

const sourceImage = path.join(root, "public/avatars/xiaokang-call-live.jpg");
const outMp4 = path.join(root, "public/avatars/xiaokang-work-loop.mp4");

const prompt = [
  "保持与参考图同一人物外貌、发型、服装与构图。",
  "社区公卫坐席数字人小康正在工作：轻微点头、自然眨眼、微幅肩部晃动，",
  "偶尔看向屏幕、手部有轻微分拨耳机/键盘的动作。",
  "近景半身循环短片，镜头固定，光线稳定，表情专注温和，无切镜、无变脸、无字幕。",
].join("");

const imgB64 = fs.readFileSync(sourceImage).toString("base64");
const imgUrl = `data:image/jpeg;base64,${imgB64}`;

const MODELS = ["wan2.2-i2v-flash", "wanx2.1-i2v-turbo", "wan2.6-i2v", "wan2.5-i2v-preview"];

async function createTask(model) {
  const body = {
    model,
    input: {
      prompt,
      img_url: imgUrl,
    },
    parameters: {
      resolution: "720P",
      duration: 5,
      prompt_extend: false,
    },
  };

  const res = await fetch(
    "https://dashscope.aliyuncs.com/api/v1/services/aigc/video-generation/video-synthesis",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-DashScope-Async": "enable",
      },
      body: JSON.stringify(body),
    }
  );
  const json = await res.json();
  if (!res.ok || json.code) {
    throw new Error(json.message || json.code || `HTTP ${res.status}`);
  }
  const taskId = json.output?.task_id;
  if (!taskId) throw new Error(`No task_id: ${JSON.stringify(json)}`);
  return taskId;
}

async function pollTask(taskId) {
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const res = await fetch(
      `https://dashscope.aliyuncs.com/api/v1/tasks/${taskId}`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );
    const json = await res.json();
    const status = json.output?.task_status;
    console.log(`  poll #${i + 1} status=${status}`);
    if (status === "SUCCEEDED") {
      const url =
        json.output?.video_url ||
        json.output?.results?.[0]?.url ||
        json.output?.render_urls?.[0];
      if (!url) throw new Error(`Succeeded but no url: ${JSON.stringify(json)}`);
      return url;
    }
    if (status === "FAILED" || status === "CANCELED") {
      throw new Error(json.output?.message || json.message || status);
    }
  }
  throw new Error("Timeout waiting for video");
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

async function main() {
  let lastErr;
  for (const model of MODELS) {
    try {
      console.log(`\n→ ${model}`);
      const taskId = await createTask(model);
      console.log(`  task=${taskId}`);
      const url = await pollTask(taskId);
      await download(url, outMp4);
      const kb = (fs.statSync(outMp4).size / 1024).toFixed(1);
      console.log(`✓ ${outMp4} (${kb} KB)`);
      return;
    } catch (err) {
      lastErr = err;
      console.error(`✗ ${model}:`, err?.message || err);
    }
  }
  throw lastErr;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
