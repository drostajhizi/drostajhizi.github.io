import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  HelpCircle,
  Loader2,
  Mic,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { printStudioVideoHandout, type StudioSlide, type StudioVideoLesson } from '../utils/studioPrint';

interface StudioVideoPlayerProps {
  lesson: StudioVideoLesson;
  isAr: boolean;
  defaultVoice?: StudioVoiceId;
  onVideoRendered?: (blobUrl: string, fileName: string) => void;
}

export type StudioVoiceId = 'Charon' | 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr';

export const VOICE_OPTIONS: Array<{ id: StudioVoiceId; labelAr: string; labelEn: string }> = [
  { id: 'Charon', labelAr: 'صوت وثائقي هادئ (Charon)', labelEn: 'Calm Documentary (Charon)' },
  { id: 'Kore', labelAr: 'صوت واضح ودافئ (Kore)', labelEn: 'Warm Clear (Kore)' },
  { id: 'Puck', labelAr: 'صوت حيوي ومشجع (Puck)', labelEn: 'Energetic Tutor (Puck)' },
  { id: 'Fenrir', labelAr: 'صوت عميق ورصين (Fenrir)', labelEn: 'Deep Authoritative (Fenrir)' },
  { id: 'Zephyr', labelAr: 'صوت ناعم ومتزن (Zephyr)', labelEn: 'Smooth Balanced (Zephyr)' },
];

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;
const SAFE_WAV_DATA_URL_RE = /^data:audio\/wav;base64,[A-Za-z0-9+/=]+$/;

const SLIDE_THEME: Record<
  string,
  { bg: string; badge: string; bar: string; hex: string; hexLight: string }
> = {
  sky: {
    bg: 'from-slate-950 via-sky-950 to-slate-900',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    bar: 'bg-sky-400',
    hex: '#0284c7',
    hexLight: '#38bdf8',
  },
  emerald: {
    bg: 'from-slate-950 via-emerald-950 to-slate-900',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    bar: 'bg-emerald-400',
    hex: '#059669',
    hexLight: '#34d399',
  },
  indigo: {
    bg: 'from-slate-950 via-indigo-950 to-slate-900',
    badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    bar: 'bg-indigo-400',
    hex: '#4f46e5',
    hexLight: '#818cf8',
  },
  amber: {
    bg: 'from-slate-950 via-amber-950 to-slate-900',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    bar: 'bg-amber-400',
    hex: '#d97706',
    hexLight: '#fbbf24',
  },
  rose: {
    bg: 'from-slate-950 via-rose-950 to-slate-900',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    bar: 'bg-rose-400',
    hex: '#e11d48',
    hexLight: '#fb7185',
  },
  violet: {
    bg: 'from-slate-950 via-violet-950 to-slate-900',
    badge: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    bar: 'bg-violet-400',
    hex: '#7c3aed',
    hexLight: '#a78bfa',
  },
  teal: {
    bg: 'from-slate-950 via-teal-950 to-slate-900',
    badge: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    bar: 'bg-teal-400',
    hex: '#0d9488',
    hexLight: '#2dd4bf',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawSlideOnCanvas(
  ctx: CanvasRenderingContext2D,
  slide: StudioSlide,
  lessonTitle: string,
  totalSlides: number,
  isAr: boolean,
  progress: number
) {
  const W = 1280;
  const H = 720;
  const theme = SLIDE_THEME[slide.accent] || SLIDE_THEME.sky;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#020617');
  grad.addColorStop(0.55, '#0f172a');
  grad.addColorStop(1, '#0c1a2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Dynamic ambient light drift for natural motion feel
  const drift = Math.sin(progress * Math.PI) * 60;
  const glow = ctx.createRadialGradient(
    (isAr ? 220 : W - 220) + drift,
    160 + drift * 0.4,
    20,
    (isAr ? 220 : W - 220) + drift,
    160 + drift * 0.4,
    460
  );
  glow.addColorStop(0, `${theme.hex}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Top progress track
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, W, 8);
  ctx.fillStyle = theme.hexLight;
  const overall = (slide.slideNumber - 1 + progress) / Math.max(1, totalSlides);
  ctx.fillRect(isAr ? W * (1 - overall) : 0, 0, W * overall, 8);

  // Subtle fade-in slide motion
  const alpha = Math.min(1, progress * 6 + 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;

  const padX = 88;
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textAlign = isAr ? 'right' : 'left';
  const anchorX = isAr ? W - padX : padX;

  ctx.font = 'bold 24px Cairo, Segoe UI, Arial, sans-serif';
  ctx.fillStyle = theme.hexLight;
  ctx.fillText(
    `${slide.tag}   •   ${isAr ? `شريحة ${slide.slideNumber} من ${totalSlides}` : `Slide ${slide.slideNumber} / ${totalSlides}`}`,
    anchorX,
    82
  );

  ctx.font = 'bold 46px Cairo, Segoe UI, Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  const hLines = wrapCanvasText(ctx, slide.heading, W - padX * 2).slice(0, 2);
  let y = 152;
  for (const hl of hLines) {
    ctx.fillText(hl, anchorX, y);
    y += 60;
  }

  ctx.fillStyle = theme.hexLight;
  ctx.fillRect(isAr ? W - padX - 120 : padX, y - 22, 120, 5);
  y += 28;

  ctx.font = '500 30px Cairo, Segoe UI, Arial, sans-serif';
  const bulletsToShow = slide.bullets.slice(0, 4);
  bulletsToShow.forEach((b, bIdx) => {
    const bulletReveal = Math.max(0, Math.min(1, (progress * 1.6) - bIdx * 0.14));
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, bulletReveal);
    const wrapped = wrapCanvasText(ctx, b, W - padX * 2 - 44).slice(0, 2);
    ctx.fillStyle = theme.hexLight;
    ctx.beginPath();
    ctx.arc(isAr ? anchorX - 10 : anchorX + 10, y - 10, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    for (const wl of wrapped) {
      ctx.fillText(wl, isAr ? anchorX - 32 : anchorX + 32, y);
      y += 44;
    }
    ctx.restore();
    y += 14;
  });

  if (slide.highlight && y < H - 155) {
    ctx.fillStyle = `${theme.hex}33`;
    ctx.strokeStyle = theme.hexLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, H - 165, W - padX * 2, 74, 16);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 26px Cairo, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.fillText(slide.highlight.slice(0, 88), W / 2, H - 120);
  }

  ctx.restore();

  // Subtitle caption strip
  if (slide.narration) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(0, H - 78, W, 78);
    ctx.textAlign = 'center';
    ctx.font = '500 20px Cairo, Segoe UI, Arial, sans-serif';
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(slide.narration.slice(0, 125), W / 2, H - 36);
  }

  ctx.textAlign = isAr ? 'left' : 'right';
  ctx.font = '600 18px Cairo, Segoe UI, Arial, sans-serif';
  ctx.fillStyle = 'rgba(203,213,225,0.6)';
  ctx.fillText(`دروس-تجهزي • ${lessonTitle.slice(0, 42)}`, isAr ? padX : W - padX, H - 96);
}

async function fetchNaturalTtsWav(
  text: string,
  isAr: boolean,
  voice: StudioVoiceId
): Promise<string | null> {
  try {
    const res = await fetch(apiUrl('/api/ai/study-studio/tts'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text.slice(0, 1200),
        lang: isAr ? 'ar' : 'en',
        voice,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; audioDataUrl?: string };
    if (data.ok && data.audioDataUrl && SAFE_WAV_DATA_URL_RE.test(data.audioDataUrl)) {
      return data.audioDataUrl;
    }
    return null;
  } catch {
    return null;
  }
}

export async function renderNarratedLessonVideo(params: {
  lesson: StudioVideoLesson;
  isAr: boolean;
  voice: StudioVoiceId;
  cache?: Map<string, string>;
  onProgress?: (msg: string, pct: number) => void;
}): Promise<{ blobUrl: string; fileName: string; sizeBytes: number; durationSec: number }> {
  const { lesson, isAr, voice, cache, onProgress } = params;
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined' ||
    !HTMLCanvasElement.prototype.captureStream
  ) {
    throw new Error(
      isAr
        ? 'متصفحك لا يدعم إنتاج الفيديو المباشر — يمكنك طباعة ملخص الشرائح PDF.'
        : 'Direct video recording is not supported in this browser.'
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  let audioCtx: AudioContext | null = null;
  try {
    const canvasStream = canvas.captureStream(24);
    audioCtx = new AudioContext();
    const dest = audioCtx.createMediaStreamDestination();
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';
    const recorder = mimeType
      ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_500_000 })
      : new MediaRecorder(combinedStream);

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    });

    const total = Math.max(1, lesson.slides.length);
    const slideAudios: Array<AudioBuffer | null> = [];
    for (let i = 0; i < lesson.slides.length; i++) {
      const s = lesson.slides[i];
      onProgress?.(
        isAr
          ? `تجهيز الصوت الطبيعي (${i + 1}/${total})...`
          : `Synthesizing natural voice (${i + 1}/${total})...`,
        Math.round(((i + 0.5) / total) * 45)
      );
      const cacheKey = `${voice}:${s.slideNumber}:${s.narration.slice(0, 40)}`;
      let wavUrl = cache?.get(cacheKey) || null;
      if (!wavUrl && s.narration) {
        wavUrl = await fetchNaturalTtsWav(s.narration, isAr, voice);
        if (wavUrl && cache) cache.set(cacheKey, wavUrl);
      }
      if (wavUrl) {
        try {
          const bin = atob(wavUrl.split(',')[1] || '');
          const bytes = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
          const decoded = await audioCtx.decodeAudioData(bytes.buffer.slice(0));
          slideAudios.push(decoded);
        } catch {
          slideAudios.push(null);
        }
      } else {
        slideAudios.push(null);
      }
    }

    if (audioCtx.state === 'suspended') await audioCtx.resume();
    recorder.start();

    let totalDurationMs = 0;
    for (let i = 0; i < lesson.slides.length; i++) {
      const s = lesson.slides[i];
      const buf = slideAudios[i];
      const durMs = buf ? Math.max(3000, Math.round(buf.duration * 1000) + 350) : 4500;
      totalDurationMs += durMs;

      onProgress?.(
        isAr
          ? `تصوير الفيديو الحقيقي بالصوت (${i + 1}/${total})...`
          : `Rendering HD video (${i + 1}/${total})...`,
        45 + Math.round((i / total) * 52)
      );

      let srcNode: AudioBufferSourceNode | null = null;
      if (buf && audioCtx) {
        srcNode = audioCtx.createBufferSource();
        srcNode.buffer = buf;
        srcNode.connect(dest);
        srcNode.start();
      }

      const startAt = Date.now();
      while (Date.now() - startAt < durMs) {
        const prog = Math.min(1, (Date.now() - startAt) / durMs);
        drawSlideOnCanvas(ctx, s, lesson.lessonTitle, lesson.slides.length, isAr, prog);
        await new Promise((r) => window.setTimeout(r, 42));
      }

      if (srcNode) {
        try {
          srcNode.stop();
        } catch {
          // ignore
        }
      }
    }

    recorder.stop();
    const blob = await donePromise;
    onProgress?.(isAr ? 'اكتمل تجهيز الفيديو!' : 'Video ready!', 100);
    const blobUrl = URL.createObjectURL(blob);
    const safeName = `${lesson.lessonTitle.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 42) || 'lesson'}-hd.webm`;
    return {
      blobUrl,
      fileName: safeName,
      sizeBytes: blob.size,
      durationSec: Math.round(totalDurationMs / 1000),
    };
  } finally {
    if (audioCtx) {
      try {
        await audioCtx.close();
      } catch {
        // ignore
      }
    }
  }
}

export const StudioVideoPlayer: React.FC<StudioVideoPlayerProps> = ({
  lesson,
  isAr,
  defaultVoice,
  onVideoRendered,
}) => {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [voice, setVoice] = useState<StudioVoiceId>(defaultVoice || (isAr ? 'Charon' : 'Kore'));
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [slideProgress, setSlideProgress] = useState(0);
  const [showCheckAnswer, setShowCheckAnswer] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const slide = lesson.slides[index] ?? lesson.slides[0];
  const theme = SLIDE_THEME[slide?.accent] ?? SLIDE_THEME.sky;

  const stopAudio = useCallback(() => {
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      audioElRef.current = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  }, []);

  const clearSlideTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setIndex(0);
    setPlaying(false);
    setSlideProgress(0);
    setShowCheckAnswer(false);
    audioCacheRef.current.clear();
    stopAudio();
    clearSlideTimer();
  }, [lesson, stopAudio, clearSlideTimer]);

  useEffect(() => {
    return () => {
      stopAudio();
      clearSlideTimer();
    };
  }, [stopAudio, clearSlideTimer]);

  const goToSlide = useCallback(
    (nextIdx: number, keepPlaying?: boolean) => {
      const clamped = Math.max(0, Math.min(lesson.slides.length - 1, nextIdx));
      stopAudio();
      clearSlideTimer();
      setSlideProgress(0);
      setShowCheckAnswer(false);
      setIndex(clamped);
      if (keepPlaying === false) setPlaying(false);
    },
    [lesson.slides.length, stopAudio, clearSlideTimer]
  );

  // Playback engine: uses studio-grade Gemini 3.8 TTS WAV voiceover first, falls back to browser speech
  useEffect(() => {
    let cancelled = false;
    clearSlideTimer();
    stopAudio();

    if (!playing || !slide) return;

    const advanceSlide = () => {
      if (cancelled) return;
      if (index < lesson.slides.length - 1) {
        setIndex((prev) => prev + 1);
        setSlideProgress(0);
        setShowCheckAnswer(false);
      } else {
        setPlaying(false);
        setSlideProgress(1);
      }
    };

    const startVisualTimer = (durationMs: number, autoAdvance: boolean) => {
      const startAt = Date.now();
      clearSlideTimer();
      timerRef.current = window.setInterval(() => {
        if (cancelled) {
          clearSlideTimer();
          return;
        }
        const pct = Math.min(1, (Date.now() - startAt) / Math.max(2000, durationMs));
        setSlideProgress(pct);
        if (pct >= 1) {
          clearSlideTimer();
          if (autoAdvance) advanceSlide();
        }
      }, 120);
    };

    const runSlidePlayback = async () => {
      if (muted || !slide.narration) {
        startVisualTimer(((slide.durationSec || 14) * 1000) / speed, true);
        return;
      }

      const cacheKey = `${voice}:${slide.slideNumber}:${slide.narration.slice(0, 40)}`;
      let wavUrl = audioCacheRef.current.get(cacheKey) || null;
      if (!wavUrl) {
        setVoiceLoading(true);
        wavUrl = await fetchNaturalTtsWav(slide.narration, isAr, voice);
        if (cancelled) {
          setVoiceLoading(false);
          return;
        }
        setVoiceLoading(false);
        if (wavUrl) {
          audioCacheRef.current.set(cacheKey, wavUrl);
        }
      }

      if (wavUrl && !cancelled) {
        const audio = new Audio(wavUrl);
        audio.playbackRate = speed;
        audioElRef.current = audio;
        audio.onloadedmetadata = () => {
          if (!cancelled && Number.isFinite(audio.duration) && audio.duration > 0) {
            startVisualTimer((audio.duration * 1000) / speed, false);
          }
        };
        audio.onended = () => {
          setSlideProgress(1);
          clearSlideTimer();
          advanceSlide();
        };
        audio.onerror = () => {
          startVisualTimer(((slide.durationSec || 14) * 1000) / speed, true);
        };
        try {
          await audio.play();
        } catch {
          startVisualTimer(((slide.durationSec || 14) * 1000) / speed, true);
        }
        return;
      }

      // Clean fallback to browser speech if server TTS is temporarily unavailable
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const utter = new SpeechSynthesisUtterance(slide.narration);
          utter.lang = isAr ? 'ar-SA' : 'en-US';
          utter.rate = speed;
          const voices = window.speechSynthesis.getVoices();
          const matchVoice = voices.find((v) =>
            v.lang.toLowerCase().startsWith(isAr ? 'ar' : 'en')
          );
          if (matchVoice) utter.voice = matchVoice;
          utter.onend = () => {
            setSlideProgress(1);
            clearSlideTimer();
            advanceSlide();
          };
          utter.onerror = () => startVisualTimer(((slide.durationSec || 14) * 1000) / speed, true);
          window.speechSynthesis.speak(utter);
          startVisualTimer(((slide.durationSec || 14) * 1000) / speed, false);
          return;
        } catch {
          // ignore
        }
      }

      startVisualTimer(((slide.durationSec || 14) * 1000) / speed, true);
    };

    void runSlidePlayback();

    return () => {
      cancelled = true;
      setVoiceLoading(false);
      clearSlideTimer();
      stopAudio();
    };
  }, [playing, index, muted, speed, voice, slide, lesson.slides.length, isAr, clearSlideTimer, stopAudio]);

  // Real HD Video Exporter WITH synchronized natural studio TTS voiceover (.webm)
  const handleExportNarratedVideo = async () => {
    if (exporting) return;
    setExportMsg(null);
    setExporting(true);
    setPlaying(false);
    stopAudio();

    try {
      const { blobUrl, fileName } = await renderNarratedLessonVideo({
        lesson,
        isAr,
        voice,
        cache: audioCacheRef.current,
        onProgress: (msg) => setExportProgress(msg),
      });

      if (onVideoRendered) {
        onVideoRendered(blobUrl, fileName);
      }

      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();

      if (!onVideoRendered) {
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
      }

      setExportMsg(
        isAr
          ? 'تم إنشاء وتنزيل الفيديو الحقيقي بالصوت الطبيعي بنجاح (.webm)!'
          : 'HD video with natural narration exported successfully (.webm)!'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setExportMsg(
        msg ||
          (isAr
            ? 'تعذر تصدير الفيديو حالياً. يمكنك طباعة أو حفظ الشرائح كملف PDF.'
            : 'Could not export video. You can print or save the handout as PDF.')
      );
    } finally {
      setExporting(false);
      setExportProgress('');
    }
  };

  if (!slide) return null;

  return (
    <div className="space-y-4">
      {/* Voice Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
          <Mic className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <span>{isAr ? 'الصوت الطبيعي (جودة استوديو):' : 'Natural Studio Voice:'}</span>
        </div>
        <select
          aria-label={isAr ? 'اختيار نبرة الصوت الطبيعي' : 'Select natural voice'}
          value={voice}
          onChange={(e) => {
            stopAudio();
            setVoice(e.target.value as StudioVoiceId);
          }}
          className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-violet-500 focus:outline-none"
        >
          {VOICE_OPTIONS.map((v) => (
            <option key={v.id} value={v.id}>
              {isAr ? v.labelAr : v.labelEn}
            </option>
          ))}
        </select>
      </div>

      {/* Cinematic Widescreen Stage */}
      <div className={`relative overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-br ${theme.bg} text-white shadow-lg`}>
        {/* Top Progress Segments */}
        <div className="flex gap-1 px-4 pt-3">
          {lesson.slides.map((s, idx) => {
            const fill = idx < index ? 100 : idx === index ? Math.round(slideProgress * 100) : 0;
            return (
              <button
                key={s.slideNumber}
                type="button"
                aria-label={isAr ? `الانتقال إلى الشريحة ${s.slideNumber}` : `Go to slide ${s.slideNumber}`}
                onClick={() => goToSlide(idx, playing)}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
              >
                <div
                  className={`h-full rounded-full ${theme.bar} transition-all duration-150`}
                  style={{ width: `${fill}%` }}
                />
              </button>
            );
          })}
        </div>

        {/* Slide Body */}
        <div className="p-5 sm:p-8 min-h-[300px] sm:min-h-[340px] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold ${theme.badge}`}>
                {slide.tag}
              </span>
              <span className="font-math text-xs font-semibold text-slate-300 tabular-nums">
                {isAr
                  ? `شريحة ${slide.slideNumber} / ${lesson.slides.length}`
                  : `Slide ${slide.slideNumber} / ${lesson.slides.length}`}
              </span>
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold leading-snug text-white">
              {slide.heading}
            </h3>

            <ul className="space-y-2.5">
              {slide.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-100 leading-relaxed">
                  <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${theme.bar}`} />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {slide.highlight && (
              <div className="rounded-xl border border-amber-300/40 bg-amber-400/15 px-4 py-2.5 text-sm sm:text-base font-bold text-amber-100">
                {slide.highlight}
              </div>
            )}

            {slide.quickCheck && (
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <button
                  type="button"
                  onClick={() => setShowCheckAnswer((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 text-start text-xs sm:text-sm font-bold text-sky-200 hover:text-white"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4 shrink-0" />
                    <span>{slide.quickCheck.question}</span>
                  </span>
                  <span className="shrink-0 rounded bg-white/10 px-2 py-0.5 text-[10px]">
                    {showCheckAnswer ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'اكشف الإجابة' : 'Reveal'}
                  </span>
                </button>
                {showCheckAnswer && (
                  <p className="mt-2 border-t border-white/10 pt-2 text-xs sm:text-sm text-emerald-200 font-medium">
                    {slide.quickCheck.answer}
                  </p>
                )}
              </div>
            )}
          </div>

          {slide.narration && (
            <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs sm:text-sm leading-relaxed text-slate-200">
              {voiceLoading && <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-sky-300" />}
              <span>{slide.narration}</span>
            </div>
          )}
        </div>

        {/* Transport Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/35 px-4 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToSlide(index - 1, playing)}
              disabled={index === 0}
              aria-label={isAr ? 'الشريحة السابقة' : 'Previous slide'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
            >
              {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (!playing && index === lesson.slides.length - 1 && slideProgress >= 1) {
                  goToSlide(0, true);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 text-xs font-bold text-white hover:bg-sky-400 transition-colors"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{playing ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'تشغيل بالصوت الطبيعي' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => goToSlide(index + 1, playing)}
              disabled={index === lesson.slides.length - 1}
              aria-label={isAr ? 'الشريحة التالية' : 'Next slide'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20 disabled:opacity-35"
            >
              {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                goToSlide(0, false);
                setPlaying(true);
              }}
              aria-label={isAr ? 'إعادة من البداية' : 'Restart'}
              title={isAr ? 'إعادة من البداية' : 'Restart'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : isAr ? 'كتم الصوت' : 'Mute'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-emerald-300" />}
            </button>

            <select
              aria-label={isAr ? 'سرعة التشغيل' : 'Playback speed'}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="h-9 rounded-lg border border-white/15 bg-slate-900 px-2 text-xs font-bold text-white focus:outline-none"
            >
              <option value={0.75}>0.75x</option>
              <option value={1}>1x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
            </select>

            <button
              type="button"
              onClick={() => void handleExportNarratedVideo()}
              disabled={exporting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/25 px-3 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-50"
            >
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Film className="h-3.5 w-3.5" />}
              <span>
                {exporting
                  ? exportProgress || (isAr ? 'جارٍ إنتاج الفيديو...' : 'Rendering...')
                  : isAr
                    ? 'إنتاج فيديو بالصوت (.webm)'
                    : 'Render Video + Audio'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => printStudioVideoHandout(lesson, isAr)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAr ? 'طباعة' : 'Print'}</span>
            </button>
          </div>
        </div>
      </div>

      {exportMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>{exportMsg}</span>
        </div>
      )}

      {lesson.keyTakeaways.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-2.5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isAr ? 'أهم الخلاصات والنقاط من المصدر' : 'Key Takeaways from Your Source'}</span>
          </h4>
          <ul className="grid gap-2 sm:grid-cols-2">
            {lesson.keyTakeaways.map((kt, i) => (
              <li
                key={i}
                className="flex items-start gap-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 px-3 py-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
              >
                <span className="mt-0.5 font-math font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {i + 1}.
                </span>
                <span>{kt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
