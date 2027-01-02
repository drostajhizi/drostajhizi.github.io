import { useCallback, useEffect, useState } from 'react';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from './i18n/translations';
import type {
  HistoryRecord,
  LangCode,
  ModuleId,
  NafisQuduratTrack,
  RoundingMode,
  UserProfile,
} from './types/math';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { QuickOptionsBar } from './components/QuickOptionsBar';
import { AuthModal } from './components/AuthModal';
import { CalculatorModule } from './components/CalculatorModule';
import { EquationsModule } from './components/EquationsModule';
import { CalculusModule } from './components/CalculusModule';
import { FunctionsModule } from './components/FunctionsModule';
import { RatiosLawsModule } from './components/RatiosLawsModule';
import { Shapes2DModule } from './components/Shapes2DModule';
import { TrigonometryModule } from './components/TrigonometryModule';
import { GrapherModule } from './components/GrapherModule';
import { Solids3DModule } from './components/Solids3DModule';
import { MatricesModule } from './components/MatricesModule';
import { StatisticsModule } from './components/StatisticsModule';
import { AiSolverModule } from './components/AiSolverModule';
import { ExamStudioModule } from './components/ExamStudioModule';
import { HomePortalModule, type ScienceBranchId } from './components/HomePortalModule';
import { SubjectWorkspaceModule } from './components/SubjectWorkspaceModule';
import { NafisQuduratModule } from './components/NafisQuduratModule';
import { StudyHub200Module } from './components/StudyHub200Module';
import { StudyStudioModule } from './components/StudyStudioModule';
import { StudyPlansModule } from './components/StudyPlansModule';
import { CurrencyModule } from './components/CurrencyModule';
import { HealthModule } from './components/HealthModule';
import { ExtrasModule } from './components/ExtrasModule';
import { HistoryModule } from './components/HistoryModule';
import { ComplexVectorsModule } from './components/ComplexVectorsModule';
import { FinanceModule } from './components/FinanceModule';
import { NumberTheoryModule } from './components/NumberTheoryModule';
import { FormulasVaultModule } from './components/FormulasVaultModule';
import { AdvAlgebraModule } from './components/AdvAlgebraModule';
import { DiscreteMathModule } from './components/DiscreteMathModule';
import { AnalyticGeometryModule } from './components/AnalyticGeometryModule';
import { LinearProModule } from './components/LinearProModule';
import { MultivarModule } from './components/MultivarModule';
import { DiffGeomModule } from './components/DiffGeomModule';
import { NumTheoryProModule } from './components/NumTheoryProModule';
import { StochasticGameModule } from './components/StochasticGameModule';
import { OptControlModule } from './components/OptControlModule';
import { SpecialFnsModule } from './components/SpecialFnsModule';
import { PdePhysicsModule } from './components/PdePhysicsModule';
import { AlgoCodingModule } from './components/AlgoCodingModule';
import { AstroCoordModule } from './components/AstroCoordModule';
import { EconOrModule } from './components/EconOrModule';
import { PureVisualModule } from './components/PureVisualModule';
import { CommandPalette } from './components/CommandPalette';
import { VisitorCounterFooter } from './components/VisitorCounterFooter';

const STORAGE_KEYS = {
  lang: 'mathpro_lang_v2',
  theme: 'mathpro_theme_v3',
  rounding: 'mathpro_rounding_v2',
  user: 'mathpro_user_v2',
  history: 'mathpro_history_v2',
  plans: 'mathpro_completed_lessons_v2',
};

const VALID_ROUNDINGS = new Set<RoundingMode>(['auto', '0', '1', '2', '3', '4', '6', 'exact']);

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('mod-home');
  const [examInitialTrack, setExamInitialTrack] = useState<NafisQuduratTrack>('qudurat');
  const [scienceBranch, setScienceBranch] = useState<ScienceBranchId>('physics');
  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang) as LangCode | null;
      return saved && Object.prototype.hasOwnProperty.call(TRANSLATIONS, saved) ? saved : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      return saved === 'dark';
    } catch {
      return false;
    }
  });
  const [rounding, setRounding] = useState<RoundingMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.rounding) as RoundingMode | null;
      return saved && VALID_ROUNDINGS.has(saved) ? saved : 'auto';
    } catch {
      return 'auto';
    }
  });
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.user);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const rec = parsed as Record<string, unknown>;
          if (typeof rec.name === 'string' && typeof rec.isGuest === 'boolean') {
            return {
              name: rec.name.slice(0, 60) || 'ضيف',
              email: typeof rec.email === 'string' ? rec.email.slice(0, 120) : undefined,
              isGuest: rec.isGuest,
              joinedAt: typeof rec.joinedAt === 'string' ? rec.joinedAt : new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    return { name: 'ضيف', isGuest: true, joinedAt: new Date().toISOString() };
  });
  const [history, setHistory] = useState<HistoryRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (r): r is HistoryRecord =>
            Boolean(r) &&
            typeof r === 'object' &&
            typeof (r as HistoryRecord).id === 'string' &&
            typeof (r as HistoryRecord).category === 'string' &&
            typeof (r as HistoryRecord).query === 'string' &&
            typeof (r as HistoryRecord).result === 'string'
        ).slice(0, 120);
      }
      return [];
    } catch {
      return [];
    }
  });
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.plans);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      return Array.isArray(parsed)
        ? parsed
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 80)
            .slice(0, 200)
        : [];
    } catch {
      return [];
    }
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Sync HTML lang, dir, and dark class cleanly
  useEffect(() => {
    const meta = LANGUAGE_OPTIONS.find((l) => l.code === lang) || LANGUAGE_OPTIONS[0];
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    localStorage.setItem(STORAGE_KEYS.lang, lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.rounding, rounding);
  }, [rounding]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.plans, JSON.stringify(completedLessons));
  }, [completedLessons]);

  const recordHistory = useCallback(
    (category: string, query: string, result: string) => {
      const entry: HistoryRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        moduleId: activeModule,
        query,
        result,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 120));
    },
    [activeModule]
  );

  const toggleLesson = (lessonId: string) => {
    setCompletedLessons((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const toggleHistoryPin = (id: string) => {
    setHistory((prev) => prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item)));
  };

  const updateHistoryNote = (id: string, note: string) => {
    setHistory((prev) => prev.map((item) => (item.id === id ? { ...item, note } : item)));
  };

  const t = TRANSLATIONS[lang];

  return (
    <div className="min-h-[100dvh] flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 blueprint-grid">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        t={t}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:ms-[276px]">
        <Topbar
          activeModule={activeModule}
          t={t}
          lang={lang}
          onChangeLang={setLang}
          rounding={rounding}
          onChangeRounding={setRounding}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
        />

        <QuickOptionsBar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          onOpenDrawer={() => setMobileMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          t={t}
          lang={lang}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-6 safe-bottom max-w-7xl w-full mx-auto min-w-0">
          {activeModule === 'mod-home' && (
            <HomePortalModule
              lang={lang}
              onSelectModule={setActiveModule}
              onOpenExamTrack={(tr) => {
                setExamInitialTrack(tr);
                setActiveModule('mod-nafis-qudurat');
              }}
              onOpenScienceBranch={(br) => {
                setScienceBranch(br);
                setActiveModule('mod-science');
              }}
              onOpenPalette={() => setPaletteOpen(true)}
            />
          )}
          {activeModule === 'mod-arabic' && (
            <SubjectWorkspaceModule
              subject="arabic"
              lang={lang}
              t={t}
              onSelectModule={setActiveModule}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-math' && (
            <SubjectWorkspaceModule
              subject="math"
              lang={lang}
              t={t}
              onSelectModule={setActiveModule}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-english' && (
            <SubjectWorkspaceModule
              subject="english"
              lang={lang}
              t={t}
              onSelectModule={setActiveModule}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-science' && (
            <SubjectWorkspaceModule
              subject="science"
              lang={lang}
              t={t}
              initialScienceBranch={scienceBranch}
              onSelectModule={setActiveModule}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-calc' && (
            <CalculatorModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-equations' && (
            <EquationsModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-calculus' && (
            <CalculusModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-functions' && (
            <FunctionsModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-complex' && (
            <ComplexVectorsModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-ratios' && (
            <RatiosLawsModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-shapes2d' && (
            <Shapes2DModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-trig' && (
            <TrigonometryModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-graph' && (
            <GrapherModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-3d' && (
            <Solids3DModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-matrices' && (
            <MatricesModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-stats' && (
            <StatisticsModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-finance' && (
            <FinanceModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-number-theory' && (
            <NumberTheoryModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-adv-algebra' && (
            <AdvAlgebraModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-discrete' && (
            <DiscreteMathModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-analytic' && (
            <AnalyticGeometryModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-linear-pro' && (
            <LinearProModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-multivar' && (
            <MultivarModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-diffgeom' && (
            <DiffGeomModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-numtheory-pro' && (
            <NumTheoryProModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-stochastic' && (
            <StochasticGameModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-opt-control' && (
            <OptControlModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-special-fns' && (
            <SpecialFnsModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-pde-physics' && (
            <PdePhysicsModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-algo-coding' && (
            <AlgoCodingModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-astro-coord' && (
            <AstroCoordModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-econ-or' && (
            <EconOrModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-pure-visual' && (
            <PureVisualModule rounding={rounding} isDark={isDark} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-ai' && (
            <AiSolverModule defaultLang={lang} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-exam' && (
            <ExamStudioModule
              lang={lang}
              isDark={isDark}
              onRecordHistory={recordHistory}
              onOpenNafisQudurat={() => setActiveModule('mod-nafis-qudurat')}
            />
          )}
          {activeModule === 'mod-nafis-qudurat' && (
            <NafisQuduratModule
              lang={lang}
              initialTrack={examInitialTrack}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-study-hub' && (
            <StudyHub200Module lang={lang} />
          )}
          {activeModule === 'mod-study-studio' && (
            <StudyStudioModule
              lang={lang}
              onBackHome={() => setActiveModule('mod-home')}
              onRecordHistory={recordHistory}
            />
          )}
          {activeModule === 'mod-plans' && (
            <StudyPlansModule
              lang={lang}
              completedLessons={completedLessons}
              onToggleLesson={toggleLesson}
              onJumpToModule={setActiveModule}
            />
          )}
          {activeModule === 'mod-formulas' && (
            <FormulasVaultModule lang={lang} onJumpToModule={setActiveModule} />
          )}
          {activeModule === 'mod-currency' && <CurrencyModule rounding={rounding} />}
          {activeModule === 'mod-health' && (
            <HealthModule rounding={rounding} onRecordHistory={recordHistory} />
          )}
          {activeModule === 'mod-extras' && <ExtrasModule rounding={rounding} />}
          {activeModule === 'mod-history' && (
            <HistoryModule
              records={history}
              onClear={() => setHistory([])}
              onTogglePin={toggleHistoryPin}
              onUpdateNote={updateHistoryNote}
              onJumpToModule={setActiveModule}
              t={t}
            />
          )}
        </main>

        <VisitorCounterFooter lang={lang} />
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectModule={setActiveModule}
        t={t}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        onSaveProfile={(name, email) =>
          setUser({ name, email, isGuest: false, joinedAt: new Date().toISOString() })
        }
        onContinueGuest={() =>
          setUser({
            name: lang === 'ar' ? 'ضيف' : 'Guest',
            isGuest: true,
            joinedAt: new Date().toISOString(),
          })
        }
        t={t}
      />
    </div>
  );
}
