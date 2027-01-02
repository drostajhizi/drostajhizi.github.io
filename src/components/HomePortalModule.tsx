import React from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  Calculator,
  ClipboardCheck,
  Clock,
  Coins,
  FlaskConical,
  GraduationCap,
  History,
  Languages,
  Library,
  Search,
  Sparkles,
  Video,
} from 'lucide-react';
import type { LangCode, ModuleId, NafisQuduratTrack } from '../types/math';
import duroosLogo from '../assets/images/duroos_tajheez_logo_1797686972436.jpg';

export type ScienceBranchId = 'physics' | 'chemistry' | 'biology' | 'earth';

interface HomePortalModuleProps {
  lang: LangCode;
  onSelectModule: (id: ModuleId) => void;
  onOpenExamTrack: (track: NafisQuduratTrack) => void;
  onOpenScienceBranch: (branch: ScienceBranchId) => void;
  onOpenPalette: () => void;
}

export const HomePortalModule: React.FC<HomePortalModuleProps> = ({
  lang,
  onSelectModule,
  onOpenExamTrack,
  onOpenScienceBranch,
  onOpenPalette,
}) => {
  const isAr = lang === 'ar';
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-5 md:space-y-6 xl:space-y-8">
      {/* Adaptive Hero — stacks cleanly on mobile, side-by-side on tablet/laptop */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 xl:p-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-center">
          <div className="xl:col-span-7 flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
            <img
              src={duroosLogo}
              alt={isAr ? 'شعار دروس تجهيز' : 'Duroos Tajheez logo'}
              className="h-14 w-14 md:h-16 md:w-16 xl:h-20 xl:w-20 shrink-0 rounded-2xl object-cover border border-sky-500/30"
            />
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-xl md:text-2xl xl:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                {isAr ? 'دروس تجهيز' : 'Duroos Tajheez'}
              </h2>
              <p className="text-xs sm:text-sm xl:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
                {isAr
                  ? 'اختر مباشرة محول العملات أو حاسبة الوزن، أو ابدأ اختبارات نافس والقدرات، أو ادخل إلى لغتي (إعراب، تعبير، رسم، خطوط)، الإنجليزية (Grammar · Vocabulary · Frames)، العلوم (فيزياء · كيمياء · أحياء)، والرياضيات (29 مختبراً) مع الذكاء الاصطناعي.'
                  : 'Jump straight into Currency or Weight tools, Nafis & Qudurat exams, Arabic (I’rab, Writing, Spelling, Calligraphy), English (Grammar · Vocabulary · Frames), Science (Physics · Chemistry · Biology), and Math (29 labs) with AI.'}
              </p>
            </div>
          </div>

          <div className="xl:col-span-5 flex flex-col sm:flex-row xl:flex-col gap-2.5">
            <button
              type="button"
              onClick={onOpenPalette}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-4 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
            >
              <Search className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <span>{isAr ? 'بحث سريع في جميع الأدوات والمواد' : 'Search all tools & subjects'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Priority Quick Tools RIGHT AT THE START: Currency Converter + Weight/Health */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
          {isAr ? 'أدوات سريعة' : 'Quick Utilities'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 items-stretch">
          <button
            type="button"
            onClick={() => onSelectModule('mod-currency')}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 text-start hover:border-amber-500 dark:hover:border-amber-500/80 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <Coins className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? 'محول العملات' : 'Currency Converter'}
                </div>
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 truncate">
                  {isAr ? 'ريال · دولار · يورو · درهم · جنيه والمزيد' : 'SAR · USD · EUR · AED · EGP & more'}
                </div>
              </div>
            </div>
            <ArrowIcon className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => onSelectModule('mod-health')}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 text-start hover:border-rose-500 dark:hover:border-rose-500/80 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300">
                <Activity className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                  {isAr ? 'الأوزان والوزن المثالي والسعرات' : 'Weight, BMI & Calories'}
                </div>
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 truncate">
                  {isAr ? 'كتلة الجسم · الوزن المثالي · معدل الأيض اليومي' : 'BMI · Ideal weight · Daily BMR'}
                </div>
              </div>
            </div>
            <ArrowIcon className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Main 6 Portals — 1 col phone · 2 cols tablet · 3 cols laptop/desktop */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'المواد والاختبارات الرئيسية' : 'Subjects & Exams'}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'مدعومة بالذكاء الاصطناعي' : 'AI-powered'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 md:gap-4 items-stretch">
          {/* 1. Nafis */}
          <button
            type="button"
            onClick={() => onOpenExamTrack('nafis_g6')}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start hover:border-sky-500 dark:hover:border-sky-500/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? '4 مراحل · AI' : '4 Grades · AI'}
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'حل اختبارات نافس' : 'Nafis Exams'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'ثالث ابتدائي · سادس ابتدائي · ثالث متوسط · ثالث ثانوي. تأليف 30 سؤالاً جديداً غير مكرر مع مدرب ذكي.'
                    : 'Grades 3, 6, 9, and 12 with 30 fresh non-repeating questions and an AI coach.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-sky-700 dark:text-sky-400">
              <span>{isAr ? 'ابدأ اختبار نافس' : 'Open Nafis'}</span>
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </div>
          </button>

          {/* 2. Qudurat */}
          <button
            type="button"
            onClick={() => onOpenExamTrack('qudurat')}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start hover:border-emerald-500 dark:hover:border-emerald-500/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? 'كمي ولفظي · AI' : 'Quant & Verbal · AI'}
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'حل اختبارات القدرات' : 'Qudurat (GAT)'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'مقارنات كمية، مسائل سرعة ونسب، تناظر لفظي، إكمال جمل، خطأ سياقي واستيعاب مقروء مع مدرب ذكي.'
                    : 'Quantity comparisons, ratios, analogy, completion, contextual error & reading with AI coach.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <span>{isAr ? 'ابدأ اختبار القدرات' : 'Open Qudurat'}</span>
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </div>
          </button>

          {/* 3. Science (Physics · Chemistry · Biology · Earth & Space) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 hover:border-cyan-500 dark:hover:border-cyan-500/80 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
                  <FlaskConical className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? '4 فروع · AI' : '4 Branches · AI'}
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'العلوم الشاملة' : 'Science Hub'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'حاسبات علمية وقوانين وملخصات ومعلم ذكي متخصص لكل فرع من فروع العلوم.'
                    : 'Calculators, formulas, guides, and a specialized AI tutor for each branch.'}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenScienceBranch('physics')}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                >
                  {isAr ? 'فيزياء' : 'Physics'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenScienceBranch('chemistry')}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                >
                  {isAr ? 'كيمياء' : 'Chemistry'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenScienceBranch('biology')}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                >
                  {isAr ? 'أحياء' : 'Biology'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenScienceBranch('earth')}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-cyan-500 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors"
                >
                  {isAr ? 'الأرض' : 'Earth'}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenScienceBranch('physics')}
              className="mt-4 flex w-full items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-cyan-700 dark:text-cyan-400"
            >
              <span>{isAr ? 'الدخول إلى قسم العلوم' : 'Open Science Hub'}</span>
              <ArrowIcon className="h-4 w-4" />
            </button>
          </div>

          {/* 4. Arabic / Lughati */}
          <button
            type="button"
            onClick={() => onSelectModule('mod-arabic')}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start hover:border-amber-500 dark:hover:border-amber-500/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? 'إعراب · تعبير · خطوط' : 'I’rab · Writing · Scripts'}
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'لغتي (العربية الشاملة)' : 'Arabic (Lughati)'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'إعراب ونحو، تعبير وإنشاء، رسم إملائي وهمزات، استوديو الخطوط العربية التفاعلي، و40 أداة مع معلم AI.'
                    : 'I’rab, essay templates, spelling rules, live Arabic calligraphy studio, 40 tools & AI tutor.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-amber-700 dark:text-amber-400">
              <span>{isAr ? 'الدخول إلى لغتي' : 'Open Arabic'}</span>
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </div>
          </button>

          {/* 5. Mathematics (exactly the 29 labs we built!) */}
          <button
            type="button"
            onClick={() => onSelectModule('mod-math')}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start hover:border-indigo-500 dark:hover:border-indigo-500/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                  <Calculator className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isAr ? '29 مختبراً · AI' : '29 Labs · AI'}
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'الرياضيات' : 'Mathematics'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'جميع الآلات الحاسبة والمختبرات الـ 29 كما هي: معادلات، تفاضل، هندسة 2D/3D، مصفوفات، راسم بياني، ومحلل AI.'
                    : 'All 29 built-in math & engineering labs: equations, calculus, 2D/3D geometry, matrices, grapher & AI.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-indigo-700 dark:text-indigo-400">
              <span>{isAr ? 'الدخول إلى الرياضيات' : 'Open Math'}</span>
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </div>
          </button>

          {/* 6. English (Grammar · Vocabulary · Frames) */}
          <button
            type="button"
            onClick={() => onSelectModule('mod-english')}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start hover:border-teal-500 dark:hover:border-teal-500/80 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300">
                  <Languages className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Grammar · Vocab · Frames
                </span>
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? 'اللغة الإنجليزية' : 'English'}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'القواعد الكاملة، مفردات STEP/IELTS، قوالب الجمل الجاهزة (Frames)، و40 أداة مع معلم إنجليزي ذكي.'
                    : 'Complete grammar, academic & daily vocabulary, copyable sentence frames, 40 tools & AI tutor.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-xs font-bold text-teal-700 dark:text-teal-400">
              <span>{isAr ? 'الدخول إلى الإنجليزية' : 'Open English'}</span>
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </section>

      {/* Secondary Quick Access Strip */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
          {isAr ? 'أدوات دراسية إضافية' : 'More Study Tools'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { id: 'mod-study-studio' as ModuleId, labelAr: 'استوديو الفيديو والبطاقات', labelEn: 'Study Studio (Video)', icon: <Video className="h-4 w-4 text-violet-600 dark:text-violet-400" /> },
            { id: 'mod-study-hub' as ModuleId, labelAr: 'مختبر الـ 200 أداة', labelEn: '200 Study Tools', icon: <Library className="h-4 w-4 text-sky-600 dark:text-sky-400" /> },
            { id: 'mod-ai' as ModuleId, labelAr: 'المحلل بالكاميرا', labelEn: 'Camera AI Solver', icon: <Bot className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> },
            { id: 'mod-plans' as ModuleId, labelAr: 'خطط الدراسة والمؤقت', labelEn: 'Study Plans', icon: <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" /> },
            { id: 'mod-formulas' as ModuleId, labelAr: 'موسوعة القوانين', labelEn: 'Formulas Vault', icon: <Atom className="h-4 w-4 text-indigo-600 dark:text-indigo-400" /> },
            { id: 'mod-history' as ModuleId, labelAr: 'السجل والملاحظات', labelEn: 'History & Notes', icon: <History className="h-4 w-4 text-slate-500 dark:text-slate-400" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className="flex h-12 items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 text-start text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-sky-500 transition-colors"
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Quiet Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
          <span>
            {isAr
              ? 'دروس تجهيز — مصمم للجوال والتابلت والكمبيوتر'
              : 'Duroos Tajheez — Built for phone, tablet & laptop'}
          </span>
        </div>
      </div>
    </div>
  );
};
