import React, { useEffect, useRef } from 'react';
import { LayoutGrid, Search } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { LangCode, ModuleId } from '../types/math';
import { MODULE_GROUP_DEFS } from './Sidebar';

interface QuickOptionsBarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  onOpenDrawer: () => void;
  onOpenPalette: () => void;
  t: TranslationBundle;
  lang: LangCode;
}

export const QuickOptionsBar: React.FC<QuickOptionsBarProps> = ({
  activeModule,
  onSelectModule,
  onOpenDrawer,
  onOpenPalette,
  t,
  lang,
}) => {
  const activeTabRef = useRef<HTMLButtonElement | null>(null);
  const allModuleIds = MODULE_GROUP_DEFS.flatMap((g) => g.ids);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [activeModule]);

  return (
    <div className="lg:hidden border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D1424]/95 px-2.5 sm:px-5 py-2 space-y-2">
      {/* Row 1: Drawer trigger + Grouped All-37 Selector + Quick Search */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700 transition-colors"
        >
          <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
          <span>
            {lang === 'ar' ? `كل الأقسام (${allModuleIds.length})` : `All (${allModuleIds.length})`}
          </span>
        </button>

        <select
          aria-label={lang === 'ar' ? 'اختر القسم' : 'Select module'}
          value={activeModule}
          onChange={(e) => onSelectModule(e.target.value as ModuleId)}
          className="flex-1 min-w-0 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-sky-500 focus:outline-none cursor-pointer"
        >
          {MODULE_GROUP_DEFS.map((group) => (
            <optgroup key={group.key} label={t[group.key]}>
              {group.ids.map((id) => (
                <option key={id} value={id}>
                  {t.modules[id]}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <button
          type="button"
          onClick={onOpenPalette}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
          aria-label="Search modules"
        >
          <Search className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span className="hidden xs:inline">{lang === 'ar' ? 'بحث' : 'Find'}</span>
        </button>
      </div>

      {/* Row 2: Always-visible horizontal quick-switch module tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {allModuleIds.map((id) => {
          const isActive = activeModule === id;
          return (
            <button
              key={id}
              ref={isActive ? activeTabRef : undefined}
              type="button"
              onClick={() => onSelectModule(id)}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-sky-400 dark:hover:border-sky-600'
              }`}
            >
              {t.modules[id]}
            </button>
          );
        })}
      </div>
    </div>
  );
};
