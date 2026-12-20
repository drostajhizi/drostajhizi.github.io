import React, { useEffect, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import type { LangCode } from '../types/math';

interface VisitorCounterFooterProps {
  lang: LangCode;
}

// Public zero-config, zero-API-key, CORS-enabled counter service
const COUNTER_KEY = 'drostajhizi_github_io_total_visits_v1';
const COUNTER_HIT_URL = `https://countapi.mileshilliard.com/api/v1/hit/${COUNTER_KEY}`;
const LAST_COUNT_CACHE_KEY = 'duroos_tajheez_last_visits_v1';
const REQUEST_TIMEOUT_MS = 6000;

function readCachedCount(): number | null {
  try {
    const raw = localStorage.getItem(LAST_COUNT_CACHE_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  } catch {
    return null;
  }
}

function writeCachedCount(count: number): void {
  try {
    localStorage.setItem(LAST_COUNT_CACHE_KEY, String(count));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const VisitorCounterFooter: React.FC<VisitorCounterFooterProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [count, setCount] = useState<number | null>(() => readCachedCount());
  const [loading, setLoading] = useState<boolean>(true);
  const hasIncrementedRef = useRef<boolean>(false);

  useEffect(() => {
    // Guard against React StrictMode double-invocation inside the same page mount
    if (hasIncrementedRef.current) return;
    hasIncrementedRef.current = true;

    let active = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const hitCounter = async () => {
      try {
        const res = await fetch(COUNTER_HIT_URL, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { value?: string | number };
        const parsed = Number(data?.value);
        if (Number.isFinite(parsed) && parsed >= 0) {
          const total = Math.floor(parsed);
          writeCachedCount(total);
          if (active) setCount(total);
        }
      } catch {
        // Keep cached value silently if service is unreachable
      } finally {
        window.clearTimeout(timer);
        if (active) setLoading(false);
      }
    };

    void hitCounter();

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const formattedCount =
    count !== null
      ? new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US').format(count)
      : '—';

  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 py-3.5 safe-bottom flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {isAr ? 'دروس-تجهزي' : 'Duroos Tajheez'}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span>
            {isAr
              ? `© ${new Date().getFullYear()} جميع الحقوق محفوظة`
              : `© ${new Date().getFullYear()} All rights reserved`}
          </span>
        </div>

        <div
          className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 dark:border-sky-900/70 bg-gradient-to-l from-sky-50 to-indigo-50/60 dark:from-sky-950/50 dark:to-indigo-950/40 px-3.5 py-1.5 shadow-sm"
          aria-live="polite"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600/10 dark:bg-sky-400/15 text-sky-600 dark:text-sky-400">
            <Eye className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {isAr ? 'إجمالي الزوار' : 'Total Visitors'}
          </span>
          <span
            className={`min-w-[2ch] text-center font-mono text-xs sm:text-sm font-bold tabular-nums text-sky-700 dark:text-sky-300 ${
              loading && count === null ? 'animate-pulse' : ''
            }`}
          >
            {loading && count === null ? '...' : formattedCount}
          </span>
        </div>
      </div>
    </footer>
  );
};
