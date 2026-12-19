import React from 'react';
import { Menu, Moon, Search, Sun, User } from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationBundle } from '../i18n/translations';
import type { LangCode, ModuleId, RoundingMode, UserProfile } from '../types/math';
import duroosLogo from '../assets/images/duroos_tajheez_logo_1797686972436.jpg';

interface TopbarProps {
  activeModule: ModuleId;
  t: TranslationBundle;
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  rounding: RoundingMode;
  onChangeRounding: (r: RoundingMode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  user: UserProfile;
  onOpenAuth: () => void;
  onOpenMobileMenu: () => void;
  onOpenPalette: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  activeModule,
  t,
  lang,
  onChangeLang,
  rounding,
  onChangeRounding,
  isDark,
  onToggleTheme,
  user,
  onOpenAuth,
  onOpenMobileMenu,
  onOpenPalette,
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md px-2.5 sm:px-6">
      {/* Zone 1: Menu toggle + Active workspace title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-50 dark:bg-sky-500/15 px-2.5 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4 shrink-0" />
          <span>{lang === 'ar' ? 'الأقسام' : 'Menu'}</span>
        </button>
        <img
          src={duroosLogo}
          alt={t.appName}
          className="h-8 w-8 shrink-0 rounded-lg object-cover border border-sky-500/30 lg:hidden"
        />
        <h1 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white truncate whitespace-nowrap">
          {t.modules[activeModule]}
        </h1>
      </div>

      {/* Zone 2: Precision Rounding, Command Search & Localization Controls (always accessible on every screen) */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Quick search"
          title="بحث سريع (Ctrl+K)"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2 sm:px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-sky-500 transition-colors"
        >
          <Search className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span className="hidden md:inline font-math text-[11px] text-slate-400">Ctrl+K</span>
        </button>

        <div className="flex items-center gap-1 sm:gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-xs">
          <label
            htmlFor="globalRounding"
            className="hidden sm:inline font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            {t.roundingLabel}:
          </label>
          <select
            id="globalRounding"
            aria-label={t.roundingLabel}
            value={rounding}
            onChange={(e) => onChangeRounding(e.target.value as RoundingMode)}
            className="bg-transparent font-math font-semibold text-sky-700 dark:text-sky-400 focus:outline-none cursor-pointer max-w-[78px] sm:max-w-none"
          >
            <option value="auto" className="bg-white dark:bg-slate-900">{t.roundAuto}</option>
            <option value="0" className="bg-white dark:bg-slate-900">0</option>
            <option value="1" className="bg-white dark:bg-slate-900">1 (0.1)</option>
            <option value="2" className="bg-white dark:bg-slate-900">2 (0.01)</option>
            <option value="3" className="bg-white dark:bg-slate-900">3 (0.001)</option>
            <option value="4" className="bg-white dark:bg-slate-900">4 (0.0001)</option>
            <option value="6" className="bg-white dark:bg-slate-900">6</option>
            <option value="exact" className="bg-white dark:bg-slate-900">{t.roundExact}</option>
          </select>
        </div>

        <select
          aria-label="Language"
          value={lang}
          onChange={(e) => onChangeLang(e.target.value as LangCode)}
          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-1.5 sm:px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[82px] sm:max-w-none"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code} className="bg-white dark:bg-slate-900">
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? t.themeLight : t.themeDark}
          aria-label={isDark ? t.themeLight : t.themeDark}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenAuth}
          aria-label={user.isGuest ? t.signInProfile : user.name}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 sm:px-3 text-xs font-semibold text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
        >
          <User className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">{user.isGuest ? t.signInProfile : user.name}</span>
        </button>
      </div>
    </header>
  );
};
