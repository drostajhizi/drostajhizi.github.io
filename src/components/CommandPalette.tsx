import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { ModuleId } from '../types/math';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectModule: (id: ModuleId) => void;
  t: TranslationBundle;
}

const KEYWORDS: Record<ModuleId, string> = {
  'mod-home': 'home start main portal الرئيسية البداية مسار نافس قدرات',
  'mod-arabic': 'arabic lughati nahw sarf balagha imla hamza لغتي عربي نحو إعراب بلاغة إملاء همزات عروض',
  'mod-math': 'math mathematics algebra calculus geometry رياضيات جبر تفاضل تكامل هندسة',
  'mod-english': 'english grammar tenses step ielts reading writing انجليزي إنجليزية قواعد أزمنة',
  'mod-science': 'science physics chemistry biology earth space علوم فيزياء كيمياء أحياء أرض فضاء',
  'mod-calc': 'calculator scientific fraction sin cos log sqrt',
  'mod-equations': 'quadratic cubic polynomial system inequalities interval',
  'mod-calculus': 'derivative integral limit taylor series maclaurin',
  'mod-functions': 'slope midpoint sequence arithmetic geometric parabola',
  'mod-complex': 'complex argand imaginary polar euler vector dot cross 3d',
  'mod-ratios': 'ratio proportion percentage profit discount gcd lcm prime speed',
  'mod-shapes2d': 'triangle circle rectangle square trapezoid polygon ellipse area',
  'mod-trig': 'trigonometry unit circle law of sines cosines pythagoras triangle',
  'mod-graph': 'graph plot curve tangent table extrema integral area',
  'mod-3d': 'cube sphere cylinder cone pyramid volume surface area',
  'mod-matrices': 'matrix determinant inverse transpose eigenvalues rank adjugate',
  'mod-stats': 'statistics mean median variance standard deviation regression normal z-score binomial',
  'mod-finance': 'compound interest loan amortization emi break even roi inflation',
  'mod-number-theory': 'modular exponentiation mod inverse euler totient prime divisors fibonacci',
  'mod-adv-algebra': 'symbolic derivative newton raphson secant rk4 ode rref lu quadrature gauss legendre lagrange',
  'mod-discrete': 'combinatorics pascal triangle crt chinese remainder dijkstra markov chain continued fraction rsa venn poisson chi square',
  'mod-analytic': 'conics ellipse hyperbola parabola polar parametric transform 2d fourier linear programming collatz polynomial division',
  'mod-linear-pro': 'qr jacobi eigenvalues power iteration svd least squares cholesky matrix norms exp pseudoinverse cramer',
  'mod-multivar': 'gradient hessian jacobian double integral line integral divergence curl dft fourier convolution pade revolution',
  'mod-diffgeom': 'curvature osculating circle bezier convex hull closest pair mandelbrot julia l-system geodesic triangle centers voronoi',
  'mod-numtheory-pro': 'diophantine tonelli shanks discrete log mobius egyptian fraction miller rabin galois gf28 elliptic curve boolean ieee754',
  'mod-stochastic': 'distributions normal student gamma weibull bayes game theory nash queueing mmc huffman entropy monte carlo black scholes pca hypothesis kaplan meier',
  'mod-opt-control': 'golden section gradient descent momentum nelder mead lagrange kkt simplex bode pid routh hurwitz kalman chebyshev',
  'mod-special-fns': 'riemann zeta gamma beta erf fresnel cornu bessel legendre hermite laguerre elliptic lambert w hypergeometric series prime li',
  'mod-pde-physics': 'heat equation wave pde burgers laplace 2d oscillator pendulum lorenz attractor van der pol ballistic drag quantum well',
  'mod-algo-coding': 'kruskal mst max flow edmonds karp cpm critical path knapsack levenshtein hamming crc8 reed solomon dfa tsp',
  'mod-astro-coord': 'spherical cylindrical quaternion mohr circle stress tensor christoffel kepler orbit lorentz relativity skew lines planes rodrigues stereographic',
  'mod-econ-or': 'markowitz frontier transportation hungarian assignment eoq newsvendor islm cobb douglas cournot bertrand holt forecast bond duration actuarial',
  'mod-pure-visual': 'cayley group dihedral cardioid wolfram cellular automata game of life sudoku backtracking nim xor farey ford circles magic square birthday monty hall benford',
  'mod-ai': 'ai solver camera ocr photo gemini explain verify',
  'mod-exam': 'exam test quiz levels mcq true false visual graph olympiad score',
  'mod-nafis-qudurat': 'nafis qudurat gat aptitude نافس قدرات كمي لفظي ثالث ابتدائي سادس متوسط ثانوي امتحان اسئلة',
  'mod-study-hub': '200 study science physics chemistry biology arabic lughati english grammar social saudi gpa hijri tech logic converters علوم فيزياء كيمياء احياء لغتي عربي نحو بلاغة انجليزي موزون معدل هجري اجتماعيات تقنية',
  'mod-study-studio': 'notebooklm video flashcards quiz pdf print study studio استوديو المذاكرة فيديو بطاقات اختبار طباعة ملف ملخص',
  'mod-plans': 'study plan roadmap curriculum pomodoro focus timer',
  'mod-formulas': 'formulas laws theorems constants pi euler planck',
  'mod-currency': 'currency converter usd eur sar aed egp',
  'mod-health': 'bmi bmr calories ideal weight health',
  'mod-extras': 'units base binary hex quiz worksheet printable arena',
  'mod-history': 'history notes pinned favorites csv export analytics',
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onSelectModule,
  t,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo(() => {
    const allIds = Object.keys(t.modules) as ModuleId[];
    const q = query.trim().toLowerCase();
    return allIds
      .filter((id) => {
        if (!q) return true;
        return (
          t.modules[id].toLowerCase().includes(q) ||
          KEYWORDS[id].toLowerCase().includes(q)
        );
      })
      .map((id) => ({ id, title: t.modules[id], hint: KEYWORDS[id] }));
  }, [query, t.modules]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        onSelectModule(items[selectedIndex].id);
        onClose();
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items, onClose, onSelectModule, open, selectedIndex]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 backdrop-blur-xs p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <Search className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="انتقل بسرعة إلى أي أداة أو قانون (Ctrl+K)..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              لا توجد نتائج مطابقة للبحث.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectModule(item.id);
                  onClose();
                  setQuery('');
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-start transition-colors ${
                  idx === selectedIndex
                    ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{item.title}</div>
                  <div dir="ltr" className="text-[11px] font-math text-slate-400 truncate">
                    {item.hint}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 shrink-0 opacity-60" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
