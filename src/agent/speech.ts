/** 浏览器语音合成：优先本机神经声线，失败再回退系统 TTS */

export type SpeakRole = "agent" | "resident";

type SpeakHandle = { kind: "audio" | "utterance" };

let preferredZh: SpeechSynthesisVoice[] | null = null;
let currentAudio: HTMLAudioElement | null = null;
let speakGen = 0;
/** 手机通话全屏占用扬声器时，抑制其他组件播报 */
let speechSuspended = false;
const suspendListeners = new Set<() => void>();

export function setSpeechSuspended(suspended: boolean) {
  speechSuspended = suspended;
  if (suspended) stopSpeaking();
  suspendListeners.forEach((fn) => fn());
}

export function isSpeechSuspended() {
  return speechSuspended;
}

export function onSpeechSuspendChange(fn: () => void) {
  suspendListeners.add(fn);
  return () => {
    suspendListeners.delete(fn);
  };
}

function loadVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  const voices = window.speechSynthesis.getVoices();
  preferredZh = voices.filter(
    (v) => v.lang.startsWith("zh") || /chinese|中文|普通话|國語|国语/i.test(`${v.lang} ${v.name}`)
  );
  return voices;
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => loadVoices();
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && ("speechSynthesis" in window || typeof Audio !== "undefined");
}

export function stopSpeaking() {
  speakGen += 1;
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  if (currentAudio) {
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    if (currentAudio.src.startsWith("blob:")) URL.revokeObjectURL(currentAudio.src);
    currentAudio = null;
  }
}

function scoreVoice(v: SpeechSynthesisVoice, role: SpeakRole): number {
  const n = `${v.name} ${v.lang}`.toLowerCase();
  let s = 0;
  if (v.lang.toLowerCase().startsWith("zh-cn") || v.lang === "zh_CN") s += 40;
  else if (v.lang.toLowerCase().startsWith("zh")) s += 25;

  // 优先系统神经 / 增强声线（听感更接近真人）
  if (/premium|enhanced|neural|自然|增强|优质/.test(n)) s += 50;
  if (/tingting|婷婷|xiaoxiao|晓晓|xiaoyi|晓伊|huihui|慧慧|meijia|美佳|shelley|sandy|flo/.test(n)) {
    s += role === "agent" ? 35 : 10;
  }
  if (/eddy|rocko|reed|yunxi|yunjian|yunyang|男/.test(n)) {
    s += role === "resident" ? 30 : -5;
  }
  if (/google/.test(n)) s += 18; // 在线时较自然
  if (/female|女/.test(n)) s += role === "agent" ? 8 : 2;
  if (/male|男/.test(n)) s += role === "resident" ? 8 : 0;
  if (v.localService) s += 6;
  if (/compact|compact/.test(n)) s -= 20;
  return s;
}

function pickVoice(role: SpeakRole): SpeechSynthesisVoice | null {
  const voices = preferredZh?.length
    ? preferredZh
    : loadVoices().filter((v) => v.lang.startsWith("zh") || /chinese/i.test(v.name));
  if (!voices.length) return null;
  return [...voices].sort((a, b) => scoreVoice(b, role) - scoreVoice(a, role))[0] ?? null;
}

async function speakViaServer(
  text: string,
  role: SpeakRole,
  gen: number,
  opts?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): Promise<boolean> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, role }),
    });
    if (!res.ok) return false;
    if (gen !== speakGen) return true;

    const blob = await res.blob();
    if (!blob.size || gen !== speakGen) return true;

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    audio.onplay = () => {
      if (gen === speakGen) opts?.onStart?.();
    };
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      URL.revokeObjectURL(url);
      if (gen === speakGen) opts?.onEnd?.();
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      URL.revokeObjectURL(url);
      if (gen === speakGen) opts?.onError?.();
    };
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

function speakViaWebSpeech(
  text: string,
  role: SpeakRole,
  opts?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): SpeechSynthesisUtterance | null {
  if (!window.speechSynthesis) {
    opts?.onError?.();
    return null;
  }

  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(role);
  if (voice) u.voice = voice;
  u.lang = voice?.lang?.startsWith("zh") ? voice.lang : "zh-CN";
  // 小康稍慢、偏亲切；居民略低沉、略快，区分双方
  u.rate = role === "agent" ? 0.92 : 0.98;
  u.pitch = role === "agent" ? 1.05 : 0.9;
  u.volume = 1;
  u.onstart = () => opts?.onStart?.();
  u.onend = () => opts?.onEnd?.();
  u.onerror = () => opts?.onError?.();

  window.speechSynthesis.resume();
  window.speechSynthesis.speak(u);
  return u;
}

/**
 * 朗读一句外呼话术。
 * 优先走本地服务端神经 TTS（macOS say / 可用时的 Edge），否则回退浏览器系统声线。
 */
export function speakLine(
  text: string,
  role: SpeakRole,
  opts?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): SpeakHandle | null {
  if (!canSpeak()) {
    opts?.onError?.();
    return null;
  }

  stopSpeaking();
  const gen = speakGen;
  const clean = text.replace(/[「」""]/g, "").trim();
  if (!clean) {
    opts?.onEnd?.();
    return null;
  }

  void (async () => {
    const ok = await speakViaServer(clean, role, gen, opts);
    if (gen !== speakGen) return;
    if (ok) return;
    speakViaWebSpeech(clean, role, opts);
  })();

  return { kind: "audio" };
}

/** 按字数估算口播时长（静音或合成前占位） */
export function estimateSpeechMs(text: string): number {
  const n = text.replace(/\s/g, "").length;
  return Math.min(9000, Math.max(2200, n * 210));
}
