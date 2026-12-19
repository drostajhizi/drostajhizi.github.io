import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';
import {
  getQuizTopicsBySubject,
  getScienceBranchNameAr,
  type QuizScienceBranch,
  type QuizSubject,
  type QuizTopicItem,
} from '../data/subjectQuizCatalog';

interface TopicQuizPanelProps {
  subject: QuizSubject;
  scienceBranch?: QuizScienceBranch;
  lang: LangCode;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

interface QuizQuestion {
  id: string;
  question: string;
  topicTag: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

type Difficulty = 'mixed' | 'easy' | 'medium' | 'hard';
type GradeLevel = 'elementary' | 'intermediate' | 'secondary' | 'university';
type ViewMode = 'setup' | 'quiz' | 'report';

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const SEEN_STORAGE_PREFIX = 'duroos_tajheez_topic_quiz_seen_v1_';

function readSeenQuestions(subject: QuizSubject): string[] {
  try {
    const raw = window.localStorage.getItem(`${SEEN_STORAGE_PREFIX}${subject}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(-60) : [];
  } catch {
    return [];
  }
}

function saveSeenQuestions(subject: QuizSubject, stems: string[]): void {
  try {
    window.localStorage.setItem(
      `${SEEN_STORAGE_PREFIX}${subject}`,
      JSON.stringify(stems.slice(-60))
    );
  } catch {
    // ignore storage quota errors
  }
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TopicQuizPanel: React.FC<TopicQuizPanelProps> = ({
  subject,
  scienceBranch,
  lang,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [view, setView] = useState<ViewMode>('setup');
  const [branchFilter, setBranchFilter] = useState<QuizScienceBranch | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedMode, setSelectedMode] = useState<'all_subject' | 'all_branch' | 'topic'>('all_subject');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<Difficulty>('mixed');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('intermediate');
  const [quizLang, setQuizLang] = useState<'ar' | 'en'>(
    subject === 'english' || lang === 'en' ? 'en' : 'ar'
  );

  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [activeTitle, setActiveTitle] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const timerRef = useRef<number | null>(null);

  const allSubjectTopics = useMemo(() => getQuizTopicsBySubject(subject), [subject]);

  useEffect(() => {
    setView('setup');
    setBranchFilter('all');
    setQuery('');
    setSelectedMode('all_subject');
    setSelectedTopicId('');
    setErrorMsg('');
    setQuestions([]);
    setQuizLang(subject === 'english' || lang === 'en' ? 'en' : 'ar');
  }, [lang, subject]);

  useEffect(() => {
    if (subject === 'science' && scienceBranch) {
      setBranchFilter('all');
    }
  }, [scienceBranch, subject]);

  useEffect(() => {
    if (view === 'quiz') {
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [view]);

  const branchTopics = useMemo(() => {
    if (subject !== 'science' || branchFilter === 'all') return allSubjectTopics;
    return allSubjectTopics.filter((t) => t.branch === branchFilter);
  }, [allSubjectTopics, branchFilter, subject]);

  const visibleTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return branchTopics;
    return branchTopics.filter(
      (t) =>
        t.titleAr.toLowerCase().includes(q) ||
        t.titleEn.toLowerCase().includes(q) ||
        t.descAr.toLowerCase().includes(q) ||
        t.descEn.toLowerCase().includes(q) ||
        t.sectionAr.toLowerCase().includes(q) ||
        t.sectionEn.toLowerCase().includes(q)
    );
  }, [branchTopics, query]);

  const subjectNameAr =
    subject === 'arabic'
      ? 'لغتي'
      : subject === 'science'
        ? 'العلوم'
        : subject === 'english'
          ? 'الإنجليزية'
          : 'الرياضيات';

  const selectedTopicObj: QuizTopicItem | null = useMemo(
    () => allSubjectTopics.find((t) => t.id === selectedTopicId) ?? null,
    [allSubjectTopics, selectedTopicId]
  );

  const currentScopeLabel = useMemo(() => {
    if (selectedMode === 'all_subject') {
      return isAr
        ? `اختبار شامل لجميع مواضيع ${subjectNameAr} (${allSubjectTopics.length} موضوعاً)`
        : `Comprehensive quiz covering all ${allSubjectTopics.length} topics`;
    }
    if (selectedMode === 'all_branch' && subject === 'science' && branchFilter !== 'all') {
      return isAr
        ? `اختبار شامل لجميع مواضيع ${getScienceBranchNameAr(branchFilter)} (${branchTopics.length} مواضيع)`
        : `Comprehensive ${branchFilter} quiz (${branchTopics.length} topics)`;
    }
    if (selectedTopicObj) {
      return isAr ? selectedTopicObj.titleAr : selectedTopicObj.titleEn;
    }
    return isAr
      ? `اختبار شامل لجميع مواضيع ${subjectNameAr}`
      : `Comprehensive all-topics quiz`;
  }, [allSubjectTopics.length, branchFilter, branchTopics.length, isAr, selectedMode, selectedTopicObj, subject, subjectNameAr]);

  const startQuiz = async () => {
    const targetCount = Math.max(3, Math.min(30, Math.round(questionCount) || 10));
    let topicTitle = '';
    let scopeTopics: string[] = [];

    if (selectedMode === 'all_subject') {
      topicTitle = `اختبار شامل لجميع مواضيع ${subjectNameAr}`;
      scopeTopics = allSubjectTopics.map((t) => t.titleAr);
    } else if (selectedMode === 'all_branch' && subject === 'science' && branchFilter !== 'all') {
      topicTitle = `اختبار شامل لجميع مواضيع ${getScienceBranchNameAr(branchFilter)}`;
      scopeTopics = branchTopics.map((t) => t.titleAr);
    } else if (selectedTopicObj) {
      topicTitle = selectedTopicObj.titleAr;
      scopeTopics = [];
    } else {
      topicTitle = `اختبار شامل لجميع مواضيع ${subjectNameAr}`;
      scopeTopics = allSubjectTopics.map((t) => t.titleAr);
    }

    setLoading(true);
    setErrorMsg('');
    setLoadingProgress(isAr ? `جارٍ تأليف الأسئلة (0 / ${targetCount})...` : `Generating (0 / ${targetCount})...`);

    const collected: QuizQuestion[] = [];
    const seenStems = new Set<string>(readSeenQuestions(subject));
    const maxRounds = Math.min(5, Math.ceil(targetCount / 10) + 1);

    try {
      for (let round = 0; round < maxRounds && collected.length < targetCount; round++) {
        const needed = Math.min(10, targetCount - collected.length);
        const resp = await fetch(apiUrl('/api/ai/topic-quiz'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject,
            topicTitle,
            scopeTopics,
            questionCount: needed,
            difficulty,
            gradeLevel,
            language: quizLang,
            excludeQuestions: Array.from(seenStems).slice(-50),
          }),
        });
        const data = (await resp.json().catch(() => null)) as
          | { ok?: boolean; questions?: QuizQuestion[]; error?: string }
          | null;

        if (!resp.ok || !data?.ok || !Array.isArray(data.questions)) {
          if (collected.length > 0) break;
          setErrorMsg(
            data?.error ||
              (isAr
                ? 'تعذر توليد الاختبار حالياً، يرجى المحاولة مرة أخرى.'
                : 'Could not generate the quiz right now. Please try again.')
          );
          return;
        }

        for (const q of data.questions) {
          if (collected.length >= targetCount) break;
          const normStem = q.question.trim().toLowerCase();
          if (seenStems.has(normStem)) continue;
          seenStems.add(normStem);
          collected.push(q);
        }

        setLoadingProgress(
          isAr
            ? `جارٍ تأليف الأسئلة (${collected.length} / ${targetCount})...`
            : `Generating (${collected.length} / ${targetCount})...`
        );
      }

      if (!collected.length) {
        setErrorMsg(
          isAr
            ? 'لم نتمكن من إنشاء أسئلة جديدة الآن. حاول مرة أخرى.'
            : 'Unable to generate fresh questions right now. Please retry.'
        );
        return;
      }

      saveSeenQuestions(subject, Array.from(seenStems));
      setQuestions(collected);
      setActiveTitle(currentScopeLabel);
      setCurrentIdx(0);
      setAnswers({});
      setCheckedMap({});
      setElapsedSec(0);
      setView('quiz');
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذر الاتصال بالخادم، تحقق من الاتصال وأعد المحاولة.'
          : 'Could not reach the server. Check connection and try again.'
      );
    } finally {
      setLoading(false);
      setLoadingProgress('');
    }
  };

  const selectOption = (qIdx: number, optIdx: number) => {
    if (checkedMap[qIdx]) return;
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const checkCurrentQuestion = (qIdx: number) => {
    if (answers[qIdx] === undefined) return;
    setCheckedMap((prev) => ({ ...prev, [qIdx]: true }));
  };

  const finishQuiz = () => {
    const allChecked: Record<number, boolean> = {};
    questions.forEach((_, idx) => {
      allChecked[idx] = true;
    });
    setCheckedMap(allChecked);
    setView('report');
    const correctCount = questions.reduce(
      (acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0),
      0
    );
    const pct = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
    if (onRecordHistory) {
      onRecordHistory(
        `اختبار ${subjectNameAr}`,
        activeTitle.slice(0, 120),
        `${correctCount}/${questions.length} (${pct}%)`
      );
    }
  };

  const stats = useMemo(() => {
    let correct = 0;
    let answered = 0;
    const byTopic = new Map<string, { topic: string; correct: number; total: number }>();
    questions.forEach((q, idx) => {
      const a = answers[idx];
      if (a !== undefined) answered++;
      const isRight = a === q.correctIndex;
      if (isRight) correct++;
      const key = q.topicTag || subjectNameAr;
      const prev = byTopic.get(key) ?? { topic: key, correct: 0, total: 0 };
      prev.total += 1;
      if (isRight) prev.correct += 1;
      byTopic.set(key, prev);
    });
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    return {
      correct,
      wrong: questions.length - correct,
      answered,
      pct,
      byTopic: Array.from(byTopic.values()),
    };
  }, [answers, questions, subjectNameAr]);

  // ---------------- VIEW 1: REPORT ----------------
  if (view === 'report') {
    const letterLabels = ['أ', 'ب', 'ج', 'د'];
    const enLetters = ['A', 'B', 'C', 'D'];
    const letters = quizLang === 'en' ? enLetters : letterLabels;
    const scoreCls =
      stats.pct >= 85
        ? 'text-emerald-600 dark:text-emerald-400'
        : stats.pct >= 65
          ? 'text-sky-600 dark:text-sky-400'
          : stats.pct >= 50
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-rose-600 dark:text-rose-400';

    return (
      <div className="space-y-4">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <Trophy className="h-4 w-4" />
                <span>{isAr ? 'نتيجة التحقق من الاختبار' : 'Quiz Verification Report'}</span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{activeTitle}</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                {isAr
                  ? `الإجابات الصحيحة: ${stats.correct} من ${questions.length} · الوقت المستغرق: ${formatTimer(elapsedSec)}`
                  : `Correct: ${stats.correct}/${questions.length} · Time: ${formatTimer(elapsedSec)}`}
              </p>
            </div>
            <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-5 py-3">
              <span className={`text-3xl font-black tabular-nums ${scoreCls}`}>{stats.pct}%</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {stats.correct} / {questions.length}
              </span>
            </div>
          </div>

          {/* Topic breakdown (especially useful for comprehensive quizzes) */}
          {stats.byTopic.length > 1 && (
            <div className="space-y-2.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'مستوى إتقانك حسب الموضوع' : 'Mastery by Topic'}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {stats.byTopic.map((row) => {
                  const r = row.total ? row.correct / row.total : 0;
                  const bar = r >= 0.8 ? 'bg-emerald-500' : r >= 0.5 ? 'bg-amber-500' : 'bg-rose-500';
                  return (
                    <div
                      key={row.topic}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span className="text-slate-800 dark:text-slate-100 truncate">{row.topic}</span>
                        <span className="tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                          {row.correct}/{row.total}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.round(r * 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void startQuiz()}
              disabled={loading}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span>{isAr ? 'اختبار جديد بأسئلة مختلفة' : 'New Quiz (Fresh Questions)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('setup')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isAr ? 'تغيير الموضوع أو عدد الأسئلة' : 'Change Topic / Count'}</span>
            </button>
          </div>
        </section>

        {/* Full Answer Review */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-3">
          <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            {isAr ? 'مراجعة جميع الأسئلة والإجابات الصحيحة' : 'Full Answer Review'}
          </h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {questions.map((q, idx) => {
              const userAns = answers[idx];
              const isRight = userAns === q.correctIndex;
              return (
                <div key={q.id} className="py-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                      {idx + 1}. {q.topicTag}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        isRight
                          ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {isRight ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      <span>{isRight ? (isAr ? 'إجابة صحيحة' : 'Correct') : isAr ? 'إجابة غير صحيحة' : 'Incorrect'}</span>
                    </span>
                  </div>
                  <p dir="auto" className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                    {q.question}
                  </p>
                  <div className="text-xs sm:text-sm space-y-1">
                    {userAns !== undefined && !isRight && (
                      <div className="text-rose-600 dark:text-rose-400">
                        {isAr ? 'إجابتك: ' : 'Your answer: '}
                        <span dir="auto">
                          ({letters[userAns]}) {q.options[userAns]}
                        </span>
                      </div>
                    )}
                    <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {isAr ? 'الإجابة الصحيحة: ' : 'Correct answer: '}
                      <span dir="auto">
                        ({letters[q.correctIndex]}) {q.options[q.correctIndex]}
                      </span>
                    </div>
                    {q.explanation && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // ---------------- VIEW 2: ACTIVE QUIZ ----------------
  if (view === 'quiz' && questions.length > 0) {
    const q = questions[currentIdx];
    const selectedOpt = answers[currentIdx];
    const isChecked = Boolean(checkedMap[currentIdx]);
    const letters = quizLang === 'en' ? ['A', 'B', 'C', 'D'] : ['أ', 'ب', 'ج', 'د'];
    const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);

    return (
      <div className="space-y-4">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setView('setup')}
              className="inline-flex h-8 items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{isAr ? 'العودة لإعداد الاختبار' : 'Back to Setup'}</span>
            </button>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(elapsedSec)}
              </span>
              <span>
                {currentIdx + 1} / {questions.length}
              </span>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-600 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
              {q.topicTag}
            </span>
          </div>

          <h3 dir="auto" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
            {q.question}
          </h3>

          <div className="space-y-2.5">
            {q.options.map((opt, oIdx) => {
              const chosen = selectedOpt === oIdx;
              const isCorrect = oIdx === q.correctIndex;
              let cls =
                'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-100 hover:border-sky-400';
              if (isChecked) {
                if (isCorrect) {
                  cls =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                } else if (chosen && !isCorrect) {
                  cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                } else {
                  cls =
                    'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 text-slate-400 dark:text-slate-500';
                }
              } else if (chosen) {
                cls = 'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100';
              }

              return (
                <button
                  key={oIdx}
                  type="button"
                  onClick={() => selectOption(currentIdx, oIdx)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-start text-sm font-semibold transition-colors ${cls}`}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/25 text-xs font-bold">
                    {letters[oIdx]}
                  </span>
                  <span dir="auto" className="flex-1 leading-relaxed">
                    {opt}
                  </span>
                  {isChecked && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                  {isChecked && chosen && !isCorrect && <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />}
                </button>
              );
            })}
          </div>

          {isChecked && (
            <div
              className={`rounded-xl border p-3.5 space-y-1 text-xs sm:text-sm ${
                selectedOpt === q.correctIndex
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="font-bold">
                {selectedOpt === q.correctIndex
                  ? isAr
                    ? 'أحسنت! إجابة صحيحة.'
                    : 'Great job! Correct answer.'
                  : isAr
                    ? `الإجابة الصحيحة هي (${letters[q.correctIndex]}): ${q.options[q.correctIndex]}`
                    : `Correct answer is (${letters[q.correctIndex]}): ${q.options[q.correctIndex]}`}
              </div>
              {q.explanation && <p className="leading-relaxed opacity-90">{q.explanation}</p>}
            </div>
          )}

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                {isAr ? 'السابق' : 'Previous'}
              </button>
              {!isChecked && (
                <button
                  type="button"
                  disabled={selectedOpt === undefined}
                  onClick={() => checkCurrentQuestion(currentIdx)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs sm:text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-40 transition-colors"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>{isAr ? 'تحقق من إجابتي' : 'Check Answer'}</span>
                </button>
              )}
            </div>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex h-10 items-center rounded-xl bg-emerald-600 px-4 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
              >
                {isAr ? 'السؤال التالي' : 'Next Question'}
              </button>
            ) : (
              <button
                type="button"
                onClick={finishQuiz}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
              >
                <Trophy className="h-4 w-4" />
                <span>{isAr ? 'إنهاء وعرض التقرير' : 'Finish & See Report'}</span>
              </button>
            )}
          </div>
        </section>

        {/* Quick question navigator */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3">
          {questions.map((item, idx) => {
            const ch = checkedMap[idx];
            const ans = answers[idx];
            const cls =
              idx === currentIdx
                ? 'border-sky-600 bg-sky-600 text-white'
                : ch
                  ? ans === item.correctIndex
                    ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                  : ans !== undefined
                    ? 'border-sky-300 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-8 w-8 rounded-lg border text-xs font-bold tabular-nums transition-colors ${cls}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 3: SETUP ----------------
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            {isAr
              ? `اختبار تفاعلي في أي موضوع من ${subjectNameAr} — أو اختبار شامل للجميع`
              : `Interactive Topic & Comprehensive Quiz`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? 'اختر موضوعاً محدداً أو اختباراً شاملاً يغطي كل المواضيع، وحدد عدد الأسئلة والصعوبة، ثم تحقق من إجاباتك فوراً مع الشرح.'
              : 'Choose a single topic or a comprehensive all-topics exam, set question count & difficulty, and verify every answer.'}
          </p>
        </div>

        {/* Comprehensive All-Topics Card */}
        <button
          type="button"
          onClick={() => {
            setSelectedMode('all_subject');
            setSelectedTopicId('');
          }}
          className={`flex w-full items-start justify-between gap-3 rounded-xl border p-4 text-start transition-colors ${
            selectedMode === 'all_subject'
              ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 hover:border-emerald-400'
          }`}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <Layers className="h-4 w-4" />
              <span>{isAr ? 'الاختبار الشامل للمادة' : 'Comprehensive All-Topics Exam'}</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {isAr
                ? `اختبار شامل لكل مواضيع ${subjectNameAr} (${allSubjectTopics.length} موضوعاً)`
                : `All ${allSubjectTopics.length} Topics Mixed Exam`}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {isAr
                ? 'يوزّع الأسئلة الجديدة بتوازن على جميع الأقسام مع تقرير يوضح مستوى إتقانك لكل موضوع.'
                : 'Balances fresh questions across every section with a per-topic mastery breakdown.'}
            </p>
          </div>
          {selectedMode === 'all_subject' && (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-1" />
          )}
        </button>

        {/* Science Branch Switcher + Branch Comprehensive Card */}
        {subject === 'science' && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', ar: 'جميع الفروع (18)', en: 'All (18)' },
                  { id: 'physics', ar: 'الفيزياء (5)', en: 'Physics (5)' },
                  { id: 'chemistry', ar: 'الكيمياء (5)', en: 'Chemistry (5)' },
                  { id: 'biology', ar: 'الأحياء (4)', en: 'Biology (4)' },
                  { id: 'earth', ar: 'الأرض والفضاء (4)', en: 'Earth & Space (4)' },
                ] as const
              ).map((br) => (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => {
                    setBranchFilter(br.id);
                    if (br.id !== 'all') {
                      setSelectedMode('all_branch');
                      setSelectedTopicId('');
                    }
                  }}
                  className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    branchFilter === br.id
                      ? 'border-cyan-600 bg-cyan-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {isAr ? br.ar : br.en}
                </button>
              ))}
            </div>
            {branchFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedMode('all_branch');
                  setSelectedTopicId('');
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                  selectedMode === 'all_branch'
                    ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-400'
                }`}
              >
                <span>
                  {isAr
                    ? `اختبار شامل لجميع مواضيع ${getScienceBranchNameAr(branchFilter)} (${branchTopics.length} مواضيع)`
                    : `Comprehensive ${branchFilter} Quiz`}
                </span>
                {selectedMode === 'all_branch' && <CheckCircle2 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />}
              </button>
            )}
          </div>
        )}

        {/* Controls Bar: Count / Difficulty / Grade / Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {isAr ? 'عدد الأسئلة (3 – 30)' : 'Questions (3 – 30)'}
            </label>
            <div className="flex flex-wrap gap-1">
              {[5, 10, 15, 20, 30].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setQuestionCount(n)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-bold tabular-nums transition-colors ${
                    questionCount === n
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min={3}
                max={30}
                value={questionCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) setQuestionCount(Math.max(1, Math.min(30, val)));
                }}
                aria-label={isAr ? 'عدد مخصص من الأسئلة' : 'Custom question count'}
                className="h-8 w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-center text-xs font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {isAr ? 'الصعوبة' : 'Difficulty'}
            </span>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'mixed', ar: 'متنوع', en: 'Mixed' },
                  { id: 'easy', ar: 'سهل', en: 'Easy' },
                  { id: 'medium', ar: 'متوسط', en: 'Medium' },
                  { id: 'hard', ar: 'صعب', en: 'Hard' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`h-8 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                    difficulty === d.id
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isAr ? d.ar : d.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {isAr ? 'المرحلة الدراسية' : 'Grade Level'}
            </span>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'elementary', ar: 'ابتدائي', en: 'Elem' },
                  { id: 'intermediate', ar: 'متوسط', en: 'Mid' },
                  { id: 'secondary', ar: 'ثانوي', en: 'High' },
                  { id: 'university', ar: 'جامعي', en: 'Uni' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGradeLevel(g.id)}
                  className={`h-8 rounded-lg border px-2 text-xs font-semibold transition-colors ${
                    gradeLevel === g.id
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isAr ? g.ar : g.en}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {isAr ? 'لغة الأسئلة' : 'Quiz Language'}
            </span>
            <div className="flex gap-1">
              {(
                [
                  { id: 'ar', label: 'العربية' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setQuizLang(l.id)}
                  className={`h-8 flex-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    quizLang === l.id
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 min-w-0">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              {isAr ? 'الاختبار المختار: ' : 'Selected: '}
            </span>
            <span className="font-bold">{currentScopeLabel}</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void startQuiz()}
            className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>
              {loading
                ? loadingProgress
                : isAr
                  ? `ابدأ الاختبار (${Math.max(3, Math.min(30, questionCount))} سؤالاً)`
                  : `Start Quiz (${Math.max(3, Math.min(30, questionCount))} Qs)`}
            </span>
          </button>
        </div>
      </section>

      {/* Searchable Per-Topic Selector Grid */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr ? 'أو ابحث واختر موضوعاً محدداً للاختبار فيه...' : 'Or search and pick a specific topic...'
            }
            className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] ps-10 pe-4 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleTopics.map((topic) => {
            const active = selectedMode === 'topic' && selectedTopicId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  setSelectedMode('topic');
                  setSelectedTopicId(topic.id);
                }}
                className={`flex flex-col justify-between text-start rounded-xl border p-4 transition-colors gap-2 ${
                  active
                    ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-sky-400'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      {isAr ? topic.sectionAr : topic.sectionEn}
                    </span>
                    {active && <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {isAr ? topic.titleAr : topic.titleEn}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {isAr ? topic.descAr : topic.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
