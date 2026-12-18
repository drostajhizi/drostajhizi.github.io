import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { SolutionResult } from '../types/math';

interface SolutionViewProps {
  solution: SolutionResult | null;
  error?: string | null;
}

export const SolutionView: React.FC<SolutionViewProps> = ({ solution, error }) => {
  const [copied, setCopied] = useState(false);

  if (error) {
    return (
      <div
        role="alert"
        className="mt-6 rounded-xl border border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 px-5 py-4 text-sm font-medium text-rose-800 dark:text-rose-200"
      >
        <span className="font-semibold">تنبيه رياضي / Error: </span>
        {error}
      </div>
    );
  }

  if (!solution) return null;

  const handleCopy = async () => {
    const text = [
      solution.banner,
      ...solution.steps.map((s, idx) => `${idx + 1}. ${s.title}: ${s.detail}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback silently ignored
    }
  };

  return (
    <div className="mt-6 space-y-5 border-t border-slate-200 dark:border-slate-800 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300/70 dark:border-emerald-700/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-5 py-4">
        <div className="font-math text-base sm:text-lg font-semibold text-emerald-900 dark:text-emerald-200 break-words">
          {solution.banner}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {solution.metrics && solution.metrics.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {solution.metrics.map((m, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-4 py-3"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.label}</div>
              <div className="mt-1 font-math text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums truncate">
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {solution.steps.map((step, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3.5 rounded-xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-slate-900/45 px-4 py-3.5"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-600 text-xs font-bold text-white tabular-nums">
              {idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {step.title}
              </h4>
              <p className="mt-1 font-math text-xs sm:text-sm text-slate-600 dark:text-slate-300 break-words leading-relaxed">
                {step.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
