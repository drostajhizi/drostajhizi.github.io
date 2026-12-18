import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  besselJ,
  evalOrthogonal,
  gammaVal,
  solveBessel,
  solveEllipticIntegrals,
  solveErfAndFresnel,
  solveGammaBeta,
  solveHypergeometric,
  solveInfiniteSeries,
  solveLambertW,
  solveOrthogonalPoly,
  solvePrimeCountingLi,
  solveRiemannZeta,
} from '../utils/ultraEngineOptSpec';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface SpecialFnsModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type SpecTab =
  | 'zeta'
  | 'gamma'
  | 'fresnel'
  | 'bessel'
  | 'ortho'
  | 'elliptic'
  | 'lambert'
  | 'hyper'
  | 'series'
  | 'prime_li';

const TABS: Array<{ id: SpecTab; label: string }> = [
  { id: 'zeta', label: '11. دالة زيتا لريمان ζ(s)' },
  { id: 'gamma', label: '12. جاما وبيتا Γ, B' },
  { id: 'fresnel', label: '13. erf وحلزون فرينل' },
  { id: 'bessel', label: '14. دوال بيسل Jₙ(x)' },
  { id: 'ortho', label: '15. كثيرات الحدود المتعامدة' },
  { id: 'elliptic', label: '16. التكاملات الإهليلجية' },
  { id: 'lambert', label: '17. دالة لامبرت W(x)' },
  { id: 'hyper', label: '18. فوق الهندسية ₂F₁' },
  { id: 'series', label: '19. فحص تقارب المتسلسلات' },
  { id: 'prime_li', label: '20. عدّ الأعداد الأولية Li(x)' },
];

export const SpecialFnsModule: React.FC<SpecialFnsModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<SpecTab>('fresnel');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [zetaS, setZetaS] = useState('2');
  const [gamA, setGamA] = useState('4.5');
  const [gamB, setGamB] = useState('2.5');
  const [fresX, setFresX] = useState('2.4');
  const [besN, setBesN] = useState(0);
  const [besX, setBesX] = useState('3.5');
  const [orthoKind, setOrthoKind] = useState<'legendre' | 'hermite' | 'laguerre'>('legendre');
  const [orthoN, setOrthoN] = useState(4);
  const [orthoX, setOrthoX] = useState('0.5');
  const [ellK, setEllK] = useState('0.7');
  const [lamX, setLamX] = useState('1.5');
  const [hypA, setHypA] = useState('1');
  const [hypB, setHypB] = useState('2');
  const [hypC, setHypC] = useState('3');
  const [hypZ, setHypZ] = useState('0.5');
  const [serExpr, setSerExpr] = useState('1/(n^2)');
  const [serSums, setSerSums] = useState<number[]>([]);
  const [liX, setLiX] = useState('10000');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'zeta') {
        res = solveRiemannZeta(Number(zetaS), rounding);
        q = `zeta(${zetaS})`;
      } else if (tab === 'gamma') {
        res = solveGammaBeta(Number(gamA), Number(gamB), rounding);
        q = `Gamma(${gamA}), Beta(${gamA}, ${gamB})`;
      } else if (tab === 'fresnel') {
        res = solveErfAndFresnel(Number(fresX), rounding);
        q = `erf & Fresnel(${fresX})`;
      } else if (tab === 'bessel') {
        res = solveBessel(besN, Number(besX), rounding);
        q = `J_${besN}(${besX})`;
      } else if (tab === 'ortho') {
        res = solveOrthogonalPoly(orthoKind, orthoN, Number(orthoX), rounding);
        q = `${orthoKind}_${orthoN}(${orthoX})`;
      } else if (tab === 'elliptic') {
        res = solveEllipticIntegrals(Number(ellK), rounding);
        q = `Elliptic(k=${ellK})`;
      } else if (tab === 'lambert') {
        res = solveLambertW(Number(lamX), rounding);
        q = `LambertW(${lamX})`;
      } else if (tab === 'hyper') {
        res = solveHypergeometric(Number(hypA), Number(hypB), Number(hypC), Number(hypZ), rounding);
        q = `2F1(${hypA},${hypB};${hypC};${hypZ})`;
      } else if (tab === 'series') {
        const out = solveInfiniteSeries(serExpr, rounding);
        setSerSums(out.partialSums);
        res = out;
        q = `Series ${serExpr}`;
      } else {
        res = solvePrimeCountingLi(Number(liX), rounding);
        q = `pi(${liX}) vs Li(${liX})`;
      }
      setSolution(res);
      onRecordHistory('الدوال الخاصة والمتسلسلات', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر حساب الدالة الخاصة.');
    }
  }, [tab, rounding, zetaS, gamA, gamB, fresX, besN, besX, orthoKind, orthoN, orthoX, ellK, lamX, hypA, hypB, hypC, hypZ, serExpr, liX, onRecordHistory]);

  useEffect(() => {
    runCompute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 280;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    const pad = 28;

    if (tab === 'fresnel') {
      // Plot Fresnel Cornu Spiral (C(t), S(t)) for t in [-3, 3]
      const pts: Array<{ c: number; s: number }> = [];
      let C = 0;
      let S = 0;
      const steps = 240;
      const dt = 3.2 / steps;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const ang = (Math.PI * t * t) / 2;
        if (i > 0) {
          C += Math.cos(ang) * dt;
          S += Math.sin(ang) * dt;
        }
        pts.push({ c: C, s: S });
      }
      const scale = Math.min(w, h) * 0.42;
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = pts.length - 1; i >= 0; i--) {
        const px = w / 2 - pts[i].c * scale;
        const py = h / 2 + pts[i].s * scale;
        if (i === pts.length - 1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = 0; i < pts.length; i++) {
        const px = w / 2 + pts[i].c * scale;
        const py = h / 2 - pts[i].s * scale;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (tab === 'bessel') {
      const mapX = (x: number) => pad + (x / 16) * (w - 2 * pad);
      const mapY = (y: number) => h / 2 - y * ((h - 2 * pad) * 0.45);
      const colors = ['#0EA5E9', '#10B981', '#F59E0B'];
      [0, 1, 2].forEach((n, idx) => {
        ctx.strokeStyle = colors[idx];
        ctx.lineWidth = n === besN ? 2.8 : 1.5;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const x = (16 * i) / 140;
          const y = besselJ(n, x);
          if (i === 0) ctx.moveTo(mapX(x), mapY(y));
          else ctx.lineTo(mapX(x), mapY(y));
        }
        ctx.stroke();
      });
    } else if (tab === 'ortho') {
      const a = orthoKind === 'legendre' ? -1 : -2.5;
      const b = orthoKind === 'legendre' ? 1 : orthoKind === 'laguerre' ? 5 : 2.5;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 120; i++) {
        const x = a + ((b - a) * i) / 120;
        const y = evalOrthogonal(orthoKind, orthoN, x);
        if (Number.isFinite(y) && Math.abs(y) < 1e4) pts.push({ x, y });
      }
      if (pts.length > 1) {
        const ys = pts.map((p) => p.y);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys, minY + 1e-4);
        const mapX = (x: number) => pad + ((x - a) / (b - a)) * (w - 2 * pad);
        const mapY = (y: number) => h - pad - ((y - minY) / (maxY - minY)) * (h - 2 * pad);
        ctx.strokeStyle = '#A855F7';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
        ctx.stroke();
      }
    } else if (tab === 'series' && serSums.length > 1) {
      const minY = Math.min(...serSums);
      const maxY = Math.max(...serSums, minY + 1e-4);
      const mapX = (i: number) => pad + (i / (serSums.length - 1)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / (maxY - minY)) * (h - 2 * pad);
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      serSums.forEach((s, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(s)) : ctx.lineTo(mapX(i), mapY(s))));
      ctx.stroke();
    } else if (tab === 'gamma') {
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 140; i++) {
        const x = 0.25 + (4.75 * i) / 140;
        const y = gammaVal(x);
        pts.push({ x, y });
      }
      const maxY = 26;
      const mapX = (x: number) => pad + ((x - 0.25) / 4.75) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - (Math.min(y, maxY) / maxY) * (h - 2 * pad);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();
    } else if (tab === 'lambert') {
      // Plot W(x) curve by parametric x = w * exp(w)
      const mapX = (x: number) => pad + ((x + 0.5) / 5.5) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y + 3.5) / 5.5) * (h - 2 * pad);
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      for (let wv = -3.4; wv <= 1.6; wv += 0.04) {
        const xv = wv * Math.exp(wv);
        if (xv > 5) continue;
        if (!started) {
          ctx.moveTo(mapX(xv), mapY(wv));
          started = true;
        } else {
          ctx.lineTo(mapX(xv), mapY(wv));
        }
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '13px sans-serif';
      ctx.fillText('رسم تحليلي مدمج لدالة الاختبار والنتائج الرقمية الدقيقة أسفله', 28, h / 2 - 8);
    }
  }, [tab, isDark, besN, orthoKind, orthoN, serSums]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر الدوال الخاصة والمتسلسلات اللانهائية
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 أدوات تحليلية: ريمان زيتا، جاما وبيتا، فرينل، بيسل، المتعامدات، الإهليلجية، لامبرت W، ₂F₁، تقارب المتسلسلات و Li(x)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-4">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            {tab === 'zeta' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الوسيط الحقيقي s (مثال: 2 ← π²/6 ، أو -1 ← -1/12)</label>
                <input type="number" step="0.5" dir="ltr" value={zetaS} onChange={(e) => setZetaS(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'gamma' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.5" dir="ltr" value={gamA} onChange={(e) => setGamA(e.target.value)} placeholder="a" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.5" dir="ltr" value={gamB} onChange={(e) => setGamB(e.target.value)} placeholder="b" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'fresnel' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">x للدالة erf(x) وحلزون فرينل C(x), S(x)</label>
                <input type="number" step="0.2" dir="ltr" value={fresX} onChange={(e) => setFresX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'bessel' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} max={6} dir="ltr" value={besN} onChange={(e) => setBesN(Number(e.target.value))} placeholder="الرتبة n" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.2" dir="ltr" value={besX} onChange={(e) => setBesX(e.target.value)} placeholder="x" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'ortho' && (
              <div className="space-y-2.5">
                <select value={orthoKind} onChange={(e) => setOrthoKind(e.target.value as typeof orthoKind)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="legendre">لوجاندر Legendre Pₙ(x)</option>
                  <option value="hermite">هيرميت Hermite Hₙ(x)</option>
                  <option value="laguerre">لاغوير Laguerre Lₙ(x)</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={0} max={10} dir="ltr" value={orthoN} onChange={(e) => setOrthoN(Number(e.target.value))} placeholder="n" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.1" dir="ltr" value={orthoX} onChange={(e) => setOrthoX(e.target.value)} placeholder="x" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'elliptic' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">المعامل الإهليلجي k ∈ [0, 1)</label>
                <input type="number" step="0.05" min={0} max={0.99} dir="ltr" value={ellK} onChange={(e) => setEllK(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'lambert' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">المتغير x في W(x)·e^W(x) = x (x ≥ -1/e)</label>
                <input type="number" step="0.1" dir="ltr" value={lamX} onChange={(e) => setLamX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'hyper' && (
              <div className="grid grid-cols-4 gap-2">
                <input type="number" step="0.5" dir="ltr" value={hypA} onChange={(e) => setHypA(e.target.value)} placeholder="a" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" step="0.5" dir="ltr" value={hypB} onChange={(e) => setHypB(e.target.value)} placeholder="b" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" step="0.5" dir="ltr" value={hypC} onChange={(e) => setHypC(e.target.value)} placeholder="c" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" step="0.1" dir="ltr" value={hypZ} onChange={(e) => setHypZ(e.target.value)} placeholder="z" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'series' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الحد العام aₙ بدلالة n (مثال: 1/(n^2) أو (-1)^n/n)</label>
                <input type="text" dir="ltr" value={serExpr} onChange={(e) => setSerExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'prime_li' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الحد الأعلى x (حتى 200,000)</label>
                <input type="number" min={10} max={200000} dir="ltr" value={liX} onChange={(e) => setLiX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب الدالة الخاصة
            </button>
          </div>

          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              className="w-full h-[280px] rounded-xl border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين الدوال الخاصة والتحليل الكلاسيكي"
        laws={[
          { title: 'المعادلة الدالية لدالة زيتا', formula: 'ζ(s) = 2ˢ πˢ⁻¹ sin(πs/2) Γ(1-s) ζ(1-s)', note: 'الامتداد التحليلي الذي يفسر قيماً مثل ζ(-1) = -1/12.' },
          { title: 'تقريب ستيرلنغ وعلاقة جاما', formula: 'Γ(z+1) = z·Γ(z) ,  B(a,b) = Γ(a)Γ(b)/Γ(a+b)', note: 'تعميم المضروب إلى الأعداد الحقيقية والمركبة.' },
          { title: 'التكامل اللوغاريتمي لأعداد الأولية', formula: 'Li(x) = ∫₂ˣ dt / ln(t)  ~  π(x)', note: 'أدق تقريب كلاسيكي لعدد الأعداد الأولية الأصغر من x.' },
        ]}
      />
    </div>
  );
};
