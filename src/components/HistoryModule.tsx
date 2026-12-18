import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, Download, Search, StickyNote, Trash2 } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { HistoryRecord, ModuleId } from '../types/math';

interface HistoryModuleProps {
  records: HistoryRecord[];
  onClear: () => void;
  onTogglePin: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onJumpToModule: (id: ModuleId) => void;
  t: TranslationBundle;
}

export const HistoryModule: React.FC<HistoryModuleProps> = ({
  records,
  onClear,
  onTogglePin,
  onUpdateNote,
  onJumpToModule,
  t,
}) => {
  const [search, setSearch] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter((r) => {
      if (onlyPinned && !r.pinned) return false;
      if (!q) return true;
      return (
        r.category.toLowerCase().includes(q) ||
        r.query.toLowerCase().includes(q) ||
        r.result.toLowerCase().includes(q) ||
        (r.note || '').toLowerCase().includes(q)
      );
    });
  }, [onlyPinned, records, search]);

  const categorySummary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [records]);

  const pinnedCount = records.filter((r) => r.pinned).length;

  const safeCsvCell = (val: string) => {
    const clean = String(val ?? '');
    const neutralized = /^[=+\-@\t\r]/.test(clean.trimStart()) ? `'${clean}` : clean;
    return `"${neutralized.replace(/"/g, '""')}"`;
  };

  const exportCsv = () => {
    const header = 'Category,Query,Result,Note,Pinned,Timestamp\n';
    const rows = records
      .map((r) =>
        [
          safeCsvCell(r.category),
          safeCsvCell(r.query),
          safeCsvCell(r.result),
          safeCsvCell(r.note || ''),
          safeCsvCell(r.pinned ? 'Yes' : 'No'),
          safeCsvCell(r.timestamp),
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mathpro-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      {records.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">إجمالي المسائل المحفوظة</div>
            <div className="mt-1 font-math text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {records.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">المثبتة بالمفضلة</div>
            <div className="mt-1 font-math text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {pinnedCount}
            </div>
          </div>
          {categorySummary.slice(0, 2).map(([cat, count]) => (
            <div
              key={cat}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{cat}</div>
              <div className="mt-1 font-math text-lg font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                {count}
              </div>
            </div>
          ))}
          </div>

          {categorySummary.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3">
                التوزيع البياني لنشاطك عبر المختبرات الرياضية
              </div>
              <div className="space-y-2">
                {categorySummary.map(([cat, count]) => {
                  const pct = Math.max(6, Math.round((count / Math.max(1, records.length)) * 100));
                  return (
                    <div key={cat} className="flex items-center gap-3 text-xs">
                      <span className="w-32 truncate text-slate-600 dark:text-slate-300">{cat}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-12 text-end font-math font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchHistory}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 ps-9 pe-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyPinned((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                onlyPinned
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>المفضلة ({pinnedCount})</span>
            </button>

            {records.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.exportCsv}</span>
                </button>
                <button
                  type="button"
                  onClick={onClear}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.clearHistory}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            {onlyPinned ? 'لا توجد مسائل مثبتة بالمفضلة بعد.' : t.noHistory}
          </div>
        ) : (
          <div className="space-y-3 max-h-[540px] overflow-y-auto">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sky-700 dark:text-sky-400">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.timestamp}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        item.pinned
                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                          : 'text-slate-400 hover:text-amber-500'
                      }`}
                      aria-label="Pin calculation"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(editingNoteId === item.id ? null : item.id);
                        setNoteDraft(item.note || '');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-sky-600"
                      aria-label="Edit study note"
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToModule(item.moduleId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
                    >
                      <span>فتح</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="font-math text-xs text-slate-600 dark:text-slate-300 truncate">
                  {item.query}
                </div>
                <div className="mt-1 font-math text-sm font-semibold text-emerald-700 dark:text-emerald-400 break-words">
                  = {item.result}
                </div>

                {item.note && editingNoteId !== item.id && (
                  <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    ملاحظة: {item.note}
                  </div>
                )}

                {editingNoteId === item.id && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="أضف ملاحظة مراجعة شخصية..."
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateNote(item.id, noteDraft.trim());
                        setEditingNoteId(null);
                      }}
                      className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      حفظ
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
