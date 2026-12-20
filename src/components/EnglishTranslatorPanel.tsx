import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Camera,
  Check,
  Copy,
  History,
  Image as ImageIcon,
  Languages,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { LangCode } from '../types/math';

interface EnglishTranslatorPanelProps {
  lang: LangCode;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

type ToneMode = 'natural' | 'formal' | 'simple';

interface LangOption {
  code: string;
  labelAr: string;
  labelEn: string;
  speechLocale: string;
  dir: 'rtl' | 'ltr' | 'auto';
}

interface WordNote {
  word: string;
  meaning: string;
  pos: string;
  example: string;
}

interface TranslateResult {
  ok: boolean;
  detectedLanguage: string;
  detectedLangCode: string;
  extractedText: string;
  translatedText: string;
  pronunciationGuide: string;
  literalMeaning: string;
  grammarNote: string;
  alternatives: string[];
  wordNotes: WordNote[];
}

interface HistoryEntry {
  id: string;
  timestamp: number;
  sourceLang: string;
  targetLang: string;
  tone: ToneMode;
  sourcePreview: string;
  hasImage: boolean;
  result: TranslateResult;
}

// Safe minimal typings for Web Speech Recognition API
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const LANG_OPTIONS: LangOption[] = [
  { code: 'auto', labelAr: 'كشف تلقائي (أي لغة)', labelEn: 'Auto-detect (Any)', speechLocale: 'ar-SA', dir: 'auto' },
  { code: 'en', labelAr: 'الإنجليزية', labelEn: 'English', speechLocale: 'en-US', dir: 'ltr' },
  { code: 'ar', labelAr: 'العربية', labelEn: 'Arabic', speechLocale: 'ar-SA', dir: 'rtl' },
  { code: 'fr', labelAr: 'الفرنسية', labelEn: 'French', speechLocale: 'fr-FR', dir: 'ltr' },
  { code: 'de', labelAr: 'الألمانية', labelEn: 'German', speechLocale: 'de-DE', dir: 'ltr' },
  { code: 'es', labelAr: 'الإسبانية', labelEn: 'Spanish', speechLocale: 'es-ES', dir: 'ltr' },
  { code: 'tr', labelAr: 'التركية', labelEn: 'Turkish', speechLocale: 'tr-TR', dir: 'ltr' },
  { code: 'ur', labelAr: 'الأردية', labelEn: 'Urdu', speechLocale: 'ur-PK', dir: 'rtl' },
  { code: 'zh', labelAr: 'الصينية', labelEn: 'Chinese', speechLocale: 'zh-CN', dir: 'ltr' },
  { code: 'ja', labelAr: 'اليابانية', labelEn: 'Japanese', speechLocale: 'ja-JP', dir: 'ltr' },
  { code: 'ko', labelAr: 'الكورية', labelEn: 'Korean', speechLocale: 'ko-KR', dir: 'ltr' },
  { code: 'ru', labelAr: 'الروسية', labelEn: 'Russian', speechLocale: 'ru-RU', dir: 'ltr' },
  { code: 'it', labelAr: 'الإيطالية', labelEn: 'Italian', speechLocale: 'it-IT', dir: 'ltr' },
  { code: 'pt', labelAr: 'البرتغالية', labelEn: 'Portuguese', speechLocale: 'pt-BR', dir: 'ltr' },
  { code: 'hi', labelAr: 'الهندية', labelEn: 'Hindi', speechLocale: 'hi-IN', dir: 'ltr' },
  { code: 'fa', labelAr: 'الفارسية', labelEn: 'Persian', speechLocale: 'fa-IR', dir: 'rtl' },
];

const TARGET_OPTIONS = LANG_OPTIONS.filter((o) => o.code !== 'auto');

const LANG_BY_CODE = new Map(LANG_OPTIONS.map((o) => [o.code, o]));

const QUICK_SAMPLES: Array<{ labelAr: string; labelEn: string; text: string; src: string; tgt: string }> = [
  {
    labelAr: 'جملة عربية → إنجليزي',
    labelEn: 'Arabic → English',
    text: 'المثابرة والانضباط اليومي هما سر التفوق في الاختبارات الدراسية.',
    src: 'ar',
    tgt: 'en',
  },
  {
    labelAr: 'مصطلح إنجليزي → عربي',
    labelEn: 'English Idiom → Arabic',
    text: 'Practice makes progress, and every mistake is a stepping stone toward mastery.',
    src: 'en',
    tgt: 'ar',
  },
  {
    labelAr: 'فرنسي → إنجليزي',
    labelEn: 'French → English',
    text: "La connaissance est une richesse qui grandit lorsqu'on la partage.",
    src: 'auto',
    tgt: 'en',
  },
  {
    labelAr: 'كلمة أكاديمية',
    labelEn: 'Academic Word',
    text: 'Perseverance',
    src: 'en',
    tgt: 'ar',
  },
];

const HISTORY_KEY = 'duroos_tajheez_translator_hist_v1';
const MAX_HISTORY = 25;

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getSpeechLocale(code: string): string {
  return LANG_BY_CODE.get(code)?.speechLocale || 'en-US';
}

function isRtlCode(code: string): boolean {
  return LANG_BY_CODE.get(code)?.dir === 'rtl';
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
  } catch {
    // Ignore storage quota errors
  }
}

function compressImageToDataUrl(fileOrCanvas: File | HTMLCanvasElement): Promise<string> {
  return new Promise((resolve, reject) => {
    const drawAndExport = (src: HTMLImageElement | HTMLCanvasElement, w: number, h: number) => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(w, h, 1));
      const tw = Math.max(1, Math.round(w * scale));
      const th = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = tw;
      canvas.height = th;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, tw, th);
      ctx.drawImage(src, 0, 0, tw, th);

      // Step down quality if payload exceeds ~1.35MB raw chars (safely under 2MB JSON envelope)
      let quality = 0.82;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 1_450_000 && quality > 0.45) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(dataUrl);
    };

    if (fileOrCanvas instanceof HTMLCanvasElement) {
      drawAndExport(fileOrCanvas, fileOrCanvas.width, fileOrCanvas.height);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => drawAndExport(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(fileOrCanvas);
  });
}

export const EnglishTranslatorPanel: React.FC<EnglishTranslatorPanelProps> = ({
  lang,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';

  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('en');
  const [tone, setTone] = useState<ToneMode>('natural');
  const [inputText, setInputText] = useState<string>('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranslateResult | null>(null);

  // Copy feedback keyed by label
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Audio playback (Text-to-Speech)
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Microphone input (Speech-to-Text)
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimText, setInterimText] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextBeforeMicRef = useRef<string>('');

  // Camera modal
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);

  // Persistent History
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const hasSpeechRecognition = useMemo(() => Boolean(getSpeechCtor()), []);
  const hasSpeechSynthesis = useMemo(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    []
  );

  // Load browser TTS voices
  useEffect(() => {
    if (!hasSpeechSynthesis) return;
    const syncVoices = () => {
      try {
        setVoices(window.speechSynthesis.getVoices());
      } catch {
        // Ignore
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    };
  }, [hasSpeechSynthesis]);

  // Cleanup mic & camera on unmount
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    setIsListening(false);
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
      stopListening();
    };
  }, [stopCameraStream, stopListening]);

  // Start camera stream when modal opens or facingMode changes
  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }
    let cancelled = false;
    const startCamera = async () => {
      setCameraError(null);
      stopCameraStream();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          isAr
            ? 'الكاميرا المباشرة غير متاحة في هذا المتصفح. يمكنك استخدام خيار التقاط أو رفع صورة من الجهاز.'
            : 'Live camera is unavailable in this browser. Please use photo upload/capture from device.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            isAr
              ? 'تعذّر الوصول إلى الكاميرا. تأكد من السماح بالإذن أو اختر صورة من جهازك.'
              : 'Could not access the camera. Allow permission or choose an image from your device.'
          );
        }
      }
    };
    void startCamera();
    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, facingMode, isAr, stopCameraStream]);

  const stopSpeaking = useCallback(() => {
    if (!hasSpeechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    setSpeakingKey(null);
  }, [hasSpeechSynthesis]);

  const speakText = useCallback(
    (text: string, langCode: string, key: string) => {
      const clean = text.trim();
      if (!clean) return;
      if (!hasSpeechSynthesis) {
        setError(
          isAr
            ? 'ميزة النطق الصوتي غير مدعومة في هذا المتصفح.'
            : 'Text-to-speech is not supported in this browser.'
        );
        return;
      }
      if (speakingKey === key) {
        stopSpeaking();
        return;
      }
      stopSpeaking();
      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        const locale = getSpeechLocale(langCode);
        utterance.lang = locale;
        utterance.rate = speechRate;
        const langPrefix = locale.split('-')[0].toLowerCase();
        const exactVoice = voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
        const prefixVoice = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
        if (exactVoice || prefixVoice) {
          utterance.voice = exactVoice || prefixVoice || null;
        }
        utterance.onend = () => setSpeakingKey((cur) => (cur === key ? null : cur));
        utterance.onerror = () => setSpeakingKey((cur) => (cur === key ? null : cur));
        setSpeakingKey(key);
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingKey(null);
      }
    },
    [hasSpeechSynthesis, isAr, speakingKey, speechRate, stopSpeaking, voices]
  );

  const handleCopy = useCallback((text: string, key: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
      },
      () => {}
    );
  }, []);

  const handleSwapLanguages = () => {
    if (sourceLang === 'auto') {
      const detected = result?.detectedLangCode;
      const nextTarget = detected && detected !== 'auto' && LANG_BY_CODE.has(detected) ? detected : targetLang === 'en' ? 'ar' : 'en';
      setSourceLang(targetLang);
      setTargetLang(nextTarget === targetLang ? (targetLang === 'en' ? 'ar' : 'en') : nextTarget);
    } else {
      const prevSrc = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(prevSrc);
    }
    if (result?.translatedText) {
      setInputText(result.translatedText);
      setImageDataUrl(null);
      setResult(null);
    }
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
      return;
    }
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setError(
        isAr
          ? 'ميزة الإدخال الصوتي عبر الميكروفون غير مدعومة في هذا المتصفح (جرّب Chrome أو Edge أو Safari).'
          : 'Microphone speech input is not supported in this browser (try Chrome, Edge, or Safari).'
      );
      return;
    }
    stopSpeaking();
    setError(null);
    try {
      const recognition = new Ctor();
      // If source is auto, use current interface locale or Arabic/English based on target
      const micCode = sourceLang === 'auto' ? (targetLang === 'ar' ? 'en' : 'ar') : sourceLang;
      recognition.lang = getSpeechLocale(micCode);
      recognition.continuous = true;
      recognition.interimResults = true;
      baseTextBeforeMicRef.current = inputText.trim();

      let finalAcc = '';
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalAcc += `${piece} `;
          } else {
            interim += piece;
          }
        }
        const combined = [baseTextBeforeMicRef.current, finalAcc.trim()].filter(Boolean).join(' ');
        setInputText(combined);
        setInterimText(interim.trim());
      };

      recognition.onerror = (event) => {
        const code = event.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError(
            isAr
              ? 'تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.'
              : 'Microphone permission was denied. Please allow microphone access in browser settings.'
          );
        } else if (code === 'no-speech') {
          setError(
            isAr ? 'لم يتم التقاط أي صوت. حاول التحدث بوضوح.' : 'No speech detected. Please try speaking clearly.'
          );
        } else if (code !== 'aborted') {
          setError(
            isAr ? 'تعذّر إكمال التسجيل الصوتي، حاول مرة أخرى.' : 'Could not complete voice recognition, please retry.'
          );
        }
        stopListening();
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setError(
        isAr ? 'تعذّر تشغيل الميكروفون في هذا المتصفح.' : 'Could not start the microphone in this browser.'
      );
      setIsListening(false);
    }
  };

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
      setError(
        isAr
          ? 'يُسمح فقط برفع الصور بصيغ PNG أو JPEG أو WEBP أو GIF.'
          : 'Only PNG, JPEG, WEBP, or GIF images are supported.'
      );
      return;
    }
    setError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
    } catch {
      setError(isAr ? 'تعذّر قراءة الصورة المرفقة.' : 'Could not read the attached image.');
    }
  };

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const compressed = await compressImageToDataUrl(canvas);
      setImageDataUrl(compressed);
      setCameraOpen(false);
    } catch {
      setCameraError(isAr ? 'تعذّر التقاط الصورة.' : 'Could not capture photo.');
    }
  };

  const handleTranslate = async () => {
    if (isListening) stopListening();
    if (!inputText.trim() && !imageDataUrl) {
      setError(
        isAr
          ? 'يرجى كتابة كلمة أو جملة، أو التحدث بالميكروفون، أو تصوير/رفع صورة.'
          : 'Please enter text, speak via microphone, or capture/upload an image.'
      );
      return;
    }
    setLoading(true);
    setError(null);
    stopSpeaking();
    try {
      const resp = await fetch(apiUrl('/api/ai/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText.trim(),
          imageDataUrl: imageDataUrl || undefined,
          sourceLang,
          targetLang,
          tone,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : isAr
              ? 'تعذّرت الترجمة حالياً. حاول مرة أخرى.'
              : 'Translation failed. Please try again.'
        );
      }

      const translated: TranslateResult = {
        ok: true,
        detectedLanguage: String(data.detectedLanguage || ''),
        detectedLangCode: String(data.detectedLangCode || sourceLang),
        extractedText: String(data.extractedText || ''),
        translatedText: String(data.translatedText || ''),
        pronunciationGuide: String(data.pronunciationGuide || ''),
        literalMeaning: String(data.literalMeaning || ''),
        grammarNote: String(data.grammarNote || ''),
        alternatives: Array.isArray(data.alternatives) ? data.alternatives.map(String).filter(Boolean) : [],
        wordNotes: Array.isArray(data.wordNotes)
          ? data.wordNotes
              .filter((w: unknown): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
              .map((w: Record<string, unknown>) => ({
                word: String(w.word || ''),
                meaning: String(w.meaning || ''),
                pos: String(w.pos || ''),
                example: String(w.example || ''),
              }))
              .filter((w: WordNote) => w.word && w.meaning)
          : [],
      };
      setResult(translated);

      const preview = (inputText.trim() || translated.extractedText || '').slice(0, 80);
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        sourceLang: translated.detectedLangCode || sourceLang,
        targetLang:
          sourceLang === 'auto' && translated.detectedLangCode === targetLang && targetLang !== 'ar'
            ? 'ar'
            : targetLang,
        tone,
        sourcePreview: preview,
        hasImage: Boolean(imageDataUrl),
        result: translated,
      };
      const updated = [entry, ...history].slice(0, MAX_HISTORY);
      setHistory(updated);
      saveHistory(updated);

      onRecordHistory?.(
        isAr ? 'المترجم الذكي' : 'Smart Translator',
        preview || (isAr ? 'صورة مترجمة' : 'Translated image'),
        translated.translatedText.slice(0, 140)
      );
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الاتصال بخدمة الترجمة.'
            : 'An error occurred while contacting the translation service.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    stopListening();
    stopSpeaking();
    setInputText('');
    setImageDataUrl(null);
    setResult(null);
    setError(null);
    setInterimText('');
  };

  const handleDeleteHistory = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    saveHistory(next);
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    saveHistory([]);
  };

  // Effective output language code (accounts for server bidirectional rule when auto+en -> ar)
  const effectiveTargetCode = useMemo(() => {
    if (!result) return targetLang;
    if (sourceLang === 'auto' && result.detectedLangCode === targetLang && targetLang !== 'ar') {
      return 'ar';
    }
    return targetLang;
  }, [result, sourceLang, targetLang]);

  const effectiveSourceCode = useMemo(() => {
    if (result?.detectedLangCode && result.detectedLangCode !== 'auto') {
      return result.detectedLangCode;
    }
    return sourceLang === 'auto' ? 'ar' : sourceLang;
  }, [result, sourceLang]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-gradient-to-l from-emerald-50 via-teal-50/60 to-white dark:from-emerald-950/30 dark:via-teal-950/20 dark:to-[#111827] p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-base sm:text-lg">
              <Languages className="h-5 w-5" />
              <span>
                {isAr
                  ? 'المترجم الذكي متعدد اللغات (نص • تصوير • ميكروفون • نطق)'
                  : 'Smart Multilingual Translator (Text • Camera • Voice • Audio)'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {isAr
                ? 'ترجم الكلمات والمصطلحات والجمل والفقرات من أي لغة إلى الإنجليزية والعكس، مع تصوير النصوص من الكاميرا أو رفع صورة، والتحدث بالميكروفون، والاستماع للنطق الصحيح مع تحليل قواعدي ومفردات مساعدة.'
                : 'Translate words, idioms, sentences, and paragraphs from any language to English and vice versa — with live camera OCR, image upload, microphone speech input, and text-to-speech pronunciation.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                showHistory
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>
                {isAr ? `السجل (${history.length})` : `History (${history.length})`}
              </span>
            </button>
          </div>
        </div>

        {/* Quick Sample Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {isAr ? 'جرّب سريعاً:' : 'Try:'}
          </span>
          {QUICK_SAMPLES.map((sample) => (
            <button
              key={sample.labelEn}
              type="button"
              onClick={() => {
                setSourceLang(sample.src);
                setTargetLang(sample.tgt);
                setInputText(sample.text);
                setImageDataUrl(null);
                setError(null);
              }}
              className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-white/80 dark:bg-slate-900/70 px-2.5 py-1 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40 transition"
            >
              {isAr ? sample.labelAr : sample.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Main Translator Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        {/* Language Pair & Tone Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_auto] gap-2.5 items-end">
          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isAr ? 'من اللغة' : 'From language'}
            </span>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {LANG_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {isAr ? `${opt.labelAr} (${opt.labelEn})` : `${opt.labelEn} (${opt.labelAr})`}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleSwapLanguages}
            title={isAr ? 'تبديل اللغتين' : 'Swap languages'}
            className="inline-flex h-[38px] items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <label className="space-y-1">
            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isAr ? 'إلى اللغة' : 'To language'}
            </span>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {TARGET_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {isAr ? `${opt.labelAr} (${opt.labelEn})` : `${opt.labelEn} (${opt.labelAr})`}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1">
            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isAr ? 'الأسلوب' : 'Tone'}
            </span>
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-0.5">
              {(
                [
                  { id: 'natural', ar: 'طبيعي', en: 'Natural' },
                  { id: 'formal', ar: 'رسمي', en: 'Formal' },
                  { id: 'simple', ar: 'مبسّط', en: 'Simple' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTone(item.id)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    tone === item.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'
                  }`}
                >
                  {isAr ? item.ar : item.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Input Box & Multimodal Tools */}
        <div className="space-y-2.5">
          <div className="relative">
            <textarea
              dir="auto"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleTranslate();
                }
              }}
              rows={4}
              placeholder={
                isAr
                  ? 'اكتب كلمة أو جملة أو فقرة بأي لغة... أو اضغط على الميكروفون للتحدث أو الكاميرا لتصوير نص.'
                  : 'Type a word, sentence, or paragraph in any language... or use Mic / Camera below.'
              }
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 p-3.5 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-y"
            />
            {isListening && (
              <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 text-xs text-rose-700 dark:text-rose-300">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                <span className="font-semibold">
                  {isAr ? 'جاري الاستماع إلى صوتك...' : 'Listening to your voice...'}
                </span>
                {interimText && <span className="italic opacity-80 truncate">{interimText}</span>}
              </div>
            )}
          </div>

          {/* Attached Image Preview */}
          {imageDataUrl && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
              <img
                src={imageDataUrl}
                alt={isAr ? 'الصورة المرفقة للترجمة' : 'Attached image for translation'}
                className="h-20 w-24 rounded-lg border border-slate-300 dark:border-slate-700 object-cover bg-white"
              />
              <div className="flex-1 min-w-[160px] space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  <ImageIcon className="h-4 w-4" />
                  <span>
                    {isAr ? 'صورة جاهزة للاستخراج والترجمة' : 'Image ready for OCR & translation'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isAr
                    ? 'اضغط «ترجمة الآن» ليقرأ النظام النص من الصورة ويترجمه بدقة.'
                    : 'Click "Translate Now" to extract text from the image and translate it.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImageDataUrl(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <X className="h-3.5 w-3.5" />
                <span>{isAr ? 'إزالة' : 'Remove'}</span>
              </button>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Mic button */}
              <button
                type="button"
                onClick={handleToggleMic}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  isListening
                    ? 'border-rose-600 bg-rose-600 text-white animate-pulse'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300'
                }`}
                title={
                  hasSpeechRecognition
                    ? isAr
                      ? 'تحدث بالميكروفون'
                      : 'Speak via microphone'
                    : isAr
                      ? 'قد لا يدعم متصفحك الإدخال الصوتي'
                      : 'Voice input may not be supported'
                }
              >
                {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>
                  {isListening
                    ? isAr
                      ? 'إيقاف الميكروفون'
                      : 'Stop Mic'
                    : isAr
                      ? 'نطق بالميكروفون'
                      : 'Voice Input'}
                </span>
              </button>

              {/* Camera capture button */}
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 transition"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{isAr ? 'تصوير نص' : 'Camera Scan'}</span>
              </button>

              {/* Upload Image button */}
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 transition"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isAr ? 'رفع صورة' : 'Upload Image'}</span>
              </button>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  void handleFileSelected(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <input
                ref={cameraFallbackInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  void handleFileSelected(e.target.files?.[0]);
                  e.target.value = '';
                  setCameraOpen(false);
                }}
              />

              {/* Speak Source button */}
              <button
                type="button"
                disabled={!inputText.trim()}
                onClick={() => speakText(inputText, effectiveSourceCode, 'source')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition disabled:opacity-40 ${
                  speakingKey === 'source'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-500'
                }`}
              >
                {speakingKey === 'source' ? (
                  <Square className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
                <span>{isAr ? 'نطق النص' : 'Listen'}</span>
              </button>

              {/* Copy Source */}
              <button
                type="button"
                disabled={!inputText.trim()}
                onClick={() => handleCopy(inputText, 'source')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 disabled:opacity-40"
              >
                {copiedKey === 'source' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>

              {/* Clear */}
              {(inputText || imageDataUrl || result) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isAr ? 'مسح' : 'Clear'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Speed selector */}
              <div className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300">
                <span>{isAr ? 'سرعة النطق:' : 'Speed:'}</span>
                {[0.75, 1, 1.25].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setSpeechRate(rate)}
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      speechRate === rate
                        ? 'bg-indigo-600 text-white'
                        : 'hover:text-indigo-600 dark:hover:text-indigo-400'
                    }`}
                  >
                    {rate}×
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleTranslate()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>{loading ? (isAr ? 'جاري الترجمة...' : 'Translating...') : isAr ? 'ترجمة الآن' : 'Translate Now'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Translation Results */}
      {result && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                <Languages className="h-3.5 w-3.5" />
                <span>
                  {isAr ? 'اللغة المكتشفة:' : 'Detected:'} {result.detectedLanguage || effectiveSourceCode}
                </span>
              </span>
              <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                → {isAr ? LANG_BY_CODE.get(effectiveTargetCode)?.labelAr : LANG_BY_CODE.get(effectiveTargetCode)?.labelEn}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => speakText(result.translatedText, effectiveTargetCode, 'translated')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  speakingKey === 'translated'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50'
                }`}
              >
                {speakingKey === 'translated' ? (
                  <Square className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {speakingKey === 'translated'
                    ? isAr
                      ? 'إيقاف النطق'
                      : 'Stop'
                    : isAr
                      ? 'استمع للنطق'
                      : 'Listen'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(result.translatedText, 'translated')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500"
              >
                {copiedKey === 'translated' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{isAr ? 'نسخ' : 'Copy'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Extracted Text (when image was scanned) */}
          {result.extractedText && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  {isAr ? 'النص المستخرج من الصورة (OCR):' : 'Extracted Text from Image (OCR):'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => speakText(result.extractedText, effectiveSourceCode, 'extracted')}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>{isAr ? 'نطق' : 'Speak'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(result.extractedText, 'extracted')}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {copiedKey === 'extracted' ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
              <p
                dir={isRtlCode(effectiveSourceCode) ? 'rtl' : 'auto'}
                className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed"
              >
                {result.extractedText}
              </p>
            </div>
          )}

          {/* Main Translated Text */}
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2">
            <p
              dir={isRtlCode(effectiveTargetCode) ? 'rtl' : 'ltr'}
              className="text-base sm:text-xl font-bold text-slate-900 dark:text-white whitespace-pre-line leading-relaxed"
            >
              {result.translatedText}
            </p>
            {result.pronunciationGuide && (
              <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-200/90 border-t border-emerald-200/70 dark:border-emerald-800/50 pt-2">
                <span className="font-bold">{isAr ? 'دليل النطق: ' : 'Pronunciation: '}</span>
                <span dir="auto">{result.pronunciationGuide}</span>
              </p>
            )}
          </div>

          {/* Literal Meaning & Grammar Note */}
          {(result.literalMeaning || result.grammarNote) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.literalMeaning && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {isAr ? 'المعنى الحرفي' : 'Literal Meaning'}
                  </div>
                  <p dir="auto" className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {result.literalMeaning}
                  </p>
                </div>
              )}
              {result.grammarNote && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1">
                  <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    {isAr ? 'ملاحظة لغوية وقواعدية' : 'Grammar & Nuance Note'}
                  </div>
                  <p dir="auto" className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {result.grammarNote}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Alternative Phrasings */}
          {result.alternatives.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {isAr ? 'صياغات وترجمات بديلة' : 'Alternative Phrasings'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {result.alternatives.map((alt, idx) => (
                  <div
                    key={`${idx}-${alt.slice(0, 12)}`}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3 py-2"
                  >
                    <span dir={isRtlCode(effectiveTargetCode) ? 'rtl' : 'ltr'} className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {alt}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakText(alt, effectiveTargetCode, `alt-${idx}`)}
                        className="rounded p-1 text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-indigo-900/40"
                        title={isAr ? 'نطق' : 'Speak'}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(alt, `alt-${idx}`)}
                        className="rounded p-1 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700 dark:hover:bg-emerald-900/40"
                        title={isAr ? 'نسخ' : 'Copy'}
                      >
                        {copiedKey === `alt-${idx}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Vocabulary Notes */}
          {result.wordNotes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                <span>{isAr ? 'شرح أهم الكلمات والمفردات' : 'Key Vocabulary Breakdown'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {result.wordNotes.map((w, idx) => (
                  <div
                    key={`${w.word}-${idx}`}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-sm text-emerald-700 dark:text-emerald-300 truncate" dir="auto">
                          {w.word}
                        </span>
                        {w.pos && (
                          <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {w.pos}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakText(w.word, /[a-z]/i.test(w.word) ? 'en' : effectiveSourceCode, `word-${idx}`)}
                        className={`shrink-0 rounded-md p-1 transition ${
                          speakingKey === `word-${idx}`
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-indigo-900/40'
                        }`}
                        title={isAr ? 'نطق الكلمة' : 'Pronounce word'}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p dir="auto" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {w.meaning}
                    </p>
                    {w.example && (
                      <p dir="ltr" className="text-[11px] italic text-slate-500 dark:text-slate-400 leading-relaxed">
                        “{w.example}”
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Translation History */}
      {showHistory && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
              <History className="h-4 w-4 text-emerald-600" />
              <span>{isAr ? 'سجل الترجمات المحفوظة' : 'Saved Translation History'}</span>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllHistory}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3 w-3" />
                <span>{isAr ? 'مسح السجل' : 'Clear All'}</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              {isAr ? 'لا توجد ترجمات محفوظة بعد.' : 'No saved translations yet.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSourceLang(item.sourceLang || 'auto');
                      setTargetLang(item.targetLang || 'en');
                      setTone(item.tone);
                      setInputText(item.result.extractedText || item.sourcePreview);
                      setImageDataUrl(null);
                      setResult(item.result);
                    }}
                    className="flex-1 min-w-[200px] text-start space-y-0.5 hover:opacity-80"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.hasImage && <Camera className="h-3 w-3 text-emerald-600" />}
                      <span>
                        {item.result.detectedLanguage || item.sourceLang} →{' '}
                        {isAr ? LANG_BY_CODE.get(item.targetLang)?.labelAr : LANG_BY_CODE.get(item.targetLang)?.labelEn}
                      </span>
                    </div>
                    <div dir="auto" className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {item.sourcePreview || (isAr ? 'صورة مترجمة' : 'Translated image')}
                    </div>
                    <div dir="auto" className="text-xs text-emerald-700 dark:text-emerald-300 truncate">
                      {item.result.translatedText}
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakText(item.result.translatedText, item.targetLang, `hist-${item.id}`)}
                      className="rounded p-1.5 text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 dark:hover:bg-indigo-900/40"
                      title={isAr ? 'نطق' : 'Speak'}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(item.id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-900/40"
                      title={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Camera className="h-4 w-4 text-emerald-400" />
                <span>{isAr ? 'تصوير النص للترجمة الفورية' : 'Scan Text with Camera'}</span>
              </div>
              <button
                type="button"
                onClick={() => setCameraOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative bg-black aspect-[4/3] flex items-center justify-center">
              {cameraError ? (
                <div className="px-6 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-rose-300 leading-relaxed">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => cameraFallbackInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{isAr ? 'فتح كاميرا الجهاز / اختيار صورة' : 'Open Device Camera / Pick Image'}</span>
                  </button>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-4 py-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  {isAr ? 'تبديل الكاميرا' : 'Switch Camera'}
                </button>
                <button
                  type="button"
                  onClick={() => cameraFallbackInputRef.current?.click()}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                >
                  {isAr ? 'اختر من المعرض' : 'From Gallery'}
                </button>
              </div>
              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={() => void handleCapturePhoto()}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                <Camera className="h-4 w-4" />
                <span>{isAr ? 'التقاط الصورة' : 'Capture Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
