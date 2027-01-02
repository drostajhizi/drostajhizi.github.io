import React from 'react';
import {
  Activity,
  BarChart3,
  Binary,
  BookMarked,
  BookOpen,
  Bot,
  Box,
  Briefcase,
  Calculator,
  ClipboardCheck,
  Coins,
  Compass,
  Cpu,
  Dice5,
  Flame,
  FlaskConical,
  FunctionSquare,
  Globe,
  GraduationCap,
  Grid3x3,
  History,
  Home,
  Infinity as InfinityIcon,
  Languages,
  Layers,
  Library,
  LineChart,
  Network,
  Orbit,
  Percent,
  Puzzle,
  ShieldCheck,
  Shapes,
  Sigma,
  Sliders,
  Sparkles,
  Spline,
  Superscript,
  TrendingUp,
  User,
  Video,
  Waves,
  Workflow,
  X,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { ModuleId, UserProfile } from '../types/math';
import duroosLogo from '../assets/images/duroos_tajheez_logo_1797686972436.jpg';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  t: TranslationBundle;
  user: UserProfile;
  onOpenAuth: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: Array<{ id: ModuleId; icon: React.ReactNode }>;
}

export const MODULE_GROUP_DEFS: Array<{
  key: 'navCore' | 'navGeo' | 'navApplied' | 'navSmart';
  ids: ModuleId[];
}> = [
  {
    key: 'navSmart',
    ids: [
      'mod-home',
      'mod-currency',
      'mod-health',
      'mod-nafis-qudurat',
      'mod-arabic',
      'mod-math',
      'mod-english',
      'mod-science',
      'mod-study-hub',
      'mod-study-studio',
      'mod-ai',
      'mod-exam',
      'mod-plans',
      'mod-formulas',
      'mod-extras',
      'mod-history',
    ],
  },
  {
    key: 'navCore',
    ids: [
      'mod-calc',
      'mod-equations',
      'mod-calculus',
      'mod-adv-algebra',
      'mod-multivar',
      'mod-functions',
      'mod-complex',
      'mod-opt-control',
      'mod-special-fns',
      'mod-pde-physics',
    ],
  },
  {
    key: 'navGeo',
    ids: [
      'mod-shapes2d',
      'mod-trig',
      'mod-graph',
      'mod-analytic',
      'mod-diffgeom',
      'mod-astro-coord',
      'mod-pure-visual',
      'mod-3d',
    ],
  },
  {
    key: 'navApplied',
    ids: [
      'mod-ratios',
      'mod-matrices',
      'mod-linear-pro',
      'mod-stats',
      'mod-discrete',
      'mod-algo-coding',
      'mod-stochastic',
      'mod-econ-or',
      'mod-finance',
      'mod-number-theory',
      'mod-numtheory-pro',
    ],
  },
];

const MODULE_ICONS: Record<ModuleId, React.ReactNode> = {
  'mod-home': <Home className="w-4 h-4" />,
  'mod-arabic': <BookOpen className="w-4 h-4" />,
  'mod-math': <Calculator className="w-4 h-4" />,
  'mod-english': <Languages className="w-4 h-4" />,
  'mod-science': <FlaskConical className="w-4 h-4" />,
  'mod-calc': <Calculator className="w-4 h-4" />,
  'mod-equations': <Superscript className="w-4 h-4" />,
  'mod-calculus': <Sigma className="w-4 h-4" />,
  'mod-adv-algebra': <Cpu className="w-4 h-4" />,
  'mod-multivar': <Layers className="w-4 h-4" />,
  'mod-functions': <FunctionSquare className="w-4 h-4" />,
  'mod-complex': <InfinityIcon className="w-4 h-4" />,
  'mod-opt-control': <Sliders className="w-4 h-4" />,
  'mod-special-fns': <Waves className="w-4 h-4" />,
  'mod-pde-physics': <Flame className="w-4 h-4" />,
  'mod-shapes2d': <Shapes className="w-4 h-4" />,
  'mod-trig': <Compass className="w-4 h-4" />,
  'mod-graph': <LineChart className="w-4 h-4" />,
  'mod-analytic': <Orbit className="w-4 h-4" />,
  'mod-diffgeom': <Spline className="w-4 h-4" />,
  'mod-astro-coord': <Globe className="w-4 h-4" />,
  'mod-pure-visual': <Puzzle className="w-4 h-4" />,
  'mod-3d': <Box className="w-4 h-4" />,
  'mod-ratios': <Percent className="w-4 h-4" />,
  'mod-matrices': <Grid3x3 className="w-4 h-4" />,
  'mod-linear-pro': <Grid3x3 className="w-4 h-4" />,
  'mod-stats': <BarChart3 className="w-4 h-4" />,
  'mod-discrete': <Network className="w-4 h-4" />,
  'mod-algo-coding': <Workflow className="w-4 h-4" />,
  'mod-stochastic': <Dice5 className="w-4 h-4" />,
  'mod-econ-or': <Briefcase className="w-4 h-4" />,
  'mod-finance': <TrendingUp className="w-4 h-4" />,
  'mod-number-theory': <Binary className="w-4 h-4" />,
  'mod-numtheory-pro': <ShieldCheck className="w-4 h-4" />,
  'mod-currency': <Coins className="w-4 h-4" />,
  'mod-health': <Activity className="w-4 h-4" />,
  'mod-ai': <Bot className="w-4 h-4" />,
  'mod-exam': <GraduationCap className="w-4 h-4" />,
  'mod-nafis-qudurat': <ClipboardCheck className="w-4 h-4" />,
  'mod-study-hub': <Library className="w-4 h-4" />,
  'mod-study-studio': <Video className="w-4 h-4" />,
  'mod-plans': <BookOpen className="w-4 h-4" />,
  'mod-formulas': <BookMarked className="w-4 h-4" />,
  'mod-extras': <Sparkles className="w-4 h-4" />,
  'mod-history': <History className="w-4 h-4" />,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  t,
  user,
  onOpenAuth,
  mobileOpen,
  onCloseMobile,
}) => {
  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const groups: NavGroup[] = MODULE_GROUP_DEFS.map((g) => ({
    label: t[g.key],
    items: g.ids.map((id) => ({ id, icon: MODULE_ICONS[id] })),
  }));

  const handleNavClick = (id: ModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary module navigation"
        className={`fixed inset-y-0 start-0 z-50 flex w-[276px] max-w-[85vw] flex-col border-e border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0D1424] transition-transform duration-200 ease-out lg:translate-x-0 lg:pointer-events-auto ${
          mobileOpen
            ? 'translate-x-0 pointer-events-auto shadow-2xl'
            : 'pointer-events-none max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800/90 px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={duroosLogo}
              alt={t.appName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover border border-sky-500/30 shadow-xs"
            />
            <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
              {t.appName}
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="px-3 pb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <span
                        className={`shrink-0 ${
                          isActive
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{t.modules[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Profile Footer */}
        <div className="shrink-0 border-t border-slate-200 dark:border-slate-800/90 p-3">
          <button
            type="button"
            onClick={() => {
              onOpenAuth();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-start hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.isGuest ? t.guestMode : t.connectedMode}
                </div>
              </div>
            </div>
            <User className="w-4 h-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </aside>
    </>
  );
};
