import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, Eraser, ImagePlus, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { LangCode } from '../types/math';
import { AiRichResponse } from './AiRichResponse';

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

interface VisualQuota {
  limit: number;
  used: number;
  remaining: number;
  resetDate: string;
}

interface TutorMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  visualDataUrl?: string;
  visualTitle?: string;
  visualWidth?: number;
  visualHeight?: number;
  visualLoading?: boolean;
  isError?: boolean;
  timestamp: string;
}

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = Math.floor(1.4 * 1024 * 1024);
const RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const SVG_DATA_URL_RE = /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/;

const VISUAL_QUOTA_STORAGE_KEY = 'mathpro_diagram_quota_v1';
const VISUAL_DAILY_LIMIT = 4;

const SUBJECT_VISUAL_STARTERS: Record<AiSubjectId, { ar: string[]; en: string[]; labelAr: string; labelEn: string }> = {
  math: {
    labelAr: 'الرياضيات',
    labelEn: 'Mathematics',
    ar: [
      'مثلث قائم الزاوية يوضح نظرية فيثاغورس (أ² + ب² = ج²)',
      'رسم بياني للدالة التربيعية ص = س² - 4 مع الرأس والجذور',
      'ملخص بصري لمساحات ومحيطات الأشكال الهندسية',
    ],
    en: [
      'Right triangle illustrating Pythagorean theorem (a² + b² = c²)',
      'Graph of quadratic function y = x² - 4 showing vertex and roots',
      'Visual cheat sheet for area & perimeter of geometric shapes',
    ],
  },
  arabic: {
    labelAr: 'لغتي / العربية',
    labelEn: 'Arabic (Lughati)',
    ar: [
      'خريطة ذهنية لأنواع الخبر (مفرد، جملة، شبه جملة)',
      'إنفوجرافيك قواعد رسم الهمزة المتوسطة مع أمثلة',
      'مخطط مقارنة بين التشبيه والاستعارة والكناية',
    ],
    en: [
      'Mind map of Arabic Khabar types (single, clause, prepositional)',
      'Infographic of medial Hamza spelling rules with examples',
      'Comparison chart of simile, metaphor, and metonymy',
    ],
  },
  english: {
    labelAr: 'اللغة الإنجليزية',
    labelEn: 'English',
    ar: [
      'خط زمني احترافي لأهم أزمنة اللغة الإنجليزية (Past / Present / Future)',
      'مخطط قواعد الجمل الشرطية (Conditionals 0, 1, 2, 3)',
      'إنفوجرافيك أجزاء الكلام (Parts of Speech) بأمثلة واضحة',
    ],
    en: [
      'Clean timeline of core English verb tenses (Past / Present / Future)',
      'Chart explaining English Conditionals (0, 1, 2, 3) with examples',
      'Infographic of the 8 Parts of Speech with short sentences',
    ],
  },
  physics: {
    labelAr: 'الفيزياء',
    labelEn: 'Physics',
    ar: [
      'مخطط مقارنة بين الدائرة الكهربائية على التوالي وعلى التوازي',
      'رسم توضيحي لقوانين نيوتن الثلاثة للحركة مع الأسهم',
      'إنفوجرافيك خصائص الموجات (الطول الموجي، السعة، التردد)',
    ],
    en: [
      'Comparison diagram of series vs. parallel electrical circuits',
      'Labeled diagram illustrating Newton three laws of motion',
      'Wave anatomy diagram showing wavelength, amplitude, and crest',
    ],
  },
  chemistry: {
    labelAr: 'الكيمياء',
    labelEn: 'Chemistry',
    ar: [
      'مخطط مقياس الرقم الهيدروجيني (pH) من 0 إلى 14 بأمثلة',
      'مقارنة بصرية بين الرابطة الأيونية والرابطة التساهمية',
      'نموذج بور لذرة الأكسجين مع مستويات الطاقة والإلكترونات',
    ],
    en: [
      'Color-coded pH scale diagram from 0 to 14 with examples',
      'Visual comparison of ionic vs. covalent chemical bonding',
      'Bohr model of an oxygen atom showing shells and electrons',
    ],
  },
  biology: {
    labelAr: 'الأحياء',
    labelEn: 'Biology',
    ar: [
      'رسم تخطيطي واضح لمكونات الخلية النباتية مع المسميات',
      'إنفوجرافيك مقارنة بين الانقسام المتساوي والانقسام المنصف',
      'مخطط عملية البناء الضوئي في الورقة (المدخلات والمخرجات)',
    ],
    en: [
      'Labeled textbook diagram of a plant cell and its organelles',
      'Side-by-side diagram comparing mitosis and meiosis',
      'Photosynthesis process diagram showing inputs and outputs',
    ],
  },
  science: {
    labelAr: 'العلوم العامة',
    labelEn: 'General Science',
    ar: [
      'رسم تخطيطي لطبقات الأرض الداخلية (القشرة، الستار، اللب)',
      'مخطط أطوار القمر الثمانية حول الأرض والشمس',
      'رسم توضيحي لدورة الماء في الطبيعة (تبخر، تكاثف، هطول)',
    ],
    en: [
      'Cross-section diagram of Earth layers (crust, mantle, core)',
      'Labeled cycle diagram of the eight Moon phases',
      'Water cycle diagram showing evaporation, condensation, precipitation',
    ],
  },
  nafis: {
    labelAr: 'اختبار نافس',
    labelEn: 'Nafis Exam',
    ar: [
      'مخطط الصفائح التكتونية وحركتها المتقاربة والمتباعدة والجانبية',
      'رسم مقارنة للزوايا المتبادلة والمتناظرة والمتكاملة (نافس ثالث متوسط)',
      'خريطة مهارات الفهم القرائي في نافس (مباشر، ضمني، نقد وتذوق)',
    ],
    en: [
      'Diagram of convergent, divergent, and transform tectonic plates',
      'Parallel lines showing alternate, corresponding, and supplementary angles',
      'Reading comprehension framework map (literal, inferential, evaluative)',
    ],
  },
  qudurat: {
    labelAr: 'اختبار القدرات',
    labelEn: 'Qudurat (GAT)',
    ar: [
      'ملخص بصري للمثلثات المشهورة (3-4-5 و 30-60-90) لاختصارات الكمي',
      'مخطط علاقات التناظر اللفظي الأكثر تكراراً في القدرات',
      'إنفوجرافيك قوانين النسبة المئوية والربح والخسارة في القدرات',
    ],
    en: [
      'Visual cheat sheet for special triangles (3-4-5 and 30-60-90)',
      'Mind map of high-frequency verbal analogy relationships',
      'Infographic of percentage, discount, and profit formulas',
    ],
  },
};

function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readLocalVisualQuota(): VisualQuota {
  const today = getTodayUtcKey();
  try {
    const raw = localStorage.getItem(VISUAL_QUOTA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisualQuota> & { date?: string };
      if (parsed.date === today && typeof parsed.used === 'number') {
        const used = Math.max(0, Math.min(VISUAL_DAILY_LIMIT, parsed.used));
        return {
          limit: VISUAL_DAILY_LIMIT,
          used,
          remaining: Math.max(0, VISUAL_DAILY_LIMIT - used),
          resetDate: typeof parsed.resetDate === 'string' ? parsed.resetDate : `${today}T23:59:59Z`,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    limit: VISUAL_DAILY_LIMIT,
    used: 0,
    remaining: VISUAL_DAILY_LIMIT,
    resetDate: `${today}T23:59:59Z`,
  };
}

function saveLocalVisualQuota(quota: VisualQuota): void {
  try {
    localStorage.setItem(
      VISUAL_QUOTA_STORAGE_KEY,
      JSON.stringify({ ...quota, date: getTodayUtcKey() })
    );
  } catch {
    // ignore storage errors
  }
}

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

function downloadSvgAsPng(svgDataUrl: string, width: number, height: number, filename: string) {
  if (!SVG_DATA_URL_RE.test(svgDataUrl)) return;
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  img.src = svgDataUrl;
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

  // Subject-locked educational visual generator state (4/day shared limit)
  const [visualModeOpen, setVisualModeOpen] = useState(false);
  const [visualPrompt, setVisualPrompt] = useState('');
  const [visualAspect, setVisualAspect] = useState<'4:3' | '1:1' | '16:9'>('4:3');
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualNotice, setVisualNotice] = useState<string | null>(null);
  const [visualQuota, setVisualQuota] = useState<VisualQuota>(() => readLocalVisualQuota());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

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
    setVisualPrompt('');
    setVisualNotice(null);
  }, [subject, isAr, subtitleAr, subtitleEn, lang]);

  useEffect(() => {
    let active = true;
    const syncQuota = async () => {
      try {
        const res = await fetch(apiUrl('/api/ai/subject-visual-quota'));
        if (!res.ok) return;
        const ctype = res.headers.get('content-type') || '';
        if (!ctype.includes('application/json')) return;
        const j = (await res.json()) as Partial<VisualQuota> & { ok?: boolean };
        if (
          active &&
          j.ok &&
          typeof j.limit === 'number' &&
          typeof j.used === 'number' &&
          typeof j.remaining === 'number'
        ) {
          const synced: VisualQuota = {
            limit: j.limit,
            used: j.used,
            remaining: j.remaining,
            resetDate: typeof j.resetDate === 'string' ? j.resetDate : `${getTodayUtcKey()}T23:59:59Z`,
          };
          setVisualQuota(synced);
          saveLocalVisualQuota(synced);
        }
      } catch {
        // Offline / static host: keep local quota view
      }
    };
    void syncQuota();
    return () => {
      active = false;
    };
  }, [subject]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, loading, visualLoading]);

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

  const generateEducationalVisual = async (
    rawPrompt: string,
    options?: { targetMessageId?: string; context?: string }
  ) => {
    const cleanPrompt = rawPrompt.trim();
    if (!cleanPrompt || visualLoading) return;

    if (visualQuota.remaining <= 0) {
      setVisualNotice(
        isAr
          ? `تم استهلاك الحد اليومي (${visualQuota.limit}/${visualQuota.limit}). يتجدد الرصيد تلقائياً غداً.`
          : `Daily limit reached (${visualQuota.limit}/${visualQuota.limit}). Resets tomorrow.`
      );
      return;
    }

    setVisualNotice(null);
    setVisualLoading(true);

    let botId = options?.targetMessageId;
    if (botId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, visualLoading: true } : m))
      );
    } else {
      const userMsg: TutorMsg = {
        id: `vu-${Date.now()}`,
        role: 'user',
        text: isAr ? `إنشاء رسم تعليمي: ${cleanPrompt}` : `Create educational visual: ${cleanPrompt}`,
        timestamp: nowTime(),
      };
      botId = `va-${Date.now() + 1}`;
      const placeholder: TutorMsg = {
        id: botId,
        role: 'assistant',
        text: '',
        visualLoading: true,
        timestamp: nowTime(),
      };
      setMessages((prev) => [...prev, userMsg, placeholder]);
      setVisualPrompt('');
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(new Error('VISUAL_TIMEOUT')), 55_000);

    try {
      const res = await fetch(apiUrl('/api/ai/subject-visual'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          subject,
          prompt: cleanPrompt.slice(0, 600),
          aspectRatio: visualAspect,
          lang: isAr ? 'ar' : 'en',
          context: options?.context?.slice(0, 800) || undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        title?: string;
        svgDataUrl?: string;
        width?: number;
        height?: number;
        quota?: VisualQuota;
      };

      if (data.quota && typeof data.quota.remaining === 'number') {
        setVisualQuota(data.quota);
        saveLocalVisualQuota(data.quota);
      }

      if (!res.ok || !data.ok || !data.svgDataUrl || !SVG_DATA_URL_RE.test(data.svgDataUrl)) {
        const errMsg =
          data.error ||
          (res.status === 404 || res.status === 405
            ? isAr
              ? 'إنشاء الرسوم التعليمية يحتاج خادماً خلفياً مشغلاً لحماية مفتاح API.'
              : 'Visual generation requires the running backend server.'
            : isAr
              ? 'تعذر إنشاء الرسم التعليمي. جرّب وصفاً أوضح خاصاً بالمادة.'
              : 'Could not generate educational visual. Try a clearer subject-specific prompt.');

        if (options?.targetMessageId) {
          setMessages((prev) =>
            prev.map((m) => (m.id === botId ? { ...m, visualLoading: false } : m))
          );
          setVisualNotice(errMsg);
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botId
                ? { ...m, visualLoading: false, text: errMsg, isError: true }
                : m
            )
          );
        }
        return;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                visualLoading: false,
                text:
                  m.text ||
                  (isAr
                    ? `تم إنشاء رسم تعليمي احترافي لمادة ${SUBJECT_VISUAL_STARTERS[subject].labelAr}.`
                    : `Generated an educational diagram for ${SUBJECT_VISUAL_STARTERS[subject].labelEn}.`),
                visualDataUrl: data.svgDataUrl,
                visualTitle: data.title || cleanPrompt.slice(0, 80),
                visualWidth: data.width || 800,
                visualHeight: data.height || 600,
              }
            : m
        )
      );

      onRecordHistory?.(
        isAr ? `رسم تعليمي — ${titleAr}` : `Visual — ${titleEn}`,
        cleanPrompt.slice(0, 80),
        data.title || cleanPrompt.slice(0, 80)
      );
    } catch (err) {
      const isTimeout = err instanceof Error && /TIMEOUT|abort/i.test(err.message);
      const errMsg = isTimeout
        ? isAr
          ? 'انتهت مهلة إنشاء الرسم التعليمي. جرّب وصفاً أبسط وأعد المحاولة.'
          : 'Visual generation timed out. Please try a simpler description.'
        : isAr
          ? 'تعذر الاتصال بالخادم أثناء إنشاء الرسم التعليمي.'
          : 'Failed to reach server while generating visual.';

      if (options?.targetMessageId) {
        setMessages((prev) =>
          prev.map((m) => (m.id === botId ? { ...m, visualLoading: false } : m))
        );
        setVisualNotice(errMsg);
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? { ...m, visualLoading: false, text: errMsg, isError: true }
              : m
          )
        );
      }
    } finally {
      window.clearTimeout(timer);
      setVisualLoading(false);
    }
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
  const visualMeta = SUBJECT_VISUAL_STARTERS[subject];
  const visualStarters = isAr ? visualMeta.ar : visualMeta.en;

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
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setVisualNotice(null);
              setVisualModeOpen((v) => !v);
            }}
            aria-pressed={visualModeOpen}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              visualModeOpen
                ? 'border-violet-600 bg-violet-600 text-white'
                : visualQuota.remaining <= 0
                  ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-400'
                  : 'border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:border-violet-500'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5 shrink-0" />
            <span>{isAr ? 'إنشاء صورة' : 'Create Visual'}</span>
            <span
              dir="ltr"
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                visualModeOpen
                  ? 'bg-white/20 text-white'
                  : 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300'
              }`}
            >
              {visualQuota.remaining}/{visualQuota.limit}
            </span>
          </button>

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
      <div className="max-h-[460px] min-h-[240px] overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-[#0D1424]/50">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`break-words ${
                m.role === 'user'
                  ? 'max-w-[88%] rounded-2xl bg-sky-600 px-3.5 py-2.5 text-sm leading-relaxed text-white whitespace-pre-wrap'
                  : m.isError
                    ? 'max-w-[94%] sm:max-w-[88%] rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-3.5 py-2.5 text-sm leading-relaxed text-rose-700 dark:text-rose-300 whitespace-pre-wrap'
                    : 'w-full max-w-[98%] sm:max-w-[94%]'
              }`}
            >
              {m.imageDataUrl && (
                <img
                  src={m.imageDataUrl}
                  alt={isAr ? 'صورة مرفقة' : 'Attached image'}
                  className="mb-2 max-h-44 rounded-lg object-contain border border-white/20"
                />
              )}
              {m.role === 'assistant' && !m.isError ? (
                m.text ? (
                  m.id.startsWith('welcome-') ? (
                    <div className="max-w-[92%] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200 shadow-xs">
                      <AiRichResponse
                        text={m.text}
                        subject={subject}
                        lang={lang}
                        showChrome={false}
                      />
                    </div>
                  ) : (
                    <AiRichResponse
                      text={m.text}
                      subject={subject}
                      lang={lang}
                      isStreaming={loading && m.id === messages[messages.length - 1]?.id}
                      showChrome
                    />
                  )
                ) : loading && !m.visualLoading ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
                    {isAr ? 'جارٍ تنظيم الإجابة والشرح...' : 'Organizing answer...'}
                  </div>
                ) : null
              ) : (
                m.text
              )}

              {m.visualLoading && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/35 px-3 py-2 text-xs text-violet-700 dark:text-violet-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  <span>
                    {isAr
                      ? `جارٍ التحقق من المادة وتصميم رسم تعليمي احترافي...`
                      : `Checking subject and designing educational diagram...`}
                  </span>
                </div>
              )}

              {m.visualDataUrl && SVG_DATA_URL_RE.test(m.visualDataUrl) && (
                <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white">
                  <img
                    src={m.visualDataUrl}
                    alt={m.visualTitle || (isAr ? 'رسم تعليمي' : 'Educational visual')}
                    className="w-full max-w-[600px] h-auto block bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[260px]">
                      {m.visualTitle}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          downloadSvgAsPng(
                            m.visualDataUrl!,
                            m.visualWidth || 800,
                            m.visualHeight || 600,
                            `${subject}-diagram.png`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700 transition-colors"
                      >
                        <Download className="h-3 w-3" />
                        <span>PNG</span>
                      </button>
                      <a
                        href={m.visualDataUrl}
                        download={`${subject}-diagram.svg`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Download className="h-3 w-3" />
                        <span>SVG</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-1 flex items-center gap-2 px-1">
              <span className="text-[11px] text-slate-400 tabular-nums">{m.timestamp}</span>
              {m.role === 'assistant' &&
                !m.id.startsWith('welcome-') &&
                !m.isError &&
                m.text &&
                !m.visualDataUrl &&
                !m.visualLoading && (
                  <button
                    type="button"
                    disabled={visualLoading || visualQuota.remaining <= 0}
                    onClick={() => {
                      const idx = messages.findIndex((x) => x.id === m.id);
                      const prevUser = idx > 0 ? messages[idx - 1] : undefined;
                      const reqText =
                        prevUser && prevUser.role === 'user' ? prevUser.text : m.text.slice(0, 200);
                      void generateEducationalVisual(reqText, {
                        targetMessageId: m.id,
                        context: m.text,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/35 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300 hover:border-violet-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                  >
                    <ImagePlus className="h-3 w-3" />
                    <span>
                      {visualQuota.remaining > 0
                        ? isAr
                          ? `رسم توضيحي (${visualQuota.remaining}/${visualQuota.limit})`
                          : `Diagram (${visualQuota.remaining}/${visualQuota.limit})`
                        : isAr
                          ? 'انتهى الحد (0/4)'
                          : 'Limit (0/4)'}
                    </span>
                  </button>
                )}
            </div>
          </div>
        ))}
        <div ref={feedEndRef} />
      </div>

      {/* Notice Banner */}
      {visualNotice && (
        <div className="flex items-center justify-between gap-2 border-t border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/35 px-4 py-2 text-xs text-amber-800 dark:text-amber-300">
          <span>{visualNotice}</span>
          <button
            type="button"
            onClick={() => setVisualNotice(null)}
            aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss'}
            className="rounded p-0.5 hover:bg-amber-200/60 dark:hover:bg-amber-900/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Subject-Locked Educational Visual Generator Panel */}
      {visualModeOpen && (
        <div className="border-t border-violet-200 dark:border-violet-900/70 bg-violet-50/70 dark:bg-violet-950/20 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-violet-900 dark:text-violet-200">
                {isAr
                  ? `منشئ الصور والرسوم التعليمية — ${visualMeta.labelAr} فقط`
                  : `Educational Visual Creator — ${visualMeta.labelEn} only`}
              </h4>
              <p className="text-[11px] text-violet-700/90 dark:text-violet-300/80">
                {isAr
                  ? `بديل مجاني (SVG/PNG احترافي) • الحد المتبقي اليوم: ${visualQuota.remaining} من ${visualQuota.limit} صور`
                  : `Free vector infographic/diagram (SVG/PNG) • Remaining today: ${visualQuota.remaining}/${visualQuota.limit}`}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 p-0.5">
              {(['4:3', '1:1', '16:9'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setVisualAspect(ratio)}
                  className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
                    visualAspect === ratio
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-violet-100 dark:hover:bg-violet-900/40'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {visualStarters.map((vs, idx) => (
              <button
                key={idx}
                type="button"
                disabled={visualLoading || visualQuota.remaining <= 0}
                onClick={() => setVisualPrompt(vs)}
                className="shrink-0 whitespace-nowrap rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-violet-800 dark:text-violet-200 hover:border-violet-500 disabled:opacity-50"
              >
                {vs}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void generateEducationalVisual(visualPrompt);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={600}
              value={visualPrompt}
              onChange={(e) => setVisualPrompt(e.target.value)}
              disabled={visualLoading || visualQuota.remaining <= 0}
              placeholder={
                visualQuota.remaining <= 0
                  ? isAr
                    ? 'انتهى رصيد اليوم (4/4). يتجدد تلقائياً غداً.'
                    : 'Daily quota exhausted (4/4). Resets tomorrow.'
                  : isAr
                    ? `صف الرسم التعليمي المطلوب في مادة ${visualMeta.labelAr} فقط...`
                    : `Describe the educational diagram for ${visualMeta.labelEn} only...`
              }
              className="flex-1 min-w-0 h-10 rounded-lg border border-violet-300 dark:border-violet-800 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={visualLoading || visualQuota.remaining <= 0 || visualPrompt.trim().length < 3}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-50 transition-colors"
            >
              {visualLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              <span>{isAr ? 'إنشاء' : 'Generate'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Starter Questions */}
      {starters.length > 0 && !visualModeOpen && (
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
