import React, { useState } from 'react';
import { BookOpen, Check, ChevronDown, Copy } from 'lucide-react';

export interface LawItem {
  title: string;
  formula: string;
  note: string;
}

interface LawStripProps {
  heading?: string;
  title?: string;
  laws: LawItem[];
  defaultOpen?: boolean;
}

export const LawStrip: React.FC<LawStripProps> = ({
  heading,
  title,
  laws,
  defaultOpen = false,
}) => {
  const displayHeading = heading ?? title ?? 'القوانين والنظريات المستخدمة في هذا المختبر';
  const [open, setOpen] = useState(defaultOpen);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const copyFormula = async (idx: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1300);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
          <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>{displayHeading}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{laws.length} قوانين</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 animate-fade-slide">
          {laws.map((law, i) => (
            <div
              key={law.title}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-3 flex flex-col justify-between gap-2 transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">{law.title}</div>
                <button
                  type="button"
                  onClick={() => copyFormula(i, law.formula)}
                  className="shrink-0 rounded p-1 text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Copy formula"
                >
                  {copiedIdx === i ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <div
                dir="ltr"
                className="rounded-md bg-slate-100 dark:bg-slate-950 px-2.5 py-1.5 font-math text-xs font-semibold text-sky-700 dark:text-sky-300 break-words"
              >
                {law.formula}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {law.note}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
