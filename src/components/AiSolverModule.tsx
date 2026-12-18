import React, { useRef, useState } from 'react';
import { Camera, Eraser, Send, X } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import {
  buildVerifiedMathContext,
  tryBuildDirectTrigTableResponse,
} from '../utils/trigQueryResponder';
import type { AiChatMessage, LangCode } from '../types/math';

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

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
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
          text: 'حجم الصورة يتجاوز الحد الأقصى المسموح (5 ميجابايت).',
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
      const timeoutId = window.setTimeout(() => controller.abort(), 35_000);

      let response: globalThis.Response;
      try {
        response = await fetch('/api/ai/solve-stream', {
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
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!response.ok || !response.body) {
        let errText = 'تعذر الاتصال بالخادم.';
        try {
          const j = (await response.json()) as { error?: string };
          if (j.error) errText = j.error;
        } catch {
          // ignore parse error
        }
        throw new Error(errText);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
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

      if (!accumulated.trim()) {
        throw new Error('لم يتم استلام إجابة من النموذج.');
      }

      onRecordHistory('الذكاء الاصطناعي AI', userMsg.text.slice(0, 60), accumulated.slice(0, 120));
    } catch (err) {
      const msgText = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالمحلل الذكي.';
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
      <div className="h-[380px] overflow-y-auto space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#080D1A] p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'ms-auto bg-sky-600 text-white'
                : msg.isError
                  ? 'me-auto border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                  : 'me-auto border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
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
            <div className="whitespace-pre-wrap break-words">
              {msg.text || (loading && msg.role === 'assistant' ? 'جاري التحليل...' : '')}
            </div>
            <span
              className={`mt-1.5 text-[10px] ${
                msg.role === 'user' ? 'text-sky-100' : 'text-slate-400'
              }`}
            >
              {msg.timestamp}
            </span>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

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
