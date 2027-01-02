import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';
import { AiRichResponse } from './AiRichResponse';
import {
  SMART_EVALUATORS_25,
  type SmartEvaluatorSubject,
  type SmartEvaluatorTool,
  type SmartScienceBranch,
} from '../data/smartEvaluators25';
import { SMART_EVALUATORS_50 } from '../data/smartEvaluators50';

const ALL_SMART_EVALUATORS: SmartEvaluatorTool[] = [
  ...SMART_EVALUATORS_25,
  ...SMART_EVALUATORS_50,
];

interface SmartEvaluatorsPanelProps {
  subject: SmartEvaluatorSubject;
  scienceBranch?: SmartScienceBranch;
  lang: LangCode;
  onRecordHistory?: (category: string, query: string, result: string) => void;
  onOpenArabicCoreEval?: () => void;
}

interface SmartEvalCriterion {
  label: string;
  score: number;
  max: number;
  note: string;
}

interface SmartEvalItem {
  label: string;
  status: 'correct' | 'partial' | 'wrong' | 'info';
  studentText: string;
  correctText: string;
  explanation: string;
}

interface SmartEvalResult {
  ok: boolean;
  toolId: string;
  score: number;
  scoreLabel: string;
  summary: string;
  criteria: SmartEvalCriterion[];
  items: SmartEvalItem[];
  improvedText: string;
  tips: string[];
}

type GradeLevel = 'elementary' | 'intermediate' | 'secondary' | 'university';

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

export const SmartEvaluatorsPanel: React.FC<SmartEvaluatorsPanelProps> = ({
  subject,
  scienceBranch,
  lang,
  onRecordHistory,
  onOpenArabicCoreEval,
}) => {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [scope, setScope] = useState<SmartEvaluatorSubject | 'all'>(subject);
  const [branchFilter, setBranchFilter] = useState<SmartScienceBranch | 'all'>('all');
  const [query, setQuery] = useState('');
  const [activeToolId, setActiveToolId] = useState<string>('');
  const [input1, setInput1] = useState('');
  const [input2, setInput2] = useState('');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('intermediate');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<SmartEvalResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setScope(subject);
    setBranchFilter('all');
    setQuery('');
    setActiveToolId('');
    setResult(null);
    setErrorMsg('');
  }, [subject]);

  useEffect(() => {
    if (subject === 'science' && scope === 'science' && scienceBranch) {
      setBranchFilter('all');
    }
  }, [scienceBranch, scope, subject]);

  const counts = useMemo(
    () => ({
      all: ALL_SMART_EVALUATORS.length,
      arabic: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'arabic').length,
      science: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'science').length,
      english: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'english').length,
      math: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'math').length,
      nafis: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'nafis').length,
      qudurat: ALL_SMART_EVALUATORS.filter((t) => t.subject === 'qudurat').length,
    }),
    []
  );

  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SMART_EVALUATORS.filter((tool) => {
      if (scope !== 'all' && tool.subject !== scope) return false;
      if (scope === 'science' && branchFilter !== 'all' && tool.branch !== branchFilter) return false;
      if (!q) return true;
      return (
        tool.titleAr.toLowerCase().includes(q) ||
        tool.titleEn.toLowerCase().includes(q) ||
        tool.descAr.toLowerCase().includes(q) ||
        tool.descEn.toLowerCase().includes(q) ||
        tool.badgeAr.toLowerCase().includes(q) ||
        tool.badgeEn.toLowerCase().includes(q)
      );
    });
  }, [branchFilter, query, scope]);

  const activeTool: SmartEvaluatorTool | null = useMemo(
    () => ALL_SMART_EVALUATORS.find((t) => t.id === activeToolId) ?? null,
    [activeToolId]
  );

  const openTool = (tool: SmartEvaluatorTool) => {
    setActiveToolId(tool.id);
    setInput1('');
    setInput2('');
    setErrorMsg('');
    setResult(null);
    setCopied(false);
  };

  const fillSample = () => {
    if (!activeTool) return;
    setInput1(activeTool.sampleInput1);
    setInput2(activeTool.sampleInput2 ?? '');
    setErrorMsg('');
  };

  const clearInputs = () => {
    setInput1('');
    setInput2('');
    setErrorMsg('');
    setResult(null);
  };

  const handleRun = async () => {
    if (!activeTool) return;
    const t1 = input1.trim();
    const t2 = input2.trim();
    if (!t1) {
      setErrorMsg(isAr ? 'يرجى إدخال النص أو السؤال أولاً.' : 'Please enter the text or question first.');
      return;
    }
    const needsSecond = Boolean(
      activeTool.input2LabelAr &&
        !activeTool.input2LabelAr.includes('اختياري')
    );
    if (needsSecond && !t2) {
      setErrorMsg(
        isAr
          ? 'يرجى تعبئة الحقل الثاني (إجابتك أو حلك) حتى أتمكن من تقييمه.'
          : 'Please complete the second input field so I can evaluate your answer.'
      );
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setResult(null);

    try {
      const resp = await fetch(apiUrl('/api/ai/smart-eval'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: activeTool.id,
          input1: t1,
          input2: t2,
          gradeLevel,
        }),
      });
      const data = (await resp.json().catch(() => null)) as (SmartEvalResult & { error?: string }) | null;
      if (!resp.ok || !data?.ok) {
        setErrorMsg(
          data?.error ||
            (isAr
              ? 'تعذر إتمام التقييم حالياً، يرجى المحاولة مرة أخرى.'
              : 'Unable to complete evaluation right now. Please try again.')
        );
        return;
      }
      setResult(data);
      if (onRecordHistory) {
        onRecordHistory(
          activeTool.titleAr,
          t1.slice(0, 120),
          activeTool.showScore ? `${data.score}/100 — ${data.scoreLabel}` : data.summary.slice(0, 120)
        );
      }
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذر الاتصال بالخادم، تحقق من الاتصال وأعد المحاولة.'
          : 'Could not reach the server. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyImproved = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const statusMeta = (status: SmartEvalItem['status']) => {
    if (status === 'correct') {
      return {
        labelAr: 'صحيح',
        labelEn: 'Correct',
        cls: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70',
        icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
      };
    }
    if (status === 'partial') {
      return {
        labelAr: 'ناقص / جزئي',
        labelEn: 'Partial',
        cls: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70',
        icon: <AlertCircle className="h-3.5 w-3.5 shrink-0" />,
      };
    }
    if (status === 'wrong') {
      return {
        labelAr: 'خطأ',
        labelEn: 'Error',
        cls: 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70',
        icon: <XCircle className="h-3.5 w-3.5 shrink-0" />,
      };
    }
    return {
      labelAr: 'تحليل',
      labelEn: 'Insight',
      cls: 'text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800/70',
      icon: <Info className="h-3.5 w-3.5 shrink-0" />,
    };
  };

  const scoreTone = (s: number) =>
    s >= 85
      ? 'text-emerald-600 dark:text-emerald-400'
      : s >= 65
        ? 'text-sky-600 dark:text-sky-400'
        : s >= 45
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-rose-600 dark:text-rose-400';

  const barTone = (ratio: number) =>
    ratio >= 0.8 ? 'bg-emerald-500' : ratio >= 0.6 ? 'bg-sky-500' : ratio >= 0.4 ? 'bg-amber-500' : 'bg-rose-500';

  // ---------------- ACTIVE TOOL WORKSPACE ----------------
  if (activeTool) {
    const isEnglishImproved = activeTool.subject === 'english' || activeTool.id === 'sci_chem_balancer';
    return (
      <div className="space-y-4">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setActiveToolId('');
                  setResult(null);
                  setErrorMsg('');
                }}
                className="inline-flex h-8 items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
              >
                <BackIcon className="h-3.5 w-3.5" />
                <span>
                  {isAr
                    ? `العودة إلى قائمة الأدوات الذكية (${counts.all})`
                    : `Back to Smart Evaluators (${counts.all})`}
                </span>
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? activeTool.titleAr : activeTool.titleEn}
                </h3>
                <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {isAr ? activeTool.badgeAr : activeTool.badgeEn}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {isAr ? activeTool.descAr : activeTool.descEn}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fillSample}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-3 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{isAr ? 'جرّب مثالاً جاهزاً' : 'Try Sample'}</span>
              </button>
              <button
                type="button"
                onClick={clearInputs}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-slate-400 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isAr ? 'مسح' : 'Clear'}</span>
              </button>
            </div>
          </div>

          {activeTool.supportsGrade && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 me-1">
                {isAr ? 'المستوى:' : 'Level:'}
              </span>
              {(
                [
                  { id: 'elementary', ar: 'ابتدائي', en: 'Elementary' },
                  { id: 'intermediate', ar: 'متوسط', en: 'Middle' },
                  { id: 'secondary', ar: 'ثانوي', en: 'High School' },
                  { id: 'university', ar: 'جامعي', en: 'University' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGradeLevel(g.id)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    gradeLevel === g.id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  {isAr ? g.ar : g.en}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                {isAr ? activeTool.input1LabelAr : activeTool.input1LabelEn}
              </span>
              <textarea
                dir={activeTool.input1Dir}
                rows={activeTool.input2LabelAr ? 3 : 4}
                value={input1}
                onChange={(e) => setInput1(e.target.value)}
                placeholder={isAr ? activeTool.input1PlaceholderAr : activeTool.input1PlaceholderEn}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none leading-relaxed"
              />
            </label>

            {activeTool.input2LabelAr && (
              <label className="block space-y-1.5">
                <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {isAr ? activeTool.input2LabelAr : activeTool.input2LabelEn}
                </span>
                <textarea
                  dir={activeTool.input2Dir ?? 'auto'}
                  rows={4}
                  value={input2}
                  onChange={(e) => setInput2(e.target.value)}
                  placeholder={isAr ? activeTool.input2PlaceholderAr : activeTool.input2PlaceholderEn}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none leading-relaxed"
                />
              </label>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleRun()}
            className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>
              {loading
                ? isAr
                  ? 'جارٍ التحليل والتقييم...'
                  : 'Analyzing...'
                : isAr
                  ? activeTool.ctaLabelAr
                  : activeTool.ctaLabelEn}
            </span>
          </button>
        </section>

        {/* RESULT SECTION */}
        {result && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5">
            {/* Summary & Score */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {result.scoreLabel}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {result.summary}
                </p>
              </div>
              {activeTool.showScore && (
                <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-4 py-2.5">
                  <span className={`text-3xl font-black tabular-nums ${scoreTone(result.score)}`}>
                    {result.score}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/ 100</span>
                </div>
              )}
            </div>

            {/* Criteria Rubric Bars */}
            {result.criteria.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'تفصيل التقييم وفق المعايير' : 'Criteria Breakdown'}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.criteria.map((c, i) => {
                    const ratio = c.max > 0 ? Math.max(0, Math.min(1, c.score / c.max)) : 0;
                    return (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold">
                          <span className="text-slate-800 dark:text-slate-100">{c.label}</span>
                          <span className="tabular-nums text-slate-600 dark:text-slate-300">
                            {c.score} / {c.max}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barTone(ratio)}`}
                            style={{ width: `${Math.round(ratio * 100)}%` }}
                          />
                        </div>
                        {c.note && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{c.note}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Item-by-Item Analysis */}
            {result.items.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'التحليل والتصحيح التفصيلي' : 'Detailed Breakdown'}
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {result.items.map((it, i) => {
                    const meta = statusMeta(it.status);
                    return (
                      <div key={i} className="p-3.5 bg-white dark:bg-[#111827] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{it.label}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}
                          >
                            {meta.icon}
                            <span>{isAr ? meta.labelAr : meta.labelEn}</span>
                          </span>
                        </div>
                        {(it.studentText || it.correctText) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm pt-0.5">
                            {it.studentText && (
                              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5 text-slate-700 dark:text-slate-300">
                                <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">
                                  {isAr ? 'المُدخل / المرصود:' : 'Input / Observed:'}
                                </span>
                                <span dir="auto">{it.studentText}</span>
                              </div>
                            )}
                            {it.correctText && (
                              <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 text-emerald-900 dark:text-emerald-200">
                                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block mb-0.5">
                                  {isAr ? 'الصواب / التحليل:' : 'Correction / Result:'}
                                </span>
                                <span dir="auto">{it.correctText}</span>
                              </div>
                            )}
                          </div>
                        )}
                        {it.explanation && (
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {it.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Improved / Model / Final Output */}
            {result.improvedText && (
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? activeTool.resultTitleAr : activeTool.resultTitleEn}
                  </h4>
                  <button
                    type="button"
                    onClick={() => void handleCopyImproved(result.improvedText)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                  </button>
                </div>
                <div
                  dir={isEnglishImproved ? 'ltr' : 'auto'}
                  className={`rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 ${
                    isEnglishImproved ? 'text-start' : ''
                  }`}
                >
                  <AiRichResponse
                    text={result.improvedText}
                    subject={subject === 'science' ? 'science' : subject === 'arabic' ? 'arabic' : subject === 'english' ? 'english' : subject === 'math' ? 'math' : subject === 'nafis' ? 'nafis' : subject === 'qudurat' ? 'qudurat' : 'general'}
                    lang={isEnglishImproved ? 'en' : lang}
                    showChrome={false}
                  />
                </div>
              </div>
            )}

            {/* Tips */}
            {result.tips.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'نصائح عملية للتحسين' : 'Actionable Study Tips'}
                </h4>
                <ul className="list-disc ps-5 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {result.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  // ---------------- CATALOG GRID OF 25 TOOLS ----------------
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {isAr
                ? `أدوات التقييم والتصحيح الذكية (${counts.all} ميزة بالذكاء الاصطناعي)`
                : `Smart AI Evaluators & Checkers (${counts.all} Features)`}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'اختر أي أداة ذكية للتصحيح الفوري، التقييم من 100، موازنة المعادلات، أو التحليل والتدريب في لغتي والعلوم والإنجليزية والرياضيات ونافس والقدرات.'
                : 'Pick any AI evaluator to grade, proofread, balance equations, or coach step by step across Arabic, Science, English, Math, Nafis, and Qudurat.'}
            </p>
          </div>
          {onOpenArabicCoreEval && (
            <button
              type="button"
              onClick={onOpenArabicCoreEval}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isAr ? 'مقيّم التعبير والإعراب (3 أوضاع)' : 'Essay & I’rab (3 Modes)'}</span>
            </button>
          )}
        </div>

        {/* Subject Scope Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', ar: `الكل (${counts.all})`, en: `All (${counts.all})` },
              { id: 'arabic', ar: `لغتي (${counts.arabic})`, en: `Arabic (${counts.arabic})` },
              { id: 'science', ar: `العلوم (${counts.science})`, en: `Science (${counts.science})` },
              { id: 'english', ar: `الإنجليزية (${counts.english})`, en: `English (${counts.english})` },
              { id: 'math', ar: `الرياضيات (${counts.math})`, en: `Math (${counts.math})` },
              { id: 'nafis', ar: `نافس (${counts.nafis})`, en: `Nafis (${counts.nafis})` },
              { id: 'qudurat', ar: `القدرات (${counts.qudurat})`, en: `Qudurat (${counts.qudurat})` },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setScope(s.id);
                setBranchFilter('all');
              }}
              className={`h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                scope === s.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
              }`}
            >
              {isAr ? s.ar : s.en}
            </button>
          ))}
        </div>

        {/* Science Sub-Branch Filter */}
        {scope === 'science' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', ar: 'جميع فروع العلوم', en: 'All Science' },
                { id: 'physics', ar: 'فيزياء', en: 'Physics' },
                { id: 'chemistry', ar: 'كيمياء', en: 'Chemistry' },
                { id: 'biology', ar: 'أحياء', en: 'Biology' },
                { id: 'earth', ar: 'الأرض والفضاء', en: 'Earth & Space' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBranchFilter(b.id)}
                className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  branchFilter === b.id
                    ? 'border-cyan-600 bg-cyan-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                }`}
              >
                {isAr ? b.ar : b.en}
              </button>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? `ابحث في الـ ${counts.all} أداة (مثال: إملاء، تشكيل، معادلات، توفل، تفاضل، نافس، قدرات)...`
                : `Search ${counts.all} evaluators (e.g., spelling, TOEFL, calculus, Nafis, Qudurat)...`
            }
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 ps-10 pe-4 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </section>

      {/* Responsive Grid: 1 col phone / 2 col tablet / 3 col laptop */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleTools.map((tool) => {
          const accent =
            tool.subject === 'arabic'
              ? 'text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30'
              : tool.subject === 'science'
                ? 'text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/70 dark:bg-cyan-950/30'
                : tool.subject === 'math'
                  ? 'text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30'
                  : tool.subject === 'nafis'
                    ? 'text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/30'
                    : tool.subject === 'qudurat'
                      ? 'text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30'
                      : 'text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-900/60 bg-teal-50/70 dark:bg-teal-950/30';
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => openTool(tool)}
              className="group flex flex-col justify-between text-start rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${accent}`}>
                    {isAr ? tool.badgeAr : tool.badgeEn}
                  </span>
                  {tool.showScore && (
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                      {isAr ? 'درجة /100' : 'Score /100'}
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                  {isAr ? tool.titleAr : tool.titleEn}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {isAr ? tool.descAr : tool.descEn}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? tool.ctaLabelAr : tool.ctaLabelEn}</span>
              </div>
            </button>
          );
        })}
      </div>

      {visibleTools.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {isAr ? 'لم يتم العثور على أداة مطابقة للبحث.' : 'No matching evaluator found.'}
        </div>
      )}
    </div>
  );
};
