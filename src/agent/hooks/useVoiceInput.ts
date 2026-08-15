import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceStatus = "idle" | "listening" | "processing" | "error";

export interface VoiceCaptureResult {
  text: string;
  isDemo: boolean;
}

export interface UseVoiceInputOptions {
  /** 仅在手动暂停/停止时提交听写结果，不在停顿自动提交 */
  manualStopOnly?: boolean;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string; confidence: number };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike> & { length: number };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type StopOptions = { submit?: boolean };

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function errorLabel(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "麦克风权限被拒绝，请在浏览器地址栏允许后重试";
    case "no-speech":
      return "没有听清，请靠近麦克风再说一次";
    case "audio-capture":
      return "找不到麦克风，请检查设备连接";
    case "network":
      return "语音识别需要网络，请检查网络后重试";
    case "aborted":
      return "";
    default:
      return "识别失败，请重试或改用文字输入";
  }
}

/**
 * 浏览器语音听写（Chrome / Edge Web Speech API）。
 * manualStopOnly：连续听写，点「暂停聆听」时把累计文字一次性提交。
 */
export function useVoiceInput(
  onCapture: (result: VoiceCaptureResult) => void,
  options: UseVoiceInputOptions = {}
) {
  const { manualStopOnly = true } = options;

  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [supported, setSupported] = useState(false);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [interimText, setInterimText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionActive = useRef(false);
  const intentionalStop = useRef(false);
  const captured = useRef(false);
  const finalBuffer = useRef("");
  const liveTextRef = useRef("");
  const onCaptureRef = useRef(onCapture);
  const manualStopOnlyRef = useRef(manualStopOnly);
  const restartTimer = useRef<number | null>(null);
  onCaptureRef.current = onCapture;
  manualStopOnlyRef.current = manualStopOnly;

  useEffect(() => {
    setSupported(!!getSpeechRecognitionCtor());
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimer.current != null) {
      window.clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
  }, []);

  const requestMic = useCallback(async () => {
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setMicGranted(true);
        return true;
      }
      setMicGranted(true);
      return true;
    } catch {
      setMicGranted(false);
      setErrorMessage("麦克风权限被拒绝，请在浏览器地址栏允许后重试");
      return false;
    }
  }, []);

  const detachRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (!rec) return;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.onstart = null;
    } catch {
      /* ignore */
    }
  }, []);

  const cleanupRecognition = useCallback(() => {
    clearRestartTimer();
    const rec = recognitionRef.current;
    detachRecognition();
    if (!rec) return;
    try {
      rec.abort();
    } catch {
      /* ignore */
    }
  }, [clearRestartTimer, detachRecognition]);

  const emitCapture = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed || captured.current) return false;
    captured.current = true;
    sessionActive.current = false;
    setStatus("processing");
    setInterimText("");
    finalBuffer.current = "";
    liveTextRef.current = "";
    onCaptureRef.current({ text: trimmed, isDemo: false });
    setStatus("idle");
    return true;
  }, []);

  const currentTranscript = useCallback(() => {
    return (liveTextRef.current || finalBuffer.current).trim();
  }, []);

  const bindRecognition = useCallback(
    (rec: SpeechRecognitionLike) => {
      rec.lang = "zh-CN";
      rec.continuous = manualStopOnlyRef.current;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        if (sessionActive.current) setStatus("listening");
      };

      rec.onresult = (ev) => {
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const result = ev.results[i];
          const piece = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalBuffer.current += piece;
          } else {
            interim += piece;
          }
        }
        const live = `${finalBuffer.current}${interim}`.trim();
        liveTextRef.current = live;
        setInterimText(live);

        if (!manualStopOnlyRef.current && finalBuffer.current.trim() && !interim) {
          intentionalStop.current = true;
          sessionActive.current = false;
          detachRecognition();
          try {
            rec.stop();
          } catch {
            emitCapture(finalBuffer.current);
          }
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === "aborted" || intentionalStop.current) return;
        // 连续听写时 no-speech 不打断会话，稍后自动续听
        if (manualStopOnlyRef.current && sessionActive.current && ev.error === "no-speech") {
          return;
        }
        const msg = errorLabel(ev.error);
        if (msg) setErrorMessage(msg);
        sessionActive.current = false;
        setStatus("error");
        recognitionRef.current = null;
        setInterimText("");
        finalBuffer.current = "";
        liveTextRef.current = "";
        window.setTimeout(() => setStatus("idle"), 1800);
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (intentionalStop.current) {
          // 暂停时已在 stopListening 同步提交；此处兜底
          if (!captured.current && sessionActive.current === false) {
            const text = currentTranscript();
            if (text) emitCapture(text);
            else setStatus("idle");
          }
          return;
        }

        // 浏览器静音自动断开：保留已听写文字，自动续听
        if (manualStopOnlyRef.current && sessionActive.current && !captured.current) {
          clearRestartTimer();
          restartTimer.current = window.setTimeout(() => {
            restartTimer.current = null;
            if (!sessionActive.current || captured.current || intentionalStop.current) return;
            const SR = getSpeechRecognitionCtor();
            if (!SR) return;
            try {
              const next = new SR();
              recognitionRef.current = next;
              bindRecognition(next);
              next.start();
              setStatus("listening");
            } catch {
              /* 忽略瞬时启动失败，等待下次 */
            }
          }, 180);
          return;
        }

        setStatus((s) => (s === "listening" ? "idle" : s));
      };
    },
    [clearRestartTimer, currentTranscript, detachRecognition, emitCapture]
  );

  const stopListening = useCallback(
    (stopOptions?: StopOptions) => {
      clearRestartTimer();
      intentionalStop.current = true;
      sessionActive.current = false;
      const shouldSubmit = stopOptions?.submit !== false;

      // 点「暂停聆听」时立刻用当前累计文字提交，避免等 onend 时缓冲已被清掉
      if (shouldSubmit) {
        const text = currentTranscript();
        if (text) emitCapture(text);
        else {
          captured.current = true;
          setInterimText("");
          setStatus("idle");
        }
      } else {
        captured.current = true;
        setInterimText("");
        finalBuffer.current = "";
        liveTextRef.current = "";
        setStatus("idle");
      }

      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.stop();
        } catch {
          cleanupRecognition();
        }
      }
    },
    [clearRestartTimer, cleanupRecognition, currentTranscript, emitCapture]
  );

  const startListening = useCallback(async () => {
    clearRestartTimer();
    setErrorMessage(null);

    // 若已在听，视为切换关闭（不提交）
    if (recognitionRef.current || sessionActive.current) {
      intentionalStop.current = true;
      sessionActive.current = false;
      captured.current = true;
      cleanupRecognition();
      setInterimText("");
      finalBuffer.current = "";
      liveTextRef.current = "";
      setStatus("idle");
      return;
    }

    setInterimText("");
    finalBuffer.current = "";
    liveTextRef.current = "";
    captured.current = false;
    intentionalStop.current = false;

    const ok = await requestMic();
    if (!ok) {
      setStatus("error");
      return;
    }

    const SR = getSpeechRecognitionCtor();
    if (!SR) {
      setSupported(false);
      setErrorMessage("当前浏览器不支持语音识别，请用 Chrome / Edge，或改用文字输入");
      setStatus("error");
      return;
    }

    sessionActive.current = true;
    const rec = new SR();
    recognitionRef.current = rec;
    bindRecognition(rec);

    try {
      setStatus("listening");
      rec.start();
    } catch {
      sessionActive.current = false;
      setErrorMessage("无法启动语音识别，请刷新页面后重试");
      setStatus("error");
      recognitionRef.current = null;
      window.setTimeout(() => setStatus("idle"), 1800);
    }
  }, [bindRecognition, cleanupRecognition, clearRestartTimer, requestMic]);

  useEffect(() => () => cleanupRecognition(), [cleanupRecognition]);

  return {
    status,
    supported,
    micGranted,
    interimText,
    errorMessage,
    startListening,
    stopListening,
    requestMic,
  };
}
