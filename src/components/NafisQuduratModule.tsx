import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  FileDown,
  Flag,
  Globe,
  Lightbulb,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import type {
  GeneratedExamQuestion,
  LangCode,
  NafisQuduratAttempt,
  NafisQuduratFocus,
  NafisQuduratLang,
  NafisQuduratTrack,
  QuestionFigure,
} from '../types/math';
import duroosLogo from '../assets/images/duroos_tajheez_logo_1797686972436.jpg';
import { SubjectAiTutor } from './SubjectAiTutor';
import {
  BANK_TOTAL_PER_TRACK,
  loadBankCursor,
  resetBankCursor,
  saveBankCursor,
  type BankCursorState,
} from '../data/bankEngineCore';
import {
  drawQuduratBatch,
  QUDURAT_TOPIC_LABELS,
  type QuduratTopicFilter,
} from '../data/quduratBank50k';
import {
  drawNafisG9Batch,
  NAFIS_DOMAIN_LABELS,
  type NafisDomainFilter,
} from '../data/nafisG9Bank50k';
import { SmartEvaluatorsPanel } from './SmartEvaluatorsPanel';
import { QuestionFigureSvg } from './QuestionFigureSvg';
import { NafisPdfExporterPanel } from './NafisPdfExporterPanel';

interface MistakeEntry {
  key: string;
  id: string;
  track: NafisQuduratTrack;
  skillTag: string;
  section: string;
  prompt: string;
  passage?: string;
  figure?: QuestionFigure;
  comparisonA?: string;
  comparisonB?: string;
  options: [string, string, string, string];
  userPick: number | null;
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  shortcut: string;
  timestamp: number;
}

const MISTAKES_KEY = 'duroos_tajheez_nq_mistakes_v1';
const MAX_MISTAKES = 250;

function loadMistakes(): MistakeEntry[] {
  try {
    const raw = localStorage.getItem(MISTAKES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_MISTAKES) : [];
  } catch {
    return [];
  }
}

function saveMistakes(list: MistakeEntry[]): void {
  try {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(list.slice(0, MAX_MISTAKES)));
  } catch {
    // ignore storage errors
  }
}

interface NafisQuduratModuleProps {
  lang: LangCode;
  initialTrack?: NafisQuduratTrack;
  onBackHome?: () => void;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const API_BASE_RAW = (import.meta.env.VITE_AI_API_BASE || '').trim().replace(/\/+$/, '');
const API_BASE = /^https?:\/\/[^/\s]+$/i.test(API_BASE_RAW) ? API_BASE_RAW : '';
const apiUrl = (path: string) => `${API_BASE}${path}`;

const SEEN_PROMPTS_PREFIX = 'duroos_nq_seen_v2_';
const ATTEMPTS_KEY = 'mathpro_nafis_qudurat_attempts_v1';
const MAX_STORED_SEEN = 400;
const MAX_SEND_EXCLUDE = 80;
const BATCH_SIZE = 10;

interface TrackMeta {
  id: NafisQuduratTrack;
  labelAr: string;
  labelEn: string;
  badgeAr: string;
  badgeEn: string;
  descAr: string;
  descEn: string;
  focusOptions: NafisQuduratFocus[];
  defaultTimeMin: number;
}

const TRACKS: TrackMeta[] = [
  {
    id: 'nafis_g3',
    labelAr: 'نافس — ثالث ابتدائي',
    labelEn: 'Nafis — Grade 3',
    badgeAr: 'المرحلة الابتدائية',
    badgeEn: 'Elementary',
    descAr: 'عمليات حسابية، كسور بسيطة، أشكال، أنماط، قراءة وفهم، وملاحظات علمية.',
    descEn: 'Basic arithmetic, simple fractions, shapes, patterns, reading & science.',
    focusOptions: ['all', 'math', 'science', 'reading'],
    defaultTimeMin: 10,
  },
  {
    id: 'nafis_g6',
    labelAr: 'نافس — سادس ابتدائي',
    labelEn: 'Nafis — Grade 6',
    badgeAr: 'المرحلة الابتدائية العليا',
    badgeEn: 'Upper Elementary',
    descAr: 'كسور عشرية ونسب مئوية، مساحات وحجوم، إحصاء مبسط، علوم، وفهم المقروء.',
    descEn: 'Decimals, percentages, area/volume, basic stats, science & reading.',
    focusOptions: ['all', 'math', 'science', 'reading'],
    defaultTimeMin: 15,
  },
  {
    id: 'nafis_g9',
    labelAr: 'نافس — ثالث متوسط',
    labelEn: 'Nafis — Grade 9',
    badgeAr: 'المرحلة المتوسطة · بنك 50,000,000 سؤال',
    badgeEn: 'Intermediate · 50M Bank',
    descAr: 'بنك ضخم من 50,000,000 سؤال مختلف (جبر · هندسة وإحداثيات · إحصاء · فيزياء · كيمياء · أحياء · أرض وفضاء · قراءة ولغتي) متجدد بلا تكرار.',
    descEn: '50M unique question bank across all 9 domains: Algebra, Geometry/Coords, Stats, Physics, Chemistry, Biology, Earth & Space, Reading & Arabic.',
    focusOptions: ['all', 'math', 'science', 'reading'],
    defaultTimeMin: 20,
  },
  {
    id: 'nafis_g12',
    labelAr: 'نافس — ثالث ثانوي',
    labelEn: 'Nafis — Grade 12',
    badgeAr: 'المرحلة الثانوية',
    badgeEn: 'Secondary',
    descAr: 'دوال ولوغاريتمات، مثلثات، نهايات ومشتقات، مصفوفات، علوم ونصوص تحليلية.',
    descEn: 'Functions, logs, trig, limits, matrices, sciences & critical reading.',
    focusOptions: ['all', 'math', 'science', 'reading'],
    defaultTimeMin: 25,
  },
  {
    id: 'qudurat',
    labelAr: 'اختبار القدرات العامة',
    labelEn: 'Qudurat (GAT)',
    badgeAr: 'كمي + لفظي · بنك 50,000,000 سؤال',
    badgeEn: 'Quant + Verbal · 50M Bank',
    descAr: 'بنك ضخم من 50,000,000 سؤال مختلف: 20 قسماً كمياً (مقارنة، نسب، سرعة، زوايا ساعة، زكاة، إحداثيات، أسس...) و6 أقسام لفظية (تناظر، إكمال، خطأ سياقي، شاذة، مقروء، مفردات).',
    descEn: '50M unique GAT bank: 20 quantitative archetypes + 6 verbal archetypes including analogies, completion, contextual error, odd-one-out, reading & vocabulary.',
    focusOptions: ['all', 'quant', 'verbal'],
    defaultTimeMin: 15,
  },
];

const TRACK_MAP = new Map<NafisQuduratTrack, TrackMeta>(TRACKS.map((t) => [t.id, t]));

const FOCUS_LABELS: Record<NafisQuduratFocus, { ar: string; en: string }> = {
  all: { ar: 'شامل (كل الأقسام)', en: 'Full Mix (All Sections)' },
  math: { ar: 'رياضيات فقط', en: 'Math Only' },
  science: { ar: 'علوم فقط', en: 'Science Only' },
  reading: { ar: 'قراءة ولغتي فقط', en: 'Reading & Language' },
  quant: { ar: 'كمي فقط', en: 'Quantitative Only' },
  verbal: { ar: 'لفظي فقط', en: 'Verbal Only' },
};

const OPTION_LETTERS_AR = ['أ', 'ب', 'ج', 'د'];
const OPTION_LETTERS_EN = ['A', 'B', 'C', 'D'];

function seenKey(track: NafisQuduratTrack, examLang: NafisQuduratLang): string {
  return `${SEEN_PROMPTS_PREFIX}${track}_${examLang}`;
}

function loadSeenPrompts(track: NafisQuduratTrack, examLang: NafisQuduratLang): string[] {
  try {
    const raw = localStorage.getItem(seenKey(track, examLang));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0 && x.length <= 220)
      .slice(-MAX_STORED_SEEN);
  } catch {
    return [];
  }
}

function saveSeenPrompts(track: NafisQuduratTrack, examLang: NafisQuduratLang, list: string[]) {
  try {
    localStorage.setItem(seenKey(track, examLang), JSON.stringify(list.slice(-MAX_STORED_SEEN)));
  } catch {
    // ignore storage quota errors
  }
}

function loadAttempts(): NafisQuduratAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((rec): rec is NafisQuduratAttempt => {
        if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
        const r = rec as Record<string, unknown>;
        return (
          typeof r.id === 'string' &&
          typeof r.date === 'string' &&
          typeof r.track === 'string' &&
          TRACK_MAP.has(r.track as NafisQuduratTrack) &&
          typeof r.focus === 'string' &&
          (r.examLang === 'ar' || r.examLang === 'en') &&
          typeof r.score === 'number' &&
          Number.isFinite(r.score) &&
          typeof r.total === 'number' &&
          Number.isFinite(r.total) &&
          r.total >= 1 &&
          typeof r.accuracy === 'number' &&
          Number.isFinite(r.accuracy) &&
          typeof r.timeUsedSec === 'number' &&
          typeof r.durationSec === 'number'
        );
      })
      .slice(0, 15);
  } catch {
    return [];
  }
}

function formatMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function normalizeFingerprint(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .slice(0, 140);
}

export const NafisQuduratModule: React.FC<NafisQuduratModuleProps> = ({
  lang,
  initialTrack,
  onBackHome,
  onRecordHistory,
}) => {
  const uiAr = lang === 'ar';

  const [phase, setPhase] = useState<'setup' | 'running' | 'summary'>('setup');
  const [showCoach, setShowCoach] = useState<boolean>(false);
  const [track, setTrack] = useState<NafisQuduratTrack>(initialTrack ?? 'qudurat');
  const [focus, setFocus] = useState<NafisQuduratFocus>('all');
  const [examLang, setExamLang] = useState<NafisQuduratLang>('ar');
  const [questionCount, setQuestionCount] = useState<number>(30);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [instantFeedback, setInstantFeedback] = useState<boolean>(false);

  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState({ done: 0, total: 0 });
  const [genError, setGenError] = useState<string | null>(null);

  const [seenPrompts, setSeenPrompts] = useState<string[]>(() =>
    loadSeenPrompts(initialTrack ?? 'qudurat', 'ar')
  );
  const [attempts, setAttempts] = useState<NafisQuduratAttempt[]>(() => loadAttempts());
  const hasInstantBank = track === 'qudurat' || track === 'nafis_g9';
  const [nafisDomain, setNafisDomain] = useState<NafisDomainFilter>('all');
  const [quduratTopic, setQuduratTopic] = useState<QuduratTopicFilter>('all');
  const [showSmartTools, setShowSmartTools] = useState<boolean>(false);
  const [showMistakesPanel, setShowMistakesPanel] = useState<boolean>(false);
  const [showPdfPanel, setShowPdfPanel] = useState<boolean>(false);
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(() => loadMistakes());
  const [mistakeTrackFilter, setMistakeTrackFilter] = useState<'all' | 'qudurat' | 'nafis'>('all');
  const [mistakeSkillFilter, setMistakeSkillFilter] = useState<string>('all');
  const [isRetestMode, setIsRetestMode] = useState<boolean>(false);

  const bankKey =
    track === 'nafis_g9'
      ? `nafis_g9_${nafisDomain}`
      : track === 'qudurat'
        ? `qudurat_${quduratTopic}`
        : `${track}_${focus}`;
  const [bankState, setBankState] = useState<BankCursorState>(() =>
    loadBankCursor(
      (initialTrack ?? 'qudurat') === 'nafis_g9' ? 'nafis_g9_all' : `${initialTrack ?? 'qudurat'}_all`
    )
  );
  const [bankJump, setBankJump] = useState<string>('');

  useEffect(() => {
    if (initialTrack && phase === 'setup') {
      setTrack(initialTrack);
      setFocus('all');
      setGenError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTrack]);

  const [questions, setQuestions] = useState<GeneratedExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(15 * 60);
  const [totalDurationSec, setTotalDurationSec] = useState(15 * 60);
  const [timeUsedSec, setTimeUsedSec] = useState(0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'correct'>('all');

  const submitLockRef = useRef(false);
  const currentTrackMeta = TRACK_MAP.get(track) || TRACKS[4];
  const isExamRtl = examLang === 'ar';
  const letters = isExamRtl ? OPTION_LETTERS_AR : OPTION_LETTERS_EN;

  // Keep seen-question exclusion history synced per track & language
  useEffect(() => {
    setSeenPrompts(loadSeenPrompts(track, examLang));
  }, [track, examLang]);

  // Sync instant 50,000,000-question bank cursor per (track, focus/domain/topic)
  useEffect(() => {
    if (track === 'qudurat' || track === 'nafis_g9') {
      const k = track === 'nafis_g9' ? `nafis_g9_${nafisDomain}` : `qudurat_${quduratTopic}`;
      setBankState(loadBankCursor(k));
    }
  }, [track, focus, nafisDomain, quduratTopic]);

  // Ensure focus stays valid when switching between Nafis & Qudurat
  const handleSelectTrack = (nextTrack: NafisQuduratTrack) => {
    setTrack(nextTrack);
    const meta = TRACK_MAP.get(nextTrack);
    if (meta && !meta.focusOptions.includes(focus)) {
      setFocus('all');
    }
    setGenError(null);
  };

  const finishExam = (forcedTimeUp = false) => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;

    const used = forcedTimeUp ? totalDurationSec : Math.max(1, totalDurationSec - timeLeftSec);
    setTimeUsedSec(used);

    const score = questions.reduce(
      (sum, q) => sum + (selectedMap[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const accuracy = Math.round((score / Math.max(1, questions.length)) * 100);

    const record: NafisQuduratAttempt = {
      id: String(Date.now()),
      date: new Date().toLocaleDateString(examLang === 'ar' ? 'ar-SA' : 'en-US'),
      track,
      focus,
      examLang,
      score,
      total: questions.length,
      accuracy,
      timeUsedSec: used,
      durationSec: totalDurationSec,
    };

    const nextAttempts = [record, ...attempts].slice(0, 15);
    setAttempts(nextAttempts);
    try {
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(nextAttempts));
    } catch {
      // ignore storage errors
    }

    // Record missed/skipped questions into the Persistent Mistake Notebook
    // If in Retest Mode, remove any mistake that was just answered correctly!
    setMistakes((prev) => {
      const map = new Map<string, MistakeEntry>();
      for (const m of prev) map.set(m.key, m);

      for (const q of questions) {
        const picked = selectedMap[q.id];
        const mKey = `${q.track}:${q.id}:${normalizeFingerprint(q.prompt).slice(0, 48)}`;
        if (picked === q.correctIndex) {
          if (isRetestMode) map.delete(mKey);
        } else {
          map.set(mKey, {
            key: mKey,
            id: q.id,
            track: q.track,
            skillTag: q.skillTag || q.section,
            section: q.section,
            prompt: q.prompt,
            passage: q.passage,
            figure: q.figure,
            comparisonA: q.comparisonA,
            comparisonB: q.comparisonB,
            options: [...q.options] as [string, string, string, string],
            userPick: picked === undefined ? null : picked,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            shortcut: q.shortcut,
            timestamp: Date.now(),
          });
        }
      }
      const next = Array.from(map.values())
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, MAX_MISTAKES);
      saveMistakes(next);
      return next;
    });

    onRecordHistory(
      isExamRtl ? 'امتحان نافس والقدرات' : 'Nafis & Qudurat AI Exam',
      `${isExamRtl ? currentTrackMeta.labelAr : currentTrackMeta.labelEn} · ${questions.length}`,
      `${score}/${questions.length} (${accuracy}%)`
    );

    setIsRetestMode(false);
    setReviewFilter('all');
    setPhase('summary');
  };

  // Global countdown timer during active exam
  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => finishExam(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, questions, selectedMap, totalDurationSec]);

  const generateAndStartExam = async () => {
    const safeCount = Math.max(1, Math.min(30, Math.round(questionCount || 30)));
    const safeDurationMin = Math.max(1, Math.min(120, Math.round(durationMinutes || 30)));
    setQuestionCount(safeCount);
    setDurationMinutes(safeDurationMin);
    setGenError(null);
    setGenerating(true);
    setGenProgress({ done: 0, total: safeCount });

    const trackSeen = loadSeenPrompts(track, examLang);
    const collected: GeneratedExamQuestion[] = [];
    const seenFingerprints = new Set<string>(trackSeen.map(normalizeFingerprint));
    let runningExclude = [...trackSeen].slice(-MAX_SEND_EXCLUDE);

    try {
      let attemptRound = 0;
      const maxRounds = Math.ceil(safeCount / BATCH_SIZE) + 2;

      while (collected.length < safeCount && attemptRound < maxRounds) {
        attemptRound++;
        const remaining = safeCount - collected.length;
        const batchCount = Math.min(BATCH_SIZE, remaining);

        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(new Error('EXAM_GEN_TIMEOUT')),
          50_000
        );

        let response: Response;
        try {
          response = await fetch(apiUrl('/api/ai/generate-exam'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              track,
              focus,
              lang: examLang,
              count: batchCount,
              batchIndex: attemptRound - 1,
              excludePrompts: runningExclude.slice(-MAX_SEND_EXCLUDE),
              nonce: `${Date.now()}-${attemptRound}-${Math.random().toString(36).slice(2, 8)}`,
            }),
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        if (!response.ok) {
          if (response.status === 404 || response.status === 405) {
            throw new Error(
              uiAr
                ? 'تأليف الأسئلة الجديدة بالذكاء الاصطناعي يتطلب خادماً خلفياً مشغّلاً (لإبقاء مفتاح الـ API مخفياً بأمان). شغّل التطبيق عبر خادم Google AI Studio المنشور أو اربط الخادم عبر VITE_AI_API_BASE.'
                : 'AI exam authoring requires a running backend server (to keep the API key hidden). Open the full Google AI Studio app or configure VITE_AI_API_BASE.'
            );
          }
          let msg = uiAr
            ? `تعذر تأليف الأسئلة (رمز الحالة: ${response.status}).`
            : `Failed to generate questions (HTTP ${response.status}).`;
          const ctype = response.headers.get('content-type') || '';
          if (ctype.includes('application/json')) {
            try {
              const j = (await response.json()) as { error?: string };
              if (j.error) msg = j.error;
            } catch {
              // ignore JSON parse error
            }
          }
          throw new Error(msg);
        }

        const data = (await response.json()) as {
          ok?: boolean;
          questions?: GeneratedExamQuestion[];
          error?: string;
        };

        if (!data.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
          throw new Error(
            data.error ||
              (uiAr
                ? 'لم يصل نموذج أسئلة صالح من الخادم. يرجى المحاولة مرة أخرى.'
                : 'No valid questions returned by the server.')
          );
        }

        for (const q of data.questions) {
          const fp = normalizeFingerprint(q.prompt);
          if (!fp || seenFingerprints.has(fp)) continue;
          seenFingerprints.add(fp);
          collected.push(q);
          runningExclude.push(q.prompt.slice(0, 160));
          if (collected.length >= safeCount) break;
        }

        setGenProgress({ done: collected.length, total: safeCount });
      }

      if (collected.length === 0) {
        throw new Error(
          uiAr
            ? 'تعذر توليد أسئلة جديدة مختلفة. جرّب مسح ذاكرة الأسئلة السابقة أو إعادة المحاولة.'
            : 'Could not generate fresh unique questions. Try clearing seen-question memory and retrying.'
        );
      }

      const nextSeen = [...trackSeen, ...collected.map((q) => q.prompt.slice(0, 160))].slice(
        -MAX_STORED_SEEN
      );
      setSeenPrompts(nextSeen);
      saveSeenPrompts(track, examLang, nextSeen);

      submitLockRef.current = false;
      setQuestions(collected);
      setCurrentIdx(0);
      setSelectedMap({});
      setFlaggedMap({});
      const durationSec = safeDurationMin * 60;
      setTotalDurationSec(durationSec);
      setTimeLeftSec(durationSec);
      setTimeUsedSec(0);
      setPhase('running');
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const isAbort =
        rawMsg === 'EXAM_GEN_TIMEOUT' ||
        /abort/i.test(rawMsg) ||
        (err instanceof DOMException && err.name === 'AbortError');
      setGenError(
        isAbort
          ? uiAr
            ? 'انتهت مهلة تأليف الأسئلة. جرّب عدد أسئلة أقل (مثل 5 أو 10) ثم أعد المحاولة.'
            : 'Question generation timed out. Try a smaller question count and retry.'
          : rawMsg ||
              (uiAr
                ? 'حدث خطأ أثناء تأليف الامتحان. يرجى المحاولة مرة أخرى.'
                : 'An error occurred while generating the exam.')
      );
    } finally {
      setGenerating(false);
    }
  };

  const clearSeenMemory = () => {
    setSeenPrompts([]);
    try {
      localStorage.removeItem(seenKey(track, examLang));
    } catch {
      // ignore
    }
  };

  const startFromInstantBank = () => {
    if (track !== 'qudurat' && track !== 'nafis_g9') return;
    const safeCount = Math.max(1, Math.min(50, Math.round(questionCount || 30)));
    const safeDurationMin = Math.max(1, Math.min(120, Math.round(durationMinutes || 30)));
    setQuestionCount(safeCount);
    setDurationMinutes(safeDurationMin);
    setGenError(null);

    const jumpNum = parseInt(bankJump.trim(), 10);
    const useJump = !Number.isNaN(jumpNum) && jumpNum >= 1 && jumpNum <= BANK_TOTAL_PER_TRACK;
    const startCursor = useJump ? jumpNum - 1 : bankState.cursor;
    const activeSalt = useJump ? 0 : bankState.salt;

    const batch =
      track === 'qudurat'
        ? drawQuduratBatch(startCursor, activeSalt, safeCount, quduratTopic)
        : drawNafisG9Batch(startCursor, activeSalt, safeCount, nafisDomain);

    if (!useJump) {
      saveBankCursor(bankKey, batch.nextCursor, bankState.salt);
      setBankState({
        cursor: batch.nextCursor,
        salt: bankState.salt,
        solvedCount: batch.nextCursor,
      });
    } else {
      setBankJump('');
    }

    submitLockRef.current = false;
    setIsRetestMode(false);
    setQuestions(batch.questions);
    setCurrentIdx(0);
    setSelectedMap({});
    setFlaggedMap({});
    const durationSec = safeDurationMin * 60;
    setTotalDurationSec(durationSec);
    setTimeLeftSec(durationSec);
    setTimeUsedSec(0);
    setPhase('running');
  };

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (mistakeTrackFilter === 'qudurat' && m.track !== 'qudurat') return false;
      if (mistakeTrackFilter === 'nafis' && m.track === 'qudurat') return false;
      if (mistakeSkillFilter !== 'all' && m.skillTag !== mistakeSkillFilter) return false;
      return true;
    });
  }, [mistakes, mistakeSkillFilter, mistakeTrackFilter]);

  const mistakeSkills = useMemo(() => {
    const set = new Set<string>();
    for (const m of mistakes) {
      if (mistakeTrackFilter === 'qudurat' && m.track !== 'qudurat') continue;
      if (mistakeTrackFilter === 'nafis' && m.track === 'qudurat') continue;
      set.add(m.skillTag);
    }
    return Array.from(set);
  }, [mistakes, mistakeTrackFilter]);

  const deleteMistake = (mKey: string) => {
    setMistakes((prev) => {
      const next = prev.filter((m) => m.key !== mKey);
      saveMistakes(next);
      return next;
    });
  };

  const clearAllMistakes = () => {
    setMistakes([]);
    saveMistakes([]);
  };

  const startRetestFromMistakes = () => {
    const pool = filteredMistakes.slice(0, 30);
    if (pool.length === 0) return;
    const retestQs: GeneratedExamQuestion[] = pool.map((m) => ({
      id: m.id,
      track: m.track,
      section: m.section,
      skillTag: m.skillTag,
      difficulty: 'medium',
      prompt: m.prompt,
      passage: m.passage,
      figure: m.figure,
      comparisonA: m.comparisonA,
      comparisonB: m.comparisonB,
      options: m.options,
      correctIndex: m.correctIndex,
      explanation: m.explanation,
      shortcut: m.shortcut,
    }));
    submitLockRef.current = false;
    setIsRetestMode(true);
    setQuestions(retestQs);
    setCurrentIdx(0);
    setSelectedMap({});
    setFlaggedMap({});
    const durSec = Math.max(5, pool.length * 1.5) * 60;
    setTotalDurationSec(Math.round(durSec));
    setTimeLeftSec(Math.round(durSec));
    setTimeUsedSec(0);
    setShowMistakesPanel(false);
    setPhase('running');
  };

  const handleResetInstantBank = () => {
    const next = resetBankCursor(bankKey);
    setBankState(next);
  };

  const currentQ = questions[currentIdx];
  const answeredCount = useMemo(
    () => questions.filter((q) => selectedMap[q.id] !== undefined).length,
    [questions, selectedMap]
  );

  const scoreSummary = useMemo(() => {
    const correct = questions.reduce(
      (sum, q) => sum + (selectedMap[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const bySkill = new Map<string, { total: number; correct: number }>();
    for (const q of questions) {
      const key = q.skillTag || q.section;
      const prev = bySkill.get(key) || { total: 0, correct: 0 };
      prev.total += 1;
      if (selectedMap[q.id] === q.correctIndex) prev.correct += 1;
      bySkill.set(key, prev);
    }
    return {
      correct,
      total: questions.length,
      accuracy: Math.round((correct / Math.max(1, questions.length)) * 100),
      skills: Array.from(bySkill.entries()).map(([skill, stats]) => ({
        skill,
        ...stats,
        pct: Math.round((stats.correct / Math.max(1, stats.total)) * 100),
      })),
    };
  }, [questions, selectedMap]);

  const timePct = totalDurationSec > 0 ? (timeLeftSec / totalDurationSec) * 100 : 100;
  const timerColor =
    timePct <= 10
      ? 'text-rose-600 dark:text-rose-400'
      : timePct <= 25
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-800 dark:text-slate-100';

  const filteredReview = useMemo(() => {
    return questions
      .map((q, idx) => ({ q, idx, picked: selectedMap[q.id], isCorrect: selectedMap[q.id] === q.correctIndex }))
      .filter((item) => {
        if (reviewFilter === 'wrong') return !item.isCorrect;
        if (reviewFilter === 'correct') return item.isCorrect;
        return true;
      });
  }, [questions, reviewFilter, selectedMap]);

  return (
    <div className="space-y-6 animate-fade-slide">
      {/* SETUP PHASE */}
      {phase === 'setup' && (
        <>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
              <div>
                {onBackHome && (
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex h-8 items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline mb-1"
                  >
                    {uiAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                    <span>{uiAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
                  </button>
                )}
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  <span>
                    {uiAr
                      ? track === 'qudurat'
                        ? 'اختبار القدرات العامة وتأليف الأسئلة بالذكاء الاصطناعي'
                        : 'اختبارات نافس الوطنية (4 مراحل) بالذكاء الاصطناعي'
                      : 'AI Nafis & Qudurat Exam Author'}
                  </span>
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {uiAr
                    ? 'أسئلة جديدة غير مكررة في كل محاولة تحاكي نماذج نافس الوطنية (4 مراحل) واختبار القدرات العامة (كمي ولفظي) مع تصحيح فوري وشرح واختصار الحل.'
                    : 'Fresh, non-repeating questions every time modeled after Saudi Nafis (4 stages) and Qudurat (Quant & Verbal), complete with scoring, explanations, and quick shortcuts.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(track === 'nafis_g9' || track === 'qudurat') && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPdfPanel((s) => !s);
                      setShowMistakesPanel(false);
                      setShowSmartTools(false);
                      setShowCoach(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      showPdfPanel
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-sky-400/60 bg-sky-50 dark:bg-sky-950/35 text-sky-700 dark:text-sky-300 hover:bg-sky-100'
                    }`}
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{uiAr ? 'ملزمة PDF (100 / 150 سؤال)' : 'PDF Booklet (100/150)'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMistakesPanel((s) => !s);
                    setShowPdfPanel(false);
                    setShowSmartTools(false);
                    setShowCoach(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    showMistakesPanel
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-rose-400/50 bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {uiAr
                      ? `أين أخطأت؟ (${mistakes.length})`
                      : `My Mistakes (${mistakes.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSmartTools((s) => !s);
                    setShowPdfPanel(false);
                    setShowMistakesPanel(false);
                    setShowCoach(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    showSmartTools
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-violet-400/50 bg-violet-50 dark:bg-violet-950/35 text-violet-700 dark:text-violet-300 hover:bg-violet-100'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {uiAr
                      ? track === 'qudurat'
                        ? 'أدوات القدرات الذكية (8)'
                        : 'أدوات نافس الذكية (8)'
                      : 'Smart AI Tools (8)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCoach((s) => !s);
                    setShowPdfPanel(false);
                    setShowSmartTools(false);
                    setShowMistakesPanel(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                    showCoach
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {uiAr
                      ? showCoach
                        ? 'إخفاء المدرب الذكي'
                        : track === 'qudurat'
                          ? 'مدرب القدرات AI'
                          : 'مدرب نافس AI'
                      : showCoach
                        ? 'Hide AI Coach'
                        : 'AI Coach'}
                  </span>
                </button>

                {seenPrompts.length > 0 && (
                  <button
                    type="button"
                    onClick={clearSeenMemory}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {uiAr
                        ? `ذاكرة منع التكرار: ${seenPrompts.length} سؤال (مسح)`
                        : `No-repeat memory: ${seenPrompts.length} (Clear)`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {showPdfPanel && (track === 'nafis_g9' || track === 'qudurat') && (
              <NafisPdfExporterPanel
                lang={lang}
                examTrack={track}
                defaultDomain={nafisDomain}
                defaultQuduratTopic={quduratTopic}
                onRecordHistory={onRecordHistory}
              />
            )}

            {showMistakesPanel && (
              <div className="mb-6 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      <span>{uiAr ? 'سجل الأخطاء (أين أخطأت؟)' : 'Persistent Mistake Notebook'}</span>
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {uiAr
                        ? 'يُحفظ هنا كل سؤال تخطئ فيه أو تتركه فارغاً في نافس والقدرات مع إجابتك والصواب والشرح. وعند إعادة اختباره وحلّه صحيحاً يُحذف تلقائياً.'
                        : 'Every missed or skipped question is saved here with explanation and shortcut. Answering it right during retest removes it automatically.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {filteredMistakes.length > 0 && (
                      <button
                        type="button"
                        onClick={startRetestFromMistakes}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {uiAr
                            ? `إعادة اختبار أخطائي (${Math.min(30, filteredMistakes.length)})`
                            : `Retest Mistakes (${Math.min(30, filteredMistakes.length)})`}
                        </span>
                      </button>
                    )}
                    {mistakes.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllMistakes}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{uiAr ? 'مسح الكل' : 'Clear All'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', ar: `الكل (${mistakes.length})`, en: `All (${mistakes.length})` },
                      {
                        id: 'qudurat',
                        ar: `القدرات (${mistakes.filter((m) => m.track === 'qudurat').length})`,
                        en: `Qudurat (${mistakes.filter((m) => m.track === 'qudurat').length})`,
                      },
                      {
                        id: 'nafis',
                        ar: `نافس (${mistakes.filter((m) => m.track !== 'qudurat').length})`,
                        en: `Nafis (${mistakes.filter((m) => m.track !== 'qudurat').length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setMistakeTrackFilter(f.id);
                        setMistakeSkillFilter('all');
                      }}
                      className={`h-8 rounded-lg border px-2.5 text-xs font-semibold ${
                        mistakeTrackFilter === f.id
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {uiAr ? f.ar : f.en}
                    </button>
                  ))}

                  {mistakeSkills.length > 0 && (
                    <select
                      value={mistakeSkillFilter}
                      onChange={(e) => setMistakeSkillFilter(e.target.value)}
                      className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <option value="all">{uiAr ? 'جميع المهارات' : 'All Skills'}</option>
                      {mistakeSkills.map((sk) => (
                        <option key={sk} value={sk}>
                          {sk}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {filteredMistakes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-rose-200 dark:border-rose-800 bg-white/70 dark:bg-slate-900/50 p-6 text-center text-xs sm:text-sm text-slate-500">
                    {uiAr
                      ? 'لا توجد أخطاء مسجلة حالياً في هذا القسم! ابدأ اختباراً وسيتم تسجيل أي خطأ هنا تلقائياً لتراجعه.'
                      : 'No saved mistakes in this filter yet! Complete an exam to track missed questions here.'}
                  </div>
                ) : (
                  <div className="max-h-[420px] overflow-y-auto space-y-2.5 pe-1">
                    {filteredMistakes.slice(0, 40).map((m) => (
                      <div
                        key={m.key}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-bold text-slate-500">{m.id}</span>
                            <span className="rounded border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                              {m.track === 'qudurat' ? 'القدرات' : 'نافس'} · {m.skillTag}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteMistake(m.key)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{uiAr ? 'أتقنته (حذف)' : 'Mastered'}</span>
                          </button>
                        </div>
                        {m.passage && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">{m.passage}</p>
                        )}
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                          {m.prompt}
                        </p>
                        {m.figure && <QuestionFigureSvg figure={m.figure} />}
                        {m.comparisonA && m.comparisonB && (
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            الأولى: <strong>{m.comparisonA}</strong> | الثانية: <strong>{m.comparisonB}</strong>
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                          <div className="rounded-lg bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 text-rose-800 dark:text-rose-200">
                            <strong>{uiAr ? 'اختيارك: ' : 'Yours: '}</strong>
                            {m.userPick === null ? (uiAr ? 'لم يُجب' : 'Skipped') : m.options[m.userPick]}
                          </div>
                          <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-2.5 py-1.5 text-emerald-800 dark:text-emerald-200">
                            <strong>{uiAr ? 'الصواب: ' : 'Correct: '}</strong>
                            {m.options[m.correctIndex]}
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <strong>{uiAr ? 'الشرح: ' : 'Why: '}</strong>
                          {m.explanation}
                        </p>
                        {m.shortcut && (
                          <div className="flex items-start gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{m.shortcut}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {showSmartTools && (
              <div className="mb-6">
                <SmartEvaluatorsPanel
                  subject={track === 'qudurat' ? 'qudurat' : 'nafis'}
                  lang={lang}
                  onRecordHistory={onRecordHistory}
                />
              </div>
            )}

            {showCoach && (
              <div className="mb-6">
                <SubjectAiTutor
                  subject={track === 'qudurat' ? 'qudurat' : 'nafis'}
                  lang={lang}
                  titleAr={track === 'qudurat' ? 'مدرب القدرات الذكي (كمي ولفظي)' : 'مدرب نافس الذكي'}
                  titleEn={track === 'qudurat' ? 'AI Qudurat Coach' : 'AI Nafis Coach'}
                  subtitleAr={
                    track === 'qudurat'
                      ? 'اكتب أي سؤال قدرات (كمي أو لفظي) أو أرفق صورته وسأعطيك الحل الدقيق مع اختصار الحل في أقل من 30 ثانية!'
                      : 'اكتب أي سؤال نافس (رياضيات أو علوم أو قراءة) لأي مرحلة وسأشرحه لك بأسلوب مبسط مع تنبيه للأخطاء الشائعة.'
                  }
                  subtitleEn={
                    track === 'qudurat'
                      ? 'Ask any Qudurat Quant/Verbal question for both rigorous steps and a fast exam shortcut.'
                      : 'Ask any Nafis question (Math, Science, or Reading) tailored to your grade level.'
                  }
                  starterPromptsAr={
                    track === 'qudurat'
                      ? [
                          'اشرح أسرع طريقة لحل أسئلة المقارنة الكمية',
                          'ما العلاقة في التناظر: طبيب : مستشفى ؟',
                          'إذا زاد سعر سلعة 20% ثم انخفض 20% فما النتيجة؟',
                        ]
                      : [
                          'أعطني ملخص أهم مهارات نافس لسادس ابتدائي',
                          'كيف أستعد لقسم القراءة في نافس ثالث متوسط؟',
                          'مثال سؤال علوم في نافس مع طريقة الحل',
                        ]
                  }
                  starterPromptsEn={
                    track === 'qudurat'
                      ? [
                          'Fastest trick for quantity comparisons',
                          'Price up 20% then down 20% shortcut',
                          'Verbal analogy solving strategy',
                        ]
                      : [
                          'Key Nafis Grade 6 math skills',
                          'How to solve Nafis reading passages quickly',
                          'Sample Nafis science question & explanation',
                        ]
                  }
                  placeholderAr="اسأل المدرب الذكي أو اكتب مسألة..."
                  placeholderEn="Ask the AI coach or paste a question..."
                  onRecordHistory={onRecordHistory}
                />
              </div>
            )}

            {/* 1. Stage / Track Selection */}
            <div className="mb-6">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2.5">
                {uiAr ? '1. اختر المرحلة أو نوع الاختبار' : '1. Choose Stage / Exam Track'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {TRACKS.map((tr) => {
                  const active = track === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => handleSelectTrack(tr.id)}
                      className={`rounded-xl border p-4 text-start transition-all duration-150 ${
                        active
                          ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/35 -translate-y-0.5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {uiAr ? tr.labelAr : tr.labelEn}
                        </span>
                        <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-400">
                          {uiAr ? tr.badgeAr : tr.badgeEn}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {uiAr ? tr.descAr : tr.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Focus, Exam Language, Count, Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  {uiAr ? '2. تحديد المجال / القسم' : '2. Section Focus'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {currentTrackMeta.focusOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFocus(opt)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        focus === opt
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      {uiAr ? FOCUS_LABELS[opt].ar : FOCUS_LABELS[opt].en}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{uiAr ? '3. لغة أسئلة الامتحان' : '3. Exam Language'}</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'ar' as const, label: 'العربية (Arabic)' },
                      { id: 'en' as const, label: 'English (الإنجليزية)' },
                    ]
                  ).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setExamLang(l.id)}
                      className={`rounded-lg border py-2.5 text-xs font-bold transition-colors ${
                        examLang === l.id
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Count */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  {uiAr ? '4. كم سؤالاً تريد؟ (1 – 30)' : '4. Number of Questions (1 – 30)'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[5, 10, 15, 20, 25, 30].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`rounded-lg border px-3 py-2 font-math text-xs font-bold transition-colors ${
                        questionCount === cnt
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={questionCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) setQuestionCount(Math.max(1, Math.min(30, val)));
                    }}
                    aria-label={uiAr ? 'عدد أسئلة مخصص' : 'Custom question count'}
                    className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-center font-math text-xs font-bold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Total Duration in Minutes */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>
                    {uiAr ? '5. في كم وقت؟ (بالدقائق 1 – 120)' : '5. Total Time (minutes 1 – 120)'}
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[5, 10, 15, 20, 30, 45, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setDurationMinutes(min)}
                      className={`rounded-lg border px-2.5 py-2 font-math text-xs font-bold transition-colors ${
                        durationMinutes === min
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {min}m
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={durationMinutes}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) setDurationMinutes(Math.max(1, Math.min(120, val)));
                    }}
                    aria-label={uiAr ? 'مدة الامتحان بالدقائق' : 'Custom duration minutes'}
                    className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-center font-math text-xs font-bold focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 6. Mode switch */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-3.5">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {uiAr ? 'طريقة التصحيح أثناء الاختبار' : 'Correction Mode'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {instantFeedback
                    ? uiAr
                      ? 'وضع التدريب: يظهر التصحيح والشرح واختصار الحل مباشرة بعد اختيارك لكل سؤال.'
                      : 'Practice mode: reveals answer, explanation, and shortcut immediately after each choice.'
                    : uiAr
                      ? 'وضع الاختبار الفعلي: يمكنك التنقل بين الأسئلة ومراجعة الكل بعد التسليم أو انتهاء الوقت.'
                      : 'Real exam mode: navigate freely, flag questions, and review everything upon submission.'}
                </div>
              </div>
              <div className="flex gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => setInstantFeedback(false)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !instantFeedback
                      ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {uiAr ? 'اختبار فعلي' : 'Real Exam'}
                </button>
                <button
                  type="button"
                  onClick={() => setInstantFeedback(true)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    instantFeedback
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {uiAr ? 'تدريب فوري' : 'Instant Practice'}
                </button>
              </div>
            </div>

            {genError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300 leading-relaxed">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            {/* Instant 100,000,000-Question Bank Banner (50,000,000 Qudurat + 50,000,000 Nafis G9) */}
            {hasInstantBank && (
              <div className="mb-5 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      <Database className="w-4 h-4" />
                      <span>
                        {uiAr
                          ? track === 'qudurat'
                            ? 'بنك القدرات الفوري: 50,000,000 سؤال مختلف (Q-00000001 إلى Q-50000000)'
                            : 'بنك نافس ثالث متوسط الفوري: 50,000,000 سؤال مختلف (N9-00000001 إلى N9-50000000)'
                          : track === 'qudurat'
                            ? 'Instant Qudurat Bank: 50,000,000 Unique Questions'
                            : 'Instant Nafis Grade 9 Bank: 50,000,000 Unique Questions'}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed">
                      {uiAr
                        ? 'يعمل فوراً بدون انتظار أو إنترنت، مع تبديل متجدد عبر 50 مليون سؤال متنوع وشامل لجميع المواضيع، مرفق بالشرح واختصار الحل لكل سؤال.'
                        : 'Works instantaneously offline with full-period non-repeating permutation across 50,000,000 diverse questions, complete with explanations and shortcuts.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={BANK_TOTAL_PER_TRACK}
                        value={bankJump}
                        onChange={(e) => setBankJump(e.target.value)}
                        placeholder={uiAr ? 'رقم السؤال' : 'Q #'}
                        aria-label={uiAr ? 'الانتقال إلى رقم سؤال محدد من 1 إلى 50000000' : 'Jump to question ID'}
                        className="h-8 w-28 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 px-2 text-xs font-semibold tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleResetInstantBank}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white/80 dark:bg-slate-900/70 px-2.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{uiAr ? 'إعادة ترتيب' : 'Reshuffle'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-900/85 dark:text-emerald-200/85 tabular-nums">
                    <span>
                      {uiAr
                        ? `تم سحب ${bankState.solvedCount.toLocaleString('en-US')} من ${BANK_TOTAL_PER_TRACK.toLocaleString('en-US')} سؤال جديد في هذا القسم`
                        : `${bankState.solvedCount.toLocaleString('en-US')} / ${BANK_TOTAL_PER_TRACK.toLocaleString('en-US')} drawn in this section`}
                    </span>
                    <span>
                      {bankState.solvedCount === 0
                        ? '0%'
                        : ((bankState.solvedCount / BANK_TOTAL_PER_TRACK) * 100 < 0.0001
                            ? '< 0.0001%'
                            : `${((bankState.solvedCount / BANK_TOTAL_PER_TRACK) * 100).toFixed(4)}%`)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-900/60 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(bankState.solvedCount > 0 ? 1 : 0, (bankState.solvedCount / BANK_TOTAL_PER_TRACK) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {track === 'qudurat' && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200/60 dark:border-emerald-900/60">
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      {uiAr
                        ? 'اختبر نفسك في أي موضوع محدد بالقدرات (10 كمي + 6 لفظي، أو شامل):'
                        : 'Target a specific Qudurat topic (10 Quant + 6 Verbal, or All):'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUDURAT_TOPIC_LABELS.map((tp) => {
                        const active = quduratTopic === tp.id;
                        return (
                          <button
                            key={tp.id}
                            type="button"
                            onClick={() => {
                              setQuduratTopic(tp.id);
                              if (tp.section === 'quant' || tp.section === 'verbal' || tp.section === 'all') {
                                setFocus(tp.section);
                              }
                            }}
                            className={`h-8 rounded-lg border px-2.5 text-[11px] sm:text-xs font-semibold transition-colors ${
                              active
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-emerald-300/80 dark:border-emerald-800 bg-white/80 dark:bg-slate-900/70 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500'
                            }`}
                          >
                            {uiAr ? tp.ar : tp.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {track === 'nafis_g9' && (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200/60 dark:border-emerald-900/60">
                    <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      {uiAr
                        ? 'اختر المجال الدقيق من مواضيع نافس ثالث متوسط (علوم • رياضيات بأشكال ورسوم • قراءة ونقد وتذوق):'
                        : 'Filter by Nafis Grade 9 domain (Science, Math with diagrams, Reading):'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {NAFIS_DOMAIN_LABELS.map((dom) => {
                        const active = nafisDomain === dom.id;
                        return (
                          <button
                            key={dom.id}
                            type="button"
                            onClick={() => setNafisDomain(dom.id)}
                            className={`h-8 rounded-lg border px-2.5 text-[11px] sm:text-xs font-semibold transition-colors ${
                              active
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-emerald-300/80 dark:border-emerald-800 bg-white/80 dark:bg-slate-900/70 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500'
                            }`}
                          >
                            {uiAr ? dom.ar : dom.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {hasInstantBank && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={startFromInstantBank}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-65 transition-all"
                >
                  <Database className="w-4 h-4" />
                  <span>
                    {uiAr
                      ? `ابدأ فوراً من بنك الـ 50,000,000 سؤال (${questionCount} سؤال · ${durationMinutes} دقيقة)`
                      : `Start from 50M Bank (${questionCount} Qs · ${durationMinutes} min)`}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={generating}
                onClick={() => void generateAndStartExam()}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-65 transition-all"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {uiAr
                        ? `جاري تأليف أسئلة جديدة... (${genProgress.done}/${genProgress.total})`
                        : `Authoring fresh questions... (${genProgress.done}/${genProgress.total})`}
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>
                      {uiAr
                        ? `ألّف امتحان جديد بالذكاء الاصطناعي (${questionCount} سؤال)`
                        : `Generate AI Exam (${questionCount} Qs · ${durationMinutes} min)`}
                    </span>
                  </>
                )}
              </button>

              {generating && genProgress.total > 0 && (
                <div className="flex-1 min-w-[160px] h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all duration-300"
                    style={{
                      width: `${Math.max(8, Math.round((genProgress.done / genProgress.total) * 100))}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Previous Attempts History */}
          {attempts.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                {uiAr ? 'سجل محاولات نافس والقدرات السابقة' : 'Previous Nafis & Qudurat Attempts'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {attempts.slice(0, 6).map((att) => {
                  const tm = TRACK_MAP.get(att.track);
                  return (
                    <div
                      key={att.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {tm ? (uiAr ? tm.labelAr : tm.labelEn) : att.track}
                        </span>
                        <span className="tabular-nums">{att.date}</span>
                      </div>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {att.examLang === 'ar' ? 'عربي' : 'EN'} · {formatMMSS(att.timeUsedSec)}
                        </span>
                        <span className="font-math text-base font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                          {att.accuracy}% ({att.score}/{att.total})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* RUNNING EXAM PHASE */}
      {phase === 'running' && currentQ && (
        <div
          dir={isExamRtl ? 'rtl' : 'ltr'}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide"
        >
          {/* Exam Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="font-math text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {isExamRtl
                  ? `السؤال ${currentIdx + 1} / ${questions.length}`
                  : `Question ${currentIdx + 1} / ${questions.length}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{currentQ.section}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400">{currentQ.skillTag}</span>
              {(currentQ.id.startsWith('Q-') || currentQ.id.startsWith('N9-')) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-math text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {currentQ.id}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-1.5 font-math text-sm font-bold tabular-nums ${timerColor}`}>
                <Clock className="w-4 h-4" />
                <span>{formatMMSS(timeLeftSec)}</span>
              </div>
              <button
                type="button"
                onClick={() => finishExam(false)}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
              >
                {isExamRtl ? `تسليم (${answeredCount}/${questions.length})` : `Submit (${answeredCount}/${questions.length})`}
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.round((answeredCount / Math.max(1, questions.length)) * 100)}%` }}
            />
          </div>

          {/* Question Navigator Strip */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = selectedMap[q.id] !== undefined;
              const isFlagged = Boolean(flaggedMap[q.id]);
              let cls =
                'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400';
              if (isCurrent) {
                cls = 'border-sky-500 bg-sky-600 text-white';
              } else if (isFlagged) {
                cls = 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300';
              } else if (isAnswered) {
                if (instantFeedback) {
                  cls =
                    selectedMap[q.id] === q.correctIndex
                      ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                } else {
                  cls = 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/35 text-sky-700 dark:text-sky-300';
                }
              }
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-8 min-w-[32px] rounded-lg border px-2 font-math text-xs font-bold transition-colors ${cls}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Reading Passage (if present) */}
          {currentQ.passage && (
            <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-700 dark:text-sky-400 mb-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isExamRtl ? 'اقرأ النص التالي ثم أجب:' : 'Read the passage carefully:'}</span>
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                {currentQ.passage}
              </p>
            </div>
          )}

          {/* Question Prompt */}
          <div className="mt-5 flex items-start justify-between gap-3">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.prompt}
            </h3>
            <button
              type="button"
              onClick={() =>
                setFlaggedMap((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
              }
              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                flaggedMap[currentQ.id]
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-amber-400'
              }`}
              title={isExamRtl ? 'تحديد للمراجعة' : 'Flag for review'}
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isExamRtl ? 'مراجعة' : 'Flag'}</span>
            </button>
          </div>

          {/* Geometry / Statistics SVG Diagram (when present) */}
          {currentQ.figure && <QuestionFigureSvg figure={currentQ.figure} />}

          {/* Qudurat Quantity Comparison Side-by-Side Box */}
          {currentQ.comparisonA && currentQ.comparisonB && (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 p-4 text-center">
                <div className="text-[11px] font-bold text-sky-700 dark:text-sky-400">
                  {isExamRtl ? 'القيمة الأولى' : 'First Value (A)'}
                </div>
                <div className="mt-1.5 font-math text-base font-bold text-slate-900 dark:text-white">
                  {currentQ.comparisonA}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 text-center">
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {isExamRtl ? 'القيمة الثانية' : 'Second Value (B)'}
                </div>
                <div className="mt-1.5 font-math text-base font-bold text-slate-900 dark:text-white">
                  {currentQ.comparisonB}
                </div>
              </div>
            </div>
          )}

          {/* Options */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt, idx) => {
              const picked = selectedMap[currentQ.id];
              const isSelected = picked === idx;
              const hasAnswered = picked !== undefined;
              const isRight = idx === currentQ.correctIndex;

              let cls =
                'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-900 dark:text-slate-100 hover:border-sky-500';
              if (instantFeedback && hasAnswered) {
                if (isRight) {
                  cls =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                } else if (isSelected) {
                  cls =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                }
              } else if (isSelected) {
                cls =
                  'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100';
              }

              return (
                <button
                  key={`${currentQ.id}-opt-${idx}`}
                  type="button"
                  disabled={instantFeedback && hasAnswered}
                  onClick={() =>
                    setSelectedMap((prev) => ({
                      ...prev,
                      [currentQ.id]: idx,
                    }))
                  }
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 text-start text-sm font-semibold transition-all ${cls}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-current/25 font-math text-xs font-bold">
                    {letters[idx]}
                  </span>
                  <span className="leading-relaxed">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Instant Feedback Explanation Box */}
          {instantFeedback && selectedMap[currentQ.id] !== undefined && (
            <div
              className={`mt-5 rounded-xl border p-4 animate-fade-slide ${
                selectedMap[currentQ.id] === currentQ.correctIndex
                  ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25'
                  : 'border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/25'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                {selectedMap[currentQ.id] === currentQ.correctIndex ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      {isExamRtl ? 'إجابة صحيحة!' : 'Correct!'}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-800 dark:text-rose-300">
                      {isExamRtl
                        ? `إجابة غير صحيحة — الصحيح: ${letters[currentQ.correctIndex]}`
                        : `Incorrect — Answer: ${letters[currentQ.correctIndex]}`}
                    </span>
                  </>
                )}
              </div>
              {currentQ.explanation && (
                <p className="mt-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {currentQ.explanation}
                </p>
              )}
              {currentQ.shortcut && (
                <div className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{currentQ.shortcut}</span>
                </div>
              )}
            </div>
          )}

          {/* Prev / Next Navigation */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
            >
              {isExamRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isExamRtl ? 'السابق' : 'Previous'}</span>
            </button>

            {currentIdx + 1 < questions.length ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-2 text-xs font-bold text-white hover:bg-sky-700"
              >
                <span>{isExamRtl ? 'التالي' : 'Next'}</span>
                {isExamRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => finishExam(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isExamRtl ? 'إنهاء وتسليم الاختبار' : 'Finish & Submit'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* SUMMARY & PRINTABLE REVIEW PHASE */}
      {phase === 'summary' && (
        <div
          dir={isExamRtl ? 'rtl' : 'ltr'}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide"
        >
          <div className="hidden print:flex items-center gap-2.5 border-b border-slate-300 pb-3 mb-4">
            <img src={duroosLogo} alt="دروس تجهيز" className="h-9 w-9 rounded-lg object-cover" />
            <div>
              <div className="text-base font-extrabold text-slate-900">دروس تجهيز</div>
              <div className="text-xs text-slate-600">
                {isExamRtl ? currentTrackMeta.labelAr : currentTrackMeta.labelEn}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isExamRtl
                    ? 'نتيجة الاختبار والتحليل التفصيلي'
                    : 'Exam Score & Detailed Analysis'}
                </h2>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isExamRtl ? currentTrackMeta.labelAr : currentTrackMeta.labelEn} ·{' '}
                  {isExamRtl ? FOCUS_LABELS[focus].ar : FOCUS_LABELS[focus].en} ·{' '}
                  {examLang === 'ar' ? 'العربية' : 'English'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isExamRtl ? 'طباعة النموذج والحل' : 'Print Exam & Key'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('setup');
                  setGenError(null);
                  void generateAndStartExam();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isExamRtl ? 'نموذج جديد مختلف' : 'Generate Brand-New Set'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isExamRtl ? 'تغيير الإعدادات' : 'New Settings'}</span>
              </button>
            </div>
          </div>

          {/* Key Score Metrics */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isExamRtl ? 'الدرجة' : 'Score'}
              </div>
              <div className="mt-1 font-math text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {scoreSummary.correct} / {scoreSummary.total}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isExamRtl ? 'نسبة الإتقان' : 'Accuracy'}
              </div>
              <div className="mt-1 font-math text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {scoreSummary.accuracy}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isExamRtl ? 'الوقت المستغرق' : 'Time Used'}
              </div>
              <div className="mt-1 font-math text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatMMSS(timeUsedSec)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {isExamRtl ? 'الزمن المحدد' : 'Time Limit'}
              </div>
              <div className="mt-1 font-math text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatMMSS(totalDurationSec)}
              </div>
            </div>
          </div>

          {/* Skill Breakdown */}
          {scoreSummary.skills.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                {isExamRtl ? 'الأداء حسب المهارة' : 'Performance by Skill'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {scoreSummary.skills.map((s) => (
                  <div
                    key={s.skill}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-3"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700 dark:text-slate-200 truncate">{s.skill}</span>
                      <span className="font-math text-sky-600 dark:text-sky-400 tabular-nums">
                        {s.correct}/{s.total} ({s.pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          s.pct >= 75 ? 'bg-emerald-500' : s.pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${s.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review Filters */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Award className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>{isExamRtl ? 'مراجعة الأسئلة والشرح المختصر' : 'Questions & Explanations'}</span>
            </h3>
            <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 print:hidden">
              {(
                [
                  { id: 'all' as const, label: isExamRtl ? 'الكل' : 'All' },
                  { id: 'wrong' as const, label: isExamRtl ? 'الخاطئة' : 'Missed' },
                  { id: 'correct' as const, label: isExamRtl ? 'الصحيحة' : 'Correct' },
                ]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setReviewFilter(f.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    reviewFilter === f.id
                      ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 space-y-3">
            {filteredReview.map(({ q, idx, picked, isCorrect }) => (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {isExamRtl ? `س${idx + 1}` : `Q${idx + 1}`} · {q.section} · {q.skillTag}
                  </span>
                  <span
                    className={`font-bold ${
                      isCorrect
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isCorrect
                      ? isExamRtl
                        ? 'صحيح'
                        : 'Correct'
                      : picked === undefined
                        ? isExamRtl
                          ? `لم يُجب — الصحيح: ${letters[q.correctIndex]}`
                          : `Skipped — Correct: ${letters[q.correctIndex]}`
                        : isExamRtl
                          ? `اختيارك: ${letters[picked]} | الصحيح: ${letters[q.correctIndex]}`
                          : `Your choice: ${letters[picked]} | Correct: ${letters[q.correctIndex]}`}
                  </span>
                </div>

                {q.passage && (
                  <p className="mt-2 rounded-lg bg-white/80 dark:bg-slate-950/50 p-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {q.passage}
                  </p>
                )}

                <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                  {q.prompt}
                </div>

                {q.figure && <QuestionFigureSvg figure={q.figure} />}

                {q.comparisonA && q.comparisonB && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-math text-slate-700 dark:text-slate-200">
                    <span>
                      {isExamRtl ? 'الأولى:' : 'A:'} <strong>{q.comparisonA}</strong>
                    </span>
                    <span>
                      {isExamRtl ? 'الثانية:' : 'B:'} <strong>{q.comparisonB}</strong>
                    </span>
                  </div>
                )}

                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={`${q.id}-rev-${oIdx}`}
                      className={`rounded-lg border px-2.5 py-1.5 ${
                        oIdx === q.correctIndex
                          ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200 font-semibold'
                          : oIdx === picked
                            ? 'border-rose-300 bg-rose-50/60 dark:bg-rose-950/25 text-rose-700 dark:text-rose-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span className="font-math font-bold me-1.5">{letters[oIdx]}.</span>
                      {opt}
                    </div>
                  ))}
                </div>

                {q.explanation && (
                  <p className="mt-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>{isExamRtl ? 'الشرح:' : 'Explanation:'}</strong> {q.explanation}
                  </p>
                )}

                {q.shortcut && (
                  <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {isExamRtl ? 'اختصار الحل:' : 'Shortcut:'} {q.shortcut}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
