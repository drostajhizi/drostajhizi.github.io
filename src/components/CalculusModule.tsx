import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, solveCalculus, solveTaylorExpansion } from '../utils/mathEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface CalculusModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const CalculusModule: React.FC<CalculusModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [op, setOp] = useState<'derivative' | 'integral' | 'limit' | 'taylor'>('derivative');
  const [expr, setExpr] = useState('x^3 - 3*x^2 + 2*x');
  const [pointX, setPointX] = useState('2');
  const [lowerA, setLowerA] = useState('0');
  const [upperB, setUpperB] = useState('3');
  const [taylorCenter, setTaylorCenter] = useState('0');
  const [taylorEval, setTaylorEval] = useState('0.5');
  const [taylorDeg, setTaylorDeg] = useState('4');
  const [riemannN, setRiemannN] = useState(12);
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animPhase, setAnimPhase] = useState(0);
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!animPlaying) return;
    let raf = 0;
    const tick = () => {
      setAnimPhase((p) => (p + 0.025) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animPlaying]);

  const evalSafe = useCallback((fExpr: string, x: number) => {
    try {
      return evaluateExpression(fExpr, { x }, 'RAD');
    } catch {
      return NaN;
    }
  }, []);

  const drawCalculusCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 460;
    const h = canvas.clientHeight || 280;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Coordinate window
    const cx = w / 2;
    const cy = h / 2;
    const xRange = 6;
    const yRange = 8;
    const toPxX = (x: number) => cx + (x / xRange) * (w * 0.45);
    const toPxY = (y: number) => cy - (y / yRange) * (h * 0.42);

    // Grid & Axes
    ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.4)' : 'rgba(15,23,42,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Draw integral shaded area & Riemann rectangles
    if (op === 'integral') {
      const a = Number(lowerA) || 0;
      const b = Number(upperB) || 3;
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      const rectCount = Math.max(2, riemannN);
      const dx = (end - start) / rectCount;

      for (let i = 0; i < rectCount; i++) {
        const xm = start + (i + 0.5) * dx;
        const ym = evalSafe(expr, xm);
        if (!Number.isFinite(ym)) continue;
        const x1 = toPxX(start + i * dx);
        const x2 = toPxX(start + (i + 1) * dx);
        const yZero = toPxY(0);
        const yTop = toPxY(ym);
        ctx.fillStyle = ym >= 0 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.2)';
        ctx.strokeStyle = ym >= 0 ? '#10B981' : '#F43F5E';
        ctx.lineWidth = 1;
        ctx.fillRect(x1, Math.min(yZero, yTop), Math.max(1, x2 - x1), Math.abs(yTop - yZero));
        ctx.strokeRect(x1, Math.min(yZero, yTop), Math.max(1, x2 - x1), Math.abs(yTop - yZero));
      }
    }

    // Main f(x) curve
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= w; px += 1.5) {
      const x = ((px - cx) / (w * 0.45)) * xRange;
      const y = evalSafe(expr, x);
      if (!Number.isFinite(y) || Math.abs(y) > yRange * 2.5) {
        started = false;
        continue;
      }
      const py = toPxY(y);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Mode-specific geometric animations
    if (op === 'derivative') {
      const x0 = Number(pointX) || 0;
      const y0 = evalSafe(expr, x0);
      const slope = (evalSafe(expr, x0 + 1e-4) - evalSafe(expr, x0 - 1e-4)) / 2e-4;
      const hOsc = 0.25 + 1.4 * Math.abs(Math.sin(animPhase));
      const x1 = x0 + hOsc;
      const y1 = evalSafe(expr, x1);

      if (Number.isFinite(y0) && Number.isFinite(slope)) {
        // Exact tangent line
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(toPxX(-xRange), toPxY(y0 + slope * (-xRange - x0)));
        ctx.lineTo(toPxX(xRange), toPxY(y0 + slope * (xRange - x0)));
        ctx.stroke();

        // Animated Secant line approaching tangent
        if (Number.isFinite(y1)) {
          const secSlope = (y1 - y0) / (x1 - x0);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(toPxX(-xRange), toPxY(y0 + secSlope * (-xRange - x0)));
          ctx.lineTo(toPxX(xRange), toPxY(y0 + secSlope * (xRange - x0)));
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#10B981';
          ctx.beginPath();
          ctx.arc(toPxX(x1), toPxY(y1), 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toPxX(x0), toPxY(y0), 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (op === 'limit') {
      const c = Number(pointX) || 0;
      const delta = 0.1 + 1.2 * (1 - Math.abs(Math.sin(animPhase)));
      const yL = evalSafe(expr, c - delta);
      const yR = evalSafe(expr, c + delta);
      const yC = (evalSafe(expr, c - 1e-4) + evalSafe(expr, c + 1e-4)) / 2;

      if (Number.isFinite(yC)) {
        ctx.strokeStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toPxX(c), toPxY(yC), 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (Number.isFinite(yL)) {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(toPxX(c - delta), toPxY(yL), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Number.isFinite(yR)) {
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(toPxX(c + delta), toPxY(yR), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (op === 'taylor') {
      const a = Number(taylorCenter) || 0;
      const deg = Math.max(1, Math.min(6, Math.round(Number(taylorDeg) || 3)));
      const derivAtA = (n: number): number => {
        if (n === 0) return evalSafe(expr, a);
        const hStep = 0.01;
        // Finite central difference approximation up to order 6 cleanly
        let sum = 0;
        const binom = (k: number) => {
          let r = 1;
          for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i;
          return r;
        };
        for (let k = 0; k <= n; k++) {
          const sign = k % 2 === 0 ? 1 : -1;
          sum += sign * binom(k) * evalSafe(expr, a + (n / 2 - k) * hStep);
        }
        return sum / Math.pow(hStep, n);
      };
      const taylorCoeffs: number[] = [];
      let fact = 1;
      for (let k = 0; k <= Math.min(4, deg); k++) {
        if (k > 0) fact *= k;
        taylorCoeffs.push(derivAtA(k) / fact);
      }
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      let st = false;
      for (let px = 0; px <= w; px += 2) {
        const x = ((px - cx) / (w * 0.45)) * xRange;
        let yt = 0;
        for (let k = 0; k < taylorCoeffs.length; k++) {
          yt += taylorCoeffs[k] * Math.pow(x - a, k);
        }
        if (!Number.isFinite(yt) || Math.abs(yt) > yRange * 2.5) {
          st = false;
          continue;
        }
        const py = toPxY(yt);
        if (!st) {
          ctx.moveTo(px, py);
          st = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [animPhase, evalSafe, expr, lowerA, op, pointX, riemannN, taylorCenter, taylorDeg, upperB]);

  useEffect(() => {
    drawCalculusCanvas();
  }, [drawCalculusCanvas]);

  const handleSolve = () => {
    setError(null);
    try {
      if (op === 'taylor') {
        const res = solveTaylorExpansion(
          expr,
          Number(taylorCenter) || 0,
          Number(taylorEval) || 0.5,
          Number(taylorDeg) || 4,
          rounding
        );
        setSolution(res);
        onRecordHistory('متسلسلة تايلور', `${expr} @ a=${taylorCenter}`, res.banner);
        return;
      }
      const res = solveCalculus(
        expr,
        op,
        Number(pointX),
        Number(lowerA),
        Number(upperB),
        rounding
      );
      setSolution(res);
      onRecordHistory(
        op === 'derivative' ? 'اشتقاق' : op === 'integral' ? 'تكامل محدد' : 'نهايات',
        expr,
        res.banner
      );
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'صيغة الدالة غير صحيحة');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-calculus-${op}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide">
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
        {[
          { id: 'derivative' as const, label: "المشتقة والمماس f'(x)" },
          { id: 'integral' as const, label: 'التكامل ومجموع ريمان ∫' },
          { id: 'limit' as const, label: 'النهايات والتقارب lim x→c' },
          { id: 'taylor' as const, label: 'متسلسلة تايلور وماكلورين' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setOp(t.id);
              setSolution(null);
              setError(null);
              if (t.id === 'taylor' && expr === 'x^3 - 3*x^2 + 2*x') {
                setExpr('exp(x)');
              }
            }}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              op === t.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                الدالة f(x) (يدعم: x^n, sin(x), cos(x), exp(x), ln(x), sqrt(x))
              </label>
              <input
                type="text"
                dir="ltr"
                value={expr}
                onChange={(e) => setExpr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm focus:border-sky-500 focus:outline-none"
              />
            </div>

            {op === 'taylor' ? (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">المركز (a)</label>
                  <input type="number" step="any" value={taylorCenter} onChange={(e) => setTaylorCenter(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">عند (x)</label>
                  <input type="number" step="any" value={taylorEval} onChange={(e) => setTaylorEval(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">الدرجة (1-6)</label>
                  <input type="number" min={1} max={6} value={taylorDeg} onChange={(e) => setTaylorDeg(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                </div>
              </div>
            ) : op !== 'integral' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  {op === 'derivative' ? 'عند النقطة x₀ =' : 'تقترب x من c ='}
                </label>
                <input
                  type="number"
                  step="any"
                  value={pointX}
                  onChange={(e) => setPointX(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">من (a)</label>
                    <input type="number" step="any" value={lowerA} onChange={(e) => setLowerA(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">إلى (b)</label>
                    <input type="number" step="any" value={upperB} onChange={(e) => setUpperB(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                    <span>عدد مستطيلات ريمان (n)</span>
                    <span className="font-math font-bold text-sky-600 dark:text-sky-400">{riemannN}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    value={riemannN}
                    onChange={(e) => setRiemannN(Number(e.target.value))}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSolve}
              className="flex-1 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              حساب والتحليل الكامل
            </button>
            {(op === 'derivative' || op === 'limit') && (
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{animPlaying ? 'إيقاف الحركة' : 'تحريك'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setExpr('sin(x)/x');
                setOp('limit');
                setPointX('0');
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              sin(x)/x
            </button>
          </div>
        </div>

        {/* Live Animated Calculus Canvas */}
        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[280px]">
          <canvas ref={canvasRef} className="w-full h-full block min-h-[280px]" />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {op === 'derivative'
              ? 'تقارب القاطع نحو المماس (h → 0)'
              : op === 'integral'
                ? `مجموع ريمان (${riemannN} مستطيلاً)`
                : op === 'limit'
                  ? 'تقارب النهاية من اليمين واليسار'
                  : 'مقارنة f(x) مع تقريب تايلور'}
          </div>
          <button
            type="button"
            onClick={exportPng}
            className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-sky-600"
          >
            <Download className="w-3 h-3" />
            <span>PNG</span>
          </button>
        </div>
      </div>

      <SolutionView solution={solution} error={error} />

      <LawStrip
        heading="قوانين ونظريات التفاضل والتكامل"
        laws={[
          {
            title: 'تعريف المشتقة بالنهاية',
            formula: "f'(x) = lim(h→0) [f(x + h) - f(x)] / h",
            note: 'يمثل هندسياً ميل المماس للمنحنى عند النقطة x.',
          },
          {
            title: 'قاعدة السلسلة والتجزيء',
            formula: "[f(g(x))]' = f'(g(x))·g'(x)  |  ∫u dv = uv - ∫v du",
            note: 'أساس اشتقاق الدوال المركبة وتكامل حاصل الضرب.',
          },
          {
            title: 'تقريب متسلسلة تايلور',
            formula: 'f(x) ≈ ∑ [f⁽ⁿ⁾(a) / n!] · (x - a)ⁿ',
            note: 'كلما زادت درجة الكثير حدود اقترب المنحنى البرتقالي من الدالة الأصلية.',
          },
        ]}
      />
    </div>
  );
};
