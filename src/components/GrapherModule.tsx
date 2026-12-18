import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { AngleMode, RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface GrapherModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const GrapherModule: React.FC<GrapherModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [fn1, setFn1] = useState('x^2 - 4');
  const [fn2, setFn2] = useState('x + 2');
  const [range, setRange] = useState(10);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [shadeIntegral, setShadeIntegral] = useState(true);
  const [showTangent, setShowTangent] = useState(true);
  const [tangentX, setTangentX] = useState('1');
  const [showTable, setShowTable] = useState(false);
  const [polarMode, setPolarMode] = useState(false);
  const [angleMode, setAngleMode] = useState<AngleMode>('RAD');
  const [paramA, setParamA] = useState(1);
  const [animateParam, setAnimateParam] = useState(false);
  const [hudText, setHudText] = useState('حرك المؤشر فوق المنحنى لقراءة (x, f(x), g(x)) أو اسحب للتحريك');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (!animateParam) return;
    let frame = 0;
    let dir = 1;
    const tick = () => {
      setParamA((prev) => {
        let next = prev + dir * 0.05;
        if (next >= 5) {
          next = 5;
          dir = -1;
        } else if (next <= -5) {
          next = -5;
          dir = 1;
        }
        return Number(next.toFixed(2));
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animateParam]);

  const evalSafe = useCallback(
    (expr: string, x: number): number => {
      if (!expr.trim()) return NaN;
      try {
        return evaluateExpression(expr, { x, a: paramA }, angleMode);
      } catch {
        return NaN;
      }
    },
    [angleMode, paramA]
  );

  const valueTable = useMemo(() => {
    const rows: Array<{ x: number; fx: number; gx: number; dfx: number }> = [];
    for (let x = -5; x <= 5; x += 1) {
      const fx = evalSafe(fn1, x);
      const gx = evalSafe(fn2, x);
      const dfx = (evalSafe(fn1, x + 1e-4) - evalSafe(fn1, x - 1e-4)) / 2e-4;
      rows.push({ x, fx, gx, dfx });
    }
    return rows;
  }, [evalSafe, fn1, fn2]);

  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 720;
    const h = canvas.clientHeight || 420;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const xMin = -range + offsetX;
    const xMax = range + offsetX;
    const aspect = h / w;
    const ySpan = range * aspect;
    const yMin = -ySpan + offsetY;
    const yMax = ySpan + offsetY;

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
    const toPxY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

    const rawStep = (xMax - xMin) / 10;
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const step = rawStep / pow10 >= 5 ? 5 * pow10 : rawStep / pow10 >= 2 ? 2 * pow10 : pow10;

    ctx.lineWidth = 1;
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';

    for (let gx = Math.ceil(xMin / step) * step; gx <= xMax; gx += step) {
      const px = toPxX(gx);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.07)';
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
      if (Math.abs(gx) > 1e-6) {
        ctx.fillText(Number(gx.toFixed(2)).toString(), px + 3, Math.min(h - 6, Math.max(12, toPxY(0) + 12)));
      }
    }

    for (let gy = Math.ceil(yMin / step) * step; gy <= yMax; gy += step) {
      const py = toPxY(gy);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.07)';
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
      if (Math.abs(gy) > 1e-6) {
        ctx.fillText(Number(gy.toFixed(2)).toString(), Math.min(w - 28, Math.max(4, toPxX(0) + 5)), py - 4);
      }
    }

    // Main Axes
    ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.5;
    const axisY = toPxY(0);
    const axisX = toPxX(0);
    ctx.beginPath();
    ctx.moveTo(0, axisY);
    ctx.lineTo(w, axisY);
    ctx.moveTo(axisX, 0);
    ctx.lineTo(axisX, h);
    ctx.stroke();

    // Shade integral on [-2, 2]
    if (shadeIntegral && fn1.trim()) {
      ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)';
      ctx.beginPath();
      const a = Math.max(xMin, -2);
      const b = Math.min(xMax, 2);
      ctx.moveTo(toPxX(a), axisY);
      for (let x = a; x <= b; x += (b - a) / 80) {
        const y = evalSafe(fn1, x);
        if (Number.isFinite(y)) ctx.lineTo(toPxX(x), toPxY(y));
      }
      ctx.lineTo(toPxX(b), axisY);
      ctx.closePath();
      ctx.fill();
    }

    const plotCurve = (expr: string, color: string) => {
      if (!expr.trim()) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (polarMode) {
        let started = false;
        for (let th = 0; th <= Math.PI * 4; th += 0.02) {
          const r = evalSafe(expr, th);
          if (!Number.isFinite(r) || Math.abs(r) > 500) {
            started = false;
            continue;
          }
          const px = toPxX(r * Math.cos(th));
          const py = toPxY(r * Math.sin(th));
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
        return;
      }

      let started = false;
      let prevPy = 0;
      let prevY = 0;
      for (let px = 0; px <= w; px += 1.5) {
        const x = xMin + (px / w) * (xMax - xMin);
        const y = evalSafe(expr, x);
        if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
          started = false;
          continue;
        }
        const py = toPxY(y);
        const jumpedAsymptote =
          started &&
          ((y * prevY < 0 && Math.abs(y - prevY) > ySpan * 1.4) || Math.abs(py - prevPy) > h * 0.75);
        if (!started || jumpedAsymptote) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevPy = py;
        prevY = y;
      }
      ctx.stroke();
    };

    plotCurve(fn1, '#38BDF8');
    plotCurve(fn2, '#10B981');

    // Interactive Tangent Line at tangentX
    const tx0 = Number(tangentX);
    if (!polarMode && showTangent && Number.isFinite(tx0) && fn1.trim()) {
      const y0 = evalSafe(fn1, tx0);
      const slope = (evalSafe(fn1, tx0 + 1e-4) - evalSafe(fn1, tx0 - 1e-4)) / 2e-4;
      if (Number.isFinite(y0) && Number.isFinite(slope)) {
        const yLeft = y0 + slope * (xMin - tx0);
        const yRight = y0 + slope * (xMax - tx0);
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(toPxX(xMin), toPxY(yLeft));
        ctx.lineTo(toPxX(xMax), toPxY(yRight));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toPxX(tx0), toPxY(y0), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }, [evalSafe, fn1, fn2, isDark, offsetX, offsetY, polarMode, range, shadeIntegral, showTangent, tangentX]);

  useEffect(() => {
    drawGraph();
  }, [drawGraph]);

  const analyzeFunctions = () => {
    setError(null);
    try {
      const xMin = -range + offsetX;
      const xMax = range + offsetX;
      const steps = 400;
      const dx = (xMax - xMin) / steps;

      const bisect = (targetFn: (x: number) => number, x1: number, x2: number) => {
        let a = x1;
        let b = x2;
        let fa = targetFn(a);
        for (let i = 0; i < 32; i++) {
          const mid = (a + b) / 2;
          const fm = targetFn(mid);
          if (Math.abs(fm) < 1e-9) return mid;
          if (fa * fm <= 0) b = mid;
          else {
            a = mid;
            fa = fm;
          }
        }
        return (a + b) / 2;
      };

      const roots: number[] = [];
      const extrema: Array<{ type: 'min' | 'max'; x: number; y: number }> = [];
      const intersections: Array<[number, number]> = [];
      const f = (x: number) => evalSafe(fn1, x);
      const g = (x: number) => evalSafe(fn2, x);
      const df = (x: number) => (f(x + 1e-4) - f(x - 1e-4)) / 2e-4;

      for (let i = 0; i < steps; i++) {
        const xA = xMin + i * dx;
        const xB = xA + dx;
        const fa = f(xA);
        const fb = f(xB);
        if (Number.isFinite(fa) && Number.isFinite(fb) && fa * fb <= 0 && Math.abs(fa - fb) < 25) {
          const r = bisect(f, xA, xB);
          const fr = f(r);
          if (Number.isFinite(fr) && Math.abs(fr) < 1e-2 && !roots.some((prev) => Math.abs(prev - r) < 1e-3)) {
            roots.push(r);
          }
        }

        const dfa = df(xA);
        const dfb = df(xB);
        if (Number.isFinite(dfa) && Number.isFinite(dfb) && dfa * dfb <= 0 && Math.abs(dfa - dfb) < 25) {
          const ex = bisect(df, xA, xB);
          const ey = f(ex);
          const dex = df(ex);
          if (!extrema.some((p) => Math.abs(p.x - ex) < 1e-2) && Number.isFinite(ey) && Number.isFinite(dex) && Math.abs(dex) < 5e-2) {
            extrema.push({ type: dfa > 0 ? 'max' : 'min', x: ex, y: ey });
          }
        }

        if (fn2.trim()) {
          const da = fa - g(xA);
          const db = fb - g(xB);
          if (Number.isFinite(da) && Number.isFinite(db) && da * db <= 0 && Math.abs(da - db) < 25) {
            const ix = bisect((x) => f(x) - g(x), xA, xB);
            const diff = f(ix) - g(ix);
            if (Number.isFinite(diff) && Math.abs(diff) < 1e-2 && !intersections.some(([px]) => Math.abs(px - ix) < 1e-3)) {
              intersections.push([ix, f(ix)]);
            }
          }
        }
      }

      let areaSum = 0;
      const nInt = 200;
      const hInt = 4 / nInt;
      for (let i = 0; i <= nInt; i++) {
        const w = i === 0 || i === nInt ? 1 : i % 2 === 0 ? 2 : 4;
        const val = f(-2 + i * hInt);
        if (Number.isFinite(val)) areaSum += w * val;
      }
      const integralVal = (hInt / 3) * areaSum;
      const f0 = f(0);
      const tx0 = Number(tangentX) || 0;
      const yTan = f(tx0);
      const slopeTan = df(tx0);

      const rootStr = roots.length ? roots.map((r) => fmtNum(r, rounding)).join(' ، ') : 'لا توجد جذور في النطاق المرئي';
      const extStr = extrema.length
        ? extrema
            .map(
              (e) =>
                `${e.type === 'min' ? 'صغرى' : 'عظمى'} (${fmtNum(e.x, rounding)}, ${fmtNum(e.y, rounding)})`
            )
            .join(' ، ')
        : 'لا توجد نقاط حرجة في النطاق المرئي';
      const interStr = intersections.length
        ? intersections.map(([ix, iy]) => `(${fmtNum(ix, rounding)}, ${fmtNum(iy, rounding)})`).join(' ، ')
        : 'لا توجد تقاطعات في النطاق';

      const res: SolutionResult = {
        banner: `جذور f(x): ${rootStr}${fn2.trim() ? `  |  التقاطعات: ${interStr}` : ''}`,
        metrics: [
          { label: 'المقطع الصادي f(0)', value: Number.isFinite(f0) ? fmtNum(f0, rounding) : 'غير معرف' },
          { label: `ميل المماس f'(${tx0})`, value: Number.isFinite(slopeTan) ? fmtNum(slopeTan, rounding) : 'غير معرف' },
          { label: 'التكامل ∫[-2→2] f(x)dx', value: fmtNum(integralVal, rounding) },
          { label: 'النقاط الحرجة', value: String(extrema.length) },
        ],
        steps: [
          { title: 'تحليل الجذور (تقاطع محور X)', detail: rootStr },
          { title: 'القمم والقيعان المحلية (Local Extrema)', detail: extStr },
          ...(fn2.trim() ? [{ title: 'نقاط تقاطع الدالتين f(x) = g(x)', detail: interStr }] : []),
          {
            title: `معادلة المماس عند x₀ = ${tx0}`,
            detail:
              Number.isFinite(slopeTan) && Number.isFinite(yTan)
                ? `y = ${fmtNum(slopeTan, rounding)}·(x - ${tx0}) + ${fmtNum(yTan, rounding)}`
                : 'غير معرف عند هذه النقطة (خط تقارب رأسي أو خارج المجال)',
          },
        ],
      };
      setSolution(res);
      onRecordHistory('التمثيل البياني', `f(x)=${fn1}, g(x)=${fn2}`, res.banner);
      drawGraph();
    } catch {
      setError('تحقق من صيغة الدالة الرياضية.');
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (draggingRef.current.active) {
      const dxPx = e.clientX - draggingRef.current.lastX;
      const dyPx = e.clientY - draggingRef.current.lastY;
      draggingRef.current.lastX = e.clientX;
      draggingRef.current.lastY = e.clientY;

      const xSpan = 2 * range;
      const ySpan = 2 * range * (rect.height / rect.width);
      setOffsetX((ox) => ox - (dxPx / rect.width) * xSpan);
      setOffsetY((oy) => oy + (dyPx / rect.height) * ySpan);
      return;
    }

    const xMin = -range + offsetX;
    const xMax = range + offsetX;
    const xVal = xMin + (px / rect.width) * (xMax - xMin);
    const y1 = evalSafe(fn1, xVal);
    const y2 = evalSafe(fn2, xVal);
    const deriv = (evalSafe(fn1, xVal + 1e-4) - evalSafe(fn1, xVal - 1e-4)) / 2e-4;

    setHudText(
      `x=${fmtNum(xVal, rounding)} · f(x)=${Number.isFinite(y1) ? fmtNum(y1, rounding) : '—'}${
        fn2.trim() ? ` · g(x)=${Number.isFinite(y2) ? fmtNum(y2, rounding) : '—'}` : ''
      } · f'(x)=${Number.isFinite(deriv) ? fmtNum(deriv, rounding) : '—'}  (y=${fmtNum(
        range * (rect.height / rect.width) * (1 - (2 * py) / rect.height) + offsetY,
        rounding
      )})`
    );
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-graph-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const exportTableCsv = () => {
    const header = 'x,f(x),g(x),f_prime(x)\n';
    const body = valueTable
      .map((r) => `${r.x},${r.fx},${Number.isFinite(r.gx) ? r.gx : ''},${r.dfx}`)
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mathpro-table-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div>
          <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
            الدالة الأولى f(x) (الأزرق)
          </label>
          <input
            type="text"
            dir="ltr"
            value={fn1}
            onChange={(e) => setFn1(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
            الدالة الثانية g(x) (الأخضر - اختياري)
          </label>
          <input
            type="text"
            dir="ltr"
            value={fn2}
            onChange={(e) => setFn2(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1">
            نقطة المماس x₀ (البرتقالي)
          </label>
          <input
            type="number"
            step="any"
            value={tangentX}
            onChange={(e) => setTangentX(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
            نطاق العرض (±X)
          </label>
          <input
            type="number"
            min={1}
            max={200}
            value={range}
            onChange={(e) => setRange(Math.max(1, Number(e.target.value) || 10))}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={analyzeFunctions}
          className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
        >
          تحليل الجذور والنقاط الحرجة والتقاطعات
        </button>
        <button
          type="button"
          onClick={() => setRange((r) => Math.max(1, Number((r * 0.75).toFixed(2))))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ZoomIn className="w-3.5 h-3.5" /> تكبير
        </button>
        <button
          type="button"
          onClick={() => setRange((r) => Math.min(200, Number((r * 1.33).toFixed(2))))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ZoomOut className="w-3.5 h-3.5" /> تصغير
        </button>
        <button
          type="button"
          onClick={() => {
            setRange(10);
            setOffsetX(0);
            setOffsetY(0);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <RotateCcw className="w-3.5 h-3.5" /> ضبط الأصل
        </button>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            showTable
              ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
          }`}
        >
          {showTable ? 'إخفاء جدول القيم' : 'جدول القيم'}
        </button>
        <button
          type="button"
          onClick={exportPng}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" />
          <span>PNG</span>
        </button>

        <div className="flex flex-wrap items-center gap-3 ms-auto text-xs font-medium text-slate-600 dark:text-slate-400">
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
            {(['RAD', 'DEG'] as AngleMode[]).map((am) => (
              <button
                key={am}
                type="button"
                onClick={() => {
                  setAngleMode(am);
                  if (am === 'DEG' && range < 45) setRange(180);
                  if (am === 'RAD' && range > 50) setRange(10);
                }}
                className={`rounded-md px-2 py-0.5 transition-colors ${
                  angleMode === am
                    ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {am}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={polarMode}
              onChange={(e) => {
                const next = e.target.checked;
                setPolarMode(next);
                if (next && fn1 === 'x^2 - 4') {
                  setFn1('3*cos(a*x)');
                  setFn2('');
                } else if (!next && fn1 === '3*cos(a*x)') {
                  setFn1('x^2 - 4');
                  setFn2('x + 2');
                }
              }}
              className="accent-sky-600"
            />
            الوضع القطبي r=f(x)
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showTangent}
              onChange={(e) => setShowTangent(e.target.checked)}
              className="accent-amber-500"
            />
            المماس
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={shadeIntegral}
              onChange={(e) => setShadeIntegral(e.target.checked)}
              className="accent-sky-600"
            />
            التكامل [-2, 2]
          </label>
        </div>
      </div>

      {/* Animated Parameter Slider a */}
      <div className="mb-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-2.5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <span>المعامل الحر (a) في الدوال:</span>
          <span dir="ltr" className="font-math text-sky-600 dark:text-sky-400 font-bold tabular-nums">
            a = {paramA}
          </span>
        </div>
        <input
          type="range"
          min={-5}
          max={5}
          step={0.1}
          value={paramA}
          onChange={(e) => setParamA(Number(e.target.value))}
          className="flex-1 min-w-[160px] accent-sky-600 cursor-pointer"
        />
        <button
          type="button"
          onClick={() => setAnimateParam((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
        >
          {animateParam ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{animateParam ? 'إيقاف a' : 'تحريك a'}</span>
        </button>
      </div>

      <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden h-[420px]">
        <canvas
          ref={canvasRef}
          onMouseDown={(e) => {
            draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
          }}
          onMouseUp={() => {
            draggingRef.current.active = false;
          }}
          onMouseLeave={() => {
            draggingRef.current.active = false;
          }}
          onMouseMove={handleMouseMove}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />
        <div
          dir="ltr"
          className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3 py-1.5 font-math text-[11px] text-slate-700 dark:text-sky-300 pointer-events-none"
        >
          {hudText}
        </div>
      </div>

      {showTable && (
        <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              جدول القيم العددية [-5 → +5]
            </span>
            <button
              type="button"
              onClick={exportTableCsv}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table dir="ltr" className="w-full text-xs text-end font-math tabular-nums">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500">
                <tr>
                  <th className="px-4 py-2 text-start">x</th>
                  <th className="px-4 py-2">f(x)</th>
                  <th className="px-4 py-2">g(x)</th>
                  <th className="px-4 py-2">f&apos;(x)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {valueTable.map((row) => (
                  <tr key={row.x} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="px-4 py-1.5 text-start font-semibold">{row.x}</td>
                    <td className="px-4 py-1.5 text-sky-700 dark:text-sky-400">
                      {Number.isFinite(row.fx) ? fmtNum(row.fx, rounding) : '—'}
                    </td>
                    <td className="px-4 py-1.5 text-emerald-700 dark:text-emerald-400">
                      {Number.isFinite(row.gx) ? fmtNum(row.gx, rounding) : '—'}
                    </td>
                    <td className="px-4 py-1.5 text-amber-600 dark:text-amber-400">
                      {Number.isFinite(row.dfx) ? fmtNum(row.dfx, rounding) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SolutionView solution={solution} error={error} />

      <LawStrip
        heading="قوانين الرسم البياني والتحليل الدالي"
        laws={[
          {
            title: 'معادلة المماس والعمودي',
            formula: "y - f(x₀) = f'(x₀)·(x - x₀)",
            note: 'يميل المماس بزاوية ظلها يساوي المشتقة الأولى عند x₀.',
          },
          {
            title: 'الإحداثيات القطبية',
            formula: 'x = r·cos(θ)  |  y = r·sin(θ)  |  r² = x² + y²',
            note: 'فعّل خيار الوضع القطبي واكتب مثلاً 3*cos(a*x) لرسم ورود قطبية.',
          },
          {
            title: 'القيم الحرجة ونقاط الانقلاب',
            formula: "f'(x) = 0  (حرجة)  |  f''(x) = 0  (انقلاب)",
            note: 'يتم اكتشاف القمم والقيعان تلقائياً باللون الواضح عند الضغط على التحليل.',
          },
        ]}
      />
    </div>
  );
};
