import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveCubicEquation,
  solveInequality,
  solvePolynomialN,
  solveQuadraticEquation,
  solveSystem2x2,
  solveSystem3x3,
  type InequalitySign,
} from '../utils/mathEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface EquationsModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type EqTab = 'deg2' | 'deg3' | 'degn' | 'sys2' | 'sys3' | 'ineq';

export const EquationsModule: React.FC<EquationsModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<EqTab>('deg2');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [q2, setQ2] = useState({ a: '1', b: '-5', c: '6' });
  const [q3, setQ3] = useState({ a: '1', b: '-6', c: '11', d: '-6' });
  const [coeffsN, setCoeffsN] = useState('1, -10, 35, -50, 24');
  const [s2, setS2] = useState({ a1: '2', b1: '3', c1: '13', a2: '5', b2: '-1', c2: '7' });
  const [s3, setS3] = useState<string[][]>([
    ['1', '1', '1', '6'],
    ['2', '-1', '1', '3'],
    ['1', '2', '-1', '2'],
  ]);
  const [ineq, setIneq] = useState<{ a: string; b: string; c: string; sign: InequalitySign }>({
    a: '1',
    b: '-5',
    c: '6',
    sign: '>=',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawEquationVisual = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 440;
    const h = canvas.clientHeight || 280;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cx = w / 2;
    const cy = h / 2;
    const xRange = 8;
    const yRange = 12;
    const toPxX = (x: number) => cx + (x / xRange) * (w * 0.45);
    const toPxY = (y: number) => cy - (y / yRange) * (h * 0.42);

    // Axes
    ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.4)' : 'rgba(15,23,42,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    const evalPoly = (coeffs: number[], x: number) =>
      coeffs.reduce((acc, coef) => acc * x + coef, 0);

    const plotFn = (fn: (x: number) => number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= w; px += 1.5) {
        const x = ((px - cx) / (w * 0.45)) * xRange;
        const y = fn(x);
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
    };

    if (tab === 'deg2' || tab === 'ineq') {
      const a = Number(tab === 'deg2' ? q2.a : ineq.a) || 0;
      const b = Number(tab === 'deg2' ? q2.b : ineq.b) || 0;
      const c = Number(tab === 'deg2' ? q2.c : ineq.c) || 0;
      const f = (x: number) => a * x * x + b * x + c;

      if (tab === 'ineq') {
        // Shade valid interval region along X-axis
        ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(5, 150, 105, 0.14)';
        for (let px = 0; px < w; px += 3) {
          const x = ((px - cx) / (w * 0.45)) * xRange;
          const val = f(x);
          const ok =
            ineq.sign === '>'
              ? val > 0
              : ineq.sign === '>='
                ? val >= 0
                : ineq.sign === '<'
                  ? val < 0
                  : val <= 0;
          if (ok) ctx.fillRect(px, 0, 3, h);
        }
      }

      plotFn(f, '#38BDF8');

      // Highlight real roots
      const disc = b * b - 4 * a * c;
      if (Math.abs(a) > 1e-12 && disc >= 0) {
        const roots = [(-b + Math.sqrt(disc)) / (2 * a), (-b - Math.sqrt(disc)) / (2 * a)];
        ctx.fillStyle = '#F59E0B';
        for (const r of roots) {
          if (Math.abs(r) <= xRange) {
            ctx.beginPath();
            ctx.arc(toPxX(r), cy, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else if (tab === 'deg3') {
      const a = Number(q3.a) || 0;
      const b = Number(q3.b) || 0;
      const c = Number(q3.c) || 0;
      const d = Number(q3.d) || 0;
      plotFn((x) => a * x * x * x + b * x * x + c * x + d, '#38BDF8');
    } else if (tab === 'degn') {
      const coeffs = coeffsN
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n));
      if (coeffs.length >= 2) {
        plotFn((x) => evalPoly(coeffs, x), '#38BDF8');
      }
    } else if (tab === 'sys2') {
      const a1 = Number(s2.a1) || 0;
      const b1 = Number(s2.b1) || 0;
      const c1 = Number(s2.c1) || 0;
      const a2 = Number(s2.a2) || 0;
      const b2 = Number(s2.b2) || 0;
      const c2 = Number(s2.c2) || 0;

      if (Math.abs(b1) > 1e-12) plotFn((x) => (c1 - a1 * x) / b1, '#38BDF8');
      if (Math.abs(b2) > 1e-12) plotFn((x) => (c2 - a2 * x) / b2, '#10B981');

      const det = a1 * b2 - a2 * b1;
      if (Math.abs(det) > 1e-12) {
        const ix = (c1 * b2 - c2 * b1) / det;
        const iy = (a1 * c2 - a2 * c1) / det;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toPxX(ix), toPxY(iy), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#FDE68A' : '#B45309';
        ctx.fillText(`(${ix.toFixed(2)}, ${iy.toFixed(2)})`, toPxX(ix) + 8, toPxY(iy) - 8);
      }
    } else if (tab === 'sys3') {
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.textAlign = 'center';
      ctx.fillText('3×3 Linear System · Plane Intersection', cx, cy - 10);
      const det3x3 = s3.map((row) => row.map((v) => Number(v) || 0));
      const labels = ['x', 'y', 'z'];
      const vals = [det3x3[0][3], det3x3[1][3], det3x3[2][3]];
      const maxB = Math.max(1, ...vals.map((v) => Math.abs(v)));
      vals.forEach((v, i) => {
        const barW = (Math.abs(v) / maxB) * 90;
        const by = cy + 20 + i * 24;
        ctx.fillStyle = i === 0 ? '#38BDF8' : i === 1 ? '#10B981' : '#F59E0B';
        ctx.fillRect(cx - barW / 2, by, barW, 14);
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.fillText(`RHS(${labels[i]}) = ${v}`, cx, by + 11);
      });
    }
  }, [coeffsN, ineq, q2, q3, s2, s3, tab]);

  useEffect(() => {
    drawEquationVisual();
  }, [drawEquationVisual]);

  const runSolve = () => {
    setError(null);
    try {
      let res: SolutionResult;
      let querySummary = '';
      if (tab === 'deg2') {
        const a = Number(q2.a);
        const b = Number(q2.b);
        const c = Number(q2.c);
        res = solveQuadraticEquation(a, b, c, rounding);
        querySummary = `${a}x² + ${b}x + ${c} = 0`;
        onRecordHistory('معادلة تربيعية', querySummary, res.banner);
      } else if (tab === 'deg3') {
        const a = Number(q3.a);
        const b = Number(q3.b);
        const c = Number(q3.c);
        const d = Number(q3.d);
        res = solveCubicEquation(a, b, c, d, rounding);
        querySummary = `${a}x³ + ${b}x² + ${c}x + ${d} = 0`;
        onRecordHistory('معادلة تكعيبية', querySummary, res.banner);
      } else if (tab === 'degn') {
        const parsed = coeffsN
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => !Number.isNaN(n));
        res = solvePolynomialN(parsed, rounding);
        querySummary = `كثيرة حدود [${parsed.join(', ')}]`;
        onRecordHistory(`معادلة درجة ${parsed.length - 1}`, querySummary, res.banner);
      } else if (tab === 'sys2') {
        res = solveSystem2x2(
          Number(s2.a1),
          Number(s2.b1),
          Number(s2.c1),
          Number(s2.a2),
          Number(s2.b2),
          Number(s2.c2),
          rounding
        );
        querySummary = `${s2.a1}x+${s2.b1}y=${s2.c1}, ${s2.a2}x+${s2.b2}y=${s2.c2}`;
        onRecordHistory('نظام خطي 2×2', querySummary, res.banner);
      } else if (tab === 'sys3') {
        const numMatrix = s3.map((row) => row.map((v) => Number(v)));
        res = solveSystem3x3(numMatrix, rounding);
        querySummary = 'نظام خطي 3×3';
        onRecordHistory('نظام خطي 3×3', querySummary, res.banner);
      } else {
        const a = Number(ineq.a) || 0;
        const b = Number(ineq.b) || 0;
        const c = Number(ineq.c) || 0;
        res = solveInequality(a, b, c, ineq.sign, rounding);
        querySummary = `${a}x² + ${b}x + ${c} ${ineq.sign} 0`;
        onRecordHistory('متباينة رياضية', querySummary, res.banner);
      }
      setSolution(res);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تأكد من صحة المدخلات');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-equation-${tab}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const tabs: Array<{ id: EqTab; label: string }> = [
    { id: 'deg2', label: 'الدرجة الثانية (ax²+bx+c=0)' },
    { id: 'deg3', label: 'الدرجة الثالثة (كاردانو)' },
    { id: 'degn', label: 'الدرجات العليا (n)' },
    { id: 'sys2', label: 'نظام معادلتين (2×2)' },
    { id: 'sys3', label: 'نظام 3 معادلات (3×3)' },
    { id: 'ineq', label: 'المتباينات (> ≥ < ≤)' },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide">
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setSolution(null);
              setError(null);
            }}
            className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            {tab === 'deg2' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {(['a', 'b', 'c'] as const).map((k) => (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {k === 'a' ? 'معامل x² (a)' : k === 'b' ? 'معامل x (b)' : 'الحد الثابت (c)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={q2[k]}
                      onChange={(e) => setQ2({ ...q2, [k]: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'deg3' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(['a', 'b', 'c', 'd'] as const).map((k) => (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {k === 'a' ? 'معامل x³ (a)' : k === 'b' ? 'معامل x² (b)' : k === 'c' ? 'معامل x (c)' : 'الثابت (d)'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={q3[k]}
                      onChange={(e) => setQ3({ ...q3, [k]: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'degn' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  أدخل معاملات كثيرة الحدود من أعلى أس إلى الحد الثابت مفصولة بفاصلة
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={coeffsN}
                  onChange={(e) => setCoeffsN(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 font-math text-sm focus:border-sky-500 focus:outline-none"
                />
              </div>
            )}

            {tab === 'sys2' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  الصيغة: a₁x + b₁y = c₁ &nbsp;·&nbsp; a₂x + b₂y = c₂
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {(['a1', 'b1', 'c1', 'a2', 'b2', 'c2'] as const).map((k) => (
                    <div key={k}>
                      <label className="block text-[11px] font-math text-slate-500 mb-1">{k}</label>
                      <input
                        type="number"
                        step="any"
                        value={s2[k]}
                        onChange={(e) => setS2({ ...s2, [k]: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'sys3' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  أدخل معاملات كل معادلة: a·x + b·y + c·z = d
                </p>
                <div className="space-y-2.5" dir="ltr">
                  {s3.map((row, rIdx) => (
                    <div key={rIdx} className="grid grid-cols-4 gap-2.5 items-center">
                      {row.map((val, cIdx) => (
                        <input
                          key={cIdx}
                          type="number"
                          step="any"
                          value={val}
                          aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                          onChange={(e) => {
                            const next = s3.map((r) => [...r]);
                            next[rIdx][cIdx] = e.target.value;
                            setS3(next);
                          }}
                          className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm focus:border-sky-500 focus:outline-none"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'ineq' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  أدخل معاملات المتباينة التربيعية أو الخطية (ضع a = 0 للخطية): ax² + bx + c {'{>, ≥, <, ≤}'} 0
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">معامل x² (a)</label>
                    <input type="number" step="any" value={ineq.a} onChange={(e) => setIneq({ ...ineq, a: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">معامل x (b)</label>
                    <input type="number" step="any" value={ineq.b} onChange={(e) => setIneq({ ...ineq, b: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">الثابت (c)</label>
                    <input type="number" step="any" value={ineq.c} onChange={(e) => setIneq({ ...ineq, c: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">إشارة التباين</label>
                    <select
                      value={ineq.sign}
                      onChange={(e) => setIneq({ ...ineq, sign: e.target.value as InequalitySign })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm font-bold"
                    >
                      <option value=">">&gt; (أكبر من)</option>
                      <option value=">=">≥ (أكبر أو يساوي)</option>
                      <option value="<">&lt; (أصغر من)</option>
                      <option value="<=">≤ (أصغر أو يساوي)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={runSolve}
              className="w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              حل المعادلة وشرح الخطوات
            </button>
          </div>
        </div>

        {/* Live Equation & Root Plot */}
        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[260px]">
          <canvas ref={canvasRef} className="w-full h-full block min-h-[260px]" />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {tab === 'sys2'
              ? 'تقاطع المستقيمين بيانياً'
              : tab === 'ineq'
                ? 'المنطقة المظللة تحقق المتباينة'
                : 'التمثيل البياني للجذور الحقيقية'}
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
        heading="قوانين المعادلات والأنظمة الخطية والمتباينات"
        laws={[
          {
            title: 'القانون العام والمميز Δ',
            formula: 'x = (-b ± √(b² - 4ac)) / (2a)  |  Δ = b² - 4ac',
            note: 'Δ > 0 جذران حقيقيان، Δ = 0 جذر مكرر، Δ < 0 جذران مركبان.',
          },
          {
            title: 'علاقات فييتا للجذور',
            formula: 'x₁ + x₂ = -b/a  |  x₁·x₂ = c/a',
            note: 'تربط بين معاملات كثيرة الحدود ومجموع وضرب جذورها.',
          },
          {
            title: 'قاعدة كرامر للأنظمة 2×2',
            formula: 'x = Dₓ / D  |  y = Dᵧ / D  (D = a₁b₂ - a₂b₁ ≠ 0)',
            note: 'يمثل الحل هندسياً نقطة تقاطع المستقيمين في المستوي.',
          },
        ]}
      />
    </div>
  );
};
