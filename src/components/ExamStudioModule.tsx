import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  HelpCircle,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';

interface ExamStudioModuleProps {
  lang: LangCode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
  onOpenNafisQudurat?: () => void;
}

export type ExamLevel = 'beginner' | 'intermediate' | 'advanced' | 'olympiad';
export type ExamTopic = 'all' | 'algebra' | 'calculus' | 'geometry' | 'matrices' | 'stats';
export type QuestionKind = 'mcq' | 'numeric' | 'boolean' | 'fill_blank' | 'visual_graph';

interface ExamQuestion {
  id: string;
  level: ExamLevel;
  topic: Exclude<ExamTopic, 'all'>;
  kind: QuestionKind;
  prompt: string;
  formulaHint: string;
  lawTitle: string;
  explanation: string;
  options?: string[];
  correctOptionIndex?: number;
  numericAnswer?: number;
  numericTolerance?: number;
  booleanAnswer?: boolean;
  blankAnswer?: string;
  visualSpec?: {
    kind: 'curve' | 'triangle' | 'circle_sector' | 'normal_curve';
    expr?: (x: number) => number;
    label?: string;
    a?: number;
    b?: number;
    angleDeg?: number;
    zVal?: number;
  };
}

interface ExamAttemptRecord {
  id: string;
  date: string;
  level: ExamLevel;
  topic: ExamTopic;
  score: number;
  total: number;
  accuracy: number;
  bestStreak: number;
}

const LEVEL_META: Record<
  ExamLevel,
  { label: string; timePerQ: number; points: number; desc: string }
> = {
  beginner: {
    label: 'المبتدئ (تأسيسي)',
    timePerQ: 45,
    points: 10,
    desc: 'أساسيات الحساب والجبر والمفاهيم الهندسية الأولية.',
  },
  intermediate: {
    label: 'المتوسط (قياسي)',
    timePerQ: 60,
    points: 20,
    desc: 'معادلات تربيعية، اشتقاق مباشر، مثلثات وإحصاء.',
  },
  advanced: {
    label: 'المتقدم (جامعي)',
    timePerQ: 75,
    points: 35,
    desc: 'تكامل، قيم ذاتية، أعداد مركبة ونظرية أعداد.',
  },
  olympiad: {
    label: 'الأولمبياد (تحدي النخبة)',
    timePerQ: 90,
    points: 50,
    desc: 'مسائل مركبة وربط مفاهيم عميقة وسرعة بديهة.',
  },
};

const TOPIC_META: Record<ExamTopic, string> = {
  all: 'شامل (جميع المسارات)',
  algebra: 'الجبر والمعادلات',
  calculus: 'التفاضل والتكامل',
  geometry: 'الهندسة والمثلثات',
  matrices: 'المصفوفات والأعداد المركبة',
  stats: 'الإحصاء ونظرية الأعداد',
};

const KIND_LABELS: Record<QuestionKind, string> = {
  mcq: 'اختيار من متعدد',
  numeric: 'إجابة رقمية دقيقة',
  boolean: 'صواب أم خطأ',
  fill_blank: 'أكمل القانون / المعادلة',
  visual_graph: 'تحليل رسم بياني تفاعلي',
};

function generateExamQuestions(
  level: ExamLevel,
  topic: ExamTopic,
  count: number
): ExamQuestion[] {
  const pool: ExamQuestion[] = [];
  const randInt = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  // Dynamic Procedural Questions across topics & kinds
  const builders: Array<() => ExamQuestion> = [
    // 1. Visual Graph Curve (Algebra / Calculus)
    () => {
      const shift = level === 'beginner' ? randInt(1, 3) : randInt(2, 5);
      const isParabola = level !== 'beginner';
      const vertexY = isParabola ? -shift : shift;
      const ansText = isParabola ? `f(x) = x² - ${shift}` : `f(x) = x + ${shift}`;
      const options = isParabola
        ? [`f(x) = x² - ${shift}`, `f(x) = x² + ${shift}`, `f(x) = -x² + ${shift}`, `f(x) = 2x - ${shift}`]
        : [`f(x) = x + ${shift}`, `f(x) = x - ${shift}`, `f(x) = -x + ${shift}`, `f(x) = x² + ${shift}`];
      return {
        id: `q-vis-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'algebra',
        kind: 'visual_graph',
        prompt: isParabola
          ? `تأمل المنحنى المرسوم أمامك (رأسه عند y = ${vertexY}). ما هي معادلته الصحيحة؟`
          : `تأمل المستقيم المرسوم (ميله 1 ويقطع محور الصادات عند ${shift}). ما معادلته؟`,
        formulaHint: isParabola ? 'y = a(x - h)² + k' : 'y = mx + b',
        lawTitle: 'معادلة المنحنى والمقطع الصادي',
        explanation: `المقطع الصادي عند x = 0 يساوي ${vertexY} واتجاه الفتحة/الميل يحدد المعادلة: ${ansText}`,
        options,
        correctOptionIndex: 0,
        visualSpec: {
          kind: 'curve',
          expr: (x) => (isParabola ? x * x - shift : x + shift),
          label: `y-intercept = ${vertexY}`,
        },
      };
    },

    // 2. Visual Triangle Geometry
    () => {
      const base = randInt(4, 12);
      const height = randInt(3, 10);
      const area = 0.5 * base * height;
      return {
        id: `q-vis-tri-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'geometry',
        kind: 'visual_graph',
        prompt: `احسب مساحة المثلث الموضّح في الرسم الهندسي (القاعدة = ${base}، الارتفاع = ${height}).`,
        formulaHint: 'Area = ½ × b × h',
        lawTitle: 'مساحة المثلث بالقاعدة والارتفاع',
        explanation: `Area = 0.5 × ${base} × ${height} = ${area}`,
        options: [`${area}`, `${area * 2}`, `${base + height}`, `${area + 2}`],
        correctOptionIndex: 0,
        visualSpec: { kind: 'triangle', a: base, b: height },
      };
    },

    // 3. Visual Sector / Circle
    () => {
      const r = level === 'beginner' ? randInt(3, 6) : randInt(4, 10);
      const angle = [60, 90, 120, 180][randInt(0, 3)];
      const factor = angle / 360;
      const fracStr = angle === 60 ? '1/6' : angle === 90 ? '1/4' : angle === 120 ? '1/3' : '1/2';
      return {
        id: `q-vis-sec-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'geometry',
        kind: 'visual_graph',
        prompt: `نسبة مساحة القطاع الدائري المظلل بزاوية ${angle}° (حيث r = ${r}) إلى مساحة الدائرة الكاملة هي:`,
        formulaHint: 'Sector Ratio = θ° / 360°',
        lawTitle: 'مساحة القطاع الدائري',
        explanation: `${angle}° ÷ 360° = ${fracStr} من الدائرة الكاملة (أي ${Math.round(factor * 100)}%).`,
        options: [fracStr, '2/3', '1/8', '3/4'],
        correctOptionIndex: 0,
        visualSpec: { kind: 'circle_sector', a: r, angleDeg: angle },
      };
    },

    // 4. Numeric Calculus Derivative / Integral
    () => {
      if (level === 'beginner' || level === 'intermediate') {
        const a = randInt(2, 6);
        const b = randInt(1, 7);
        const x0 = randInt(1, 4);
        const ans = 2 * a * x0 + b;
        return {
          id: `q-num-calc-${Math.random().toString(36).slice(2, 8)}`,
          level,
          topic: 'calculus',
          kind: 'numeric',
          prompt: `أوجد قيمة المشتقة الأولى f'(${x0}) للدالة f(x) = ${a}x² + ${b}x + 5`,
          formulaHint: "(ax² + bx)' = 2ax + b",
          lawTitle: 'قاعدة مشتقة القوى',
          explanation: `f'(x) = ${2 * a}x + ${b} ← بالتعويض عن x = ${x0}: f'(${x0}) = ${ans}`,
          numericAnswer: ans,
          numericTolerance: 0.01,
        };
      }
      const k = randInt(2, 6);
      const upper = randInt(2, 4);
      const ans = (k * Math.pow(upper, 3)) / 3;
      return {
        id: `q-num-int-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'calculus',
        kind: 'numeric',
        prompt: `احسب قيمة التكامل المحدد ∫[0 → ${upper}] ${k * 3}x² dx`,
        formulaHint: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1)',
        lawTitle: 'النظرية الأساسية للتكامل المحدد',
        explanation: `∫ ${k * 3}x² dx = ${k}x³  ← بالتعويض من 0 إلى ${upper}: ${k}×${upper}³ = ${k * Math.pow(upper, 3)}`,
        numericAnswer: k * Math.pow(upper, 3),
        numericTolerance: 0.01,
      };
    },

    // 5. Fill-in-the-blank Law completion
    () => {
      const bank = [
        {
          topic: 'geometry' as const,
          prompt: 'أكمل المتطابقة الفيثاغورية الأساسية: sin²(θ) + cos²(θ) = [ ... ]',
          ans: '1',
          hint: 'مجموع مربعي الجيب وجيب التمام يساوي عدداً ثابتاً.',
          law: 'المتطابقة الفيثاغورية: sin²θ + cos²θ = 1',
          exp: 'على دائرة الوحدة x² + y² = 1 وبالتعويض عن x=cosθ و y=sinθ نحصل على 1.',
        },
        {
          topic: 'algebra' as const,
          prompt: 'في المعادلة التربيعية ax² + bx + c = 0، حاصل ضرب الجذرين x₁·x₂ يساوي [ ... ] على a (اكتب الحرف فقط)',
          ans: 'c',
          hint: 'من صيغ فييتا: مجموع الجذرين -b/a وحاصل الضرب .../a',
          law: 'علاقات فييتا: x₁ + x₂ = -b/a  |  x₁·x₂ = c/a',
          exp: 'حسب نظرية فييتا لكثيرات الحدود: جداء الجذرين يساوي الحد الثابت c مقسوماً على معامل x².',
        },
        {
          topic: 'matrices' as const,
          prompt: 'أثر المصفوفة Trace(A) يساوي مجموع عناصر القطر [ ... ] (اكتب كلمة: الرئيسي)',
          ans: 'الرئيسي',
          hint: 'العناصر a₁₁ + a₂₂ + ... + aₙₙ',
          law: 'Trace(A) = ∑ aᵢᵢ',
          exp: 'أثر أي مصفوفة مربعة هو مجموع عناصر قطرها الرئيسي من الأعلى لليسار إلى الأسفل لليمين.',
        },
        {
          topic: 'calculus' as const,
          prompt: 'أكمل قيمة النهاية الشهيرة: lim(x→0) sin(x) / x = [ ... ]',
          ans: '1',
          hint: 'تُثبت بقاعدة لوبيتال أو نظرية الإحاطة.',
          law: 'نهاية الجيب القياسية عند الصفر (بالراديان)',
          exp: 'مشتقة sin(x) عند 0 هي cos(0) = 1 ومشتقة x هي 1، إذن النهاية تساوي 1.',
        },
      ];
      const pick = bank[randInt(0, bank.length - 1)];
      return {
        id: `q-blank-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: pick.topic,
        kind: 'fill_blank',
        prompt: pick.prompt,
        formulaHint: pick.hint,
        lawTitle: pick.law,
        explanation: pick.exp,
        blankAnswer: pick.ans,
      };
    },

    // 6. True/False (Boolean) on Theorems & Laws
    () => {
      const statements = [
        {
          topic: 'matrices' as const,
          prompt: 'المصفوفة المربعة التي محددها det(A) = 0 يمكن إيجاد معكوس ضربي فريد لها (A⁻¹).',
          ans: false,
          law: 'شرط قابلية العكس: det(A) ≠ 0',
          exp: 'خطأ: المصفوفة التي محددها صفر تسمى منفردة (Singular) ولا تمتلك معكوساً لأن القسمة على det(A) غير ممكنة.',
        },
        {
          topic: 'stats' as const,
          prompt: 'إذا كان معامل الارتباط الخطي r = 0.95 فإن معامل التحديد R² يكون أكبر من 0.90.',
          ans: true,
          law: 'معامل التحديد: R² = (r)²',
          exp: 'صواب: 0.95² = 0.9025 > 0.90، ما يدل على ارتباط خطي قوي جداً.',
        },
        {
          topic: 'calculus' as const,
          prompt: 'مشتقة الدالة الأسية الطبيعية eˣ هي الدالة نفسها eˣ.',
          ans: true,
          law: "d/dx (eˣ) = eˣ",
          exp: 'صواب: الدالة الأسية للأساس e هي الدالة الوحيدة (مع مضاعفاتها) التي تساوي مشتقتها في كل نقطة.',
        },
        {
          topic: 'algebra' as const,
          prompt: 'في الأعداد المركبة، حاصل ضرب العدد المركب z = a + bi في مرافقه z̄ يساوي دائماً a² - b².',
          ans: false,
          law: 'z · z̄ = |z|² = a² + b²',
          exp: 'خطأ: (a + bi)(a - bi) = a² - b²i² = a² + b² لأن i² = -1.',
        },
        {
          topic: 'stats' as const,
          prompt: 'كل عدد أولي أكبر من 2 يكون عدداً فردياً بالضرورة.',
          ans: true,
          law: 'خاصية الأعداد الأولية (p > 2 ⇒ p mod 2 = 1)',
          exp: 'صواب: لأن كل عدد زوجي أكبر من 2 يقبل القسمة على 2 فهو مؤلف، والعدد 2 هو الأولي الزوجي الوحيد.',
        },
      ];
      const pick = statements[randInt(0, statements.length - 1)];
      return {
        id: `q-bool-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: pick.topic,
        kind: 'boolean',
        prompt: pick.prompt,
        formulaHint: 'راجع القانون النظري بدقة قبل الاختيار.',
        lawTitle: pick.law,
        explanation: pick.exp,
        booleanAnswer: pick.ans,
      };
    },

    // 7. MCQ Complex / Matrices / Olympiad
    () => {
      if (level === 'olympiad' || level === 'advanced') {
        const p = [3, 5, 7, 11][randInt(0, 3)];
        const totient = p - 1;
        return {
          id: `q-mcq-oly-${Math.random().toString(36).slice(2, 8)}`,
          level,
          topic: 'stats',
          kind: 'mcq',
          prompt: `كم عدد الأعداد الصحيحة الموجبة الأصغر من ${p * p} والأولية نسبياً مع ${p * p}؟ (دالة أويلر φ(${p * p}))`,
          formulaHint: 'φ(pᵏ) = pᵏ - pᵏ⁻¹ = pᵏ⁻¹(p - 1)',
          lawTitle: 'دالة أويلر لقوى الأعداد الأولية',
          explanation: `φ(${p}²) = ${p}² - ${p} = ${p * p - p} = ${p * totient}.`,
          options: [
            `${p * totient}`,
            `${p * p - 1}`,
            `${totient * totient}`,
            `${p * totient + 1}`,
          ],
          correctOptionIndex: 0,
        };
      }
      const x = randInt(2, 7);
      const y = randInt(2, 6);
      const det = x * y - 1 * 2;
      return {
        id: `q-mcq-mat-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'matrices',
        kind: 'mcq',
        prompt: `احسب محدد المصفوفة 2×2: [ [${x}, 2], [1, ${y}] ]`,
        formulaHint: 'det(A) = ad - bc',
        lawTitle: 'محدد المصفوفة الثنائية',
        explanation: `det(A) = (${x} × ${y}) - (2 × 1) = ${x * y} - 2 = ${det}`,
        options: [`${det}`, `${x * y + 2}`, `${x + y}`, `${det + 4}`],
        correctOptionIndex: 0,
      };
    },

    // 8. MCQ Algebra / Quadratic roots sum or Complex modulus
    () => {
      if (level === 'advanced' || level === 'olympiad') {
        const re = [3, 5, 6, 8][randInt(0, 3)];
        const im = re === 3 ? 4 : re === 5 ? 12 : re === 6 ? 8 : 15;
        const mod = Math.hypot(re, im);
        return {
          id: `q-mcq-cplx-${Math.random().toString(36).slice(2, 8)}`,
          level,
          topic: 'matrices',
          kind: 'mcq',
          prompt: `احسب مقياس العدد المركب |z| حيث z = ${re} + ${im}i`,
          formulaHint: '|z| = √(a² + b²)',
          lawTitle: 'مقياس العدد المركب في مستوى أرجاند',
          explanation: `|z| = √(${re}² + ${im}²) = √(${re * re + im * im}) = ${mod}`,
          options: [`${mod}`, `${re + im}`, `${Math.abs(im - re)}`, `${mod + 2}`],
          correctOptionIndex: 0,
        };
      }
      const r1 = randInt(2, 6);
      const r2 = randInt(3, 8);
      const sum = r1 + r2;
      const prod = r1 * r2;
      return {
        id: `q-mcq-alg-${Math.random().toString(36).slice(2, 8)}`,
        level,
        topic: 'algebra',
        kind: 'mcq',
        prompt: `ما مجموع جذري المعادلة التربيعية: x² - ${sum}x + ${prod} = 0 ؟`,
        formulaHint: 'x₁ + x₂ = -b / a',
        lawTitle: 'مجموع جذري المعادلة التربيعية',
        explanation: `x₁ + x₂ = -(-${sum}) / 1 = ${sum} (والجذران هما ${r1} و ${r2}).`,
        options: [`${sum}`, `${prod}`, `${-sum}`, `${Math.abs(r2 - r1)}`],
        correctOptionIndex: 0,
      };
    },
  ];

  // Filter builders by topic when requested, fallback safely to cover requested count
  let guard = 0;
  while (pool.length < count && guard < 80) {
    guard++;
    const builder = builders[guard % builders.length];
    const q = builder();
    if (topic === 'all' || q.topic === topic || guard > 35) {
      // Shuffle MCQ options safely while tracking correctOptionIndex
      if (q.options && typeof q.correctOptionIndex === 'number') {
        const tagged = q.options.map((text, idx) => ({
          text,
          isCorrect: idx === q.correctOptionIndex,
        }));
        for (let i = tagged.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
        }
        q.options = tagged.map((t) => t.text);
        q.correctOptionIndex = tagged.findIndex((t) => t.isCorrect);
      }
      pool.push(q);
    }
  }
  return pool;
}

export const ExamStudioModule: React.FC<ExamStudioModuleProps> = ({
  lang,
  isDark,
  onRecordHistory,
  onOpenNafisQudurat,
}) => {
  const isAr = lang === 'ar';
  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup');
  const [level, setLevel] = useState<ExamLevel>('intermediate');
  const [topic, setTopic] = useState<ExamTopic>('all');
  const [questionCount, setQuestionCount] = useState<5 | 8 | 10>(5);

  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [scorePoints, setScorePoints] = useState(0);
  const [showHint, setShowHint] = useState(false);

  // Per-question user input & evaluation state
  const [numericDraft, setNumericDraft] = useState('');
  const [blankDraft, setBlankDraft] = useState('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedBool, setSelectedBool] = useState<boolean | null>(null);
  const [answeredState, setAnsweredState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [answersLog, setAnswersLog] = useState<
    Array<{ question: ExamQuestion; correct: boolean; userLabel: string }>
  >([]);

  const [historyAttempts, setHistoryAttempts] = useState<ExamAttemptRecord[]>(() => {
    try {
      const raw = localStorage.getItem('mathpro_exam_attempts_v2');
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((rec): rec is ExamAttemptRecord => {
          if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
          const r = rec as Record<string, unknown>;
          return (
            typeof r.id === 'string' &&
            typeof r.date === 'string' &&
            typeof r.level === 'string' &&
            Object.prototype.hasOwnProperty.call(LEVEL_META, r.level) &&
            typeof r.topic === 'string' &&
            Object.prototype.hasOwnProperty.call(TOPIC_META, r.topic) &&
            typeof r.score === 'number' &&
            Number.isFinite(r.score) &&
            r.score >= 0 &&
            r.score <= 200 &&
            typeof r.total === 'number' &&
            Number.isFinite(r.total) &&
            r.total >= 1 &&
            r.total <= 200 &&
            typeof r.accuracy === 'number' &&
            Number.isFinite(r.accuracy) &&
            r.accuracy >= 0 &&
            r.accuracy <= 100 &&
            typeof r.bestStreak === 'number' &&
            Number.isFinite(r.bestStreak) &&
            r.bestStreak >= 0 &&
            r.bestStreak <= 200
          );
        })
        .slice(0, 12);
    } catch {
      return [];
    }
  });

  const visualCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentQ = questions[currentIdx];

  // Exam Countdown Timer per question
  useEffect(() => {
    if (phase !== 'running' || answeredState !== 'idle') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          // Time up -> mark wrong
          setAnsweredState('wrong');
          setStreak(0);
          if (currentQ) {
            setAnswersLog((prev) => [
              ...prev,
              { question: currentQ, correct: false, userLabel: 'انتهى الوقت' },
            ]);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [answeredState, currentQ, phase]);

  // Draw visual question canvas when kind === 'visual_graph'
  useEffect(() => {
    const canvas = visualCanvasRef.current;
    if (!canvas || !currentQ?.visualSpec) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 420;
    const h = canvas.clientHeight || 220;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Light grid
    ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const spec = currentQ.visualSpec;
    if (spec.kind === 'curve' && spec.expr) {
      const cx = w / 2;
      const cy = h / 2;
      const xRange = 6;
      const yRange = 6;
      const toPxX = (x: number) => cx + (x / xRange) * (w * 0.44);
      const toPxY = (y: number) => cy - (y / yRange) * (h * 0.42);

      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.4)' : 'rgba(15,23,42,0.3)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= w; px += 2) {
        const x = ((px - cx) / (w * 0.44)) * xRange;
        const y = spec.expr(x);
        const py = toPxY(y);
        if (py < -20 || py > h + 20) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      const y0 = spec.expr(0);
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(toPxX(0), toPxY(y0), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
      ctx.fillText(`(0, ${y0})`, toPxX(0) + 8, toPxY(y0) - 6);
    } else if (spec.kind === 'triangle') {
      const cx = w / 2;
      const cy = h / 2 + 12;
      const bw = 190;
      const hh = 110;
      ctx.fillStyle = isDark ? 'rgba(56,189,248,0.16)' : 'rgba(2,132,199,0.14)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, cy + hh / 2);
      ctx.lineTo(cx + bw / 2, cy + hh / 2);
      ctx.lineTo(cx, cy - hh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh / 2);
      ctx.lineTo(cx, cy + hh / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.fillText(`b = ${spec.a}`, cx, cy + hh / 2 + 18);
      ctx.fillText(`h = ${spec.b}`, cx + 26, cy);
    } else if (spec.kind === 'circle_sector') {
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.34;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      const rad = ((spec.angleDeg || 90) * Math.PI) / 180;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, 0, -rad, true);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      ctx.stroke();

      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.fillText(`r = ${spec.a} · θ = ${spec.angleDeg}°`, cx + r + 14, cy);
    }
  }, [currentQ, isDark]);

  const startExam = () => {
    const qs = generateExamQuestions(level, topic, questionCount);
    setQuestions(qs);
    setCurrentIdx(0);
    setScorePoints(0);
    setStreak(0);
    setBestStreak(0);
    setAnswersLog([]);
    setShowHint(false);
    setNumericDraft('');
    setBlankDraft('');
    setSelectedOption(null);
    setSelectedBool(null);
    setAnsweredState('idle');
    setTimeLeft(LEVEL_META[level].timePerQ);
    setPhase('running');
  };

  const recordOutcome = (correct: boolean, userLabel: string) => {
    if (!currentQ) return;
    setAnsweredState(correct ? 'correct' : 'wrong');
    if (correct) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      const bonus = nextStreak >= 3 ? Math.round(LEVEL_META[level].points * 0.25) : 0;
      setScorePoints((s) => s + LEVEL_META[level].points + bonus);
    } else {
      setStreak(0);
    }
    setAnswersLog((prev) => [...prev, { question: currentQ, correct, userLabel }]);
  };

  const submitAnswer = (choiceIdx?: number, boolChoice?: boolean) => {
    if (!currentQ || answeredState !== 'idle') return;
    if (currentQ.kind === 'mcq' || currentQ.kind === 'visual_graph') {
      if (typeof choiceIdx !== 'number') return;
      setSelectedOption(choiceIdx);
      const isOk = choiceIdx === currentQ.correctOptionIndex;
      recordOutcome(isOk, currentQ.options?.[choiceIdx] || '');
    } else if (currentQ.kind === 'boolean') {
      if (typeof boolChoice !== 'boolean') return;
      setSelectedBool(boolChoice);
      const isOk = boolChoice === currentQ.booleanAnswer;
      recordOutcome(isOk, boolChoice ? 'صواب' : 'خطأ');
    } else if (currentQ.kind === 'numeric') {
      const val = Number(numericDraft);
      if (numericDraft.trim() === '' || Number.isNaN(val)) return;
      const tol = currentQ.numericTolerance ?? 0.01;
      const isOk = Math.abs(val - (currentQ.numericAnswer ?? 0)) <= tol;
      recordOutcome(isOk, numericDraft);
    } else if (currentQ.kind === 'fill_blank') {
      if (!blankDraft.trim()) return;
      const isOk =
        blankDraft.trim().toLowerCase() === (currentQ.blankAnswer || '').trim().toLowerCase();
      recordOutcome(isOk, blankDraft.trim());
    }
  };

  const nextQuestion = () => {
    if (currentIdx + 1 >= questions.length) {
      const correctTotal = answersLog.filter((a) => a.correct).length;
      const accuracy = Math.round((correctTotal / Math.max(1, questions.length)) * 100);
      const attempt: ExamAttemptRecord = {
        id: String(Date.now()),
        date: new Date().toLocaleDateString(),
        level,
        topic,
        score: correctTotal,
        total: questions.length,
        accuracy,
        bestStreak,
      };
      const updated = [attempt, ...historyAttempts].slice(0, 12);
      setHistoryAttempts(updated);
      try {
        localStorage.setItem('mathpro_exam_attempts_v2', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      onRecordHistory(
        'امتحان متعدد المستويات',
        `${LEVEL_META[level].label} · ${TOPIC_META[topic]}`,
        `${correctTotal}/${questions.length} (${accuracy}%)`
      );
      setPhase('summary');
      return;
    }

    setCurrentIdx((i) => i + 1);
    setAnsweredState('idle');
    setShowHint(false);
    setNumericDraft('');
    setBlankDraft('');
    setSelectedOption(null);
    setSelectedBool(null);
    setTimeLeft(LEVEL_META[level].timePerQ);
  };

  const correctCount = useMemo(
    () => answersLog.filter((a) => a.correct).length,
    [answersLog]
  );

  return (
    <div className="space-y-6 animate-fade-slide">
      {phase === 'setup' && (
        <>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr
                    ? 'مركز الامتحانات التفاعلي متعدد المستويات'
                    : 'Multi-Level Interactive Exam Studio'}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'أسئلة متنوعة: اختيار متعدد، إجابة رقمية، صواب/خطأ، إكمال قوانين، وقراءة رسوم بيانية حيّة.'
                    : 'Mixed formats: MCQ, numeric precision, True/False, law completion, and live visual graphs.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {onOpenNafisQudurat && (
                  <button
                    type="button"
                    onClick={onOpenNafisQudurat}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 px-3.5 py-2 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'تأليف نافس والقدرات (AI)'
                        : 'Nafis & Qudurat AI Author'}
                    </span>
                  </button>
                )}
                <div className="text-xs font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                  {historyAttempts.length > 0
                    ? `المحاولات السابقة: ${historyAttempts.length}`
                    : 'جاهز للبدء'}
                </div>
              </div>
            </div>

            {/* Difficulty Levels Grid */}
            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
                1. اختر مستوى الصعوبة
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {(Object.keys(LEVEL_META) as ExamLevel[]).map((lvl) => {
                  const meta = LEVEL_META[lvl];
                  const active = level === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`rounded-xl border p-4 text-start transition-all duration-150 ${
                        active
                          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/35 -translate-y-0.5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {meta.label}
                        </span>
                        <span className="font-math text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                          +{meta.points} XP
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {meta.desc}
                      </p>
                      <div className="mt-2.5 text-[11px] font-math text-slate-400 tabular-nums">
                        {meta.timePerQ} ثانية / سؤال
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Topic & Count Selection */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  2. المسار العلمي للامتحان
                </label>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(TOPIC_META) as ExamTopic[]).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setTopic(tp)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        topic === tp
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {TOPIC_META[tp]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  3. عدد الأسئلة
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([5, 8, 10] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`rounded-lg border py-2 font-math text-sm font-bold transition-colors ${
                        questionCount === cnt
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startExam}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-700 active:scale-[0.99] transition-all"
            >
              <Play className="w-4 h-4" />
              <span>ابدأ الامتحان التفاعلي الآن</span>
            </button>
          </div>

          {historyAttempts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                سجل درجات الامتحانات السابقة
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {historyAttempts.slice(0, 6).map((att) => (
                  <div
                    key={att.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{LEVEL_META[att.level].label}</span>
                      <span className="tabular-nums">{att.date}</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {TOPIC_META[att.topic]}
                      </span>
                      <span className="font-math text-base font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                        {att.accuracy}% ({att.score}/{att.total})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {phase === 'running' && currentQ && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide">
          {/* Top HUD: Progress, Timer, Streak, Score */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="font-math text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                السؤال {currentIdx + 1} / {questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{KIND_LABELS[currentQ.kind]}</span>
              <span aria-hidden="true">·</span>
              <span>{LEVEL_META[currentQ.level].label}</span>
            </div>

            <div className="flex items-center gap-4 text-xs font-math font-bold tabular-nums">
              <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="w-4 h-4" />
                <span>سلسلة {streak}</span>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-4 h-4" />
                <span>{scorePoints} XP</span>
              </div>
              <div
                className={`flex items-center gap-1 ${
                  timeLeft <= 10 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{timeLeft}s</span>
              </div>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${((currentIdx + (answeredState !== 'idle' ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          {/* Visual Canvas if visual_graph */}
          {currentQ.kind === 'visual_graph' && (
            <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden h-[220px]">
              <canvas ref={visualCanvasRef} className="w-full h-full block" />
            </div>
          )}

          {/* Question Prompt */}
          <div className="mt-5">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.prompt}
            </h3>
          </div>

          {/* Answer Input Area per Question Type */}
          <div className="mt-5">
            {(currentQ.kind === 'mcq' || currentQ.kind === 'visual_graph') && currentQ.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, idx) => {
                  const isCorrectOpt = idx === currentQ.correctOptionIndex;
                  const isSelected = idx === selectedOption;
                  let btnStyle =
                    'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-sky-500 text-slate-900 dark:text-slate-100';
                  if (answeredState !== 'idle') {
                    if (isCorrectOpt) {
                      btnStyle =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 animate-pop-success';
                    } else if (isSelected) {
                      btnStyle =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 animate-shake-gentle';
                    }
                  }
                  return (
                    <button
                      key={`${currentQ.id}-${idx}`}
                      type="button"
                      disabled={answeredState !== 'idle'}
                      onClick={() => submitAnswer(idx)}
                      className={`rounded-xl border px-4 py-3.5 text-start font-math text-sm font-semibold transition-all ${btnStyle}`}
                    >
                      <span className="inline-block me-2 text-xs text-slate-400">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQ.kind === 'boolean' && (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'صواب (True)', val: true },
                  { label: 'خطأ (False)', val: false },
                ].map((choice) => {
                  const isRight = choice.val === currentQ.booleanAnswer;
                  const picked = selectedBool === choice.val;
                  let style =
                    'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-sky-500';
                  if (answeredState !== 'idle') {
                    if (isRight) {
                      style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 animate-pop-success';
                    } else if (picked) {
                      style = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 animate-shake-gentle';
                    }
                  }
                  return (
                    <button
                      key={String(choice.val)}
                      type="button"
                      disabled={answeredState !== 'idle'}
                      onClick={() => submitAnswer(undefined, choice.val)}
                      className={`rounded-xl border py-4 text-center text-sm font-bold transition-all ${style}`}
                    >
                      {choice.label}
                    </button>
                  );
                })}
              </div>
            )}

            {(currentQ.kind === 'numeric' || currentQ.kind === 'fill_blank') && (
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type={currentQ.kind === 'numeric' ? 'number' : 'text'}
                  step="any"
                  disabled={answeredState !== 'idle'}
                  value={currentQ.kind === 'numeric' ? numericDraft : blankDraft}
                  onChange={(e) =>
                    currentQ.kind === 'numeric'
                      ? setNumericDraft(e.target.value)
                      : setBlankDraft(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitAnswer();
                  }}
                  placeholder={
                    currentQ.kind === 'numeric'
                      ? 'أدخل الإجابة الرقمية...'
                      : 'اكتب الحد أو الرمز المفقود...'
                  }
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-3 font-math text-sm focus:border-sky-500 focus:outline-none"
                />
                {answeredState === 'idle' && (
                  <button
                    type="button"
                    onClick={() => submitAnswer()}
                    className="rounded-xl bg-sky-600 px-5 py-3 text-sm font-bold text-white hover:bg-sky-700 transition-colors"
                  >
                    تأكيد الإجابة
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Hint Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{showHint ? 'إخفاء التلميح' : 'إظهار القانون المساعد (تلميح)'}</span>
            </button>
          </div>

          {showHint && (
            <div
              dir="ltr"
              className="mt-2.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 font-math text-xs font-semibold text-amber-800 dark:text-amber-200 animate-fade-slide"
            >
              {currentQ.formulaHint}
            </div>
          )}

          {/* Feedback & Law Breakdown after answering */}
          {answeredState !== 'idle' && (
            <div
              className={`mt-5 rounded-xl border p-4 animate-fade-slide ${
                answeredState === 'correct'
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                  : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/25'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold">
                  {answeredState === 'correct' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-800 dark:text-emerald-300">
                        إجابة صحيحة! أحسنت
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      <span className="text-rose-800 dark:text-rose-300">
                        إجابة غير صحيحة — راجع القانون والشرح
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={nextQuestion}
                  className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 transition-colors"
                >
                  {currentIdx + 1 >= questions.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}
                </button>
              </div>
              <div className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                {currentQ.lawTitle}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentQ.explanation}
              </p>
            </div>
          )}
        </div>
      )}

      {phase === 'summary' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  تقرير الأداء النهائي للامتحان
                </h2>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {LEVEL_META[level].label} · {TOPIC_META[topic]}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة التقرير</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>امتحان جديد</span>
              </button>
            </div>
          </div>

          {/* 4-column Summary Metrics */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">الدرجة النهائية</div>
              <div className="mt-1 font-math text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {correctCount} / {questions.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">نسبة الدقة</div>
              <div className="mt-1 font-math text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {Math.round((correctCount / Math.max(1, questions.length)) * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">النقاط المكتسبة</div>
              <div className="mt-1 font-math text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {scorePoints} XP
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">أطول سلسلة متتالية</div>
              <div className="mt-1 font-math text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {bestStreak}
              </div>
            </div>
          </div>

          {/* Detailed Question Review */}
          <div className="mt-6 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Eye className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>مراجعة الأسئلة والقوانين</span>
            </h3>
            {answersLog.map((entry, idx) => (
              <div
                key={entry.question.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    س{idx + 1} · {KIND_LABELS[entry.question.kind]}
                  </span>
                  <span
                    className={`font-semibold ${
                      entry.correct
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {entry.correct ? 'صحيح' : `خطأ (${entry.userLabel})`}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                  {entry.question.prompt}
                </div>
                <div className="mt-1.5 text-xs text-sky-700 dark:text-sky-400 font-semibold">
                  <Award className="w-3.5 h-3.5 inline me-1" />
                  {entry.question.lawTitle}: {entry.question.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
