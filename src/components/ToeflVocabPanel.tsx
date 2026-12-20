import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { LangCode } from '../types/math';
import {
  buildToeflQuiz,
  getToeflEntryByIndex,
  queryToeflPage,
  TOEFL_BANK_TOTAL,
  TOEFL_CORE_SEEDS,
  TOEFL_LEVEL_META,
  type ToeflLevel,
  type ToeflPos,
  type ToeflQuizItem,
  type ToeflWordEntry,
} from '../data/toeflVocab50k';

interface ToeflVocabPanelProps {
  lang: LangCode;
}

const BOOKMARKS_KEY = 'duroos_tajheez_toefl_bookmarks_v1';
const MASTERED_KEY = 'duroos_tajheez_toefl_mastered_v1';
const PAGE_SIZE = 18;

type VocabViewMode = 'browse' | 'flashcard' | 'quiz';

function loadSet(key: string): Set<number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'number')) : new Set();
  } catch {
    return new Set();
  }
}

function saveSet(key: string, s: Set<number>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(s).slice(0, 1000)));
  } catch {
    // ignore storage quota errors
  }
}

export const ToeflVocabPanel: React.FC<ToeflVocabPanelProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [viewMode, setViewMode] = useState<VocabViewMode>('browse');
  const [level, setLevel] = useState<ToeflLevel | 'all'>('all');
  const [pos, setPos] = useState<ToeflPos | 'all'>('all');
  const [search, setSearch] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [page, setPage] = useState(1);

  const [bookmarks, setBookmarks] = useState<Set<number>>(() => loadSet(BOOKMARKS_KEY));
  const [mastered, setMastered] = useState<Set<number>>(() => loadSet(MASTERED_KEY));

  // Flashcard state
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashFlipped, setFlashFlipped] = useState(false);

  // Instant MCQ Quiz state
  const [quizCount, setQuizCount] = useState<number>(10);
  const [quizSeed, setQuizSeed] = useState<number>(1);
  const [quizItems, setQuizItems] = useState<ToeflQuizItem[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizPick, setQuizPick] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  useEffect(() => {
    saveSet(BOOKMARKS_KEY, bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveSet(MASTERED_KEY, mastered);
  }, [mastered]);

  const toggleBookmark = (idx: number) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleMastered = (idx: number) => {
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const speakWord = (text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech errors
    }
  };

  const pageData = useMemo(() => {
    if (onlyBookmarked) {
      const list: ToeflWordEntry[] = Array.from(bookmarks)
        .sort((a, b) => a - b)
        .map((i) => getToeflEntryByIndex(i))
        .filter((item) => {
          if (level !== 'all' && item.level !== level) return false;
          if (pos !== 'all' && item.pos !== pos) return false;
          const q = search.trim().toLowerCase();
          if (!q) return true;
          return (
            item.word.toLowerCase().includes(q) ||
            item.arabic.toLowerCase().includes(q) ||
            item.id.toLowerCase().includes(q)
          );
        });
      const start = (page - 1) * PAGE_SIZE;
      return { items: list.slice(start, start + PAGE_SIZE), totalMatched: list.length };
    }
    return queryToeflPage({ page, pageSize: PAGE_SIZE, level, pos, search });
  }, [bookmarks, level, onlyBookmarked, page, pos, search]);

  const totalPages = Math.max(1, Math.ceil(pageData.totalMatched / PAGE_SIZE));

  const currentFlashCard = useMemo(() => {
    const pool = pageData.items.length > 0 ? pageData.items : [getToeflEntryByIndex(flashIdx)];
    return pool[((flashIdx % pool.length) + pool.length) % pool.length];
  }, [flashIdx, pageData.items]);

  const startQuiz = () => {
    const items = buildToeflQuiz({ level, count: quizCount, seed: Date.now() + quizSeed });
    setQuizSeed((s) => s + 1);
    setQuizItems(items);
    setQuizIndex(0);
    setQuizPick(null);
    setQuizScore(0);
    setQuizDone(false);
  };

  useEffect(() => {
    if (viewMode === 'quiz' && quizItems.length === 0) {
      startQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const handleQuizAnswer = (optIdx: number) => {
    if (quizPick !== null || !quizItems[quizIndex]) return;
    setQuizPick(optIdx);
    const current = quizItems[quizIndex];
    if (optIdx === current.correctIndex) {
      setQuizScore((s) => s + 1);
      setMastered((prev) => new Set(prev).add(current.entry.index));
    }
  };

  const handleQuizNext = () => {
    if (quizIndex + 1 >= quizItems.length) {
      setQuizDone(true);
    } else {
      setQuizIndex((i) => i + 1);
      setQuizPick(null);
    }
  };

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              <BookOpen className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <span>
                {isAr
                  ? `بنك كلمات توفل الشامل (${TOEFL_BANK_TOTAL.toLocaleString('en-US')} بطاقة · جميع المستويات)`
                  : `TOEFL Vocabulary Bank (${TOEFL_BANK_TOTAL.toLocaleString('en-US')} Cards · All Levels)`}
              </span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? `يضم ${TOEFL_CORE_SEEDS.length} كلمة أكاديمية أصلية من قوائم TOEFL/AWL موسّعة حتمياً إلى 50,000 بطاقة سياقية حقيقية (متلازمات، تصريفات، و10 تخصصات أكاديمية) تغطي المستويات من A2/B1 حتى C2 (0–120).`
                : `Expands ${TOEFL_CORE_SEEDS.length} curated authentic TOEFL/AWL core words deterministically into 50,000 real morphological, collocation, and discipline-contextual study cards spanning TOEFL 0–120.`}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 text-amber-700 dark:text-amber-300">
              {isAr ? `المحفوظة: ${bookmarks.size}` : `Saved: ${bookmarks.size}`}
            </span>
            <span className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
              {isAr ? `المتقنة: ${mastered.size}` : `Mastered: ${mastered.size}`}
            </span>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'browse', ar: 'تصفح وبحث (50,000)', en: 'Browse (50,000)' },
              { id: 'flashcard', ar: 'بطاقات استذكار + نطق', en: 'Flashcards + Audio' },
              { id: 'quiz', ar: 'اختبار كلمات فوري', en: 'Instant Vocab Quiz' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setViewMode(m.id);
                setFlashFlipped(false);
              }}
              className={`h-9 rounded-lg border px-3.5 text-xs font-bold transition-colors ${
                viewMode === m.id
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-400'
              }`}
            >
              {isAr ? m.ar : m.en}
            </button>
          ))}
        </div>

        {/* Level Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setLevel('all');
              setPage(1);
            }}
            className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              level === 'all'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {isAr ? 'جميع المستويات (0–120)' : 'All Levels (0–120)'}
          </button>
          {(['A2_B1', 'B2', 'C1', 'C2'] as ToeflLevel[]).map((lvl) => {
            const meta = TOEFL_LEVEL_META[lvl];
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevel(lvl);
                  setPage(1);
                }}
                className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                  level === lvl
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                {meta.label} ({meta.scoreRange.replace('TOEFL ', '')})
              </button>
            );
          })}
        </div>

        {/* Search & POS / Bookmark Filters */}
        {viewMode !== 'quiz' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  isAr
                    ? 'ابحث بالكلمة أو المعنى أو رقم البطاقة (مثال: T-1200 أو 4500 أو analyze)...'
                    : 'Search word, Arabic meaning, or ID (e.g. T-1200 or 4500)...'
                }
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 ps-10 pe-4 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <select
              value={pos}
              onChange={(e) => {
                setPos(e.target.value as ToeflPos | 'all');
                setPage(1);
              }}
              className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="all">{isAr ? 'جميع الأقسام (POS)' : 'All POS'}</option>
              <option value="verb">{isAr ? 'أفعال (Verb)' : 'Verb'}</option>
              <option value="noun">{isAr ? 'أسماء (Noun)' : 'Noun'}</option>
              <option value="adjective">{isAr ? 'صفات (Adj)' : 'Adjective'}</option>
              <option value="adverb">{isAr ? 'أحوال (Adv)' : 'Adverb'}</option>
              <option value="phrase">{isAr ? 'متلازمات (Phrase)' : 'Phrase'}</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setOnlyBookmarked((v) => !v);
                setPage(1);
              }}
              className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                onlyBookmarked
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{isAr ? 'المحفوظة فقط' : 'Saved Only'}</span>
            </button>
          </div>
        )}
      </section>

      {/* ============ BROWSE GRID ============ */}
      {viewMode === 'browse' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>
              {isAr
                ? `النتائج: ${pageData.totalMatched.toLocaleString('en-US')} بطاقة · صفحة ${page.toLocaleString('en-US')} من ${totalPages.toLocaleString('en-US')}`
                : `${pageData.totalMatched.toLocaleString('en-US')} cards · Page ${page} of ${totalPages}`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pageData.items.map((item) => {
              const lvlMeta = TOEFL_LEVEL_META[item.level];
              const isSaved = bookmarks.has(item.index);
              const isDone = mastered.has(item.index);
              return (
                <article
                  key={item.id}
                  className={`rounded-xl border bg-white dark:bg-[#111827] p-4 space-y-2.5 transition-colors ${
                    isDone
                      ? 'border-emerald-300 dark:border-emerald-800/80'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-mono font-semibold text-slate-400">{item.id}</span>
                        <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-bold ${lvlMeta.color}`}>
                          {lvlMeta.label.split(' ')[0]} · {lvlMeta.scoreRange.replace('TOEFL ', '')}
                        </span>
                        <span className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                          {item.pos}
                        </span>
                      </div>
                      <h4 dir="ltr" className="text-base font-extrabold text-slate-900 dark:text-white text-start">
                        {item.word}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakWord(item.baseWord)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-teal-600 hover:border-teal-400"
                        title={isAr ? 'استماع للنطق' : 'Listen'}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.index)}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                          isSaved
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                        }`}
                        title={isAr ? 'حفظ الكلمة' : 'Bookmark'}
                      >
                        {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-teal-700 dark:text-teal-300">{item.arabic}</p>
                  <p dir="ltr" className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed text-start">
                    {item.definitionEn}
                  </p>
                  <p dir="ltr" className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5 text-xs italic text-slate-700 dark:text-slate-300 text-start">
                    “{item.exampleEn}”
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                    <span dir="ltr" className="text-slate-500 dark:text-slate-400 truncate">
                      {item.collocation}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleMastered(item.index)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                        isDone
                          ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'text-slate-500 hover:text-emerald-600'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{isDone ? (isAr ? 'متقنة' : 'Mastered') : isAr ? 'أتقنتها' : 'Mark done'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {pageData.items.length === 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-sm text-slate-500">
              {isAr ? 'لا توجد بطاقات مطابقة للبحث الحالي.' : 'No matching vocabulary cards found.'}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 text-xs font-semibold disabled:opacity-40"
              >
                <PrevIcon className="h-4 w-4" />
                <span>{isAr ? 'السابق' : 'Prev'}</span>
              </button>
              <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 px-2">
                {page} / {totalPages.toLocaleString('en-US')}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 text-xs font-semibold disabled:opacity-40"
              >
                <span>{isAr ? 'التالي' : 'Next'}</span>
                <NextIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============ FLASHCARD MODE ============ */}
      {viewMode === 'flashcard' && currentFlashCard && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5 max-w-2xl mx-auto">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-slate-500">{currentFlashCard.id}</span>
            <span className={`rounded border px-2 py-0.5 font-bold ${TOEFL_LEVEL_META[currentFlashCard.level].color}`}>
              {TOEFL_LEVEL_META[currentFlashCard.level].label} · {currentFlashCard.bandRange}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFlashFlipped((v) => !v)}
            className="w-full min-h-[210px] rounded-2xl border-2 border-dashed border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 p-6 flex flex-col items-center justify-center text-center gap-3 hover:border-teal-400 transition-colors"
          >
            {!flashFlipped ? (
              <>
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  {currentFlashCard.pos}
                </span>
                <div dir="ltr" className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                  {currentFlashCard.word}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr ? 'اضغط لإظهار المعنى والمثال' : 'Tap to reveal meaning & example'}
                </span>
              </>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-teal-700 dark:text-teal-300">
                  {currentFlashCard.arabic}
                </div>
                <p dir="ltr" className="text-sm text-slate-700 dark:text-slate-200 max-w-lg">
                  {currentFlashCard.definitionEn}
                </p>
                <p dir="ltr" className="text-xs italic text-slate-600 dark:text-slate-300 max-w-lg">
                  “{currentFlashCard.exampleEn}”
                </p>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setFlashIdx((i) => Math.max(0, i - 1));
                setFlashFlipped(false);
              }}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold"
            >
              <PrevIcon className="h-4 w-4" />
              <span>{isAr ? 'السابقة' : 'Prev'}</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakWord(currentFlashCard.baseWord)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3.5 text-xs font-semibold text-teal-700 dark:text-teal-300"
              >
                <Volume2 className="h-4 w-4" />
                <span>{isAr ? 'نطق' : 'Speak'}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMastered(currentFlashCard.index)}
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold ${
                  mastered.has(currentFlashCard.index)
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isAr ? 'أتقنتها' : 'Mastered'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setFlashIdx((i) => i + 1);
                setFlashFlipped(false);
              }}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold"
            >
              <span>{isAr ? 'التالية' : 'Next'}</span>
              <NextIcon className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* ============ INSTANT MCQ QUIZ MODE ============ */}
      {viewMode === 'quiz' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-5 max-w-2xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-slate-500">{isAr ? 'عدد الأسئلة:' : 'Questions:'}</span>
              {[5, 10, 15, 20].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setQuizCount(n);
                    const next = buildToeflQuiz({ level, count: n, seed: Date.now() + n });
                    setQuizItems(next);
                    setQuizIndex(0);
                    setQuizPick(null);
                    setQuizScore(0);
                    setQuizDone(false);
                  }}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-bold ${
                    quizCount === n
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold hover:border-teal-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? 'اختبار جديد' : 'New Quiz'}</span>
            </button>
          </div>

          {quizDone ? (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 text-center space-y-3">
              <Sparkles className="h-8 w-8 text-emerald-600 mx-auto" />
              <div className="text-2xl font-black text-slate-900 dark:text-white">
                {quizScore} / {quizItems.length} ({Math.round((quizScore / Math.max(1, quizItems.length)) * 100)}%)
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {isAr
                  ? 'أحسنت! تمت إضافة الكلمات التي أجبت عليها صحيحاً إلى قائمة المتقنة تلقائياً.'
                  : 'Great job! Correctly answered words were added to your mastered list.'}
              </p>
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'ابدأ جولة أخرى' : 'Start Another Quiz'}</span>
              </button>
            </div>
          ) : quizItems[quizIndex] ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  {isAr ? `السؤال ${quizIndex + 1} من ${quizItems.length}` : `Question ${quizIndex + 1} / ${quizItems.length}`}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {isAr ? `النتيجة: ${quizScore}` : `Score: ${quizScore}`}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 p-5 text-center space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <span dir="ltr" className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                    {quizItems[quizIndex].entry.word}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(quizItems[quizIndex].entry.baseWord)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-teal-500"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                <p dir="ltr" className="text-xs italic text-slate-500 dark:text-slate-400">
                  “{quizItems[quizIndex].entry.exampleEn}”
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quizItems[quizIndex].options.map((opt, idx) => {
                  const isPicked = quizPick === idx;
                  const isCorrect = idx === quizItems[quizIndex].correctIndex;
                  const cls =
                    quizPick === null
                      ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-teal-500'
                      : isCorrect
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                        : isPicked
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                          : 'border-slate-200 dark:border-slate-800 opacity-60';
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={quizPick !== null}
                      onClick={() => handleQuizAnswer(idx)}
                      className={`rounded-xl border px-4 py-3 text-sm font-bold text-start flex items-center justify-between gap-2 transition-colors ${cls}`}
                    >
                      <span>{opt}</span>
                      {quizPick !== null && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                      {quizPick !== null && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-rose-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {quizPick !== null && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleQuizNext}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-600 px-5 text-sm font-bold text-white hover:bg-teal-700"
                  >
                    <span>
                      {quizIndex + 1 >= quizItems.length
                        ? isAr
                          ? 'عرض النتيجة'
                          : 'Finish'
                        : isAr
                          ? 'السؤال التالي'
                          : 'Next Question'}
                    </span>
                    <NextIcon className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
};
