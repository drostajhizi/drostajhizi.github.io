import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Circle, GraduationCap, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { STUDY_PLANS } from '../data/studyPlans';
import type { LangCode, ModuleId } from '../types/math';

interface StudyPlansModuleProps {
  lang: LangCode;
  completedLessons: string[];
  onToggleLesson: (lessonId: string) => void;
  onJumpToModule: (moduleId: ModuleId) => void;
}

export const StudyPlansModule: React.FC<StudyPlansModuleProps> = ({
  lang,
  completedLessons,
  onToggleLesson,
  onJumpToModule,
}) => {
  const isAr = lang === 'ar';
  const [activePlanId, setActivePlanId] = useState(STUDY_PLANS[0].id);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});

  const activePlan = STUDY_PLANS.find((p) => p.id === activePlanId) || STUDY_PLANS[0];
  const totalLessonsAll = STUDY_PLANS.reduce((acc, p) => acc + p.lessons.length, 0);
  const completedCount = completedLessons.length;

  // Pomodoro Focus Timer
  const [timerPreset, setTimerPreset] = useState<25 | 5 | 15>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState<number>(() => {
    try {
      const parsed = Number(localStorage.getItem('mathpro_pomodoro_sessions_v2'));
      return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100_000 ? parsed : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (timerPreset === 25) {
            setSessionsDone((c) => {
              const next = c + 1;
              try {
                localStorage.setItem('mathpro_pomodoro_sessions_v2', String(next));
              } catch {
                // ignore
              }
              return next;
            });
          }
          return timerPreset * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerPreset]);

  const selectPreset = (mins: 25 | 5 | 15) => {
    setTimerRunning(false);
    setTimerPreset(mins);
    setSecondsLeft(mins * 60);
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  const checkPractice = (lessonId: string, expected: number, tolerance = 1e-3) => {
    const raw = Number(answers[lessonId]);
    if (Number.isNaN(raw)) {
      setFeedback((prev) => ({ ...prev, [lessonId]: 'wrong' }));
      return;
    }
    const ok = Math.abs(raw - expected) <= tolerance;
    setFeedback((prev) => ({ ...prev, [lessonId]: ok ? 'correct' : 'wrong' }));
    if (ok && !completedLessons.includes(lessonId)) {
      onToggleLesson(lessonId);
    }
  };

  const totalPct = totalLessonsAll > 0 ? Math.round((completedCount / totalLessonsAll) * 100) : 0;
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference * (1 - totalPct / 100);

  return (
    <div className="space-y-6 animate-fade-slide">
      {/* Study Focus Pomodoro Timer */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {isAr ? 'مؤقت التركيز الدراسي (Pomodoro)' : 'Study Focus Timer (Pomodoro)'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {isAr ? `الجلسات المكتملة: ${sessionsDone}` : `Completed focus sessions: ${sessionsDone}`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {([
              { m: 25 as const, label: isAr ? 'تركيز 25د' : '25m Focus' },
              { m: 5 as const, label: isAr ? 'استراحة 5د' : '5m Break' },
              { m: 15 as const, label: isAr ? 'راحة 15د' : '15m Long' },
            ]).map((p) => (
              <button
                key={p.m}
                type="button"
                onClick={() => selectPreset(p.m)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  timerPreset === p.m
                    ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div dir="ltr" className="font-math text-2xl font-bold text-slate-900 dark:text-white tabular-nums min-w-[74px] text-center">
            {minsDisplay}:{secsDisplay}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{timerRunning ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'بدء' : 'Start')}</span>
            </button>
            <button
              type="button"
              onClick={() => selectPreset(timerPreset)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Plan Track Selector */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? 'خطط الدراسة والمسارات التعليمية التفاعلية' : 'Structured Math Study Plans & Roadmaps'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'اختر مسارك الدراسي، راجع القوانين الأساسية، وحل التمرين التفاعلي لإنهاء كل أسبوع.'
                : 'Choose a curriculum track, review key theorems, and complete the checkpoint drill for each week.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5">
              <svg width="52" height="52" viewBox="0 0 56 56" className="shrink-0">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-slate-200 dark:text-slate-800"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 28 28)"
                  className="text-sky-600 dark:text-sky-400 transition-all duration-500"
                />
                <text
                  x="28"
                  y="32"
                  textAnchor="middle"
                  className="fill-slate-900 dark:fill-white font-math text-[11px] font-bold"
                >
                  {totalPct}%
                </text>
              </svg>
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                {isAr
                  ? `${completedCount} / ${totalLessonsAll} دروس`
                  : `${completedCount} / ${totalLessonsAll} lessons`}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onJumpToModule('mod-exam')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{isAr ? 'مركز الاختبارات متعدد المستويات' : 'Multi-Level Exam Studio'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STUDY_PLANS.map((plan) => {
            const doneInPlan = plan.lessons.filter((l) => completedLessons.includes(l.id)).length;
            const selected = plan.id === activePlan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setActivePlanId(plan.id)}
                className={`rounded-xl border p-4 text-start transition-colors ${
                  selected
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr ? `${plan.durationWeeks} أسابيع · ${plan.levelAr}` : `${plan.durationWeeks} Weeks · ${plan.levelEn}`}
                </div>
                <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? plan.titleAr : plan.titleEn}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs font-math text-sky-700 dark:text-sky-400 tabular-nums">
                  <span>
                    {doneInPlan}/{plan.lessons.length}
                  </span>
                  <span>
                    {Math.round((doneInPlan / plan.lessons.length) * 100)}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all"
                    style={{ width: `${(doneInPlan / plan.lessons.length) * 100}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Plan Lessons */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="mb-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? activePlan.audienceAr : activePlan.audienceEn}
          </div>
          <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {isAr ? activePlan.titleAr : activePlan.titleEn}
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {isAr ? activePlan.descriptionAr : activePlan.descriptionEn}
          </p>
        </div>

        <div className="space-y-4">
          {activePlan.lessons.map((lesson) => {
            const isDone = completedLessons.includes(lesson.id);
            const fb = feedback[lesson.id];
            return (
              <div
                key={lesson.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleLesson(lesson.id)}
                      aria-label="Toggle lesson completion"
                      className="mt-0.5 text-sky-600 dark:text-sky-400"
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400" />
                      )}
                    </button>
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {isAr
                          ? `الأسبوع ${lesson.week} · ${lesson.durationMin} دقيقة`
                          : `Week ${lesson.week} · ${lesson.durationMin} min`}
                      </div>
                      <h4 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                        {isAr ? lesson.titleAr : lesson.titleEn}
                      </h4>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onJumpToModule(lesson.targetModule)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
                  >
                    <span>{isAr ? 'فتح المختبر التطبيقي' : 'Open Lab'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isAr ? lesson.summaryAr : lesson.summaryEn}
                </p>

                <div dir="ltr" className="mt-3 flex flex-wrap gap-2">
                  {lesson.keyFormulas.map((f) => (
                    <code
                      key={f}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1 font-math text-xs text-sky-700 dark:text-sky-300"
                    >
                      {f}
                    </code>
                  ))}
                </div>

                {/* Checkpoint Practice Drill */}
                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    {isAr ? 'تمرين التحقق:' : 'Checkpoint Drill:'}{' '}
                    {isAr ? lesson.practice.promptAr : lesson.practice.promptEn}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      step="any"
                      value={answers[lesson.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [lesson.id]: e.target.value }))
                      }
                      placeholder={isAr ? 'أدخل الإجابة الرقمية' : 'Enter numeric answer'}
                      className="w-44 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-math text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        checkPractice(lesson.id, lesson.practice.answer, lesson.practice.tolerance)
                      }
                      className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      {isAr ? 'تحقق' : 'Check'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setShowHint((prev) => ({ ...prev, [lesson.id]: !prev[lesson.id] }))
                      }
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      {isAr ? 'تلميح' : 'Hint'}
                    </button>

                    {fb === 'correct' && (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {isAr ? 'إجابة صحيحة — تم إكمال الدرس' : 'Correct — Lesson completed'}
                      </span>
                    )}
                    {fb === 'wrong' && (
                      <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {isAr ? 'حاول مرة أخرى أو راجع التلميح' : 'Try again or inspect the hint'}
                      </span>
                    )}
                  </div>
                  {showHint[lesson.id] && (
                    <div className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                      {isAr ? lesson.practice.hintAr : lesson.practice.hintEn}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
