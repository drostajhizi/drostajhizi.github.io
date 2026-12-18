import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveLagrangeInterpolation,
  solveMatrixRrefLu,
  solveODE_RK4,
  solveQuadratureComparison,
  solveRootFinder,
  solveSymbolicDerivative,
  type RootIterationRow,
} from '../utils/advancedMathEngine';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface AdvAlgebraModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type AdvTab = 'symbolic' | 'roots' | 'ode' | 'rref' | 'quadrature' | 'lagrange';

export const AdvAlgebraModule: React.FC<AdvAlgebraModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<AdvTab>('symbolic');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 1. Symbolic Derivative
  const [symExpr, setSymExpr] = useState('x^3 * sin(x) + ln(x^2 + 1)');
  const [symX, setSymX] = useState('1.5');
  const [symDerivExpr, setSymDerivExpr] = useState<string | null>(null);

  // 2. Root Finder
  const [rootExpr, setRootExpr] = useState('x^3 - 2*x - 5');
  const [rootX0, setRootX0] = useState('2');
  const [rootX1, setRootX1] = useState('3');
  const [rootMethod, setRootMethod] = useState<'newton' | 'secant'>('newton');
  const [rootRows, setRootRows] = useState<RootIterationRow[]>([]);

  // 3. ODE RK4
  const [odeExpr, setOdeExpr] = useState('x - y');
  const [odeX0, setOdeX0] = useState('0');
  const [odeY0, setOdeY0] = useState('1');
  const [odeXEnd, setOdeXEnd] = useState('3');
  const [odeSteps, setOdeSteps] = useState('24');
  const [odePoints, setOdePoints] = useState<Array<{ x: number; y: number }>>([]);
  const [eulerPoints, setEulerPoints] = useState<Array<{ x: number; y: number }>>([]);

  // 4. RREF & LU
  const [matSize, setMatSize] = useState<2 | 3 | 4>(3);
  const [matGrid, setMatGrid] = useState<number[][]>([
    [2, 1, -1, 0],
    [-3, -1, 2, 1],
    [-2, 1, 2, 3],
    [1, 0, 1, 2],
  ]);

  // 5. Quadrature Comparison
  const [quadExpr, setQuadExpr] = useState('exp(-x^2)');
  const [quadA, setQuadA] = useState('0');
  const [quadB, setQuadB] = useState('2');
  const [quadN, setQuadN] = useState('10');

  // 6. Lagrange Interpolation
  const [ptsInput, setPtsInput] = useState('0,1 ; 1,2 ; 2,5 ; 3,10');
  const [lagEvalX, setLagEvalX] = useState('1.5');
  const [lagData, setLagData] = useState<{
    pts: Array<{ x: number; y: number }>;
    coeffs: number[];
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parsePoints = (raw: string): Array<{ x: number; y: number }> => {
    const parts = raw
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    const pts = parts.map((p) => {
      const [xs, ys] = p.split(',').map((v) => Number(v.trim()));
      if (!Number.isFinite(xs) || !Number.isFinite(ys)) {
        throw new Error('صيغة النقاط غير صالحة. استخدم: x1,y1 ; x2,y2');
      }
      return { x: xs, y: ys };
    });
    return pts;
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 500;
    const h = canvas.clientHeight || 280;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const drawAxes = (xMin: number, xMax: number, yMin: number, yMax: number) => {
      const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
      const toY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo((w / 8) * i, 0);
        ctx.lineTo((w / 8) * i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (h / 6) * i);
        ctx.lineTo(w, (h / 6) * i);
        ctx.stroke();
      }

      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.4)' : 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 1.4;
      if (yMin <= 0 && yMax >= 0) {
        const y0 = toY(0);
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.lineTo(w, y0);
        ctx.stroke();
      }
      if (xMin <= 0 && xMax >= 0) {
        const x0 = toX(0);
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0, h);
        ctx.stroke();
      }
      return { toX, toY };
    };

    if (tab === 'symbolic' || tab === 'quadrature') {
      const targetExpr = tab === 'symbolic' ? symExpr : quadExpr;
      const { toX, toY } = drawAxes(-4, 4, -5, 5);
      const plotFn = (fnStr: string, color: string, dashed = false) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        let st = false;
        for (let px = 0; px <= w; px += 2) {
          const x = -4 + (px / w) * 8;
          try {
            const y = evaluateExpression(fnStr, { x }, 'RAD');
            if (!Number.isFinite(y) || Math.abs(y) > 12) {
              st = false;
              continue;
            }
            const py = toY(y);
            if (!st) {
              ctx.moveTo(px, py);
              st = true;
            } else {
              ctx.lineTo(px, py);
            }
          } catch {
            st = false;
          }
        }
        ctx.stroke();
        ctx.restore();
      };

      if (tab === 'quadrature') {
        const a = Number(quadA) || 0;
        const b = Number(quadB) || 2;
        const yZero = toY(0);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.beginPath();
        ctx.moveTo(toX(a), yZero);
        for (let k = 0; k <= 80; k++) {
          const x = a + (k / 80) * (b - a);
          try {
            const y = evaluateExpression(targetExpr, { x }, 'RAD');
            if (Number.isFinite(y)) ctx.lineTo(toX(x), toY(y));
          } catch {
            // ignore
          }
        }
        ctx.lineTo(toX(b), yZero);
        ctx.closePath();
        ctx.fill();
      }

      plotFn(targetExpr, '#0EA5E9');
      if (tab === 'symbolic' && symDerivExpr) {
        plotFn(symDerivExpr, '#F59E0B', true);
      }
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#0EA5E9';
      ctx.fillText('f(x)', 12, 20);
      if (tab === 'symbolic' && symDerivExpr) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillText("f'(x) (مشتقة رمزية)", 54, 20);
      }
    } else if (tab === 'roots') {
      const xs = rootRows.map((r) => r.x);
      const center = xs.length ? xs[xs.length - 1] : Number(rootX0) || 2;
      const xMin = center - 3;
      const xMax = center + 3;
      const { toX, toY } = drawAxes(xMin, xMax, -6, 6);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let st = false;
      for (let px = 0; px <= w; px += 2) {
        const x = xMin + (px / w) * (xMax - xMin);
        try {
          const y = evaluateExpression(rootExpr, { x }, 'RAD');
          if (!Number.isFinite(y) || Math.abs(y) > 20) {
            st = false;
            continue;
          }
          const py = toY(y);
          if (!st) {
            ctx.moveTo(px, py);
            st = true;
          } else {
            ctx.lineTo(px, py);
          }
        } catch {
          st = false;
        }
      }
      ctx.stroke();

      rootRows.slice(0, 6).forEach((row, idx) => {
        const px = toX(row.x);
        const py = toY(Math.max(-5.5, Math.min(5.5, row.fx)));
        ctx.fillStyle = idx === rootRows.length - 1 ? '#10B981' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(px, py, idx === rootRows.length - 1 ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tab === 'ode') {
      const x0 = Number(odeX0) || 0;
      const xEnd = Number(odeXEnd) || 3;
      const minX = Math.min(x0, xEnd) - 0.3;
      const maxX = Math.max(x0, xEnd) + 0.3;
      const allY = [...odePoints.map((p) => p.y), ...eulerPoints.map((p) => p.y), -2, 4];
      const minY = Math.min(...allY) - 0.8;
      const maxY = Math.max(...allY) + 0.8;
      const { toX, toY } = drawAxes(minX, maxX, minY, maxY);

      // Slope field grid
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.4)';
      ctx.lineWidth = 1.1;
      for (let gx = 0; gx <= 12; gx++) {
        for (let gy = 0; gy <= 8; gy++) {
          const sx = minX + (gx / 12) * (maxX - minX);
          const sy = minY + (gy / 8) * (maxY - minY);
          try {
            const slope = evaluateExpression(odeExpr, { x: sx, y: sy }, 'RAD');
            if (!Number.isFinite(slope)) continue;
            const angle = Math.atan(slope);
            const len = 8;
            const px = toX(sx);
            const py = toY(sy);
            ctx.beginPath();
            ctx.moveTo(px - len * Math.cos(angle), py + len * Math.sin(angle));
            ctx.lineTo(px + len * Math.cos(angle), py - len * Math.sin(angle));
            ctx.stroke();
          } catch {
            // ignore
          }
        }
      }

      if (eulerPoints.length > 1) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        eulerPoints.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (odePoints.length > 1) {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        odePoints.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        });
        ctx.stroke();
      }
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText('RK4 Trajectory', 12, 20);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText('Euler', 125, 20);
    } else if (tab === 'lagrange' && lagData) {
      const xs = lagData.pts.map((p) => p.x);
      const ys = lagData.pts.map((p) => p.y);
      const minX = Math.min(...xs) - 1;
      const maxX = Math.max(...xs) + 1;
      const minY = Math.min(...ys, 0) - 1.5;
      const maxY = Math.max(...ys, 1) + 1.5;
      const { toX, toY } = drawAxes(minX, maxX, minY, maxY);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 2) {
        const x = minX + (px / w) * (maxX - minX);
        const y = lagData.coeffs.reduce((acc, c, k) => acc + c * Math.pow(x, k), 0);
        const py = toY(y);
        if (px === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      lagData.pts.forEach((pt) => {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(toX(pt.x), toY(pt.y), 5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('اضغط "حساب وتحليل" لعرض تفكيك RREF / LU الكامل أدناه.', 24, h / 2);
    }
  }, [
    eulerPoints,
    isDark,
    lagData,
    odeExpr,
    odePoints,
    odeX0,
    odeXEnd,
    quadA,
    quadB,
    quadExpr,
    rootExpr,
    rootRows,
    rootX0,
    symDerivExpr,
    symExpr,
    tab,
  ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleSolve = () => {
    setError(null);
    try {
      if (tab === 'symbolic') {
        const res = solveSymbolicDerivative(symExpr, Number(symX) || 0, rounding);
        setSymDerivExpr(res.d1Expr);
        setSolution(res);
        onRecordHistory('الاشتقاق الرمزي', symExpr, res.banner);
      } else if (tab === 'roots') {
        const res = solveRootFinder(
          rootExpr,
          Number(rootX0) || 0,
          Number(rootX1) || 1,
          rootMethod,
          25,
          rounding
        );
        setRootRows(res.rows);
        setSolution(res);
        onRecordHistory('إيجاد الجذور', rootExpr, res.banner);
      } else if (tab === 'ode') {
        const res = solveODE_RK4(
          odeExpr,
          Number(odeX0) || 0,
          Number(odeY0) || 0,
          Number(odeXEnd) || 2,
          Number(odeSteps) || 20,
          rounding
        );
        setOdePoints(res.points);
        setEulerPoints(res.eulerPoints);
        setSolution(res);
        onRecordHistory('معادلات تفاضلية RK4', odeExpr, res.banner);
      } else if (tab === 'rref') {
        const sub = matGrid.slice(0, matSize).map((r) => r.slice(0, matSize));
        const res = solveMatrixRrefLu(sub, rounding);
        setSolution(res);
        onRecordHistory('تفكيك RREF و LU', `${matSize}×${matSize}`, res.banner);
      } else if (tab === 'quadrature') {
        const res = solveQuadratureComparison(
          quadExpr,
          Number(quadA) || 0,
          Number(quadB) || 1,
          Number(quadN) || 10,
          rounding
        );
        setSolution(res);
        onRecordHistory('التكامل العددي غاوس/سمبسون', quadExpr, res.banner);
      } else {
        const pts = parsePoints(ptsInput);
        const res = solveLagrangeInterpolation(pts, Number(lagEvalX) || 0, rounding);
        setLagData({ pts, coeffs: res.coeffs });
        setSolution(res);
        onRecordHistory('استيفاء لاغرانج', ptsInput, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من المدخلات الرياضية.');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `mathpro-advanced-${tab}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
          {[
            { id: 'symbolic' as const, label: 'الاشتقاق الرمزي f\'(x)' },
            { id: 'roots' as const, label: 'جذور نيوتن-رافسون' },
            { id: 'ode' as const, label: 'المعادلات التفاضلية RK4' },
            { id: 'rref' as const, label: 'تفكيك RREF و LU' },
            { id: 'quadrature' as const, label: 'تكامل غاوس-ليجيندر' },
            { id: 'lagrange' as const, label: 'استيفاء لاغرانج' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSolution(null);
                setError(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-4">
            {tab === 'symbolic' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    الدالة f(x) للاشتقاق الرمزي المباشر
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={symExpr}
                    onChange={(e) => setSymExpr(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                  />
                </div>
                <div className="max-w-xs">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    نقطة الاختبار العددي x₀
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={symX}
                    onChange={(e) => setSymX(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
                  />
                </div>
              </>
            )}

            {tab === 'roots' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    المعادلة f(x) = 0
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={rootExpr}
                    onChange={(e) => setRootExpr(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">الطريقة</label>
                    <select
                      value={rootMethod}
                      onChange={(e) => setRootMethod(e.target.value as 'newton' | 'secant')}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold"
                    >
                      <option value="newton">نيوتن-رافسون</option>
                      <option value="secant">القاطع</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">x₀ الابتدائية</label>
                    <input type="number" step="any" value={rootX0} onChange={(e) => setRootX0(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">x₁ (للقاطع)</label>
                    <input type="number" step="any" value={rootX1} onChange={(e) => setRootX1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              </>
            )}

            {tab === 'ode' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    المعادلة التفاضلية dy/dx = f(x, y)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={odeExpr}
                    onChange={(e) => setOdeExpr(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">x₀</label>
                    <input type="number" step="any" value={odeX0} onChange={(e) => setOdeX0(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">y(x₀)</label>
                    <input type="number" step="any" value={odeY0} onChange={(e) => setOdeY0(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">x النهاية</label>
                    <input type="number" step="any" value={odeXEnd} onChange={(e) => setOdeXEnd(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الخطوات</label>
                    <input type="number" min={4} max={200} value={odeSteps} onChange={(e) => setOdeSteps(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-math text-sm" />
                  </div>
                </div>
              </>
            )}

            {tab === 'rref' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  {([2, 3, 4] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setMatSize(sz)}
                      className={`rounded-lg px-3 py-1.5 font-math text-xs font-semibold border ${
                        matSize === sz
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500'
                      }`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
                <div dir="ltr" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}>
                  {Array.from({ length: matSize }).map((_, rIdx) =>
                    Array.from({ length: matSize }).map((__, cIdx) => (
                      <input
                        key={`${rIdx}-${cIdx}`}
                        type="number"
                        step="any"
                        value={matGrid[rIdx][cIdx]}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          setMatGrid((prev) =>
                            prev.map((row, i) => (i === rIdx ? row.map((cell, j) => (j === cIdx ? v : cell)) : row))
                          );
                        }}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-center font-math text-xs"
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'quadrature' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    الدالة f(x) للتكامل العددي
                  </label>
                  <input type="text" dir="ltr" value={quadExpr} onChange={(e) => setQuadExpr(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">من (a)</label>
                    <input type="number" step="any" value={quadA} onChange={(e) => setQuadA(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">إلى (b)</label>
                    <input type="number" step="any" value={quadB} onChange={(e) => setQuadB(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">التقسيمات (n)</label>
                    <input type="number" min={2} max={200} value={quadN} onChange={(e) => setQuadN(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              </>
            )}

            {tab === 'lagrange' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    النقاط (مفصولة بـ ; مثلاً 0,1 ; 1,2 ; 2,5)
                  </label>
                  <input type="text" dir="ltr" value={ptsInput} onChange={(e) => setPtsInput(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm" />
                </div>
                <div className="max-w-xs">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">تقدير P(x) عند x =</label>
                  <input type="number" step="any" value={lagEvalX} onChange={(e) => setLagEvalX(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                </div>
              </>
            )}

            <button
              type="button"
              onClick={handleSolve}
              className="rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              حساب وتحليل
            </button>
          </div>

          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                التمثيل البياني والتقارب اللحظي
              </span>
              <button
                type="button"
                onClick={exportPng}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <canvas ref={canvasRef} className="w-full h-[270px] block" />
            </div>
          </div>
        </div>

        {tab === 'roots' && rootRows.length > 0 && (
          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table dir="ltr" className="w-full text-xs font-math text-left tabular-nums">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500">
                <tr>
                  <th className="px-3 py-2">Iter</th>
                  <th className="px-3 py-2">x_k</th>
                  <th className="px-3 py-2">f(x_k)</th>
                  <th className="px-3 py-2">Slope</th>
                  <th className="px-3 py-2">|Δx|</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rootRows.map((row) => (
                  <tr key={row.iter}>
                    <td className="px-3 py-1.5 font-bold">{row.iter}</td>
                    <td className="px-3 py-1.5 text-sky-600 dark:text-sky-400">{fmtNum(row.x, rounding)}</td>
                    <td className="px-3 py-1.5">{fmtNum(row.fx, rounding)}</td>
                    <td className="px-3 py-1.5">{fmtNum(row.dfx, rounding)}</td>
                    <td className="px-3 py-1.5 text-emerald-600 dark:text-emerald-400">{fmtNum(row.step, rounding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين التحليل العددي والرمزي"
        laws={[
          { title: 'تكرار نيوتن-رافسون', formula: "xₙ₊₁ = xₙ - f(xₙ) / f'(xₙ)", note: 'تقارب تربيعي سريع عند الابتعاد عن القمم' },
          { title: 'رونج-كوتا RK4', formula: 'yₙ₊₁ = yₙ + (h/6)(k₁ + 2k₂ + 2k₃ + k₄)', note: 'دقة محلية من الرتبة الخامسة O(h⁵)' },
          { title: 'تفكيك المصفوفة LU', formula: 'A = L · U  |  det(A) = ∏ uᵢᵢ', note: 'يحوّل حل الأنظمة الخطية إلى تعويض أمامي وخلفي' },
        ]}
      />
    </div>
  );
};
