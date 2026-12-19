import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { LangCode } from '../types/math';
import type { StudySubjectId, StudyToolDef, StudyToolKind } from '../data/studyToolsTypes';
import { SCIENCE_TOOLS } from '../data/studyToolsScience';
import { ARABIC_TOOLS, ENGLISH_TOOLS } from '../data/studyToolsLangs';
import { LOGIC_STUDY_TOOLS, SOCIAL_TECH_TOOLS } from '../data/studyToolsGeneral';

interface StudyHub200ModuleProps {
  lang: LangCode;
}

const FAVS_KEY = 'duroos_study_hub_favs_v1';

const ALL_TOOLS: StudyToolDef[] = [
  ...SCIENCE_TOOLS,
  ...ARABIC_TOOLS,
  ...ENGLISH_TOOLS,
  ...SOCIAL_TECH_TOOLS,
  ...LOGIC_STUDY_TOOLS,
];

type SubjectTab = 'all' | 'favs' | StudySubjectId;

const SUBJECT_TABS: Array<{ id: SubjectTab; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'science', labelAr: 'العلوم', labelEn: 'Science' },
  { id: 'arabic', labelAr: 'لغتي', labelEn: 'Arabic' },
  { id: 'english', labelAr: 'الإنجليزية', labelEn: 'English' },
  { id: 'social_tech', labelAr: 'اجتماعيات وتقنية', labelEn: 'Social & Tech' },
  { id: 'logic_study', labelAr: 'منطق ومذاكرة', labelEn: 'Logic & Study' },
  { id: 'favs', labelAr: 'المفضلة', labelEn: 'Pinned' },
];

const KIND_TABS: Array<{ id: 'all' | StudyToolKind; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'جميع الأنواع', labelEn: 'All Types' },
  { id: 'calc', labelAr: 'حاسبات', labelEn: 'Calculators' },
  { id: 'text', labelAr: 'محللات نصوص', labelEn: 'Text Tools' },
  { id: 'converter', labelAr: 'محولات', labelEn: 'Converters' },
  { id: 'reference', labelAr: 'مراجع وقواعد', labelEn: 'References' },
];

const KIND_LABEL: Record<StudyToolKind, { ar: string; en: string }> = {
  calc: { ar: 'حاسبة', en: 'Calculator' },
  text: { ar: 'تحليل نص', en: 'Text' },
  converter: { ar: 'محول', en: 'Converter' },
  reference: { ar: 'مرجع', en: 'Reference' },
};

function loadFavs(): string[] {
  try {
    const raw = localStorage.getItem(FAVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.length <= 80)
      : [];
  } catch {
    return [];
  }
}

function getDefaults(tool: StudyToolDef): Record<string, string> {
  const out: Record<string, string> = {};
  if (tool.inputs) {
    for (const inp of tool.inputs) {
      out[inp.key] = inp.defaultValue;
    }
  }
  return out;
}

export const StudyHub200Module: React.FC<StudyHub200ModuleProps> = ({ lang }) => {
  const isAr = lang === 'ar';

  const [subject, setSubject] = useState<SubjectTab>('all');
  const [kindFilter, setKindFilter] = useState<'all' | StudyToolKind>('all');
  const [query, setQuery] = useState('');
  const [refQuery, setRefQuery] = useState('');
  const [favs, setFavs] = useState<string[]>(() => loadFavs());
  const [selectedId, setSelectedId] = useState<string>(ALL_TOOLS[0]?.id ?? '');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, string>>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const subjectCounts = useMemo(() => {
    const map: Record<SubjectTab, number> = {
      all: ALL_TOOLS.length,
      science: 0,
      arabic: 0,
      english: 0,
      social_tech: 0,
      logic_study: 0,
      favs: favs.length,
    };
    for (const tool of ALL_TOOLS) {
      map[tool.subject] += 1;
    }
    return map;
  }, [favs.length]);

  const favSet = useMemo(() => new Set(favs), [favs]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_TOOLS.filter((tool) => {
      if (subject === 'favs') {
        if (!favSet.has(tool.id)) return false;
      } else if (subject !== 'all' && tool.subject !== subject) {
        return false;
      }
      if (kindFilter !== 'all' && tool.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        tool.titleAr.toLowerCase().includes(q) ||
        tool.titleEn.toLowerCase().includes(q) ||
        tool.categoryAr.toLowerCase().includes(q) ||
        tool.categoryEn.toLowerCase().includes(q) ||
        tool.descAr.toLowerCase().includes(q) ||
        tool.descEn.toLowerCase().includes(q) ||
        (tool.formula ? tool.formula.toLowerCase().includes(q) : false)
      );
    });
  }, [favSet, kindFilter, query, subject]);

  const activeTool = useMemo(() => {
    const found = ALL_TOOLS.find((t) => t.id === selectedId);
    return found ?? filteredTools[0] ?? ALL_TOOLS[0];
  }, [filteredTools, selectedId]);

  const activeValues = useMemo(() => {
    if (!activeTool) return {};
    return inputsByTool[activeTool.id] ?? getDefaults(activeTool);
  }, [activeTool, inputsByTool]);

  const computedResult = useMemo(() => {
    if (!activeTool || !activeTool.compute) return null;
    try {
      return activeTool.compute(activeValues);
    } catch {
      return {
        primaryAr: 'تحقق من القيم المدخلة',
        primaryEn: 'Check input values',
      };
    }
  }, [activeTool, activeValues]);

  const filteredRefItems = useMemo(() => {
    if (!activeTool?.referenceItems) return [];
    const q = refQuery.trim().toLowerCase();
    if (!q) return activeTool.referenceItems;
    return activeTool.referenceItems.filter(
      (item) =>
        item.headAr.toLowerCase().includes(q) ||
        item.headEn.toLowerCase().includes(q) ||
        item.bodyAr.toLowerCase().includes(q) ||
        item.bodyEn.toLowerCase().includes(q) ||
        (item.tag ? item.tag.toLowerCase().includes(q) : false)
    );
  }, [activeTool, refQuery]);

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem(FAVS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const selectTool = (id: string) => {
    setSelectedId(id);
    setRefQuery('');
    setMobileDetailOpen(true);
  };

  const updateInput = (toolId: string, key: string, value: string, tool: StudyToolDef) => {
    setInputsByTool((prev) => ({
      ...prev,
      [toolId]: {
        ...(prev[toolId] ?? getDefaults(tool)),
        [key]: value,
      },
    }));
  };

  const resetTool = (tool: StudyToolDef) => {
    setInputsByTool((prev) => ({
      ...prev,
      [tool.id]: getDefaults(tool),
    }));
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              {isAr ? 'مختبر المواد الدراسية الشامل' : 'All-Subject Study Hub'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? `${ALL_TOOLS.length} أداة تفاعلية في العلوم، لغتي، الإنجليزية، الاجتماعيات والتقنية، والمنطق والمذاكرة.`
                : `${ALL_TOOLS.length} interactive tools across Science, Arabic, English, Social & Tech, and Logic & Study.`}
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {isAr
              ? `المعروض: ${filteredTools.length} من ${ALL_TOOLS.length}`
              : `Showing ${filteredTools.length} of ${ALL_TOOLS.length}`}
          </div>
        </div>

        {/* Search & Kind Filters */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث عن أداة، قانون، قاعدة أو محول...'
                  : 'Search tools, formulas, rules, or converters...'
              }
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 ps-9 pe-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="absolute end-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label={isAr ? 'نوع الأداة' : 'Tool type'}
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as 'all' | StudyToolKind)}
            className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 focus:border-sky-500 focus:outline-none cursor-pointer sm:w-44 shrink-0"
          >
            {KIND_TABS.map((kt) => (
              <option key={kt.id} value={kt.id} className="bg-white dark:bg-slate-900">
                {isAr ? kt.labelAr : kt.labelEn}
              </option>
            ))}
          </select>
        </div>

        {/* Subject Tabs (horizontal scroll on mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SUBJECT_TABS.map((tab) => {
            const active = subject === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSubject(tab.id);
                  setMobileDetailOpen(false);
                }}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-sky-400 dark:hover:border-sky-600'
                }`}
              >
                <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'text-sky-100' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {subjectCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Zone Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Directory List */}
        <section
          className={`lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden ${
            mobileDetailOpen ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="max-h-[68dvh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredTools.length === 0 ? (
              <div className="px-4 py-12 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {subject === 'favs'
                    ? isAr
                      ? 'لا توجد أدوات مثبتة في المفضلة بعد.'
                      : 'No pinned tools yet.'
                    : isAr
                      ? 'لم يتم العثور على أدوات مطابقة للبحث.'
                      : 'No matching tools found.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setKindFilter('all');
                    setSubject('all');
                  }}
                  className="inline-flex h-10 items-center rounded-lg border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  {isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
                </button>
              </div>
            ) : (
              filteredTools.map((tool) => {
                const isSelected = activeTool?.id === tool.id;
                const isFav = favSet.has(tool.id);
                return (
                  <div
                    key={tool.id}
                    className={`flex items-stretch justify-between gap-2 px-3.5 py-3 transition-colors ${
                      isSelected
                        ? 'bg-sky-50/90 dark:bg-sky-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/45'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectTool(tool.id)}
                      className="flex-1 min-w-0 text-start focus-visible:outline-none"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                        {isAr ? tool.titleAr : tool.titleEn}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span>{isAr ? tool.categoryAr : tool.categoryEn}</span>
                        <span aria-hidden="true">·</span>
                        <span>{isAr ? KIND_LABEL[tool.kind].ar : KIND_LABEL[tool.kind].en}</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFav(tool.id)}
                      aria-label={
                        isFav
                          ? isAr
                            ? 'إزالة من المفضلة'
                            : 'Unpin tool'
                          : isAr
                            ? 'إضافة للمفضلة'
                            : 'Pin tool'
                      }
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isFav
                          ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                          : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Interactive Workbench */}
        {activeTool && (
          <section
            className={`lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-5 ${
              mobileDetailOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Mobile back button */}
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="lg:hidden inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
            >
              {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
              <span>{isAr ? 'العودة إلى القائمة' : 'Back to list'}</span>
            </button>

            {/* Tool Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>{isAr ? activeTool.categoryAr : activeTool.categoryEn}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isAr ? KIND_LABEL[activeTool.kind].ar : KIND_LABEL[activeTool.kind].en}</span>
                </div>
                <h3 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-snug [text-wrap:balance]">
                  {isAr ? activeTool.titleAr : activeTool.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr ? activeTool.descAr : activeTool.descEn}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleFav(activeTool.id)}
                  aria-label={isAr ? 'تثبيت في المفضلة' : 'Pin tool'}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                    favSet.has(activeTool.id)
                      ? 'border-amber-400/60 bg-amber-50 dark:bg-amber-950/35 text-amber-600 dark:text-amber-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Bookmark
                    className={`h-4 w-4 ${favSet.has(activeTool.id) ? 'fill-current' : ''}`}
                  />
                </button>
                {activeTool.inputs && activeTool.inputs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => resetTool(activeTool)}
                    aria-label={isAr ? 'إعادة ضبط القيم' : 'Reset values'}
                    title={isAr ? 'إعادة ضبط القيم' : 'Reset values'}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Formula Strip */}
            {activeTool.formula && (
              <div
                dir="ltr"
                className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 font-math text-xs sm:text-sm font-medium text-sky-700 dark:text-sky-300 overflow-x-auto"
              >
                {activeTool.formula}
              </div>
            )}

            {/* Interactive Inputs & Live Result */}
            {activeTool.inputs && activeTool.inputs.length > 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {activeTool.inputs.map((inp) => {
                    const val = activeValues[inp.key] ?? inp.defaultValue;
                    const isWide = inp.type === 'textarea' || activeTool.inputs!.length === 1;
                    return (
                      <div key={inp.key} className={isWide ? 'sm:col-span-2' : ''}>
                        <label
                          htmlFor={`st-${activeTool.id}-${inp.key}`}
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                          {isAr ? inp.labelAr : inp.labelEn}
                        </label>
                        {inp.type === 'textarea' ? (
                          <textarea
                            id={`st-${activeTool.id}-${inp.key}`}
                            rows={4}
                            value={val}
                            onChange={(e) => updateInput(activeTool.id, inp.key, e.target.value, activeTool)}
                            placeholder={isAr ? inp.placeholderAr : inp.placeholderEn}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none resize-y"
                          />
                        ) : inp.type === 'select' && inp.options ? (
                          <select
                            id={`st-${activeTool.id}-${inp.key}`}
                            value={val}
                            onChange={(e) => updateInput(activeTool.id, inp.key, e.target.value, activeTool)}
                            className="h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none cursor-pointer"
                          >
                            {inp.options.map((opt) => (
                              <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900">
                                {isAr ? opt.labelAr : opt.labelEn}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`st-${activeTool.id}-${inp.key}`}
                            type={inp.type === 'number' ? 'number' : 'text'}
                            step="any"
                            value={val}
                            onChange={(e) => updateInput(activeTool.id, inp.key, e.target.value, activeTool)}
                            placeholder={isAr ? inp.placeholderAr : inp.placeholderEn}
                            className={`h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none ${
                              inp.type === 'number' ? 'font-math tabular-nums' : ''
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Live Result Block */}
                {computedResult && (
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {isAr ? 'النتيجة المباشرة' : 'Live Result'}
                        </div>
                        <div className="text-lg sm:text-xl font-bold text-sky-700 dark:text-sky-300 font-math tabular-nums break-words">
                          {isAr ? computedResult.primaryAr : computedResult.primaryEn}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            isAr ? computedResult.primaryAr : computedResult.primaryEn,
                            `${activeTool.id}-primary`
                          )
                        }
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
                      >
                        {copiedKey === `${activeTool.id}-primary` ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>{isAr ? 'نسخ النتيجة' : 'Copy'}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {computedResult.details && computedResult.details.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
                        {computedResult.details.map((row, idx) => (
                          <div
                            key={`${activeTool.id}-d-${idx}`}
                            className="flex items-baseline justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800/60"
                          >
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {isAr ? row.labelAr : row.labelEn}
                            </span>
                            <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 font-math tabular-nums text-end break-words max-w-[60%]">
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(computedResult.noteAr || computedResult.noteEn) && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {isAr ? computedResult.noteAr : computedResult.noteEn}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Reference Cards / Rules List */}
            {activeTool.referenceItems && activeTool.referenceItems.length > 0 && (
              <div className="space-y-3">
                {activeTool.referenceItems.length > 5 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={refQuery}
                      onChange={(e) => setRefQuery(e.target.value)}
                      placeholder={isAr ? 'تصفية بنود هذا المرجع...' : 'Filter reference items...'}
                      className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 ps-9 pe-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                )}

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                  {filteredRefItems.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      {isAr ? 'لا توجد بنود مطابقة.' : 'No matching items.'}
                    </div>
                  ) : (
                    filteredRefItems.map((item, idx) => (
                      <div key={`${activeTool.id}-r-${idx}`} className="py-3 space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {isAr ? item.headAr : item.headEn}
                          </h4>
                          {item.tag && (
                            <span
                              dir="ltr"
                              className="text-xs font-math text-sky-700 dark:text-sky-400"
                            >
                              {item.tag}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                          {isAr ? item.bodyAr : item.bodyEn}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
