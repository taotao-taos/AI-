/**
 * 用 Gemini Veo 图生视频：小康坐席工作循环短片 → public/avatars/xiaokang-work-loop.mp4
 *
 * Usage: node --env-file=.env.local scripts/generate-work-loop.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Missing GEMINI_API_KEY");
  process.exit(1);
}

const sourceImage = path.join(root, "public/avatars/xiaokang-call-live.jpg");
const outMp4 = path.join(root, "public/avatars/xiaokang-work-loop.mp4");

const MODELS = [
  "veo-2.0-generate-001",
  "veo-3.0-generate-001",
  "veo-3.1-generate-preview",
  "veo-3.0-generate-preview",
];

const prompt = [
  "Image-to-video animation of this exact young East Asian woman digital health agent.",
  "Keep her face, hairstyle, clothing, and identity identical to the reference image.",
  "She is working at a community health call center desk: subtle natural micro-motions only —",
  "gentle head nods, soft blinks, slight torso sway, occasional glance at a screen,",
  "soft hand/arm movement as if handling a headset or keyboard.",
  "Professional warm lighting, medium close-up portrait framing matching the photo,",
  "seamless loopable clip, calm and focused working atmosphere, no camera cut, no zoom,",
  "no text, no logo morph, no extra people.",
].join(" ");

const negativePrompt =
  "identity change, face morph, different person, warping, flicker, camera zoom, pan, cut, text, watermark, cartoon";

const ai = new GoogleGenAI({ apiKey });
const imageBytes = fs.readFileSync(sourceImage).toString("base64");

async function downloadVideo(video, dest) {
  if (video?.videoBytes) {
    fs.writeFileSync(dest, Buffer.from(video.videoBytes, "base64"));
    return;
  }
  if (video?.uri) {
    try {
      await ai.files.download({ file: video, downloadPath: dest });
      return;
    } catch (err) {
      console.warn("files.download failed, trying URI fetch:", err?.message || err);
      const url = video.uri.includes("key=")
        ? video.uri
        : `${video.uri}${video.uri.includes("?") ? "&" : "?"}key=${apiKey}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${video.uri}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      return;
    }
  }
  throw new Error("No video bytes or uri in response");
}

async function generateWithModel(model) {
  console.log(`\n→ Starting I2V with ${model}…`);
  let operation = await ai.models.generateVideos({
    model,
    prompt,
    image: {
      imageBytes,
      mimeType: "image/jpeg",
    },
    config: {
      numberOfVideos: 1,
      aspectRatio: "9:16",
      durationSeconds: 8,
      personGeneration: "allow_adult",
      negativePrompt,
    },
  });

  let polls = 0;
  while (!operation.done) {
    polls += 1;
    console.log(`  polling… #${polls} (done=${operation.done})`);
    await new Promise((r) => setTimeout(r, 10000));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  if (operation.error) {
    throw new Error(JSON.stringify(operation.error));
  }

  const filtered = operation.response?.raiMediaFilteredReasons;
  if (filtered?.length) {
    console.warn("RAI filtered:", filtered);
  }

  const video = operation.response?.generatedVideos?.[0]?.video;
  if (!video) {
    throw new Error(
      `No video returned. raiFilteredCount=${operation.response?.raiMediaFilteredCount}`
    );
  }

  await downloadVideo(video, outMp4);
  const stat = fs.statSync(outMp4);
  console.log(`✓ Wrote ${outMp4} (${(stat.size / 1024).toFixed(1)} KB) via ${model}`);
  return model;
}

async function main() {
  let lastErr;
  for (const model of MODELS) {
    try {
      await generateWithModel(model);
      return;
    } catch (err) {
      lastErr = err;
      console.error(`✗ ${model} failed:`, err?.message || err);
    }
  }
  console.error("All models failed.");
  throw lastErr;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
