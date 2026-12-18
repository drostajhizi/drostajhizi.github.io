import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Copy, Search } from 'lucide-react';
import type { LangCode, ModuleId } from '../types/math';

interface FormulasVaultModuleProps {
  lang: LangCode;
  onJumpToModule: (id: ModuleId) => void;
}

interface FormulaEntry {
  id: string;
  category: 'algebra' | 'calculus' | 'trig' | 'geometry' | 'stats' | 'physics';
  titleAr: string;
  titleEn: string;
  formula: string;
  noteAr: string;
  noteEn: string;
  targetModule: ModuleId;
}

const FORMULAS: FormulaEntry[] = [
  { id: 'f1', category: 'algebra', titleAr: 'القانون العام للمعادلة التربيعية', titleEn: 'Quadratic Formula', formula: 'x = (-b ± √(b² - 4ac)) / (2a)', noteAr: 'Δ = b² - 4ac يحدد عدد الجذور الحقيقية', noteEn: 'Discriminant Δ determines real vs complex roots', targetModule: 'mod-equations' },
  { id: 'f2', category: 'algebra', titleAr: 'فرق بين مربعين ومكعبين', titleEn: 'Difference of Squares & Cubes', formula: 'a² - b² = (a-b)(a+b)  |  a³ - b³ = (a-b)(a²+ab+b²)', noteAr: 'متطابقات التحليل الأساسية', noteEn: 'Core polynomial factoring identities', targetModule: 'mod-equations' },
  { id: 'f3', category: 'algebra', titleAr: 'قوانين اللوغاريتمات', titleEn: 'Logarithm Identities', formula: 'log(ab) = log(a) + log(b)  |  logₐ(x) = ln(x) / ln(a)', noteAr: 'تغيير الأساس وتبسيط الضرب والقوى', noteEn: 'Product, quotient, and change-of-base laws', targetModule: 'mod-calc' },
  { id: 'f4', category: 'algebra', titleAr: 'نظرية ذات الحدين', titleEn: 'Binomial Theorem', formula: '(a + b)ⁿ = ∑ C(n, k) · aⁿ⁻ᵏ · bᵏ', noteAr: 'نشر القوى باستخدام التوافيق', noteEn: 'Binomial expansion via combinations', targetModule: 'mod-stats' },
  { id: 'f5', category: 'algebra', titleAr: 'صيغة أويلر للأعداد المركبة', titleEn: 'Euler’s Complex Identity', formula: 'r·e^(iθ) = r(cos θ + i·sin θ)  |  e^(iπ) + 1 = 0', noteAr: 'الربط بين الدوال الأسية والمثلثية', noteEn: 'Bridges exponential and polar complex forms', targetModule: 'mod-complex' },
  { id: 'f6', category: 'calculus', titleAr: 'قاعدة السلسلة والضرب', titleEn: 'Product & Chain Rule', formula: "(f·g)' = f'g + fg'  |  [f(g(x))]' = f'(g(x))·g'(x)", noteAr: 'أساسيات التفاضل المركب', noteEn: 'Core differentiation rules', targetModule: 'mod-calculus' },
  { id: 'f7', category: 'calculus', titleAr: 'التكامل بالتجزيء', titleEn: 'Integration by Parts', formula: '∫ u dv = u·v - ∫ v du', noteAr: 'لحاصل ضرب دالتين مختلفين', noteEn: 'Derived from the product rule', targetModule: 'mod-calculus' },
  { id: 'f8', category: 'calculus', titleAr: 'متسلسلة تايلور', titleEn: 'Taylor Series Expansion', formula: 'f(x) = ∑ [f⁽ⁿ⁾(a) / n!] · (x - a)ⁿ', noteAr: 'تقريب الدوال كثيرات حدود حول النقطة a', noteEn: 'Polynomial approximation around x = a', targetModule: 'mod-calculus' },
  { id: 'f9', category: 'calculus', titleAr: 'النظرية الأساسية للتكامل', titleEn: 'Fundamental Theorem of Calculus', formula: '∫[a→b] f(x) dx = F(b) - F(a)', noteAr: 'يربط المشتقة العكسية بالمساحة المحددة', noteEn: 'Connects antiderivatives with definite area', targetModule: 'mod-graph' },
  { id: 'f10', category: 'trig', titleAr: 'المتطابقات الفيثاغورية', titleEn: 'Pythagorean Identities', formula: 'sin²θ + cos²θ = 1  |  1 + tan²θ = sec²θ', noteAr: 'أشهر المتطابقات المثلثية', noteEn: 'Fundamental unit-circle identities', targetModule: 'mod-trig' },
  { id: 'f11', category: 'trig', titleAr: 'متطابقات ضعف الزاوية', titleEn: 'Double-Angle Formulas', formula: 'sin(2θ) = 2sinθcosθ  |  cos(2θ) = cos²θ - sin²θ', noteAr: 'مفيدة في تبسيط التكاملات والمثلثات', noteEn: 'Key identities for trig integration', targetModule: 'mod-trig' },
  { id: 'f12', category: 'trig', titleAr: 'قانون الجيوب وجيب التمام', titleEn: 'Laws of Sines & Cosines', formula: 'a/sinA = b/sinB = c/sinC = 2R  |  c² = a²+b²-2ab·cosC', noteAr: 'حل أي مثلث عام SSS/SAS/ASA', noteEn: 'Solve any oblique triangle', targetModule: 'mod-trig' },
  { id: 'f13', category: 'geometry', titleAr: 'صيغة هيرون لمساحة المثلث', titleEn: 'Heron’s Triangle Area', formula: 's = (a+b+c)/2  |  Area = √(s(s-a)(s-b)(s-c))', noteAr: 'بمعلومية الأضلاع الثلاثة فقط', noteEn: 'Area directly from three side lengths', targetModule: 'mod-shapes2d' },
  { id: 'f14', category: 'geometry', titleAr: 'حجم ومساحة الكرة والأسطوانة', titleEn: 'Sphere & Cylinder Formulas', formula: 'V_sphere = (4/3)πr³ , A = 4πr²  |  V_cyl = πr²h', noteAr: 'قوانين المجسمات الدائرية 3D', noteEn: 'Essential 3D solid measurements', targetModule: 'mod-3d' },
  { id: 'f15', category: 'geometry', titleAr: 'مسافة النقطة ومعادلة الدائرة', titleEn: 'Distance & Circle Equation', formula: 'd = √((x₂-x₁)² + (y₂-y₁)²)  |  (x-h)² + (y-k)² = r²', noteAr: 'الهندسة التحليلية في المستوي', noteEn: 'Analytic plane geometry essentials', targetModule: 'mod-functions' },
  { id: 'f16', category: 'stats', titleAr: 'الانحراف المعياري والدرجة المعيارية', titleEn: 'Standard Deviation & Z-Score', formula: 'σ = √(∑(xᵢ - μ)² / N)  |  Z = (x - μ) / σ', noteAr: 'قياس التشتت والتوزيع الطبيعي', noteEn: 'Dispersion and normal standardization', targetModule: 'mod-stats' },
  { id: 'f17', category: 'stats', titleAr: 'نظرية بايز للاحتمالات', titleEn: 'Bayes’ Theorem', formula: 'P(A|B) = [P(B|A) · P(A)] / P(B)', noteAr: 'تحديث الاحتمال الشرطي بناءً على دليل', noteEn: 'Conditional probability updating', targetModule: 'mod-stats' },
  { id: 'f18', category: 'stats', titleAr: 'التوزيع ذو الحدين', titleEn: 'Binomial Probability', formula: 'P(X = k) = C(n, k) · pᵏ · (1 - p)ⁿ⁻ᵏ', noteAr: 'احتمال k نجاحاً من n محاولة مستقلة', noteEn: 'k successes in n Bernoulli trials', targetModule: 'mod-stats' },
  { id: 'f19', category: 'physics', titleAr: 'قوانين الحركة بتسارع ثابت', titleEn: 'Kinematics Equations', formula: 'v = v₀ + at  |  Δx = v₀t + ½at²  |  v² = v₀² + 2aΔx', noteAr: 'معادلات الحركة الخطية في الفيزياء', noteEn: 'Constant-acceleration motion equations', targetModule: 'mod-ratios' },
  { id: 'f20', category: 'physics', titleAr: 'تكافؤ الكتلة والطاقة وبلانك', titleEn: 'Relativity & Quantum Energy', formula: 'E = mc²  |  E = h·f  |  F = G(m₁m₂)/r²', noteAr: 'أهم معادلات الفيزياء الحديثة والكلاسيكية', noteEn: 'Einstein, Planck, and Newtonian gravity', targetModule: 'mod-calc' },
  { id: 'f21', category: 'algebra', titleAr: 'القيم الذاتية لمصفوفة 2×2', titleEn: '2×2 Matrix Characteristic Eq.', formula: 'λ² - tr(A)·λ + det(A) = 0', noteAr: 'حيث tr(A) مجموع القطر الرئيسي', noteEn: 'Eigenvalues from trace and determinant', targetModule: 'mod-matrices' },
  { id: 'f22', category: 'physics', titleAr: 'صيغة الفائدة المركبة والقسط الشهري', titleEn: 'Compound Growth & Loan EMI', formula: 'A = P(1 + r/n)^(nt)  |  M = P·[i(1+i)ⁿ]/[(1+i)ⁿ - 1]', noteAr: 'حساب العوائد التراكمية والتمويل', noteEn: 'Investment compounding and amortization', targetModule: 'mod-finance' },
  { id: 'f23', category: 'trig', titleAr: 'مبرهنة دي موافر (De Moivre)', titleEn: 'De Moivre’s Theorem', formula: '[r(cosθ + i·sinθ)]ⁿ = rⁿ(cos(nθ) + i·sin(nθ))', noteAr: 'رفع الأعداد المركبة لقوى صحيحة واستخراج الجذور', noteEn: 'Powers and nth roots of complex numbers', targetModule: 'mod-complex' },
  { id: 'f24', category: 'algebra', titleAr: 'مجموع المتسلسلة الهندسية اللانهائية', titleEn: 'Infinite Geometric Series', formula: 'S_∞ = a / (1 - r)  (|r| < 1)', noteAr: 'تتقارب فقط عندما القيمة المطلقة للأساس r أقل من 1', noteEn: 'Converges strictly when |r| < 1', targetModule: 'mod-functions' },
  { id: 'f25', category: 'algebra', titleAr: 'مبرهنة فيرما وتعميم أويلر', titleEn: 'Fermat’s Little Theorem', formula: 'aᵖ⁻¹ ≡ 1 (mod p)  |  a^φ(m) ≡ 1 (mod m)', noteAr: 'حجر الأساس في التشفير المعياري RSA', noteEn: 'Core modular inverse and RSA identity', targetModule: 'mod-number-theory' },
  { id: 'f26', category: 'geometry', titleAr: 'الضرب النقطي والمتجهات (كوشي-شفارز)', titleEn: 'Dot Product & Angle', formula: 'u · v = |u||v| cos θ  |  |u · v| ≤ |u||v|', noteAr: 'يحدد الزاوية والتعامد بين متجهين في الفضاء', noteEn: 'Computes angle and orthogonality between vectors', targetModule: 'mod-complex' },
  { id: 'f27', category: 'calculus', titleAr: 'تقريب ريمان وحجم الدوران', titleEn: 'Riemann Sum & Solid of Revolution', formula: '∫[a→b] f(x)dx = lim ∑ f(xᵢ)Δx  |  V = π∫[f(x)]²dx', noteAr: 'يربط التكامل المحدد بحساب المساحات والحجوم', noteEn: 'Area under curve and disk volume integration', targetModule: 'mod-calculus' },
  { id: 'f28', category: 'stats', titleAr: 'التباين والانحدار الخطي (OLS)', titleEn: 'Variance & OLS Slope', formula: 'Var(X) = E[X²] - (E[X])²  |  m = ∑(x-x̄)(y-ȳ) / ∑(x-x̄)²', noteAr: 'حساب التشتت وأفضل خط ملائم للنقاط', noteEn: 'Expectation variance and ordinary least squares', targetModule: 'mod-stats' },
];

const renderCategorySvg = (cat: FormulaEntry['category']) => {
  switch (cat) {
    case 'calculus':
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-sky-500 shrink-0">
          <path d="M3 20 Q 15 20, 18 12 T 33 4" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 20 L12 16 L24 8 L24 20 Z" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'trig':
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-emerald-500 shrink-0">
          <path d="M2 12 Q 9 2, 18 12 T 34 12" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="2" y1="12" x2="34" y2="12" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        </svg>
      );
    case 'geometry':
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-amber-500 shrink-0">
          <polygon points="4,20 18,4 32,20" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'stats':
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-violet-500 shrink-0">
          <path d="M3 20 C 10 20, 12 4, 18 4 C 24 4, 26 20, 33 20" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'physics':
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-rose-500 shrink-0">
          <circle cx="18" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="18" cy="12" r="2.5" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg width="36" height="24" viewBox="0 0 36 24" className="text-sky-500 shrink-0">
          <path d="M6 4 Q 18 22, 30 4" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="4" y1="18" x2="32" y2="18" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.4" />
        </svg>
      );
  }
};

const CONSTANTS = [
  { symbol: 'π', nameAr: 'باي (النسبة التقريبية)', nameEn: 'Pi', value: '3.14159265358979' },
  { symbol: 'e', nameAr: 'عدد أويلر (الأساس الطبيعي)', nameEn: 'Euler’s Number', value: '2.71828182845905' },
  { symbol: 'φ', nameAr: 'النسبة الذهبية', nameEn: 'Golden Ratio', value: '1.61803398874989' },
  { symbol: 'c', nameAr: 'سرعة الضوء (m/s)', nameEn: 'Speed of Light', value: '299792458' },
  { symbol: 'g', nameAr: 'تسارع الجاذبية (m/s²)', nameEn: 'Standard Gravity', value: '9.80665' },
  { symbol: 'G', nameAr: 'ثابت الجذب العام', nameEn: 'Gravitational Constant', value: '6.67430e-11' },
  { symbol: 'h', nameAr: 'ثابت بلانك (J·s)', nameEn: 'Planck Constant', value: '6.62607e-34' },
  { symbol: 'Nₐ', nameAr: 'عدد أفوجادرو (mol⁻¹)', nameEn: 'Avogadro Constant', value: '6.02214e23' },
];

export const FormulasVaultModule: React.FC<FormulasVaultModuleProps> = ({
  lang,
  onJumpToModule,
}) => {
  const isAr = lang === 'ar';
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'all' | FormulaEntry['category']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMULAS.filter((f) => {
      if (cat !== 'all' && f.category !== cat) return false;
      if (!q) return true;
      return (
        f.titleAr.toLowerCase().includes(q) ||
        f.titleEn.toLowerCase().includes(q) ||
        f.formula.toLowerCase().includes(q) ||
        f.noteAr.toLowerCase().includes(q) ||
        f.noteEn.toLowerCase().includes(q)
      );
    });
  }, [cat, search]);

  const copyValue = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const categories: Array<{ id: 'all' | FormulaEntry['category']; label: string }> = [
    { id: 'all', label: isAr ? 'الكل' : 'All' },
    { id: 'algebra', label: isAr ? 'الجبر والأعداد' : 'Algebra' },
    { id: 'calculus', label: isAr ? 'التفاضل والتكامل' : 'Calculus' },
    { id: 'trig', label: isAr ? 'المثلثات' : 'Trigonometry' },
    { id: 'geometry', label: isAr ? 'الهندسة' : 'Geometry' },
    { id: 'stats', label: isAr ? 'الإحصاء والاحتمال' : 'Statistics' },
    { id: 'physics', label: isAr ? 'الفيزياء والمالية' : 'Physics & Finance' },
  ];

  return (
    <div className="space-y-6 animate-fade-slide">
      {/* Constants Reference Grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          {isAr ? 'الثوابت الرياضية والفيزيائية القياسية' : 'Standard Mathematical & Physical Constants'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CONSTANTS.map((c) => (
            <div
              key={c.symbol}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-math text-sm font-bold text-sky-700 dark:text-sky-400">
                    {c.symbol}
                  </span>
                  <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {isAr ? c.nameAr : c.nameEn}
                  </span>
                </div>
                <div dir="ltr" className="mt-0.5 font-math text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {c.value}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyValue(`const-${c.symbol}`, c.value)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-sky-600"
                aria-label="Copy constant"
              >
                {copiedId === `const-${c.symbol}` ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Formulas Search & Cards */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث عن قانون أو متطابقة...' : 'Search theorems, laws, or symbols...'}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 ps-9 pe-3.5 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  cat === c.id
                    ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/45 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {renderCategorySvg(item.category)}
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {categories.find((c) => c.id === item.category)?.label}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                        {isAr ? item.titleAr : item.titleEn}
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyValue(item.id, item.formula)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 text-slate-500 hover:text-sky-600"
                      aria-label="Copy formula"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToModule(item.targetModule)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:border-sky-500"
                    >
                      <span>{isAr ? 'تطبيق' : 'Open'}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div
                  dir="ltr"
                  className="mt-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 font-math text-xs sm:text-sm font-semibold text-sky-700 dark:text-sky-300 break-words"
                >
                  {item.formula}
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr ? item.noteAr : item.noteEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
