import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, Eraser, ImagePlus, Loader2, Send, X } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  buildVerifiedMathContext,
  tryBuildDirectTrigTableResponse,
} from '../utils/trigQueryResponder';
import { isSafeDiagramPayload, renderDiagramToPng } from '../utils/diagramRenderer';
import type { AiChatMessage, DiagramQuota, LangCode } from '../types/math';
import { AiRichResponse } from './AiRichResponse';

const DIAGRAM_LIMIT_DEFAULT = 4;
const DIAGRAM_QUOTA_STORAGE_KEY = 'mathpro_ai_diagram_quota_v1';
const DIAGRAM_AUTO_STORAGE_KEY = 'mathpro_ai_diagram_auto_v1';
const SAFE_PNG_DATA_URL_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readLocalDiagramQuota(): DiagramQuota {
  const today = getTodayUtcKey();
  try {
    const raw = localStorage.getItem(DIAGRAM_QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const rec = parsed as Record<string, unknown>;
        if (rec.date === today && typeof rec.used === 'number' && Number.isInteger(rec.used)) {
          const used = Math.max(0, Math.min(DIAGRAM_LIMIT_DEFAULT, rec.used));
          return {
            limit: DIAGRAM_LIMIT_DEFAULT,
            used,
            remaining: DIAGRAM_LIMIT_DEFAULT - used,
            resetDate: `${today}T23:59:59Z`,
          };
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    limit: DIAGRAM_LIMIT_DEFAULT,
    used: 0,
    remaining: DIAGRAM_LIMIT_DEFAULT,
    resetDate: `${today}T23:59:59Z`,
  };
}

function saveLocalDiagramQuota(q: DiagramQuota) {
  try {
    localStorage.setItem(
      DIAGRAM_QUOTA_STORAGE_KEY,
      JSON.stringify({ date: getTodayUtcKey(), used: Math.max(0, Math.min(q.limit, q.used)) })
    );
  } catch {
    // ignore storage errors
  }
}

interface AiSolverModuleProps {
  defaultLang: LangCode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const AiSolverModule: React.FC<AiSolverModuleProps> = ({
  defaultLang,
  onRecordHistory,
}) => {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'مرحباً بك في المحلل الرياضي الذكي. اكتب أي مسألة (معادلة، تبسيط جبر، تفاضل، هندسة، أو مسألة لفظية) أو التقط صورة واضحة للمسألة وسأقدم لك الحل الدقيق خطوة بخطوة بشكل فوري.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [aiLang, setAiLang] = useState<LangCode>(defaultLang);
  const [mode, setMode] = useState<'solve' | 'simplify' | 'verify' | 'study_hint'>('solve');
  const [speed, setSpeed] = useState<'fast' | 'deep'>('fast');
  const [imagePreview, setImagePreview] = useState<{ dataUrl: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [autoDiagram, setAutoDiagram] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DIAGRAM_AUTO_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [diagramQuota, setDiagramQuota] = useState<DiagramQuota>(() => readLocalDiagramQuota());
  const [diagramNotice, setDiagramNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DIAGRAM_AUTO_STORAGE_KEY, autoDiagram ? 'true' : 'false');
    } catch {
      // ignore
    }
  }, [autoDiagram]);

  useEffect(() => {
    let active = true;
    const syncQuota = async () => {
      try {
        const res = await fetch(apiUrl('/api/ai/diagram-quota'));
        if (!res.ok) return;
        const ctype = res.headers.get('content-type') || '';
        if (!ctype.includes('application/json')) return;
        const j = (await res.json()) as Partial<DiagramQuota> & { ok?: boolean };
        if (
          active &&
          j.ok &&
          typeof j.limit === 'number' &&
          typeof j.used === 'number' &&
          typeof j.remaining === 'number'
        ) {
          const synced: DiagramQuota = {
            limit: j.limit,
            used: j.used,
            remaining: j.remaining,
            resetDate: typeof j.resetDate === 'string' ? j.resetDate : `${getTodayUtcKey()}T23:59:59Z`,
          };
          setDiagramQuota(synced);
          saveLocalDiagramQuota(synced);
        }
      } catch {
        // Offline / static host: keep local quota view cleanly
      }
    };
    syncQuota();
    return () => {
      active = false;
    };
  }, []);

  const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
  const MAX_IMAGE_BYTES = Math.floor(1.4 * 1024 * 1024);
  const RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

  const verifyClientMagicBytes = async (file: File): Promise<boolean> => {
    try {
      const buf = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (buf.length < 8) return false;
      if (file.type === 'image/png') {
        return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      }
      if (file.type === 'image/jpeg') {
        return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      }
      if (file.type === 'image/gif') {
        return buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38;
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
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: 'يُسمح فقط برفع الصور القياسية (PNG, JPEG, WEBP, GIF).',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: 'حجم الصورة يتجاوز الحد الأقصى المسموح (1.4 ميجابايت للصورة، وبحد أقصى 2 ميجابايت للطلب).',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
      e.target.value = '';
      return;
    }
    const validHeader = await verifyClientMagicBytes(file);
    if (!validHeader) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: 'تعذر التحقق من سلامة ملف الصورة أو أن محتواه لا يطابق صيغ الصور القياسية.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string' && RASTER_DATA_URL_RE.test(dataUrl)) {
        setImagePreview({ dataUrl, name: file.name.slice(0, 80) });
      }
    };
    reader.readAsDataURL(file);
  };

  const requestDiagramForMessage = async (
    targetMsgId: string,
    problemPrompt: string,
    solutionText: string,
    force: boolean
  ) => {
    if (!problemPrompt.trim()) return;
    if (diagramQuota.remaining <= 0) {
      setDiagramNotice(`تم استهلاك الحد اليومي لتوليد الصور (${diagramQuota.limit}/${diagramQuota.limit}). يتجدد غداً تلقائياً.`);
      return;
    }

    setDiagramNotice(null);
    setMessages((prev) =>
      prev.map((m) => (m.id === targetMsgId ? { ...m, diagramLoading: true } : m))
    );

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(new Error('DIAGRAM_TIMEOUT')),
        45_000
      );
      let res: globalThis.Response;
      try {
        res = await fetch(apiUrl('/api/ai/diagram'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: problemPrompt.slice(0, 2000),
            solutionContext: solutionText.slice(0, 1500),
            lang: aiLang,
            force,
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (res.status === 404 || res.status === 405) {
        if (force) {
          setDiagramNotice(
            'توليد الرسوم الذكية يحتاج إلى خادم خلفي لحماية مفتاح الـ API؛ هذه النسخة تعمل كملفات ثابتة بدون خادم (مثل GitHub Pages).'
          );
        }
        return;
      }

      const respType = res.headers.get('content-type') || '';
      if (!respType.includes('application/json')) {
        if (force) {
          setDiagramNotice('تعذر الوصول إلى خدمة توليد الرسوم على هذا الرابط.');
        }
        return;
      }

      const payload = (await res.json()) as {
        ok?: boolean;
        needed?: boolean;
        reason?: string;
        diagram?: unknown;
        quota?: DiagramQuota;
        error?: string;
      };

      if (payload.quota) {
        setDiagramQuota(payload.quota);
        saveLocalDiagramQuota(payload.quota);
      }

      if (!res.ok) {
        if (force && payload.error) {
          setDiagramNotice(payload.error);
        }
        return;
      }

      if (!payload.needed || !payload.diagram) {
        if (force) {
          setDiagramNotice(payload.reason || 'هذا السؤال لا يحتاج إلى رسم توضيحي.');
        }
        return;
      }

      const validSpec = isSafeDiagramPayload(payload.diagram);
      if (!validSpec) return;

      const pngDataUrl = renderDiagramToPng(validSpec);
      if (!pngDataUrl) return;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === targetMsgId
            ? {
                ...m,
                diagramImageUrl: pngDataUrl,
                diagramTitle: validSpec.title,
                diagramSubtitle: validSpec.subtitle || payload.reason,
              }
            : m
        )
      );
      setTimeout(() => feedEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (diagramErr) {
      if (force) {
        const rawMsg = diagramErr instanceof Error ? diagramErr.message : '';
        const isAbort =
          rawMsg === 'DIAGRAM_TIMEOUT' ||
          /abort/i.test(rawMsg) ||
          (diagramErr instanceof DOMException && diagramErr.name === 'AbortError');
        setDiagramNotice(
          isAbort
            ? 'انتهت مهلة توليد الرسم التوضيحي. يرجى المحاولة مرة أخرى.'
            : 'تعذر الاتصال بخدمة توليد الرسوم حالياً.'
        );
      }
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === targetMsgId ? { ...m, diagramLoading: false } : m))
      );
    }
  };

  const sendMessage = async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt && !imagePreview) return;
    if (loading) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: AiChatMessage = {
      id: String(Date.now()),
      role: 'user',
      text: cleanPrompt || 'حل المسألة الموضحة في الصورة',
      imageDataUrl: imagePreview?.dataUrl,
      lang: aiLang,
      mode,
      timestamp: nowTime,
    };

    const assistantMsgId = String(Date.now() + 1);
    const placeholderAiMsg: AiChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      lang: aiLang,
      timestamp: nowTime,
    };

    setMessages((prev) => [...prev, userMsg, placeholderAiMsg]);
    setPrompt('');
    const sentImage = imagePreview?.dataUrl;
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    setTimeout(() => feedEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);

    try {
      const directTrigAnswer = !sentImage && cleanPrompt
        ? tryBuildDirectTrigTableResponse(cleanPrompt)
        : null;

      if (directTrigAnswer) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, text: directTrigAnswer } : m))
        );
        onRecordHistory(
          'الذكاء الاصطناعي AI',
          userMsg.text.slice(0, 60),
          'تم عرض القيم المثلثية الدقيقة مباشرة من الجدول المدمج (0 – 1000)'
        );
        return;
      }

      const verifiedMathContext = cleanPrompt ? buildVerifiedMathContext(cleanPrompt) : '';

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .slice(-3)
        .map((m) => ({ role: m.role, text: m.text }));

      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(new Error('REQUEST_TIMEOUT')),
        60_000
      );

      let accumulated = '';
      try {
        const response = await fetch(apiUrl('/api/ai/solve-stream'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: cleanPrompt,
            imageDataUrl: sentImage,
            lang: aiLang,
            mode,
            speed,
            history: historyPayload,
            verifiedMathContext,
          }),
        });

        if (!response.ok || !response.body) {
          if (response.status === 404 || response.status === 405) {
            throw new Error(
              'المحلل الذكي يعتمد على خادم خلفي لإبقاء مفتاح الـ API مخفياً بأمان، بينما الاستضافة الثابتة (مثل GitHub Pages) لا تشغّل الخادم الخلفي. يمكنك استخدام جميع الآلات الحاسبة والمختبرات الـ 37 هنا مباشرة، أو فتح المحلل الذكي من رابط التطبيق المنشور الكامل في Google AI Studio.'
            );
          }
          let errText = `تعذر الاتصال بالخادم (رمز الحالة: ${response.status}).`;
          const ctype = response.headers.get('content-type') || '';
          if (ctype.includes('application/json')) {
            try {
              const j = (await response.json()) as { error?: string };
              if (j.error) errText = j.error;
            } catch {
              // ignore parse error
            }
          }
          throw new Error(errText);
        }

        const streamType = response.headers.get('content-type') || '';
        if (!streamType.includes('text/event-stream')) {
          throw new Error(
            'المحلل الذكي غير متاح على هذه الاستضافة الثابتة لأن الخادم الخلفي غير مشغّل هنا (للحفاظ على سرية مفتاح الـ API).'
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split(/\r?\n\r?\n/);
          buffer = events.pop() || '';

          for (const ev of events) {
            const line = ev.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const payload = JSON.parse(jsonStr) as {
                delta?: string;
                done?: boolean;
                error?: string;
              };
              if (payload.error) {
                throw new Error(payload.error);
              }
              if (payload.delta) {
                accumulated += payload.delta;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantMsgId ? { ...m, text: accumulated } : m))
                );
                feedEndRef.current?.scrollIntoView({ behavior: 'auto' });
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
                throw parseErr;
              }
            }
          }
        }
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!accumulated.trim()) {
        throw new Error('لم يتم استلام إجابة من النموذج. يرجى المحاولة مرة أخرى.');
      }

      onRecordHistory('الذكاء الاصطناعي AI', userMsg.text.slice(0, 60), accumulated.slice(0, 120));

      // Automatically check if the question needs a visual diagram (limited to 4/day)
      if (autoDiagram && cleanPrompt && diagramQuota.remaining > 0) {
        void requestDiagramForMessage(assistantMsgId, cleanPrompt, accumulated, false);
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const isAbort =
        rawMsg === 'REQUEST_TIMEOUT' ||
        /abort/i.test(rawMsg) ||
        (err instanceof DOMException && err.name === 'AbortError');
      const msgText = isAbort
        ? 'انتهت مهلة انتظار الرد من الخادم. يرجى المحاولة مرة أخرى أو اختيار الوضع السريع.'
        : rawMsg || 'حدث خطأ أثناء الاتصال بالمحلل الذكي.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, text: msgText, isError: true } : m
        )
      );
    } finally {
      setLoading(false);
      setTimeout(() => feedEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {[
              { id: 'solve' as const, label: 'حل كامل' },
              { id: 'simplify' as const, label: 'تبسيط جبري' },
              { id: 'verify' as const, label: 'تدقيق حل' },
              { id: 'study_hint' as const, label: 'شرح تعليمي' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === m.id
                    ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setSpeed('fast')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                speed === 'fast'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              سريع (فوري)
            </button>
            <button
              type="button"
              onClick={() => setSpeed('deep')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                speed === 'deep'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              تفكير عميق
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setDiagramNotice(null);
              setAutoDiagram((v) => !v);
            }}
            aria-pressed={autoDiagram}
            title="توليد صورة/رسم توضيحي تلقائياً عند الحاجة (4 مرات يومياً)"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              diagramQuota.remaining <= 0
                ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-400'
                : autoDiagram
                  ? 'border-violet-500/60 bg-violet-600 text-white hover:bg-violet-700'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-violet-400'
            }`}
          >
            <ImagePlus className="w-3.5 h-3.5 shrink-0" />
            <span>{autoDiagram ? 'توليد صور: مفعّل' : 'توليد صور: متوقف'}</span>
            <span
              dir="ltr"
              className={`rounded px-1.5 py-0.5 font-math text-[10px] font-bold tabular-nums ${
                autoDiagram && diagramQuota.remaining > 0
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {diagramQuota.remaining}/{diagramQuota.limit}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={aiLang}
            onChange={(e) => setAiLang(e.target.value as LangCode)}
            aria-label="AI Response Language"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setMessages(messages.slice(0, 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>مسح</span>
          </button>
        </div>
      </div>

      {/* Chat Feed */}
      <div className="h-[440px] overflow-y-auto space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#080D1A] p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'max-w-[85%] ms-auto rounded-2xl bg-sky-600 px-4 py-3 text-white'
                : msg.isError
                  ? 'max-w-[85%] me-auto rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-rose-800 dark:text-rose-200'
                  : 'w-full max-w-[96%] me-auto'
            }`}
          >
            {msg.imageDataUrl && RASTER_DATA_URL_RE.test(msg.imageDataUrl) && (
              <img
                src={msg.imageDataUrl}
                alt="Uploaded math problem"
                referrerPolicy="no-referrer"
                className="mb-2 max-w-[240px] rounded-lg border border-white/20"
              />
            )}
            {msg.role === 'assistant' && !msg.isError ? (
              msg.text ? (
                msg.id === 'welcome' ? (
                  <div className="max-w-[90%] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    <AiRichResponse
                      text={msg.text}
                      subject="math"
                      lang={aiLang}
                      showChrome={false}
                    />
                  </div>
                ) : (
                  <AiRichResponse
                    text={msg.text}
                    subject="math"
                    lang={aiLang}
                    isStreaming={loading && msg.id === messages[messages.length - 1]?.id}
                    showChrome
                  />
                )
              ) : loading ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                  <span>جاري التحليل وتنظيم الحل...</span>
                </div>
              ) : null
            ) : (
              <div className="whitespace-pre-wrap break-words">{msg.text}</div>
            )}

            {msg.diagramLoading && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs text-violet-700 dark:text-violet-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>جاري رسم صورة توضيحية للمسألة...</span>
              </div>
            )}

            {msg.diagramImageUrl && SAFE_PNG_DATA_URL_RE.test(msg.diagramImageUrl) && (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-700/80 bg-[#070D19]">
                <img
                  src={msg.diagramImageUrl}
                  alt={msg.diagramTitle || 'Generated math diagram'}
                  className="w-full max-w-[520px] block"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-[11px] text-slate-300">
                  <span className="truncate font-medium">
                    {msg.diagramSubtitle || msg.diagramTitle || 'رسم توضيحي للمسألة'}
                  </span>
                  <a
                    href={msg.diagramImageUrl}
                    download="mathpro-diagram.png"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>تحميل PNG</span>
                  </a>
                </div>
              </div>
            )}

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <span
                className={`text-[10px] ${
                  msg.role === 'user' ? 'text-sky-100' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </span>
              {msg.role === 'assistant' &&
                msg.id !== 'welcome' &&
                !msg.isError &&
                msg.text &&
                !msg.diagramImageUrl &&
                !msg.diagramLoading && (
                  <button
                    type="button"
                    disabled={diagramQuota.remaining <= 0}
                    onClick={() => {
                      const idx = messages.findIndex((m) => m.id === msg.id);
                      const prevUser = idx > 0 ? messages[idx - 1] : undefined;
                      const problemText =
                        prevUser && prevUser.role === 'user' ? prevUser.text : msg.text;
                      void requestDiagramForMessage(msg.id, problemText, msg.text, true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <ImagePlus className="w-3 h-3" />
                    <span>
                      {diagramQuota.remaining > 0
                        ? `إنشاء رسم (${diagramQuota.remaining}/${diagramQuota.limit})`
                        : 'انتهى الحد اليومي (0/4)'}
                    </span>
                  </button>
                )}
            </div>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

      {diagramNotice && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
          <span>{diagramNotice}</span>
          <button
            type="button"
            onClick={() => setDiagramNotice(null)}
            className="rounded p-0.5 hover:bg-amber-500/20"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Prompts & Composer */}
      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {[
            'بسط المقدار الجبري: (2x^2 + 6x) / (2x)',
            'حل المعادلة: 3x^2 - 12x + 9 = 0',
            'سيارة تقطع 180 كم في ساعتين ونصف، ما سرعتها بالمتر/ثانية؟',
          ].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPrompt(ex)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-sky-400 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>

        {imagePreview && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/30 px-3 py-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={imagePreview.dataUrl}
                alt="Preview"
                className="h-11 w-11 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {imagePreview.name}
                </div>
                <div className="text-[11px] text-sky-700 dark:text-sky-300">
                  جاهزة للتحليل البصري الفوري
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setImagePreview(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              aria-label="Remove image"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <label className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <Camera className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span className="hidden sm:inline">صورة مسألة</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              capture="environment"
              onChange={handleImagePick}
              className="hidden"
            />
          </label>

          <input
            type="text"
            maxLength={4000}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendMessage();
            }}
            placeholder="اكتب مسألتك الرياضية هنا أو الصق المعادلة..."
            className="flex-1 h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 text-sm focus:border-sky-500 focus:outline-none"
          />

          <button
            type="button"
            disabled={loading}
            onClick={sendMessage}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>حل</span>
          </button>
        </div>
      </div>
    </div>
  );
};
