import React, { useEffect, useRef, useState } from 'react';
import { Camera, Eraser, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { LangCode } from '../types/math';

export type AiSubjectId =
  | 'math'
  | 'arabic'
  | 'english'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'science'
  | 'nafis'
  | 'qudurat';

interface SubjectAiTutorProps {
  subject: AiSubjectId;
  lang: LangCode;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  starterPromptsAr: string[];
  starterPromptsEn: string[];
  placeholderAr: string;
  placeholderEn: string;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

interface TutorMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  isError?: boolean;
  timestamp: string;
}

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = Math.floor(1.4 * 1024 * 1024);
const RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

async function verifyMagicBytes(file: File): Promise<boolean> {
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
}

export const SubjectAiTutor: React.FC<SubjectAiTutorProps> = ({
  subject,
  lang,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  starterPromptsAr,
  starterPromptsEn,
  placeholderAr,
  placeholderEn,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const [messages, setMessages] = useState<TutorMsg[]>([
    {
      id: `welcome-${subject}`,
      role: 'assistant',
      text: isAr ? subtitleAr : subtitleEn,
      timestamp: nowTime(),
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'solve' | 'simplify' | 'verify' | 'study_hint'>('solve');
  const [imagePreview, setImagePreview] = useState<{ dataUrl: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Reset welcome message when subject switches (e.g., Physics -> Chemistry -> Biology)
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${subject}-${lang}`,
        role: 'assistant',
        text: isAr ? subtitleAr : subtitleEn,
        timestamp: nowTime(),
      },
    ]);
    setImagePreview(null);
    setPrompt('');
  }, [subject, isAr, subtitleAr, subtitleEn, lang]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type) || file.size > MAX_IMAGE_BYTES) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: isAr
            ? 'يرجى اختيار صورة قياسية (PNG/JPEG/WEBP/GIF) بحجم لا يتجاوز 1.4 ميجابايت.'
            : 'Please select a standard image (PNG/JPEG/WEBP/GIF) under 1.4 MB.',
          isError: true,
          timestamp: nowTime(),
        },
      ]);
      e.target.value = '';
      return;
    }
    const ok = await verifyMagicBytes(file);
    if (!ok) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: 'assistant',
          text: isAr ? 'تعذر التحقق من سلامة ملف الصورة.' : 'Could not validate image file.',
          isError: true,
          timestamp: nowTime(),
        },
      ]);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string' && RASTER_DATA_URL_RE.test(dataUrl)) {
        setImagePreview({ dataUrl, name: file.name.slice(0, 60) });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? prompt).trim();
    const img = overrideText ? null : imagePreview;
    if ((!text && !img) || loading) return;

    const userMsg: TutorMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || (isAr ? 'حل السؤال الموجود في الصورة' : 'Solve the question in the image'),
      imageDataUrl: img?.dataUrl,
      timestamp: nowTime(),
    };
    const botId = `a-${Date.now() + 1}`;
    const placeholder: TutorMsg = {
      id: botId,
      role: 'assistant',
      text: '',
      timestamp: nowTime(),
    };

    const historyPayload = messages
      .filter((m) => !m.isError && m.id !== `welcome-${subject}` && !m.id.startsWith('welcome-'))
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 1200) }));

    setMessages((prev) => [...prev, userMsg, placeholder]);
    if (!overrideText) {
      setPrompt('');
      setImagePreview(null);
    }
    setLoading(true);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(new Error('AI_TIMEOUT')), 45_000);

    try {
      const res = await fetch(apiUrl('/api/ai/solve-stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: text,
          imageDataUrl: img?.dataUrl,
          lang,
          mode,
          subject,
          speed: 'fast',
          history: historyPayload,
        }),
      });

      if (!res.ok) {
        let errText =
          res.status === 404 || res.status === 405
            ? isAr
              ? 'الذكاء الاصطناعي يحتاج إلى خادم خلفي مشغّل لحماية مفتاح الـ API. يمكنك استخدام جميع الأدوات والملخصات هنا مباشرة أو فتح الرابط الكامل على Google AI Studio.'
              : 'AI requires the running backend server to keep the API key protected.'
            : isAr
              ? `تعذر الحصول على إجابة (رمز ${res.status}).`
              : `Could not get an answer (HTTP ${res.status}).`;
        const ctype = res.headers.get('content-type') || '';
        if (ctype.includes('application/json')) {
          try {
            const j = (await res.json()) as { error?: string };
            if (j.error) errText = j.error;
          } catch {
            // ignore
          }
        }
        throw new Error(errText);
      }

      if (!res.body) throw new Error(isAr ? 'لم تصل بيانات من الخادم.' : 'No response stream.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const lines = evt.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw || raw === '[DONE]') continue;
            try {
              const payload = JSON.parse(raw) as {
                type?: string;
                text?: string;
                delta?: string;
                error?: string;
                message?: string;
              };
              if (payload.type === 'error' || payload.error) {
                throw new Error(payload.error || payload.message || 'Stream error');
              }
              const chunk = payload.delta ?? payload.text ?? '';
              if (chunk) {
                accumulated += chunk;
                setMessages((prev) =>
                  prev.map((m) => (m.id === botId ? { ...m, text: accumulated } : m))
                );
              }
            } catch (e) {
              if (e instanceof Error && /Stream error|الحد|خطأ|تعذر/.test(e.message)) throw e;
            }
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error(
          isAr ? 'لم يصل رد واضح، يرجى إعادة المحاولة.' : 'Empty response, please try again.'
        );
      }

      onRecordHistory?.(
        isAr ? titleAr : titleEn,
        text.slice(0, 80) || (isAr ? 'سؤال بالصورة' : 'Image question'),
        accumulated.slice(0, 120)
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const friendly =
        msg === 'AI_TIMEOUT' || /abort/i.test(msg)
          ? isAr
            ? 'انتهت مهلة الاتصال، حاول إرسال سؤال أقصر.'
            : 'Request timed out. Please try a shorter prompt.'
          : msg || (isAr ? 'تعذر الاتصال بالخادم.' : 'Failed to connect to the server.');
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, text: friendly, isError: true } : m))
      );
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  };

  const starters = isAr ? starterPromptsAr : starterPromptsEn;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {isAr ? titleAr : titleEn}
            </h3>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            aria-label={isAr ? 'طريقة الشرح' : 'Response mode'}
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-sky-500 focus:outline-none cursor-pointer"
          >
            <option value="solve">{isAr ? 'حل وشرح كامل' : 'Full Solve'}</option>
            <option value="simplify">{isAr ? 'تبسيط الفكرة' : 'Simplify'}</option>
            <option value="verify">{isAr ? 'تصحيح إجابتي' : 'Verify Answer'}</option>
            <option value="study_hint">{isAr ? 'تلميح وملخص قاعدة' : 'Hint & Rule'}</option>
          </select>
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: `welcome-${subject}-${Date.now()}`,
                  role: 'assistant',
                  text: isAr ? subtitleAr : subtitleEn,
                  timestamp: nowTime(),
                },
              ])
            }
            aria-label={isAr ? 'مسح المحادثة' : 'Clear chat'}
            title={isAr ? 'مسح المحادثة' : 'Clear chat'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Eraser className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="max-h-[420px] min-h-[240px] overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-[#0D1424]/50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                m.role === 'user'
                  ? 'bg-sky-600 text-white'
                  : m.isError
                    ? 'border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-100'
              }`}
            >
              {m.imageDataUrl && (
                <img
                  src={m.imageDataUrl}
                  alt={isAr ? 'صورة مرفقة' : 'Attached image'}
                  className="mb-2 max-h-44 rounded-lg object-contain border border-white/20"
                />
              )}
              {m.text || (loading && m.role === 'assistant' ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {isAr ? 'جارٍ التفكير والإجابة...' : 'Thinking...'}
                </span>
              ) : null)}
            </div>
            <span className="mt-1 px-1 text-[11px] text-slate-400 tabular-nums">{m.timestamp}</span>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

      {/* Starter Questions */}
      {starters.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-200 dark:border-slate-800 px-3 py-2 bg-white dark:bg-[#111827]">
          {starters.map((sp, i) => (
            <button
              key={i}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(sp)}
              className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-sky-500 hover:text-sky-700 dark:hover:text-sky-300 transition-colors disabled:opacity-50"
            >
              {sp}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-slate-200 dark:border-slate-800 p-3 bg-white dark:bg-[#111827] space-y-2">
        {imagePreview && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={imagePreview.dataUrl}
                alt={imagePreview.name}
                className="h-9 w-9 rounded object-cover"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                {imagePreview.name}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              aria-label={isAr ? 'إزالة الصورة' : 'Remove image'}
              className="rounded p-1 text-slate-400 hover:text-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex items-end gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => void handleImagePick(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            aria-label={isAr ? 'إرفاق صورة سؤال' : 'Attach question image'}
            title={isAr ? 'إرفاق صورة سؤال' : 'Attach question image'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-sky-500 transition-colors disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
          </button>

          <textarea
            rows={1}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={isAr ? placeholderAr : placeholderEn}
            className="flex-1 min-w-0 max-h-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none resize-none"
          />

          <button
            type="submit"
            disabled={loading || (!prompt.trim() && !imagePreview)}
            aria-label={isAr ? 'إرسال' : 'Send'}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">{isAr ? 'إرسال' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
