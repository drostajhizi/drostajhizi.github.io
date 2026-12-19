import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  PenTool,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';

export type ArabicEvalMode = 'essay' | 'check_irab' | 'parse_irab';

interface ArabicEvaluatorPanelProps {
  lang: LangCode;
  initialMode?: ArabicEvalMode;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

interface EssayResult {
  action: 'essay';
  totalScore: number;
  gradeLabel: string;
  summary: string;
  rubric: Array<{ criterion: string; score: number; maxScore: number; comment: string }>;
  errors: Array<{ original: string; correction: string; reason: string }>;
  improvedText: string;
  tips: string[];
}

interface CheckIrabResult {
  action: 'check_irab';
  score: number;
  sentenceType: string;
  summary: string;
  items: Array<{
    word: string;
    status: 'correct' | 'partial' | 'wrong';
    userAttempt: string;
    correctIrab: string;
    note: string;
  }>;
}

interface ParseIrabResult {
  action: 'parse_irab';
  sentenceType: string;
  summary: string;
  items: Array<{ word: string; correctIrab: string; note: string }>;
  clauseNotes: string[];
}

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

export const ArabicEvaluatorPanel: React.FC<ArabicEvaluatorPanelProps> = ({
  lang,
  initialMode = 'essay',
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const [mode, setMode] = useState<ArabicEvalMode>(initialMode);
  const [gradeLevel, setGradeLevel] = useState<'elementary' | 'intermediate' | 'secondary' | 'university'>('intermediate');
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [userIrab, setUserIrab] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [essayRes, setEssayRes] = useState<EssayResult | null>(null);
  const [checkRes, setCheckRes] = useState<CheckIrabResult | null>(null);
  const [parseRes, setParseRes] = useState<ParseIrabResult | null>(null);
  const [copied, setCopied] = useState(false);

  const switchMode = (next: ArabicEvalMode) => {
    setMode(next);
    setError(null);
  };

  const fillSample = () => {
    setError(null);
    if (mode === 'essay') {
      setTopic('أهمية القراءة في حياة الطالب');
      setText(
        'ان القراءه مهمه جداً في حيات الانسان لانها تنمي العقل وتزيد المعرفه. عندما نقرا الكتب نتعلم اشياء جديده وتتحسن لغتنا العربيه. لذلك يجب على كل طالب ان يخصص وقت يومي للقراءة حتى ينجح في دراسته ومستقبله.'
      );
    } else if (mode === 'check_irab') {
      setText('العلمُ نورٌ ينفعُ صاحبَهُ');
      setUserIrab('العلم: مبتدأ مرفوع بالضمة\nنور: مفعول به منصوب\nينفع: فعل ماضي\nصاحبه: فاعل مرفوع');
    } else {
      setText('إنَّ الاجتهادَ سبيلُ النجاحِ في الحياةِ.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError(mode === 'essay' ? 'يرجى كتابة نص التعبير أولاً.' : 'يرجى كتابة الجملة العربية أولاً.');
      return;
    }
    if (mode === 'check_irab' && !userIrab.trim()) {
      setError('يرجى كتابة إعرابك في الخانة المخصصة حتى يتم تصحيحه.');
      return;
    }

    setLoading(true);
    setError(null);
    if (mode === 'essay') setEssayRes(null);
    if (mode === 'check_irab') setCheckRes(null);
    if (mode === 'parse_irab') setParseRes(null);

    try {
      const res = await fetch(apiUrl('/api/ai/arabic-eval'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          text: text.trim(),
          topic: topic.trim(),
          userIrab: userIrab.trim(),
          gradeLevel,
        }),
      });

      const ctype = res.headers.get('content-type') || '';
      if (!res.ok) {
        if (res.status === 404 || res.status === 405) {
          throw new Error(
            'ميزة التقييم الذكي تتطلب خادماً خلفياً مشغّلاً لحماية مفتاح الـ API. افتح رابط التطبيق الكامل على Google AI Studio.'
          );
        }
        let msg = `تعذر تنفيذ الطلب (رمز ${res.status}).`;
        if (ctype.includes('application/json')) {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        }
        throw new Error(msg);
      }

      const data = (await res.json()) as
        | ({ ok: true } & EssayResult)
        | ({ ok: true } & CheckIrabResult)
        | ({ ok: true } & ParseIrabResult);

      if (data.action === 'essay') {
        setEssayRes(data);
        onRecordHistory?.('تقييم التعبير', text.slice(0, 60), `${data.totalScore}/100 (${data.gradeLabel})`);
      } else if (data.action === 'check_irab') {
        setCheckRes(data);
        onRecordHistory?.('تصحيح الإعراب', text.slice(0, 60), `${data.score}/100`);
      } else {
        setParseRes(data);
        onRecordHistory?.('إعراب الجملة', text.slice(0, 60), data.sentenceType);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع، يرجى المحاولة مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  const copyImproved = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const statusMeta = (st: 'correct' | 'partial' | 'wrong') => {
    if (st === 'correct') {
      return {
        label: 'صحيح',
        cls: 'text-emerald-700 dark:text-emerald-400',
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
      };
    }
    if (st === 'wrong') {
      return {
        label: 'خطأ',
        cls: 'text-rose-700 dark:text-rose-400',
        icon: <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />,
      };
    }
    return {
      label: 'ناقص / جزئي',
      cls: 'text-amber-700 dark:text-amber-400',
      icon: <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />,
    };
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              <PenTool className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>{isAr ? 'تقييم التعبير وتصحيح الإعراب وإعراب الجمل' : 'Arabic Essay Grader & I’rab Checker'}</span>
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'اختر الأداة المناسبة: تقييم تعبيرك من 100، أو تصحيح إعرابك كلمة بكلمة، أو معرفة الإعراب الكامل لأي جملة.'
                : 'Score an essay out of 100, verify your own I’rab word-by-word, or get a full Arabic sentence parse.'}
            </p>
          </div>
          <button
            type="button"
            onClick={fillSample}
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:border-sky-500 transition-colors"
          >
            تجربة مثال جاهز
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'essay' as const, label: '1. تقييم التعبير (من 100)', desc: 'درجات + أخطاء + نسخة محسّنة' },
              { id: 'check_irab' as const, label: '2. تصحيح إعرابي', desc: 'اكتب الجملة وإعرابك ليصحّح لك' },
              { id: 'parse_irab' as const, label: '3. أعرب لي الجملة', desc: 'إعراب كامل مضبوط بالشكل' },
            ]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={`rounded-xl border p-3 text-start transition-colors ${
                mode === m.id
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className={`text-xs sm:text-sm font-bold ${mode === m.id ? 'text-sky-700 dark:text-sky-300' : 'text-slate-900 dark:text-white'}`}>
                {m.label}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{m.desc}</div>
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {mode === 'essay' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="ae-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  موضوع التعبير (اختياري)
                </label>
                <input
                  id="ae-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="مثال: أهمية القراءة، بر الوالدين، التقنية..."
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ae-grade" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  المرحلة الدراسية
                </label>
                <select
                  id="ae-grade"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value as typeof gradeLevel)}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none cursor-pointer"
                >
                  <option value="elementary">ابتدائي</option>
                  <option value="intermediate">متوسط</option>
                  <option value="secondary">ثانوي</option>
                  <option value="university">جامعي</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="ae-text" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {mode === 'essay' ? 'اكتب نص التعبير أو المقال هنا:' : 'اكتب الجملة العربية:'}
            </label>
            <textarea
              id="ae-text"
              rows={mode === 'essay' ? 6 : 2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === 'essay'
                  ? 'الصق أو اكتب موضوع التعبير كاملاً ليتم تقييمه وتصحيح الأخطاء الإملائية والنحوية...'
                  : 'مثال: كانَ الجوُّ جميلاً في الصباحِ.'
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {mode === 'check_irab' && (
            <div>
              <label htmlFor="ae-user-irab" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                اكتب إعرابك أنت هنا ليقوم المعلم الذكي بتصحيحه:
              </label>
              <textarea
                id="ae-user-irab"
                rows={4}
                value={userIrab}
                onChange={(e) => setUserIrab(e.target.value)}
                placeholder={'مثال:\nالعلم: مبتدأ مرفوع بالضمة\nنور: خبر مرفوع بالضمة'}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none resize-y leading-relaxed"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جارٍ التحليل والتقييم...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>
                  {mode === 'essay'
                    ? 'قيّم التعبير الآن'
                    : mode === 'check_irab'
                      ? 'صحّح إعرابي الآن'
                      : 'أعرب الجملة الآن'}
                </span>
              </>
            )}
          </button>
        </form>
      </section>

      {/* ESSAY RESULT */}
      {mode === 'essay' && essayRes && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">الدرجة النهائية للتعبير</div>
              <div className="mt-1 flex items-baseline gap-2.5">
                <span className="text-3xl font-extrabold font-math tabular-nums text-sky-700 dark:text-sky-400">
                  {essayRes.totalScore} / 100
                </span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  {essayRes.gradeLabel}
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              {essayRes.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {essayRes.rubric.map((r, i) => {
              const pct = Math.round((r.score / Math.max(1, r.maxScore)) * 100);
              return (
                <div key={i} className="space-y-1.5 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{r.criterion}</span>
                    <span className="text-sm font-bold font-math tabular-nums text-sky-700 dark:text-sky-400">
                      {r.score}/{r.maxScore}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-sky-600" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{r.comment}</p>
                </div>
              );
            })}
          </div>

          {essayRes.errors.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                الأخطاء الإملائية والنحوية المكتشفة ({essayRes.errors.length})
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                {essayRes.errors.map((err, i) => (
                  <div key={i} className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-3 text-xs sm:text-sm">
                    <div className="sm:col-span-3 text-rose-700 dark:text-rose-400 line-through">
                      {err.original}
                    </div>
                    <div className="sm:col-span-3 font-bold text-emerald-700 dark:text-emerald-400">
                      {err.correction}
                    </div>
                    <div className="sm:col-span-6 text-slate-600 dark:text-slate-300">{err.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {essayRes.improvedText && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">النسخة المحسّنة المقترحة</h4>
                <button
                  type="button"
                  onClick={() => void copyImproved(essayRes.improvedText)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-4 text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                {essayRes.improvedText}
              </div>
            </div>
          )}

          {essayRes.tips.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-3.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">نصائح لرفع درجتك</h4>
              <ul className="list-disc ps-5 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {essayRes.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* CHECK I'RAB RESULT */}
      {mode === 'check_irab' && checkRes && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">نتيجة تصحيح الإعراب · {checkRes.sentenceType}</div>
              <div className="mt-1 text-2xl font-extrabold font-math tabular-nums text-sky-700 dark:text-sky-400">
                {checkRes.score} / 100
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl">{checkRes.summary}</p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {checkRes.items.map((item, i) => {
              const st = statusMeta(item.status);
              return (
                <div key={i} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-bold text-slate-900 dark:text-white">{item.word}</span>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${st.cls}`}>
                      {st.icon}
                      <span>{st.label}</span>
                    </span>
                  </div>
                  {item.userAttempt && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>إعرابك: </strong>
                      {item.userAttempt}
                    </div>
                  )}
                  <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                    <strong className="text-sky-700 dark:text-sky-400">الإعراب الصحيح: </strong>
                    {item.correctIrab}
                  </div>
                  {item.note && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">{item.note}</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FULL PARSE RESULT */}
      {mode === 'parse_irab' && parseRes && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3.5 space-y-1">
            <div className="text-xs font-semibold text-sky-700 dark:text-sky-400">{parseRes.sentenceType}</div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{parseRes.summary}</p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {parseRes.items.map((item, i) => (
              <div key={i} className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                <div className="sm:col-span-3 text-base font-bold text-sky-700 dark:text-sky-400">
                  {item.word}
                </div>
                <div className="sm:col-span-9 space-y-1">
                  <div className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                    {item.correctIrab}
                  </div>
                  {item.note && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">{item.note}</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {parseRes.clauseNotes.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-1.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">المحل الإعرابي للجمل</h4>
              <ul className="list-disc ps-5 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {parseRes.clauseNotes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
