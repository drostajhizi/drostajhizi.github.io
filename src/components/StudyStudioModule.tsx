import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  FileAudio,
  FileText,
  FileVideo,
  Film,
  Layers,
  Link2,
  Loader2,
  Mic,
  Printer,
  RotateCcw,
  Shuffle,
  Sparkles,
  Upload,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';
import {
  renderNarratedLessonVideo,
  StudioVideoPlayer,
  VOICE_OPTIONS,
  type StudioVoiceId,
} from './StudioVideoPlayer';
import {
  printStudioFlashcards,
  printStudioQuiz,
  type StudioFlashcard,
  type StudioQuizQuestion,
  type StudioVideoLesson,
} from '../utils/studioPrint';

interface StudyStudioModuleProps {
  lang: LangCode;
  onBackHome: () => void;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

interface QuotaState {
  limit: number;
  used: number;
  remaining: number;
  resetDate: string;
}

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const VIDEO_QUOTA_STORAGE_KEY = 'duroos_studio_video_quota_v1';
const VIDEO_DAILY_LIMIT = 2;
const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB max upload
const INLINE_AI_FILE_BYTES = Math.floor(1.3 * 1024 * 1024); // Inline base64 ceiling for Express JSON body
const MAX_SOURCE_TEXT_CHARS = 22_000;
const ALLOWED_UPLOAD_MIME = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

function isAllowedUploadFile(file: File): boolean {
  if (ALLOWED_UPLOAD_MIME.has(file.type)) return true;
  if (file.type.startsWith('video/') || file.type.startsWith('audio/')) return true;
  return /\.(txt|md|csv|mp4|webm|mov|m4v|mkv|mp3|wav|m4a|ogg|aac)$/i.test(file.name);
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function parseSafeVideoLink(raw: string): { valid: boolean; url?: string; youtubeId?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return { valid: false };
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let ytId: string | undefined;
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(seg)) ytId = seg;
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v') || '';
      if (/^[A-Za-z0-9_-]{11}$/.test(v)) {
        ytId = v;
      } else {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && /^[A-Za-z0-9_-]{11}$/.test(parts[1] || '')) {
          ytId = parts[1];
        }
      }
    }
    return { valid: true, url: parsed.toString(), youtubeId: ytId };
  } catch {
    return { valid: false };
  }
}

async function sampleLargeTextFile(file: File, maxChars: number): Promise<string> {
  if (file.size <= 300_000) {
    return (await file.text()).slice(0, maxChars);
  }
  const chunkBytes = 40_000;
  const midStart = Math.max(0, Math.floor(file.size / 2 - chunkBytes / 2));
  const endStart = Math.max(0, file.size - chunkBytes);
  const [head, mid, tail] = await Promise.all([
    file.slice(0, chunkBytes).text(),
    file.slice(midStart, midStart + chunkBytes).text(),
    file.slice(endStart, file.size).text(),
  ]);
  const perPart = Math.floor((maxChars - 120) / 3);
  return `${head.trim().slice(0, perPart)}\n\n...\n\n${mid.trim().slice(0, perPart)}\n\n...\n\n${tail.trim().slice(0, perPart)}`.slice(0, maxChars);
}

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readLocalQuota(): QuotaState {
  const today = getTodayUtcKey();
  try {
    const raw = localStorage.getItem(VIDEO_QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QuotaState> & { date?: string };
      if (parsed.date === today && typeof parsed.used === 'number') {
        const used = Math.max(0, Math.min(VIDEO_DAILY_LIMIT, parsed.used));
        return {
          limit: VIDEO_DAILY_LIMIT,
          used,
          remaining: Math.max(0, VIDEO_DAILY_LIMIT - used),
          resetDate: typeof parsed.resetDate === 'string' ? parsed.resetDate : `${today}T23:59:59Z`,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    limit: VIDEO_DAILY_LIMIT,
    used: 0,
    remaining: VIDEO_DAILY_LIMIT,
    resetDate: `${today}T23:59:59Z`,
  };
}

function saveLocalQuota(q: QuotaState) {
  try {
    localStorage.setItem(VIDEO_QUOTA_STORAGE_KEY, JSON.stringify({ ...q, date: getTodayUtcKey() }));
  } catch {
    // ignore
  }
}

async function verifyClientFileMagic(file: File): Promise<boolean> {
  if (file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)) return true;
  try {
    const buf = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (buf.length < 5) return false;
    if (file.type === 'application/pdf') {
      return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d;
    }
    if (file.type === 'image/png') {
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    }
    if (file.type === 'image/jpeg') {
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (file.type === 'image/webp') {
      return (
        buf.length >= 12 &&
        buf[0] === 0x52 &&
        buf[1] === 0x49 &&
        buf[2] === 0x46 &&
        buf[3] === 0x46 &&
        buf[8] === 0x57 &&
        buf[9] === 0x45 &&
        buf[10] === 0x42 &&
        buf[11] === 0x50
      );
    }
    return false;
  } catch {
    return false;
  }
}

const OPT_LABELS_AR = ['أ', 'ب', 'ج', 'د'];
const OPT_LABELS_EN = ['A', 'B', 'C', 'D'];

export const StudyStudioModule: React.FC<StudyStudioModuleProps> = ({
  lang,
  onBackHome,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<'video' | 'real-video' | 'quiz' | 'flashcards'>('video');
  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: number;
    mime: string;
    dataUrl: string;
  } | null>(null);
  const [largeLocalFile, setLargeLocalFile] = useState<{
    name: string;
    size: number;
    mime: string;
    objectUrl: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Daily Video quota (2/day)
  const [videoQuota, setVideoQuota] = useState<QuotaState>(() => readLocalQuota());

  // Video state
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoLesson, setVideoLesson] = useState<StudioVideoLesson | null>(null);

  // Real HD Video state
  const [studioVoice, setStudioVoice] = useState<StudioVoiceId>(isAr ? 'Charon' : 'Kore');
  const [realVideoRendering, setRealVideoRendering] = useState(false);
  const [realVideoProgress, setRealVideoProgress] = useState<{ msg: string; pct: number }>({
    msg: '',
    pct: 0,
  });
  const [renderedVideo, setRenderedVideo] = useState<{
    url: string;
    name: string;
    sizeBytes?: number;
    durationSec?: number;
  } | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  // Quiz state
  const [quizCount, setQuizCount] = useState<15 | 30 | 50>(15);
  const [quizDifficulty, setQuizDifficulty] = useState<'easy' | 'mixed' | 'hard'>('mixed');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizQuestions, setQuizQuestions] = useState<StudioQuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [showWrongOnly, setShowWrongOnly] = useState(false);
  const [printIncludeKey, setPrintIncludeKey] = useState(true);

  // Flashcards state
  const [cardCount, setCardCount] = useState<12 | 18 | 24>(18);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [cards, setCards] = useState<StudioFlashcard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardStatus, setCardStatus] = useState<Record<string, 'known' | 'review'>>({});
  const [cardFilter, setCardFilter] = useState<'all' | 'review' | 'known'>('all');

  // Sync 2/day quota from server
  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/ai/study-studio/quota'))
      .then((r) => (r.ok ? r.json() : null))
      .then((j: (Partial<QuotaState> & { ok?: boolean }) | null) => {
        if (
          active &&
          j?.ok &&
          typeof j.limit === 'number' &&
          typeof j.used === 'number' &&
          typeof j.remaining === 'number'
        ) {
          const synced: QuotaState = {
            limit: j.limit,
            used: j.used,
            remaining: j.remaining,
            resetDate: typeof j.resetDate === 'string' ? j.resetDate : `${getTodayUtcKey()}T23:59:59Z`,
          };
          setVideoQuota(synced);
          saveLocalQuota(synced);
        }
      })
      .catch(() => {
        // Offline / static host: keep local view
      });
    return () => {
      active = false;
    };
  }, []);

  // Cleanup object URLs on unmount to avoid memory leaks
  const largeLocalUrlRef = useRef<string | null>(null);
  const renderedVideoUrlRef = useRef<string | null>(null);
  useEffect(() => {
    largeLocalUrlRef.current = largeLocalFile?.objectUrl || null;
  }, [largeLocalFile]);
  useEffect(() => {
    renderedVideoUrlRef.current = renderedVideo?.url || null;
  }, [renderedVideo]);
  useEffect(() => {
    return () => {
      if (largeLocalUrlRef.current) URL.revokeObjectURL(largeLocalUrlRef.current);
      if (renderedVideoUrlRef.current) URL.revokeObjectURL(renderedVideoUrlRef.current);
    };
  }, []);

  const clearLargeLocalFile = () => {
    if (largeLocalFile?.objectUrl) URL.revokeObjectURL(largeLocalFile.objectUrl);
    setLargeLocalFile(null);
  };

  const handleVideoRendered = (blobUrl: string, fileName: string, sizeBytes?: number, durationSec?: number) => {
    setRenderedVideo((prev) => {
      if (prev?.url && prev.url !== blobUrl) URL.revokeObjectURL(prev.url);
      return { url: blobUrl, name: fileName, sizeBytes, durationSec };
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);

    const isTextExt = /\.(txt|md|csv)$/i.test(file.name);
    if (!isAllowedUploadFile(file)) {
      setErrorMsg(
        isAr
          ? 'الصيغ المدعومة: PDF، صور (PNG / JPEG / WEBP)، ملفات نصية (.txt / .md / .csv)، فيديو، أو صوت.'
          : 'Supported formats: PDF, images (PNG/JPEG/WEBP), text (.txt/.md/.csv), video, or audio.'
      );
      e.target.value = '';
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setErrorMsg(
        isAr
          ? 'حجم الملف يتجاوز الحد الأقصى المسموح (500 ميجابايت).'
          : 'File exceeds the 500 MB maximum upload limit.'
      );
      e.target.value = '';
      return;
    }

    // Text files up to 500 MB: smart chunk sampling without freezing memory
    if (file.type.startsWith('text/') || isTextExt) {
      try {
        const textContent = await sampleLargeTextFile(file, MAX_SOURCE_TEXT_CHARS);
        setSourceText((prev) => {
          const combined = prev.trim() ? `${prev.trim()}\n\n${textContent.trim()}` : textContent.trim();
          return combined.slice(0, MAX_SOURCE_TEXT_CHARS);
        });
        if (!title) setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
        setAttachedFile(null);
        clearLargeLocalFile();
      } catch {
        setErrorMsg(isAr ? 'تعذر قراءة الملف النصي.' : 'Failed to read text file.');
      }
      e.target.value = '';
      return;
    }

    // Video / audio OR PDF/image larger than inline JSON ceiling: keep locally with instant preview
    if (file.type.startsWith('video/') || file.type.startsWith('audio/') || file.size > INLINE_AI_FILE_BYTES) {
      clearLargeLocalFile();
      setAttachedFile(null);
      const objectUrl = URL.createObjectURL(file);
      setLargeLocalFile({
        name: file.name.slice(0, 100),
        size: file.size,
        mime: file.type || (/\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name) ? 'video/mp4' : /\.(mp3|wav|m4a|ogg|aac)$/i.test(file.name) ? 'audio/mpeg' : 'application/pdf'),
        objectUrl,
      });
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
      e.target.value = '';
      return;
    }

    const validMagic = await verifyClientFileMagic(file);
    if (!validMagic) {
      setErrorMsg(
        isAr
          ? 'تم رفض الملف لأن توقيعه الداخلي لا يطابق الصيغة المعلنة.'
          : 'File rejected: header signature does not match file type.'
      );
      e.target.value = '';
      return;
    }

    clearLargeLocalFile();
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        setAttachedFile({
          name: file.name.slice(0, 80),
          size: file.size,
          mime: file.type,
          dataUrl,
        });
        if (!title) setTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const parsedVideoLink = useMemo(() => parseSafeVideoLink(videoUrl), [videoUrl]);
  const hasSource =
    sourceText.trim().length >= 15 ||
    Boolean(attachedFile) ||
    parsedVideoLink.valid ||
    (Boolean(largeLocalFile) && title.trim().length >= 3);

  const buildPayloadBase = () => ({
    sourceText: sourceText.trim() || undefined,
    fileDataUrl: attachedFile?.dataUrl || undefined,
    fileName: attachedFile?.name || largeLocalFile?.name || undefined,
    videoUrl: parsedVideoLink.valid ? parsedVideoLink.url : undefined,
    title: title.trim() || undefined,
    lang: isAr ? 'ar' : 'en',
  });

  const handleRenderRealVideo = async (lessonToRender: StudioVideoLesson) => {
    if (realVideoRendering) return;
    setErrorMsg(null);
    setRealVideoRendering(true);
    setRealVideoProgress({
      msg: isAr ? 'بدء تجهيز الفيديو الحقيقي بالصوت الطبيعي...' : 'Starting HD video rendering...',
      pct: 5,
    });
    try {
      const result = await renderNarratedLessonVideo({
        lesson: lessonToRender,
        isAr,
        voice: studioVoice,
        cache: ttsCacheRef.current,
        onProgress: (msg, pct) => setRealVideoProgress({ msg, pct }),
      });
      handleVideoRendered(result.blobUrl, result.fileName, result.sizeBytes, result.durationSec);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setErrorMsg(
        msg ||
          (isAr
            ? 'تعذر إنتاج الفيديو الحقيقي الآن. جرّب متصفح Chrome أو Edge حديث.'
            : 'Could not render video right now. Try modern Chrome or Edge.')
      );
    } finally {
      setRealVideoRendering(false);
    }
  };

  const handleGenerateVideo = async (autoRenderReal = false) => {
    if (!hasSource || videoLoading) return;
    if (videoQuota.remaining <= 0) {
      setErrorMsg(
        isAr
          ? `تم استهلاك الحد اليومي لشرح الفيديو (${videoQuota.limit}/${videoQuota.limit}). يتجدد غداً تلقائياً.`
          : `Daily video limit exhausted (${videoQuota.limit}/${videoQuota.limit}). Resets tomorrow.`
      );
      return;
    }
    setErrorMsg(null);
    setVideoLoading(true);
    try {
      const res = await fetch(apiUrl('/api/ai/study-studio/video-lesson'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayloadBase()),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        lesson?: StudioVideoLesson;
        quota?: QuotaState;
      };
      if (data.quota && typeof data.quota.remaining === 'number') {
        setVideoQuota(data.quota);
        saveLocalQuota(data.quota);
      }
      if (!res.ok || !data.ok || !data.lesson) {
        setErrorMsg(
          data.error ||
            (isAr ? 'تعذر إنشاء شرح الفيديو الآن. يرجى المحاولة مرة أخرى.' : 'Failed to create video lesson.')
        );
        return;
      }
      setVideoLesson(data.lesson);
      onRecordHistory?.(
        isAr ? 'استوديو المذاكرة — شرح فيديو' : 'Study Studio — Video',
        data.lesson.lessonTitle,
        `${data.lesson.slides.length} ${isAr ? 'شرائح' : 'slides'}`
      );
      if (autoRenderReal) {
        void handleRenderRealVideo(data.lesson);
      }
    } catch {
      setErrorMsg(isAr ? 'تعذر الاتصال بالخادم.' : 'Could not reach server.');
    } finally {
      setVideoLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!hasSource || quizLoading) return;
    setErrorMsg(null);
    setQuizLoading(true);
    setQuizSubmitted(false);
    setQuizAnswers({});
    setShowWrongOnly(false);
    try {
      const res = await fetch(apiUrl('/api/ai/study-studio/quiz'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...buildPayloadBase(),
          questionCount: quizCount,
          difficulty: quizDifficulty,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        quizTitle?: string;
        questions?: StudioQuizQuestion[];
      };
      if (!res.ok || !data.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        setErrorMsg(
          data.error ||
            (isAr ? 'تعذر إنشاء الاختبار الآن. جرّب 15 سؤالاً أو نصاً أوضح.' : 'Failed to generate quiz.')
        );
        return;
      }
      setQuizTitle(data.quizTitle || title || (isAr ? 'اختبار تفاعلي' : 'Practice Quiz'));
      setQuizQuestions(data.questions);
      onRecordHistory?.(
        isAr ? 'استوديو المذاكرة — اختبار' : 'Study Studio — Quiz',
        data.quizTitle || title || 'Quiz',
        `${data.questions.length} ${isAr ? 'سؤال' : 'Qs'}`
      );
    } catch {
      setErrorMsg(isAr ? 'تعذر الاتصال بالخادم.' : 'Could not reach server.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!hasSource || cardsLoading) return;
    setErrorMsg(null);
    setCardsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/ai/study-studio/flashcards'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...buildPayloadBase(),
          cardCount,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        deckTitle?: string;
        cards?: StudioFlashcard[];
      };
      if (!res.ok || !data.ok || !Array.isArray(data.cards) || data.cards.length === 0) {
        setErrorMsg(
          data.error ||
            (isAr ? 'تعذر إنشاء البطاقات الآن. يرجى المحاولة مرة أخرى.' : 'Failed to generate flashcards.')
        );
        return;
      }
      setDeckTitle(data.deckTitle || title || (isAr ? 'بطاقات المراجعة' : 'Flashcards Deck'));
      setCards(data.cards);
      setCardIndex(0);
      setCardFlipped(false);
      setCardStatus({});
      setCardFilter('all');
      onRecordHistory?.(
        isAr ? 'استوديو المذاكرة — بطاقات' : 'Study Studio — Flashcards',
        data.deckTitle || title || 'Flashcards',
        `${data.cards.length} ${isAr ? 'بطاقة' : 'cards'}`
      );
    } catch {
      setErrorMsg(isAr ? 'تعذر الاتصال بالخادم.' : 'Could not reach server.');
    } finally {
      setCardsLoading(false);
    }
  };

  const filteredCards = useMemo(() => {
    if (cardFilter === 'known') return cards.filter((c) => cardStatus[c.id] === 'known');
    if (cardFilter === 'review') return cards.filter((c) => cardStatus[c.id] === 'review');
    return cards;
  }, [cards, cardFilter, cardStatus]);

  const activeCard = filteredCards[cardIndex] ?? filteredCards[0] ?? null;
  const knownCount = useMemo(
    () => cards.filter((c) => cardStatus[c.id] === 'known').length,
    [cards, cardStatus]
  );

  // Keyboard shortcuts for flashcards
  useEffect(() => {
    if (tab !== 'flashcards' || !activeCard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setCardFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        setCardFlipped(false);
        setCardIndex((prev) =>
          isAr
            ? Math.min(filteredCards.length - 1, prev + 1)
            : Math.max(0, prev - 1)
        );
      } else if (e.key === 'ArrowRight') {
        setCardFlipped(false);
        setCardIndex((prev) =>
          isAr
            ? Math.max(0, prev - 1)
            : Math.min(filteredCards.length - 1, prev + 1)
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, activeCard, filteredCards.length, isAr]);

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of quizQuestions) {
      if (quizAnswers[q.id] === q.correctIndex) correct += 1;
    }
    return correct;
  }, [quizQuestions, quizAnswers]);

  const visibleQuizQuestions = useMemo(() => {
    if (!quizSubmitted || !showWrongOnly) return quizQuestions;
    return quizQuestions.filter((q) => quizAnswers[q.id] !== q.correctIndex);
  }, [quizQuestions, quizAnswers, quizSubmitted, showWrongOnly]);

  const optLabels = isAr ? OPT_LABELS_AR : OPT_LABELS_EN;

  return (
    <div className="space-y-5 animate-fade-slide">
      {/* Module Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {isAr ? 'استوديو المذاكرة الذكي (بأسلوب NotebookLM)' : 'Smart Study Studio (NotebookLM Style)'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              {isAr
                ? 'ارفع ملفاً حتى 500 ميجابايت، أو أضف رابط فيديو، أو الصق ملخصك لتحصل على شرح فيديو بالصوت الطبيعي، أو فيديو حقيقي عالي الدقة (.webm)، أو اختبار قابل للطباعة، أو بطاقات مراجعة.'
                : 'Upload files up to 500 MB, add a video link, or paste notes to create a narrated explainer, a downloadable HD video with natural studio voice, a printable quiz, or flashcards.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isAr ? 'الرئيسية' : 'Home'}
            </button>
          </div>
        </div>
      </div>

      {/* Unified Source Input Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? '1. أدخل مصدرك الدراسي (ملف حتى 500MB، رابط فيديو، أو نص)' : '1. Add Study Source (Up to 500MB, Video Link, or Text)'}
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {sourceText.length.toLocaleString()} / {MAX_SOURCE_TEXT_CHARS.toLocaleString()} {isAr ? 'حرف' : 'chars'}
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <input
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              isAr ? 'عنوان الدرس أو الملف (اختياري) — مثال: الخلية الحيوانية والنباتية' : 'Lesson title (optional)'
            }
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp,text/plain,text/markdown,text/csv,video/*,audio/*,.txt,.md,.csv,.mp4,.webm,.mov,.mp3,.wav,.m4a"
              onChange={(e) => void handleFilePick(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/35 px-4 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60 transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>{isAr ? 'رفع ملف (حتى 500MB)' : 'Upload File (max 500MB)'}</span>
            </button>
          </div>
        </div>

        {/* Video Link Input */}
        <div className="relative flex items-center">
          <Link2 className="pointer-events-none absolute start-3 h-4 w-4 text-slate-400" />
          <input
            type="url"
            dir="ltr"
            maxLength={500}
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder={
              isAr ? 'إضافة رابط فيديو (YouTube / Vimeo / رابط مباشر اختياري) — https://...' : 'Add video link (YouTube / Vimeo / direct URL) — https://...'
            }
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 ps-9 pe-9 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
          />
          {videoUrl && (
            <button
              type="button"
              onClick={() => setVideoUrl('')}
              aria-label={isAr ? 'مسح رابط الفيديو' : 'Clear video link'}
              className="absolute end-2.5 rounded p-1 text-slate-400 hover:text-rose-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Video Link Preview */}
        {parsedVideoLink.valid && parsedVideoLink.youtubeId && (
          <div className="overflow-hidden rounded-xl border border-violet-200 dark:border-violet-800 bg-slate-950">
            <div className="aspect-video w-full">
              <iframe
                title={title || 'YouTube preview'}
                src={`https://www.youtube-nocookie.com/embed/${parsedVideoLink.youtubeId}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            </div>
          </div>
        )}

        {parsedVideoLink.valid && !parsedVideoLink.youtubeId && parsedVideoLink.url && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/25 px-3 py-2">
            <div className="flex items-center gap-2 min-w-0 text-xs text-violet-900 dark:text-violet-200">
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span dir="ltr" className="truncate font-medium">
                {parsedVideoLink.url}
              </span>
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
              {isAr ? 'رابط فيديو مضاف' : 'Video linked'}
            </span>
          </div>
        )}

        {videoUrl.trim() && !parsedVideoLink.valid && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400">
            {isAr ? 'أدخل رابطاً يبدأ بـ https:// أو http://' : 'Enter a valid link starting with https:// or http://'}
          </p>
        )}

        {/* Small inline file badge */}
        {attachedFile && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                {attachedFile.name}
              </span>
              <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                ({formatFileSize(attachedFile.size)})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAttachedFile(null)}
              aria-label={isAr ? 'إزالة الملف' : 'Remove file'}
              className="rounded p-1 text-slate-400 hover:text-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Large local file (up to 500 MB) preview */}
        {largeLocalFile && (
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/25 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {largeLocalFile.mime.startsWith('video/') ? (
                  <FileVideo className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                ) : largeLocalFile.mime.startsWith('audio/') ? (
                  <FileAudio className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                ) : (
                  <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {largeLocalFile.name}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                  ({formatFileSize(largeLocalFile.size)})
                </span>
              </div>
              <button
                type="button"
                onClick={clearLargeLocalFile}
                aria-label={isAr ? 'إزالة الملف' : 'Remove file'}
                className="rounded p-1 text-slate-400 hover:text-rose-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {largeLocalFile.mime.startsWith('video/') && (
              <video
                controls
                src={largeLocalFile.objectUrl}
                className="w-full max-h-72 rounded-lg bg-black"
              />
            )}
            {largeLocalFile.mime.startsWith('audio/') && (
              <audio controls src={largeLocalFile.objectUrl} className="w-full" />
            )}
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              {isAr
                ? 'تم تحميل الملف محلياً للمعاينة الفورية (يدعم حتى 500MB). أضف عنواناً واضحاً أو نقاطاً في المربع أدناه لتحسين دقة الشرح.'
                : 'Loaded locally for instant preview (supports up to 500MB). Add a clear title or key points below for sharper AI notes.'}
            </p>
          </div>
        )}

        <textarea
          rows={4}
          maxLength={MAX_SOURCE_TEXT_CHARS}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder={
            isAr
              ? 'الصق هنا نص الدرس أو الملخص أو الملاحظات التي تريد شرحها بالفيديو أو تحويلها إلى اختبار (15 / 30 / 50 سؤالاً) أو بطاقات مراجعة...'
              : 'Paste your lesson notes, summary, or textbook text here...'
          }
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-y"
        />

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {isAr
            ? 'يدعم الرفع حتى 500 ميجابايت: تُقرأ الملفات النصية بذكاء عبر أخذ المقاطع الرئيسية، وتُعاين ملفات الفيديو والصوت والـ PDF الكبيرة فوراً داخل المتصفح.'
            : 'Supports up to 500 MB: large text files are smartly sampled, and large video/audio/PDF files preview directly in your browser.'}
        </p>

        {errorMsg && (
          <div className="flex items-start justify-between gap-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="rounded p-0.5 hover:bg-rose-200/50"
              aria-label="Close"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setTab('video')}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start transition-colors ${
            tab === 'video'
              ? 'border-violet-600 bg-violet-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 hover:border-violet-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Video className="h-4.5 w-4.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {isAr ? 'فيديو الشرح' : 'Video Explainer'}
              </div>
              <div className={`text-[11px] truncate ${tab === 'video' ? 'text-violet-100' : 'text-slate-500'}`}>
                {isAr ? 'شرائح تفاعلية + صوت طبيعي' : 'Slides + natural voice'}
              </div>
            </div>
          </div>
          <span
            dir="ltr"
            className={`shrink-0 rounded-md px-2 py-0.5 font-math text-[11px] font-bold tabular-nums ${
              tab === 'video'
                ? 'bg-white/20 text-white'
                : videoQuota.remaining > 0
                  ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200'
                  : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {videoQuota.remaining}/{videoQuota.limit}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('real-video')}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start transition-colors ${
            tab === 'real-video'
              ? 'border-fuchsia-600 bg-fuchsia-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 hover:border-fuchsia-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Film className="h-4.5 w-4.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {isAr ? 'فيديو حقيقي' : 'Real HD Video'}
              </div>
              <div className={`text-[11px] truncate ${tab === 'real-video' ? 'text-fuchsia-100' : 'text-slate-500'}`}>
                {isAr ? 'HD .webm + صوت استوديو' : 'HD .webm + studio voice'}
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
              tab === 'real-video'
                ? 'bg-white/20 text-white'
                : 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/50 dark:text-fuchsia-200'
            }`}
          >
            HD
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('quiz')}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start transition-colors ${
            tab === 'quiz'
              ? 'border-sky-600 bg-sky-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 hover:border-sky-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardList className="h-4.5 w-4.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {isAr ? 'اختبار قابل للطباعة' : 'Printable Quiz'}
              </div>
              <div className={`text-[11px] truncate ${tab === 'quiz' ? 'text-sky-100' : 'text-slate-500'}`}>
                {isAr ? '15 / 30 / 50 سؤال + طباعة' : '15 / 30 / 50 Qs + print'}
              </div>
            </div>
          </div>
          <Printer className="h-4 w-4 shrink-0 opacity-75" />
        </button>

        <button
          type="button"
          onClick={() => setTab('flashcards')}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start transition-colors ${
            tab === 'flashcards'
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Layers className="h-4.5 w-4.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">
                {isAr ? 'بطاقات المراجعة' : 'Flashcards'}
              </div>
              <div className={`text-[11px] truncate ${tab === 'flashcards' ? 'text-emerald-100' : 'text-slate-500'}`}>
                {isAr ? 'تقليب ذكي + تتبع الحفظ + قص' : 'Flip recall + mastery + print'}
              </div>
            </div>
          </div>
          <span className="shrink-0 font-math text-xs font-bold tabular-nums opacity-85">
            {cards.length > 0 ? `${knownCount}/${cards.length}` : '18'}
          </span>
        </button>
      </div>

      {/* ===== TAB 1: INTERACTIVE VIDEO EXPLAINER (2/DAY) ===== */}
      {tab === 'video' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr
                  ? `فيديو الشرح التفاعلي بالصوت الطبيعي والشرائح (المتبقي اليوم: ${videoQuota.remaining} من ${videoQuota.limit})`
                  : `Interactive Video Explainer (Remaining today: ${videoQuota.remaining} of ${videoQuota.limit})`}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'شرح شرائح تفاعلي مع صوت طبيعي بجودة استوديو (Gemini 3.8 TTS — 5 أصوات) وإمكانية التصدير كفيديو أو طباعة PDF.'
                  : 'Interactive slide explainer with studio-grade natural voice (Gemini 3.8 TTS — 5 voices), video export, and PDF handout.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!hasSource || videoLoading || videoQuota.remaining <= 0}
              onClick={() => void handleGenerateVideo(false)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-violet-600 px-5 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {videoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
              <span>
                {videoLoading
                  ? isAr
                    ? 'جارٍ إعداد الشرح والشرائح...'
                    : 'Building video slides...'
                  : videoQuota.remaining <= 0
                    ? isAr
                      ? 'انتهى الحد اليومي (0/2)'
                      : 'Daily Limit (0/2)'
                    : isAr
                      ? 'إنشاء فيديو الشرح'
                      : 'Generate Explainer'}
              </span>
            </button>
          </div>

          {videoLesson && (
            <StudioVideoPlayer
              lesson={videoLesson}
              isAr={isAr}
              defaultVoice={studioVoice}
              onVideoRendered={(url, name) => handleVideoRendered(url, name)}
            />
          )}
        </div>
      )}

      {/* ===== TAB 2: REAL HD DOWNLOADABLE VIDEO (.WEBM + STUDIO VOICE) ===== */}
      {tab === 'real-video' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-fuchsia-200 dark:border-fuchsia-900/70 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <h3 className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  <Film className="h-5 w-5 text-fuchsia-600 dark:text-fuchsia-400" />
                  <span>
                    {isAr ? 'إنتاج فيديو حقيقي بالصوت الطبيعي (HD 720p .webm)' : 'Real HD Narrated Video (720p .webm)'}
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {isAr
                    ? 'يحوّل شرح درسك إلى ملف فيديو حقيقي عالي الدقة (1280×720) مدمج فيه تعليق صوتي طبيعي بجودة استوديو (Gemini 3.8 TTS) جاهز للمشاهدة والتنزيل والمشاركة.'
                    : 'Renders your lesson into a real 1280×720 HD video file muxed with natural studio voiceover (Gemini 3.8 TTS), ready to play and download.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 h-10">
                  <Mic className="h-3.5 w-3.5 text-fuchsia-600 dark:text-fuchsia-400 shrink-0" />
                  <select
                    aria-label={isAr ? 'اختيار الصوت الطبيعي للفيديو' : 'Select studio voice'}
                    value={studioVoice}
                    onChange={(e) => setStudioVoice(e.target.value as StudioVoiceId)}
                    className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id} className="bg-white dark:bg-slate-900">
                        {isAr ? v.labelAr : v.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={realVideoRendering || videoLoading || (!videoLesson && (!hasSource || videoQuota.remaining <= 0))}
                  onClick={() => {
                    if (videoLesson) {
                      void handleRenderRealVideo(videoLesson);
                    } else {
                      void handleGenerateVideo(true);
                    }
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-fuchsia-600 px-5 text-xs font-bold text-white hover:bg-fuchsia-700 disabled:opacity-50 transition-colors"
                >
                  {realVideoRendering || videoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Film className="h-4 w-4" />
                  )}
                  <span>
                    {videoLoading
                      ? isAr
                        ? 'جارٍ إعداد السيناريو والشرائح...'
                        : 'Preparing script...'
                      : realVideoRendering
                        ? isAr
                          ? 'جارٍ تصوير الفيديو بالصوت...'
                          : 'Rendering video...'
                        : videoLesson
                          ? isAr
                            ? renderedVideo
                              ? 'إعادة الإنتاج بصوت جديد'
                              : 'إنتاج الفيديو الحقيقي الآن'
                            : renderedVideo
                              ? 'Re-render Video'
                              : 'Render Real Video'
                          : isAr
                            ? 'توليد الشرح والفيديو الحقيقي'
                            : 'Generate & Render Video'}
                  </span>
                </button>
              </div>
            </div>

            {realVideoRendering && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                  <span>{realVideoProgress.msg}</span>
                  <span className="font-math tabular-nums">{realVideoProgress.pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-fuchsia-600 transition-all duration-300"
                    style={{ width: `${Math.max(4, realVideoProgress.pct)}%` }}
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isAr
                ? 'ملاحظة: إنتاج فيديو سينمائي توليدي بصيغة MP4 (Gemini Omni) يتطلب مفتاح API مدفوع، لذلك يعمل هذا الخيار مجاناً لإنتاج فيديو حقيقي HD بالصوت الطبيعي.'
                : 'Note: Generative AI cinema MP4 (Gemini Omni) requires a paid API key, so this tab renders a real downloadable HD narrated video free.'}
            </p>
          </div>

          {renderedVideo && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm">
              <div className="bg-black">
                <video
                  controls
                  src={renderedVideo.url}
                  className="w-full max-h-[520px] mx-auto"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {renderedVideo.name}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {renderedVideo.durationSec ? `${renderedVideo.durationSec}s` : 'HD 1280×720'}
                    {renderedVideo.sizeBytes ? ` • ${formatFileSize(renderedVideo.sizeBytes)}` : ''}
                  </p>
                </div>
                <a
                  href={renderedVideo.url}
                  download={renderedVideo.name}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>{isAr ? 'تحميل الفيديو (.webm)' : 'Download Video (.webm)'}</span>
                </a>
              </div>
            </div>
          )}

          {!renderedVideo && !realVideoRendering && videoLesson && (
            <div className="rounded-2xl border border-dashed border-fuchsia-300 dark:border-fuchsia-800 bg-fuchsia-50/40 dark:bg-fuchsia-950/15 p-6 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {isAr
                  ? `سيناريو «${videoLesson.lessonTitle}» جاهز (${videoLesson.slides.length} شرائح)`
                  : `"${videoLesson.lessonTitle}" script is ready (${videoLesson.slides.length} slides)`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isAr
                  ? 'اختر نبرة الصوت واضغط «إنتاج الفيديو الحقيقي الآن» لمشاهدة الفيديو وتنزيله دون استهلاك محاولة إضافية.'
                  : 'Pick a studio voice and click "Render Real Video" to play and download it without using an extra daily credit.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ===== TAB 2: PRINTABLE 15 / 30 / 50 QUESTION QUIZ ===== */}
      {tab === 'quiz' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
                {([15, 30, 50] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuizCount(cnt)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                      quizCount === cnt
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cnt} {isAr ? 'سؤال' : 'Qs'}
                  </button>
                ))}
              </div>

              <select
                value={quizDifficulty}
                onChange={(e) => setQuizDifficulty(e.target.value as typeof quizDifficulty)}
                aria-label={isAr ? 'مستوى الصعوبة' : 'Difficulty'}
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="easy">{isAr ? 'سهل ومباشر' : 'Easy'}</option>
                <option value="mixed">{isAr ? 'متوازن (موصى به)' : 'Balanced'}</option>
                <option value="hard">{isAr ? 'تحدٍ وتحليل' : 'Challenging'}</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {quizQuestions.length > 0 && (
                <>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printIncludeKey}
                      onChange={(e) => setPrintIncludeKey(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600"
                    />
                    <span>{isAr ? 'مع مفتاح الحل' : 'Include key'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => printStudioQuiz(quizTitle, quizQuestions, isAr, printIncludeKey)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-sky-500"
                  >
                    <Printer className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <span>{isAr ? 'طباعة الاختبار / PDF' : 'Print / PDF'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={!hasSource || quizLoading}
                onClick={() => void handleGenerateQuiz()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-sky-600 px-5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50 transition-colors"
              >
                {quizLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
                <span>
                  {quizLoading
                    ? isAr
                      ? `جارٍ إعداد ${quizCount} سؤالاً...`
                      : `Generating ${quizCount} Qs...`
                    : isAr
                      ? `توليد اختبار (${quizCount} سؤالاً)`
                      : `Generate (${quizCount} Qs)`}
                </span>
              </button>
            </div>
          </div>

          {quizQuestions.length > 0 && (
            <div className="space-y-3">
              {/* Score / Progress Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {quizTitle}{' '}
                  <span className="font-math text-xs text-slate-500 tabular-nums">
                    ({quizQuestions.length} {isAr ? 'سؤال' : 'Qs'})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {quizSubmitted ? (
                    <>
                      <span className="rounded-lg bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 font-math text-xs font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums">
                        {isAr ? `الدرجة: ${quizScore} / ${quizQuestions.length}` : `Score: ${quizScore} / ${quizQuestions.length}`} (
                        {Math.round((quizScore / quizQuestions.length) * 100)}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowWrongOnly((w) => !w)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          showWrongOnly
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {showWrongOnly ? (isAr ? 'عرض الكل' : 'Show All') : isAr ? 'الأخطاء فقط' : 'Wrong Only'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                          setShowWrongOnly(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{isAr ? 'إعادة' : 'Retry'}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuizSubmitted(true)}
                      className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      {isAr ? 'تصحيح وإظهار النتيجة' : 'Submit & Grade'}
                    </button>
                  )}
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-3">
                {visibleQuizQuestions.map((q) => {
                  const globalIdx = quizQuestions.findIndex((x) => x.id === q.id);
                  const chosen = quizAnswers[q.id];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed flex-1">
                          <span className="font-math text-sky-600 dark:text-sky-400 me-1.5 tabular-nums">
                            {globalIdx + 1}.
                          </span>
                          {q.question}
                        </p>
                        <span className="shrink-0 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                          {q.topicTag}
                        </span>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oi) => {
                          const selected = chosen === oi;
                          const rightOpt = oi === q.correctIndex;
                          let cls =
                            'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 hover:border-sky-400';
                          if (quizSubmitted) {
                            if (rightOpt) {
                              cls =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-bold';
                            } else if (selected && !rightOpt) {
                              cls =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100';
                            }
                          } else if (selected) {
                            cls =
                              'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100 font-bold';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: oi }))
                              }
                              className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-start text-xs sm:text-sm transition-colors ${cls}`}
                            >
                              <span className="shrink-0 font-bold">({optLabels[oi]})</span>
                              <span className="flex-1">{opt}</span>
                              {quizSubmitted && rightOpt && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                              )}
                              {quizSubmitted && selected && !rightOpt && (
                                <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && q.explanation && (
                        <div
                          className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                            isCorrect
                              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
                              : 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          <strong>{isAr ? 'التفسير:' : 'Explanation:'}</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== TAB 3: NOTEBOOKLM-STYLE INTERACTIVE FLASHCARDS ===== */}
      {tab === 'flashcards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1">
              {([12, 18, 24] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setCardCount(cnt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                    cardCount === cnt
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {cnt} {isAr ? 'بطاقة' : 'cards'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {cards.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
                      setCardIndex(0);
                      setCardFlipped(false);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>{isAr ? 'خلط' : 'Shuffle'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => printStudioFlashcards(deckTitle, cards, isAr)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500"
                  >
                    <Printer className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{isAr ? 'طباعة البطاقات للقص' : 'Print Cards'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={!hasSource || cardsLoading}
                onClick={() => void handleGenerateFlashcards()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {cardsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
                <span>
                  {cardsLoading
                    ? isAr
                      ? 'جارٍ إعداد البطاقات...'
                      : 'Building flashcards...'
                    : isAr
                      ? 'إنشاء البطاقات التفاعلية'
                      : 'Generate Flashcards'}
                </span>
              </button>
            </div>
          </div>

          {cards.length > 0 && (
            <div className="space-y-4">
              {/* Filter & Progress */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: isAr ? `الكل (${cards.length})` : `All (${cards.length})` },
                      {
                        id: 'review',
                        label: isAr
                          ? `أحتاج مراجعة (${cards.filter((c) => cardStatus[c.id] === 'review').length})`
                          : `Review (${cards.filter((c) => cardStatus[c.id] === 'review').length})`,
                      },
                      { id: 'known', label: isAr ? `حفظتها (${knownCount})` : `Mastered (${knownCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setCardFilter(f.id);
                        setCardIndex(0);
                        setCardFlipped(false);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        cardFilter === f.id
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {isAr
                    ? `نسبة الإتقان: ${Math.round((knownCount / cards.length) * 100)}%`
                    : `Mastery: ${Math.round((knownCount / cards.length) * 100)}%`}
                </div>
              </div>

              {activeCard ? (
                <div className="space-y-3">
                  {/* Interactive Flip Card */}
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className={`w-full min-h-[260px] rounded-2xl border-2 p-6 sm:p-8 text-center flex flex-col items-center justify-center gap-4 shadow-sm transition-all cursor-pointer ${
                      cardFlipped
                        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-white hover:border-sky-400'
                    }`}
                  >
                    <span
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        cardFlipped
                          ? 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200'
                      }`}
                    >
                      {activeCard.category} • {cardFlipped ? (isAr ? 'الإجابة' : 'Answer') : isAr ? 'السؤال' : 'Prompt'}
                    </span>

                    <p className="text-lg sm:text-xl font-extrabold leading-relaxed max-w-2xl">
                      {cardFlipped ? activeCard.back : activeCard.front}
                    </p>

                    {cardFlipped && activeCard.tip && (
                      <div className="rounded-xl border border-amber-300/70 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200 max-w-xl">
                        💡 {activeCard.tip}
                      </div>
                    )}

                    <span className="text-[11px] text-slate-400">
                      {isAr ? 'اضغط على البطاقة أو زر المسافة لقلبها' : 'Click card or press Space to flip'}
                    </span>
                  </button>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cardIndex <= 0}
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIndex((i) => Math.max(0, i - 1));
                        }}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold disabled:opacity-40"
                      >
                        {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                        <span>{isAr ? 'السابقة' : 'Prev'}</span>
                      </button>

                      <span className="font-math text-xs font-bold text-slate-500 tabular-nums px-2">
                        {cardIndex + 1} / {filteredCards.length}
                      </span>

                      <button
                        type="button"
                        disabled={cardIndex >= filteredCards.length - 1}
                        onClick={() => {
                          setCardFlipped(false);
                          setCardIndex((i) => Math.min(filteredCards.length - 1, i + 1));
                        }}
                        className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-bold disabled:opacity-40"
                      >
                        <span>{isAr ? 'التالية' : 'Next'}</span>
                        {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCardStatus((prev) => ({ ...prev, [activeCard.id]: 'review' }));
                          setCardFlipped(false);
                          if (cardIndex < filteredCards.length - 1) setCardIndex((i) => i + 1);
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-3.5 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{isAr ? 'أحتاج مراجعة' : 'Need Review'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCardStatus((prev) => ({ ...prev, [activeCard.id]: 'known' }));
                          setCardFlipped(false);
                          if (cardIndex < filteredCards.length - 1) setCardIndex((i) => i + 1);
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isAr ? 'حفظتها' : 'Got It'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                  {isAr ? 'لا توجد بطاقات في هذا التصنيف حالياً.' : 'No cards in this filter yet.'}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
