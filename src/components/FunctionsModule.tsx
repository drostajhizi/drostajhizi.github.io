import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface FunctionsModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const FunctionsModule: React.FC<FunctionsModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'slope' | 'seq' | 'quad'>('slope');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pts, setPts] = useState({ x1: '2', y1: '3', x2: '6', y2: '11' });
  const [seq, setSeq] = useState({ type: 'arith' as 'arith' | 'geom', a1: '3', d: '4', n: '10' });
  const [fn, setFn] = useState({ a: '2', b: '-8', c: '6' });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawVisual = useCallback(() => {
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

    if (tab === 'slope') {
      const x1 = Number(pts.x1) || 0;
      const y1 = Number(pts.y1) || 0;
      const x2 = Number(pts.x2) || 0;
      const y2 = Number(pts.y2) || 0;
      const minX = Math.min(x1, x2, 0) - 2;
      const maxX = Math.max(x1, x2, 0) + 2;
      const minY = Math.min(y1, y2, 0) - 2;
      const maxY = Math.max(y1, y2, 0) + 2;
      const pxX = (x: number) => 28 + ((x - minX) / (maxX - minX || 1)) * (w - 56);
      const pxY = (y: number) => h - 24 - ((y - minY) / (maxY - minY || 1)) * (h - 48);

      // Axes
      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, pxY(0));
      ctx.lineTo(w, pxY(0));
      ctx.moveTo(pxX(0), 0);
      ctx.lineTo(pxX(0), h);
      ctx.stroke();

      // Right triangle rise/run dashed
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pxX(x1), pxY(y1));
      ctx.lineTo(pxX(x2), pxY(y1));
      ctx.lineTo(pxX(x2), pxY(y2));
      ctx.stroke();
      ctx.restore();

      // Extended line
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (Math.abs(x2 - x1) < 1e-9) {
        ctx.moveTo(pxX(x1), 0);
        ctx.lineTo(pxX(x1), h);
      } else {
        const m = (y2 - y1) / (x2 - x1);
        const b = y1 - m * x1;
        ctx.moveTo(pxX(minX), pxY(m * minX + b));
        ctx.lineTo(pxX(maxX), pxY(m * maxX + b));
      }
      ctx.stroke();

      // Endpoints and Midpoint
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      [
        { x: x1, y: y1, color: '#10B981', label: `P₁(${x1},${y1})` },
        { x: x2, y: y2, color: '#10B981', label: `P₂(${x2},${y2})` },
        { x: midX, y: midY, color: '#F59E0B', label: `M(${midX.toFixed(1)},${midY.toFixed(1)})` },
      ].forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pxX(p.x), pxY(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.fillText(p.label, pxX(p.x) + 6, pxY(p.y) - 6);
      });
    } else if (tab === 'seq') {
      const a1 = Number(seq.a1) || 0;
      const d = Number(seq.d) || 0;
      const count = Math.max(2, Math.min(18, Math.round(Number(seq.n) || 8)));
      const terms = Array.from({ length: count }, (_, idx) =>
        seq.type === 'arith' ? a1 + idx * d : a1 * Math.pow(d, idx)
      );
      const maxMag = Math.max(1, ...terms.map((v) => Math.abs(v)));
      const baseZero = h - 36;
      const slotW = (w - 48) / count;

      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(15,23,42,0.28)';
      ctx.beginPath();
      ctx.moveTo(20, baseZero);
      ctx.lineTo(w - 20, baseZero);
      ctx.stroke();

      terms.forEach((val, idx) => {
        const barH = Math.min(h - 70, (Math.abs(val) / maxMag) * (h - 75));
        const bx = 24 + idx * slotW + 3;
        const bw = Math.max(6, slotW - 6);
        const by = val >= 0 ? baseZero - barH : baseZero;
        ctx.fillStyle = seq.type === 'arith' ? '#38BDF8' : '#10B981';
        ctx.fillRect(bx, by, bw, barH);
        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
        ctx.textAlign = 'center';
        ctx.fillText(`a${idx + 1}`, bx + bw / 2, baseZero + 14);
      });
    } else {
      const a = Number(fn.a) || 0;
      const b = Number(fn.b) || 0;
      const c = Number(fn.c) || 0;
      const vx = Math.abs(a) > 1e-9 ? -b / (2 * a) : 0;
      const vy = a * vx * vx + b * vx + c;
      const xCenter = vx;
      const xSpan = 8;
      const ySpan = 10;
      const toPxX = (x: number) => w / 2 + ((x - xCenter) / xSpan) * (w * 0.45);
      const toPxY = (y: number) => h / 2 - ((y - vy / 2) / ySpan) * (h * 0.4);

      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(15,23,42,0.25)';
      ctx.beginPath();
      ctx.moveTo(0, toPxY(0));
      ctx.lineTo(w, toPxY(0));
      ctx.moveTo(toPxX(0), 0);
      ctx.lineTo(toPxX(0), h);
      ctx.stroke();

      // Axis of symmetry
      if (Math.abs(a) > 1e-9) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(toPxX(vx), 0);
        ctx.lineTo(toPxX(vx), h);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= w; px += 1.5) {
        const x = xCenter + ((px - w / 2) / (w * 0.45)) * xSpan;
        const y = a * x * x + b * x + c;
        const py = toPxY(y);
        if (py < -20 || py > h + 20) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      if (Math.abs(a) > 1e-9) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toPxX(vx), toPxY(vy), 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#FDE68A' : '#B45309';
        ctx.fillText(`V(${vx.toFixed(1)}, ${vy.toFixed(1)})`, toPxX(vx) + 7, toPxY(vy) - 7);
      }
    }
  }, [fn, pts, seq, tab]);

  useEffect(() => {
    drawVisual();
  }, [drawVisual]);

  const solveSlope = () => {
    setError(null);
    const x1 = Number(pts.x1);
    const y1 = Number(pts.y1);
    const x2 = Number(pts.x2);
    const y2 = Number(pts.y2);
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;

    if (Math.abs(x2 - x1) < 1e-12) {
      const res: SolutionResult = {
        banner: `مستقيم رأسي: x = ${fmtNum(x1, rounding)} | الميل غير معرف | المسافة = ${fmtNum(dist, rounding)}`,
        metrics: [
          { label: 'الميل m', value: 'غير معرف (رأسي)' },
          { label: 'المسافة', value: fmtNum(dist, rounding) },
          { label: 'نقطة المنتصف', value: `(${fmtNum(midX, rounding)}, ${fmtNum(midY, rounding)})` },
        ],
        steps: [
          { title: 'فحص فرق السينات Δx', detail: `x₂ - x₁ = 0 ← المستقيم موازٍ لمحور الصادات ومعادلته x = ${fmtNum(x1, rounding)}` },
          { title: 'المسافة والمنتصف', detail: `المسافة = ${fmtNum(dist, rounding)} ، المنتصف = (${fmtNum(midX, rounding)}, ${fmtNum(midY, rounding)})` },
        ],
      };
      setSolution(res);
      onRecordHistory('الميل والمستقيم', `(${x1},${y1})-(${x2},${y2})`, res.banner);
      return;
    }

    const m = (y2 - y1) / (x2 - x1);
    const b = y1 - m * x1;
    const perpM = Math.abs(m) < 1e-12 ? 'غير معرف (رأسي)' : fmtNum(-1 / m, rounding);
    const angleDeg = (Math.atan(m) * 180) / Math.PI;
    const res: SolutionResult = {
      banner: `الميل m = ${fmtNum(m, rounding)}  |  المعادلة: y = ${fmtNum(m, rounding)}x + (${fmtNum(b, rounding)})`,
      metrics: [
        { label: 'الميل (m)', value: fmtNum(m, rounding) },
        { label: 'الميل العمودي (-1/m)', value: perpM },
        { label: 'المسافة', value: fmtNum(dist, rounding) },
        { label: 'نقطة المنتصف', value: `(${fmtNum(midX, rounding)}, ${fmtNum(midY, rounding)})` },
      ],
      steps: [
        { title: 'حساب الميل', detail: `m = (${y2} - ${y1}) / (${x2} - ${x1}) = ${fmtNum(m, rounding)} (زاوية الميل = ${fmtNum(angleDeg, rounding)}°)` },
        { title: 'معادلة الخط المستقيم', detail: `y = ${fmtNum(m, rounding)}x + (${fmtNum(b, rounding)})` },
        { title: 'المسافة ونقطة المنتصف', detail: `d = ${fmtNum(dist, rounding)} | M = (${fmtNum(midX, rounding)}, ${fmtNum(midY, rounding)})` },
      ],
    };
    setSolution(res);
    onRecordHistory('الميل والمستقيم', `(${x1},${y1})-(${x2},${y2})`, res.banner);
  };

  const solveSeq = () => {
    setError(null);
    const a1 = Number(seq.a1);
    const d = Number(seq.d);
    const n = Math.max(1, Math.round(Number(seq.n)));

    if (seq.type === 'arith') {
      const an = a1 + (n - 1) * d;
      const sn = (n / 2) * (a1 + an);
      const res: SolutionResult = {
        banner: `الحد النوني a${n} = ${fmtNum(an, rounding)}  |  المجموع S${n} = ${fmtNum(sn, rounding)}`,
        metrics: [
          { label: `الحد a${n}`, value: fmtNum(an, rounding) },
          { label: `المجموع S${n}`, value: fmtNum(sn, rounding) },
          { label: 'صيغة الحد النوني', value: `${a1} + ${d}(n-1)` },
        ],
        steps: [
          { title: 'صيغة الحد النوني للمتتابعة الحسابية', detail: `aₙ = a₁ + (n - 1)d = ${a1} + (${n} - 1)(${d}) = ${fmtNum(an, rounding)}` },
          { title: 'مجموع أول n حداً', detail: `Sₙ = (n/2)(a₁ + aₙ) = (${n}/2)(${a1} + ${fmtNum(an, rounding)}) = ${fmtNum(sn, rounding)}` },
        ],
      };
      setSolution(res);
      onRecordHistory('متتابعة حسابية', `a1=${a1}, d=${d}, n=${n}`, res.banner);
    } else {
      const an = a1 * Math.pow(d, n - 1);
      const sn = Math.abs(d - 1) < 1e-12 ? n * a1 : (a1 * (Math.pow(d, n) - 1)) / (d - 1);
      const infSum = Math.abs(d) < 1 ? fmtNum(a1 / (1 - d), rounding) : 'متباعدة (|r| ≥ 1)';
      const res: SolutionResult = {
        banner: `الحد النوني a${n} = ${fmtNum(an, rounding)}  |  المجموع S${n} = ${fmtNum(sn, rounding)}`,
        metrics: [
          { label: `الحد a${n}`, value: fmtNum(an, rounding) },
          { label: `المجموع S${n}`, value: fmtNum(sn, rounding) },
          { label: 'المجموع اللانهائي S∞', value: infSum },
        ],
        steps: [
          { title: 'صيغة الحد النوني للمتتابعة الهندسية', detail: `aₙ = a₁ · r^(n-1) = ${a1} × (${d})^(${n - 1}) = ${fmtNum(an, rounding)}` },
          { title: 'المجموع الجزئي واللانهائي', detail: `S${n} = ${fmtNum(sn, rounding)} | المجموع إلى ∞: ${infSum}` },
        ],
      };
      setSolution(res);
      onRecordHistory('متتابعة هندسية', `a1=${a1}, r=${d}, n=${n}`, res.banner);
    }
  };

  const solveQuadFn = () => {
    setError(null);
    const a = Number(fn.a);
    const b = Number(fn.b);
    const c = Number(fn.c);
    if (Math.abs(a) < 1e-12) {
      const res: SolutionResult = {
        banner: `دالة خطية: f(x) = ${fmtNum(b, rounding)}x + ${fmtNum(c, rounding)}`,
        steps: [
          { title: 'الميل والمقطع الصادي', detail: `الميل = ${fmtNum(b, rounding)} | المقطع الصادي = (0, ${fmtNum(c, rounding)})` },
          { title: 'المقطع السيني (الصفر)', detail: Math.abs(b) > 1e-12 ? `x = ${fmtNum(-c / b, rounding)}` : 'لا يوجد مقطع سيني' },
        ],
      };
      setSolution(res);
      return;
    }
    const vx = -b / (2 * a);
    const vy = a * vx * vx + b * vx + c;
    const opening = a > 0 ? 'مفتوح لأعلى ∪ (قيمة صغرى)' : 'مفتوح لأسفل ∩ (قيمة عظمى)';
    const disc = b * b - 4 * a * c;
    const xIntercepts =
      disc > 0
        ? `${fmtNum((-b + Math.sqrt(disc)) / (2 * a), rounding)} , ${fmtNum((-b - Math.sqrt(disc)) / (2 * a), rounding)}`
        : Math.abs(disc) < 1e-12
          ? fmtNum(vx, rounding)
          : 'لا توجد تقاطعات حقيقية مع محور X';

    const res: SolutionResult = {
      banner: `الرأس: (${fmtNum(vx, rounding)}, ${fmtNum(vy, rounding)}) | ${opening}`,
      metrics: [
        { label: 'محور التماثل', value: `x = ${fmtNum(vx, rounding)}` },
        { label: a > 0 ? 'القيمة الصغرى' : 'القيمة العظمى', value: fmtNum(vy, rounding) },
        { label: 'المقطع الصادي', value: `(0, ${fmtNum(c, rounding)})` },
        { label: 'المدى (Range)', value: a > 0 ? `[${fmtNum(vy, rounding)}, ∞)` : `(-∞, ${fmtNum(vy, rounding)}]` },
      ],
      steps: [
        { title: 'إحداثيات رأس القطع المكافئ', detail: `h = -b/(2a) = ${fmtNum(vx, rounding)} | k = f(h) = ${fmtNum(vy, rounding)}` },
        { title: 'اتجاه الفتحة والمدى', detail: `${opening} — المدى: ${a > 0 ? `[${fmtNum(vy, rounding)}, ∞)` : `(-∞, ${fmtNum(vy, rounding)}]`}` },
        { title: 'المقاطع المحورية', detail: `المقطع الصادي: (0, ${fmtNum(c, rounding)}) | المقاطع السينية: ${xIntercepts}` },
      ],
    };
    setSolution(res);
    onRecordHistory('تحليل الدالة التربيعية', `${a}x²+${b}x+${c}`, res.banner);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-functions-${tab}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 animate-fade-slide">
      <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
        {[
          { id: 'slope' as const, label: 'الميل، معادلة المستقيم والمسافة' },
          { id: 'seq' as const, label: 'الحد النوني ومجموع المتتابعات' },
          { id: 'quad' as const, label: 'تحليل الدوال والقطع المكافئ' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setSolution(null);
              setError(null);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            {tab === 'slope' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['x1', 'y1', 'x2', 'y2'] as const).map((k) => (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">{k}</label>
                    <input
                      type="number"
                      step="any"
                      value={pts[k]}
                      onChange={(e) => setPts({ ...pts, [k]: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'seq' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">نوع المتتابعة</label>
                  <select
                    value={seq.type}
                    onChange={(e) => setSeq({ ...seq, type: e.target.value as 'arith' | 'geom' })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm"
                  >
                    <option value="arith">حسابية</option>
                    <option value="geom">هندسية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">الحد الأول (a₁)</label>
                  <input type="number" step="any" value={seq.a1} onChange={(e) => setSeq({ ...seq, a1: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">{seq.type === 'arith' ? 'الأساس (d)' : 'النسبة (r)'}</label>
                  <input type="number" step="any" value={seq.d} onChange={(e) => setSeq({ ...seq, d: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">الرتبة (n)</label>
                  <input type="number" min={1} value={seq.n} onChange={(e) => setSeq({ ...seq, n: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'quad' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['a', 'b', 'c'] as const).map((k) => (
                  <div key={k}>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      معامل {k} (في ax² + bx + c)
                    </label>
                    <input type="number" step="any" value={fn[k]} onChange={(e) => setFn({ ...fn, [k]: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={tab === 'slope' ? solveSlope : tab === 'seq' ? solveSeq : solveQuadFn}
            className="mt-5 w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
          >
            {tab === 'slope'
              ? 'حساب الميل والمعادلة والمنتصف'
              : tab === 'seq'
                ? 'إيجاد الحد النوني والمجموع'
                : 'تحليل الدالة بالكامل'}
          </button>
        </div>

        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[260px]">
          <canvas ref={canvasRef} className="w-full h-full block min-h-[260px]" />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {tab === 'slope'
              ? 'مثلث الميل Δy/Δx ونقطة المنتصف'
              : tab === 'seq'
                ? 'التمثيل الشريطي لتدرج المتتابعة'
                : 'القطع المكافئ ومحور التماثل'}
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
        heading="قوانين الخط المستقيم والمتتابعات والقطع المكافئ"
        laws={[
          {
            title: 'الميل والمسافة والمنتصف',
            formula: 'm = (y₂ - y₁)/(x₂ - x₁)  |  d = √((Δx)² + (Δy)²)',
            note: 'ميل العمودي يساوي -1/m وإحداثي المنتصف هو ((x₁+x₂)/2, (y₁+y₂)/2).',
          },
          {
            title: 'المتتابعات الحسابية والهندسية',
            formula: 'aₙ = a₁ + (n-1)d  |  aₙ = a₁·rⁿ⁻¹  |  S∞ = a₁/(1-r)',
            note: 'تتقارب الهندسية اللانهائية فقط عندما يكون |r| < 1.',
          },
          {
            title: 'رأس القطع المكافئ',
            formula: 'h = -b/(2a)  |  k = f(h)',
            note: 'إذا كانت a > 0 فالرأس يمثل قيمة صغرى، وإذا كانت a < 0 يمثل قيمة عظمى.',
          },
        ]}
      />
    </div>
  );
};
