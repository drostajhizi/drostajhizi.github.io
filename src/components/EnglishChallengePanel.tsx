import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FilePenLine,
  Loader2,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Square,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';

interface EnglishChallengePanelProps {
  lang: LangCode;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

type ChallengeMode = 'essay' | 'grammar_sentence';
type ToeflLevel = 'A2_B1' | 'B2' | 'C1' | 'C2';

interface ChallengeResult {
  ok: boolean;
  mode: ChallengeMode;
  level: ToeflLevel;
  score: number;
  maxScore: number;
  bandLabel: string;
  summary: string;
  ruleAppliedCorrectly: boolean;
  criteria: Array<{ label: string; score: number; max: number; note: string }>;
  issues: Array<{ type: string; studentText: string; correction: string; explanation: string }>;
  improvedVersion: string;
  extraExamples: string[];
  tips: string[];
}

interface EssayPrompt {
  id: string;
  level: ToeflLevel;
  titleAr: string;
  promptEn: string;
  minWords: number;
}

interface GrammarTarget {
  id: string;
  level: ToeflLevel;
  ruleEn: string;
  ruleAr: string;
  formula: string;
  taskAr: string;
  sampleHint: string;
}

const ESSAY_PROMPTS: EssayPrompt[] = [
  {
    id: 'e1',
    level: 'A2_B1',
    titleAr: 'التعليم عن بُعد مقابل الحضوري',
    promptEn: 'Do you prefer studying online or in a physical classroom? Explain your opinion with two reasons.',
    minWords: 60,
  },
  {
    id: 'e2',
    level: 'A2_B1',
    titleAr: 'هواية غيّرت حياتك',
    promptEn: 'Describe a hobby or sport you enjoy and explain how it helps you relax or learn.',
    minWords: 60,
  },
  {
    id: 'e3',
    level: 'A2_B1',
    titleAr: 'يوم لا يُنسى',
    promptEn: 'Write about a memorable day with your family or friends. What happened and why was it special?',
    minWords: 60,
  },
  {
    id: 'e4',
    level: 'A2_B1',
    titleAr: 'تعلّم لغة جديدة',
    promptEn: 'Why is learning a second language important for students today?',
    minWords: 60,
  },
  {
    id: 'e5',
    level: 'B2',
    titleAr: 'استخدام الهواتف في المدارس',
    promptEn: 'Should smartphones be banned inside classrooms, or used as learning tools? Support your view with specific examples.',
    minWords: 100,
  },
  {
    id: 'e6',
    level: 'B2',
    titleAr: 'العمل التطوعي للشباب',
    promptEn: 'Some argue that high school students should complete mandatory volunteer hours before graduating. Do you agree or disagree?',
    minWords: 100,
  },
  {
    id: 'e7',
    level: 'B2',
    titleAr: 'الذكاء الاصطناعي والتعليم',
    promptEn: 'How might artificial intelligence change the way students study and teachers assess learning over the next decade?',
    minWords: 100,
  },
  {
    id: 'e8',
    level: 'B2',
    titleAr: 'المدينة أم الريف',
    promptEn: 'Compare living in a large modern city with living in a small quiet town. Which environment is better for raising a family?',
    minWords: 100,
  },
  {
    id: 'e9',
    level: 'C1',
    titleAr: 'أتمتة الوظائف ومستقبل العمل',
    promptEn: 'As automation increasingly replaces routine jobs, how should universities adapt their curricula to prepare graduates for an uncertain economy?',
    minWords: 130,
  },
  {
    id: 'e10',
    level: 'C1',
    titleAr: 'الطاقة المتجددة والنمو الاقتصادي',
    promptEn: 'Evaluate the trade-offs between accelerating renewable energy transitions and maintaining affordable economic growth in developing nations.',
    minWords: 130,
  },
  {
    id: 'e11',
    level: 'C1',
    titleAr: 'وسائل التواصل والمجتمع',
    promptEn: 'Do social media platforms strengthen civic engagement or deepen social polarization? Defend your stance with balanced arguments.',
    minWords: 130,
  },
  {
    id: 'e12',
    level: 'C1',
    titleAr: 'استكشاف الفضاء مقابل مشاكل الأرض',
    promptEn: 'Should governments continue funding costly space exploration programs when urgent global challenges like clean water remain unsolved?',
    minWords: 130,
  },
  {
    id: 'e13',
    level: 'C2',
    titleAr: 'أخلاقيات البحث العلمي والخصوصية',
    promptEn: 'To what extent should predictive data analytics be regulated to balance scientific innovation against individual autonomy and privacy?',
    minWords: 160,
  },
  {
    id: 'e14',
    level: 'C2',
    titleAr: 'التراث الثقافي في عصر العولمة',
    promptEn: 'Analyze how globalization paradoxically fosters both cultural homogenization and renewed efforts to preserve linguistic heritage.',
    minWords: 160,
  },
  {
    id: 'e15',
    level: 'C2',
    titleAr: 'اقتصاد المعرفة والبحث الأكاديمي',
    promptEn: 'Critically examine whether open-access scientific publishing accelerates collective discovery or introduces new risks to peer-review rigor.',
    minWords: 160,
  },
  {
    id: 'e16',
    level: 'B2',
    titleAr: 'إدارة الوقت والنجاح الدراسي',
    promptEn: 'Many students suffer from procrastination before exams. What practical habits help learners manage their time effectively?',
    minWords: 100,
  },
];

const GRAMMAR_TARGETS: GrammarTarget[] = [
  {
    id: 'g1',
    level: 'A2_B1',
    ruleEn: 'Present Simple (Daily Habit)',
    ruleAr: 'المضارع البسيط (عادة يومية)',
    formula: 'Subject + base verb (-s/-es for he/she/it)',
    taskAr: 'اكتب جملة تصف فيها روتينك اليومي مع فاعل مفرد (he/she) أو (I).',
    sampleHint: 'My sister reads a scientific article every evening.',
  },
  {
    id: 'g2',
    level: 'A2_B1',
    ruleEn: 'Past Simple vs Past Continuous',
    ruleAr: 'الماضي البسيط مع الماضي المستمر (when/while)',
    formula: 'While + was/were + V-ing, Subject + V2',
    taskAr: 'اكتب جملة تحتوي على حدث مستمر قاطعه حدث مفاجئ باستخدام while أو when.',
    sampleHint: 'While I was revising my notes, the power went out.',
  },
  {
    id: 'g3',
    level: 'A2_B1',
    ruleEn: 'Present Perfect (for / since)',
    ruleAr: 'المضارع التام مع for أو since',
    formula: 'Subject + have/has + V3 + for/since...',
    taskAr: 'اكتب جملة تعبّر عن خبرة أو فعل مستمر حتى الآن باستخدام have/has + V3.',
    sampleHint: 'She has studied English for five years.',
  },
  {
    id: 'g4',
    level: 'A2_B1',
    ruleEn: 'First Conditional',
    ruleAr: 'الشرط الأول (واقعي للمستقبل)',
    formula: 'If + Present Simple, will + base verb',
    taskAr: 'اكتب جملة شرطية واقعية للمستقبل باستخدام If.',
    sampleHint: 'If you practice daily, your vocabulary will grow quickly.',
  },
  {
    id: 'g5',
    level: 'B2',
    ruleEn: 'Passive Voice (Present Perfect)',
    ruleAr: 'المبني للمجهول في المضارع التام',
    formula: 'Object + has/have + been + V3 (+ by ...)',
    taskAr: 'اكتب جملة بالمبني للمجهول في زمن المضارع التام.',
    sampleHint: 'Several innovative bridges have been built across the city.',
  },
  {
    id: 'g6',
    level: 'B2',
    ruleEn: 'Second Conditional',
    ruleAr: 'الشرط الثاني (خيالي / افتراضي)',
    formula: 'If + Past Simple (were), would + base verb',
    taskAr: 'اكتب جملة افتراضية غير حقيقية الآن باستخدام If + past، would.',
    sampleHint: 'If I had more free time, I would learn Japanese.',
  },
  {
    id: 'g7',
    level: 'B2',
    ruleEn: 'Non-defining Relative Clause',
    ruleAr: 'جملة الوصل غير المعرّفة (who / which / where)',
    formula: 'Noun, which/who + clause, main verb...',
    taskAr: 'اكتب جملة تحتوي على جملة وصل غير ضرورية محصورة بين فاصلتين.',
    sampleHint: 'Riyadh, which is expanding rapidly, hosts major global conferences.',
  },
  {
    id: 'g8',
    level: 'B2',
    ruleEn: 'Reported Speech (Statement)',
    ruleAr: 'الكلام غير المباشر (تحويل الزمن والضمائر)',
    formula: 'Subject + said/told + (that) + backshifted tense',
    taskAr: 'اكتب جملة تنقل فيها كلام شخص آخر في الماضي مع تحويل الزمن.',
    sampleHint: 'The teacher told us that the final exam would start early.',
  },
  {
    id: 'g9',
    level: 'B2',
    ruleEn: 'Gerund vs Infinitive',
    ruleAr: 'المصدر (to + V) مقابل اسم الفعل (V-ing)',
    formula: 'enjoy/avoid/suggest + V-ing  |  decide/refuse/manage + to V',
    taskAr: 'اكتب جملة واحدة تستخدم فيها V-ing بعد فعل يليه gerund، و to + V بعد فعل آخر.',
    sampleHint: 'Although he avoided speaking publicly, he managed to deliver a great talk.',
  },
  {
    id: 'g10',
    level: 'B2',
    ruleEn: 'Modal Deduction (must have / might have)',
    ruleAr: 'الاستنتاج في الماضي بأفعال المودال التامة',
    formula: 'must/might/can’t + have + V3',
    taskAr: 'اكتب جملة تستنتج فيها سبباً محتملاً أو مؤكداً لحدث وقع في الماضي.',
    sampleHint: 'The ground is wet; it must have rained heavily last night.',
  },
  {
    id: 'g11',
    level: 'C1',
    ruleEn: 'Third Conditional',
    ruleAr: 'الشرط الثالث (ندم أو افتراض في الماضي)',
    formula: 'If + had + V3, would have + V3',
    taskAr: 'اكتب جملة تعبّر عن نتيجة مختلفة لحدث وقع فعلاً في الماضي.',
    sampleHint: 'If the team had tested the prototype earlier, the launch would have succeeded.',
  },
  {
    id: 'g12',
    level: 'C1',
    ruleEn: 'Mixed Conditional',
    ruleAr: 'الشرط المختلط (ماضٍ أثر على الحاضر)',
    formula: 'If + had + V3, would + base verb (now)',
    taskAr: 'اكتب جملة شرط مختلطة تربط قراراً في الماضي بنتيجة في الحاضر.',
    sampleHint: 'If she had accepted that scholarship, she would be living in London now.',
  },
  {
    id: 'g13',
    level: 'C1',
    ruleEn: 'Participial Phrase (Reduced Clause)',
    ruleAr: 'العبارة الوصفية المختصرة (V-ing / V3)',
    formula: 'Having + V3, Subject + main verb...',
    taskAr: 'اكتب جملة تبدأ بعبارة وصفية مختصرة (Present أو Perfect Participle).',
    sampleHint: 'Having reviewed the literature thoroughly, the researcher proposed a new model.',
  },
  {
    id: 'g14',
    level: 'C1',
    ruleEn: 'Cleft Sentence (It was... / What...)',
    ruleAr: 'جملة التوكيد الانقسامية (Cleft Sentence)',
    formula: 'It was + [focus] + that...  OR  What + clause + is/was...',
    taskAr: 'اكتب جملة تؤكد على عنصر محدد باستخدام It was... that أو What... is.',
    sampleHint: 'What distinguishes top scholars is their relentless intellectual curiosity.',
  },
  {
    id: 'g15',
    level: 'C2',
    ruleEn: 'Negative Adverbial Inversion',
    ruleAr: 'القلب النحوي بعد الظروف السلبية (Not only / Seldom)',
    formula: 'Not only / Never / Rarely + aux verb + Subject + main verb',
    taskAr: 'اكتب جملة متقدمة تبدأ بـ Not only أو Rarely أو No sooner مع قلب الفعل المساعد قبل الفاعل.',
    sampleHint: 'Not only did the study validate the hypothesis, but it also uncovered a new trend.',
  },
  {
    id: 'g16',
    level: 'C2',
    ruleEn: 'Mandative Subjunctive',
    ruleAr: 'المضارع المنصوب الأكاديمي (Subjunctive Mood)',
    formula: 'essential/recommend/insist + that + Subject + base verb',
    taskAr: 'اكتب جملة أكاديمية تستخدم صيغة Subjunctive بعد essential/insist/recommend.',
    sampleHint: 'The committee recommended that every applicant submit an original portfolio.',
  },
];

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const LEVEL_OPTIONS: Array<{ id: ToeflLevel; label: string; band: string }> = [
  { id: 'A2_B1', label: 'A2 / B1', band: 'TOEFL 0–59' },
  { id: 'B2', label: 'B2', band: 'TOEFL 60–79' },
  { id: 'C1', label: 'C1', band: 'TOEFL 80–99' },
  { id: 'C2', label: 'C2', band: 'TOEFL 100–120' },
];

export const EnglishChallengePanel: React.FC<EnglishChallengePanelProps> = ({
  lang,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const [mode, setMode] = useState<ChallengeMode>('essay');
  const [level, setLevel] = useState<ToeflLevel>('B2');
  const [essayId, setEssayId] = useState<string>('e5');
  const [grammarId, setGrammarId] = useState<string>('g5');
  const [customTopicOrRule, setCustomTopicOrRule] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [studentText, setStudentText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<ChallengeResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Optional exam timer (in seconds)
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const activeEssay = useMemo(
    () => ESSAY_PROMPTS.find((e) => e.id === essayId) ?? ESSAY_PROMPTS[0],
    [essayId]
  );
  const activeGrammar = useMemo(
    () => GRAMMAR_TARGETS.find((g) => g.id === grammarId) ?? GRAMMAR_TARGETS[0],
    [grammarId]
  );

  const wordCount = useMemo(
    () => studentText.trim().split(/\s+/).filter(Boolean).length,
    [studentText]
  );

  const filteredEssays = useMemo(
    () => ESSAY_PROMPTS.filter((e) => e.level === level),
    [level]
  );
  const filteredGrammar = useMemo(
    () => GRAMMAR_TARGETS.filter((g) => g.level === level),
    [level]
  );

  const pickRandomPrompt = () => {
    setUseCustom(false);
    setResult(null);
    setErrorMsg('');
    if (mode === 'essay') {
      const pool = filteredEssays.length > 0 ? filteredEssays : ESSAY_PROMPTS;
      const others = pool.filter((e) => e.id !== essayId);
      const next = (others.length ? others : pool)[Math.floor(Math.random() * (others.length || pool.length))];
      setEssayId(next.id);
    } else {
      const pool = filteredGrammar.length > 0 ? filteredGrammar : GRAMMAR_TARGETS;
      const others = pool.filter((g) => g.id !== grammarId);
      const next = (others.length ? others : pool)[Math.floor(Math.random() * (others.length || pool.length))];
      setGrammarId(next.id);
    }
  };

  const handleSelectLevel = (nextLvl: ToeflLevel) => {
    setLevel(nextLvl);
    setResult(null);
    const eMatch = ESSAY_PROMPTS.find((e) => e.level === nextLvl);
    if (eMatch) setEssayId(eMatch.id);
    const gMatch = GRAMMAR_TARGETS.find((g) => g.level === nextLvl);
    if (gMatch) setGrammarId(gMatch.id);
  };

  const topicOrRuleValue = useCustom
    ? customTopicOrRule.trim()
    : mode === 'essay'
      ? activeEssay.promptEn
      : `${activeGrammar.ruleEn} (${activeGrammar.formula})`;

  const handleEvaluate = async () => {
    const cleanText = studentText.trim();
    if (!topicOrRuleValue) {
      setErrorMsg(
        isAr
          ? 'يرجى اختيار موضوع/قاعدة أو كتابة طلب مخصص أولاً.'
          : 'Please choose a prompt/rule or enter a custom one first.'
      );
      return;
    }
    if (!cleanText) {
      setErrorMsg(
        isAr
          ? mode === 'essay'
            ? 'اكتب فقرتك أو مقالك بالإنجليزية أولاً.'
            : 'اكتب جملتك بالإنجليزية أولاً.'
          : 'Please write your English response first.'
      );
      return;
    }

    setTimerRunning(false);
    setLoading(true);
    setErrorMsg('');
    setResult(null);

    try {
      const resp = await fetch(apiUrl('/api/ai/english-challenge'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          level,
          topicOrRule: topicOrRuleValue,
          studentText: cleanText,
        }),
      });
      const data = (await resp.json().catch(() => null)) as (ChallengeResult & { error?: string }) | null;
      if (!resp.ok || !data?.ok) {
        setErrorMsg(
          data?.error || (isAr ? 'تعذر إتمام التقييم حالياً، يرجى إعادة المحاولة.' : 'Evaluation failed. Please retry.')
        );
        return;
      }
      setResult(data);
      if (onRecordHistory) {
        onRecordHistory(
          mode === 'essay' ? 'اختبار تعبير إنجليزي' : 'تحدي جملة Grammar',
          topicOrRuleValue.slice(0, 120),
          `${data.score}/${data.maxScore} — ${data.bandLabel}`
        );
      }
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذر الاتصال بالخادم، تحقق من الاتصال وأعد المحاولة.'
          : 'Network error. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const scorePct = result ? Math.round((result.score / Math.max(1, result.maxScore)) * 100) : 0;

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              <FilePenLine className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <span>
                {isAr
                  ? 'اختبار الكتابة وتحدي القواعد الإنجليزية (توفل)'
                  : 'English Writing & Grammar Challenge Exam'}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'اختر «اكتب تعبيراً عن موضوع» لتصحيح مقالك بمعايير TOEFL، أو «تحدي Grammar» لكتابة جملة تطبّق قاعدة نحوية محددة مع تصحيح فوري.'
                : 'Choose Essay Writing Prompt (scored /30 TOEFL rubric) or Grammar Sentence Challenge (scored /10 with rule verification).'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono font-bold text-slate-700 dark:text-slate-200">
              <Clock className="h-3.5 w-3.5 text-teal-600" />
              {formatTimer(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500"
            >
              {timerRunning ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{timerRunning ? (isAr ? 'إيقاف' : 'Stop') : isAr ? 'مؤقت' : 'Timer'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setElapsedSec(0);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-400"
              title={isAr ? 'تصفير المؤقت' : 'Reset timer'}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('essay');
              setResult(null);
              setErrorMsg('');
            }}
            className={`rounded-xl border px-4 py-3 text-start transition-colors ${
              mode === 'essay'
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-400'
            }`}
          >
            <div className="text-sm font-bold">
              {isAr ? '١. اكتب تعبيراً عن موضوع (Essay Exam)' : '1. Essay Writing Prompt'}
            </div>
            <div className={`text-xs mt-0.5 ${mode === 'essay' ? 'text-teal-50' : 'text-slate-500 dark:text-slate-400'}`}>
              {isAr ? 'موضوعات توفل · تقييم من 30 · نسخة محسّنة' : 'TOEFL topics · Scored /30 · Upgraded rewrite'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('grammar_sentence');
              setResult(null);
              setErrorMsg('');
            }}
            className={`rounded-xl border px-4 py-3 text-start transition-colors ${
              mode === 'grammar_sentence'
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-400'
            }`}
          >
            <div className="text-sm font-bold">
              {isAr ? '٢. اكتب جملة فيها قاعدة (Grammar Challenge)' : '2. Grammar Sentence Challenge'}
            </div>
            <div className={`text-xs mt-0.5 ${mode === 'grammar_sentence' ? 'text-teal-50' : 'text-slate-500 dark:text-slate-400'}`}>
              {isAr ? '16 قاعدة نحو · فحص تطبيقي من 10 · أمثلة C1' : '16 grammar rules · Verified /10 · C1 examples'}
            </div>
          </button>
        </div>

        {/* TOEFL Level Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 me-1">
            {isAr ? 'المستوى:' : 'Level:'}
          </span>
          {LEVEL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectLevel(opt.id)}
              className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                level === opt.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
              }`}
            >
              {opt.label} · {opt.band}
            </button>
          ))}
        </div>

        {/* Prompt / Rule Selector Card */}
        <div className="rounded-xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/50 dark:bg-teal-950/20 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-teal-800 dark:text-teal-300">
              {mode === 'essay'
                ? isAr
                  ? 'المطلوب كتابته (موضوع التعبير)'
                  : 'Writing Prompt'
                : isAr
                  ? 'القاعدة المطلوب تطبيقها في جملة'
                  : 'Target Grammar Rule'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={pickRandomPrompt}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-50"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{isAr ? 'عشوائي' : 'Random'}</span>
              </button>
              <button
                type="button"
                onClick={() => setUseCustom((v) => !v)}
                className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  useCustom
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300'
                }`}
              >
                {useCustom
                  ? isAr
                    ? 'العودة للقائمة'
                    : 'Use Library'
                  : isAr
                    ? 'موضوع / قاعدة مخصصة'
                    : 'Custom Prompt'}
              </button>
            </div>
          </div>

          {useCustom ? (
            <input
              type="text"
              dir="auto"
              value={customTopicOrRule}
              onChange={(e) => setCustomTopicOrRule(e.target.value)}
              placeholder={
                mode === 'essay'
                  ? isAr
                    ? 'مثال: Write about the future of electric cars in cities...'
                    : 'Enter any custom essay prompt...'
                  : isAr
                    ? 'مثال: Present Perfect Continuous أو Third Conditional...'
                    : 'Enter any grammar rule...'
              }
              className="h-10 w-full rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
            />
          ) : mode === 'essay' ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {ESSAY_PROMPTS.filter((e) => e.level === level).map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      setEssayId(e.id);
                      setResult(null);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      essayId === e.id
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                    }`}
                  >
                    {e.titleAr}
                  </button>
                ))}
              </div>
              <p dir="ltr" className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white leading-relaxed text-start">
                {activeEssay.promptEn}
              </p>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? `عدد الكلمات المقترح: ${activeEssay.minWords}+ كلمة · الحالي: ${wordCount} كلمة`
                  : `Suggested length: ${activeEssay.minWords}+ words · Current: ${wordCount} words`}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {GRAMMAR_TARGETS.filter((g) => g.level === level).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setGrammarId(g.id);
                      setResult(null);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      grammarId === g.id
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                    }`}
                  >
                    {g.ruleEn}
                  </button>
                ))}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeGrammar.ruleAr} — <span dir="ltr">{activeGrammar.ruleEn}</span>
                </div>
                <div dir="ltr" className="inline-block rounded-md border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-mono text-teal-800 dark:text-teal-300">
                  {activeGrammar.formula}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">{activeGrammar.taskAr}</p>
              </div>
            </div>
          )}
        </div>

        {/* Answer Textarea */}
        <label className="block space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
            <span>
              {mode === 'essay'
                ? isAr
                  ? 'اكتب تعبيرك بالإنجليزية هنا'
                  : 'Write your essay here'
                : isAr
                  ? 'اكتب جملتك الإنجليزية التي تطبق القاعدة'
                  : 'Write your English sentence(s)'}
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {wordCount} {isAr ? 'كلمة' : 'words'}
            </span>
          </div>
          <textarea
            dir="ltr"
            rows={mode === 'essay' ? 6 : 3}
            value={studentText}
            onChange={(e) => setStudentText(e.target.value)}
            placeholder={
              mode === 'essay'
                ? 'Start writing your English paragraph or essay here...'
                : useCustom
                  ? 'Write one or two English sentences applying your chosen grammar rule...'
                  : `Example structure: ${activeGrammar.sampleHint}`
            }
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3.5 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:border-teal-500 focus:outline-none text-start"
          />
        </label>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleEvaluate()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>
              {loading
                ? isAr
                  ? 'جارٍ التصحيح والتقييم...'
                  : 'Grading...'
                : mode === 'essay'
                  ? isAr
                    ? 'قيّم التعبير (TOEFL /30)'
                    : 'Grade Essay (/30)'
                  : isAr
                    ? 'تحقق من القاعدة وقيّم (/10)'
                    : 'Verify Rule & Grade (/10)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStudentText('');
              setResult(null);
              setErrorMsg('');
            }}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-slate-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isAr ? 'مسح' : 'Clear'}</span>
          </button>
        </div>
      </section>

      {/* Evaluation Result */}
      {result && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-teal-700 dark:text-teal-400">{result.bandLabel}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    result.ruleAppliedCorrectly
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {result.ruleAppliedCorrectly ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {mode === 'essay'
                          ? isAr
                            ? 'مرتبط بالموضوع'
                            : 'On Topic'
                          : isAr
                            ? 'تم تطبيق القاعدة بنجاح'
                            : 'Rule Applied'}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      <span>
                        {mode === 'essay'
                          ? isAr
                            ? 'يحتاج تركيزاً أدق'
                            : 'Partially Off Topic'
                          : isAr
                            ? 'تطبيق القاعدة يحتاج تعديلاً'
                            : 'Rule Needs Fix'}
                      </span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{result.summary}</p>
            </div>
            <div className="shrink-0 flex sm:flex-col items-baseline sm:items-end gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5">
              <span
                className={`text-3xl font-black tabular-nums ${
                  scorePct >= 80
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : scorePct >= 60
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {result.score}
              </span>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/ {result.maxScore}</span>
            </div>
          </div>

          {result.criteria.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.criteria.map((c, idx) => {
                const ratio = Math.max(0, Math.min(1, c.score / Math.max(1, c.max)));
                return (
                  <div
                    key={idx}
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
                        className={`h-full rounded-full ${
                          ratio >= 0.8 ? 'bg-emerald-500' : ratio >= 0.6 ? 'bg-sky-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.round(ratio * 100)}%` }}
                      />
                    </div>
                    {c.note && <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{c.note}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {result.issues.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'ملاحظات وتصحيحات الأخطاء' : 'Specific Corrections'}
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {result.issues.map((it, idx) => (
                  <div key={idx} className="p-3 bg-white dark:bg-[#111827] space-y-1.5">
                    <span className="inline-block rounded bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                      {it.type}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                      {it.studentText && (
                        <div dir="ltr" className="rounded-lg bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-rose-700 dark:text-rose-300 line-through text-start">
                          {it.studentText}
                        </div>
                      )}
                      {it.correction && (
                        <div dir="ltr" className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 text-emerald-800 dark:text-emerald-200 font-medium text-start">
                          {it.correction}
                        </div>
                      )}
                    </div>
                    {it.explanation && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{it.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.improvedVersion && (
            <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isAr ? 'النسخة المحسّنة والنموذجية' : 'Upgraded Model Version'}
                </h4>
                <button
                  type="button"
                  onClick={() => void handleCopy(result.improvedVersion)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                </button>
              </div>
              <div
                dir="ltr"
                className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 text-sm text-slate-900 dark:text-slate-100 whitespace-pre-wrap leading-relaxed text-start"
              >
                {result.improvedVersion}
              </div>
            </div>
          )}

          {result.extraExamples.length > 0 && (
            <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {mode === 'essay'
                  ? isAr
                    ? 'جمل أكاديمية قوية لرفع الدرجة'
                    : 'High-Scoring Academic Sentences'
                  : isAr
                    ? 'أمثلة إضافية بمستوى C1 / TOEFL على نفس القاعدة'
                    : 'Extra C1 / TOEFL Examples'}
              </h4>
              <ul className="space-y-1.5">
                {result.extraExamples.map((ex, i) => (
                  <li
                    key={i}
                    dir="ltr"
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-200 text-start"
                  >
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.tips.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-200 dark:border-slate-800 pt-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? 'نصائح عملية للتحسين' : 'Actionable Tips'}
              </h4>
              <ul className="list-disc ps-5 space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {result.tips.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
