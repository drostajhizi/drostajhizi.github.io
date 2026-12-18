import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  calculateLinearRegression,
  calculateStatistics,
  factorial,
  fmtNum,
  normalCdf,
  normalPdf,
} from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface StatisticsModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const STATS_LAWS = [
  {
    title: 'الانحراف المعياري للعيّنة (Sample s)',
    formula: 's = √[ Σ(xᵢ - x̄)² / (n - 1) ]',
    note: 'يقيس متوسط تشتت القيم حول الوسط الحسابي x̄',
  },
  {
    title: 'الدرجة المعيارية (Z-Score)',
    formula: 'Z = (x - μ) / σ',
    note: 'تحوّل أي توزيع طبيعي إلى التوزيع المعياري N(0, 1)',
  },
  {
    title: 'الاحتمال ذو الحدين',
    formula: 'P(X = k) = C(n, k) · pᵏ · (1 - p)ⁿ⁻ᵏ',
    note: 'E[X] = n·p  |  Var(X) = n·p·(1 - p)',
  },
  {
    title: 'معامل التحديد والانحدار الخطي',
    formula: 'ŷ = m·x + b  |  R² = 1 - (SS_res / SS_tot)',
    note: 'كلما اقترب R² من 1 زادت دقة الخط في تفسير البيانات',
  },
];

export const StatisticsModule: React.FC<StatisticsModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'descriptive' | 'regression' | 'distributions'>('descriptive');
  const [dataStr, setDataStr] = useState('12, 15, 18, 22, 22, 25, 30, 34');
  const [nVal, setNVal] = useState('10');
  const [rVal, setRVal] = useState('3');

  const [pointsText, setPointsText] = useState('1, 2.1\n2, 3.9\n3, 6.2\n4, 7.8\n5, 10.1\n6, 11.9');
  const [regModel, setRegModel] = useState<{
    points: Array<{ x: number; y: number }>;
    slope: number;
    intercept: number;
  } | null>(null);

  const [zInput, setZInput] = useState('1.65');
  const [binom, setBinom] = useState({ n: '10', k: '6', p: '0.5' });

  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const histCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const scatterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bellCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const runStats = () => {
    setError(null);
    try {
      const nums = dataStr
        .split(/[\s,]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n));
      const res = calculateStatistics(nums, rounding);
      setSolution(res);
      onRecordHistory('الإحصاء الوصفي', `${nums.length} قيم`, res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تأكد من صحة الأرقام');
    }
  };

  const runCombinatorics = () => {
    setError(null);
    const n = Math.floor(Number(nVal));
    const r = Math.floor(Number(rVal));
    if (n < 0 || r < 0 || r > n || n > 170) {
      setError('يجب أن يكون 0 ≤ r ≤ n ≤ 170.');
      return;
    }
    const nPr = factorial(n) / factorial(n - r);
    const nCr = nPr / factorial(r);
    const res: SolutionResult = {
      banner: `${n}P${r} = ${fmtNum(nPr, rounding)}  |  ${n}C${r} = ${fmtNum(nCr, rounding)}`,
      metrics: [
        { label: `التباديل (${n}P${r})`, value: fmtNum(nPr, rounding) },
        { label: `التوافيق (${n}C${r})`, value: fmtNum(nCr, rounding) },
        { label: `مضروب ${n}!`, value: fmtNum(factorial(n), rounding) },
      ],
      steps: [
        { title: 'قانون التباديل (الترتيب مهم)', detail: `nPr = n! / (n-r)! = ${n}! / ${n - r}! = ${fmtNum(nPr, rounding)}` },
        { title: 'قانون التوافيق (الترتيب غير مهم)', detail: `nCr = n! / (r!(n-r)!) = ${fmtNum(nCr, rounding)}` },
      ],
    };
    setSolution(res);
    onRecordHistory('الاحتمالات والعد', `n=${n}, r=${r}`, res.banner);
  };

  const runRegression = () => {
    setError(null);
    try {
      const pts = pointsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [xs, ys] = line.split(/[,\s;]+/);
          return { x: Number(xs), y: Number(ys) };
        })
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

      const out = calculateLinearRegression(pts, rounding);
      setRegModel({ points: pts, slope: out.slope, intercept: out.intercept });
      setSolution(out.solution);
      onRecordHistory('الانحدار الخطي', `${pts.length} نقاط`, out.solution.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من صيغة أزواج النقاط (x, y)');
    }
  };

  const runDistributions = () => {
    setError(null);
    const z = Number(zInput);
    const n = Math.max(1, Math.min(170, Math.round(Number(binom.n))));
    const k = Math.max(0, Math.min(n, Math.round(Number(binom.k))));
    const p = Math.max(0, Math.min(1, Number(binom.p)));

    const cdf = normalCdf(z);
    const rightTail = 1 - cdf;
    const comb = factorial(n) / (factorial(k) * factorial(n - k));
    const binomProb = comb * Math.pow(p, k) * Math.pow(1 - p, n - k);

    const res: SolutionResult = {
      banner: `P(Z ≤ ${fmtNum(z, rounding)}) = ${fmtNum(cdf * 100, rounding)}%  |  P(X=${k}) = ${fmtNum(binomProb * 100, rounding)}%`,
      metrics: [
        { label: `الاحتمال التراكمي P(Z≤${z})`, value: fmtNum(cdf, rounding) },
        { label: `الذيل الأيمن P(Z>${z})`, value: fmtNum(rightTail, rounding) },
        { label: `احتمال ذو الحدين P(X=${k})`, value: fmtNum(binomProb, rounding) },
        { label: 'التوقع E[X] = n·p', value: fmtNum(n * p, rounding) },
      ],
      steps: [
        { title: 'التوزيع الطبيعي المعياري N(0, 1)', detail: `المساحة تحت المنحنى يسار Z = ${z} هي ${fmtNum(cdf, rounding)} (${fmtNum(cdf * 100, rounding)}%)` },
        { title: 'التوزيع ذو الحدين Binomial(n, p)', detail: `P(X = ${k}) = C(${n},${k})·${p}^${k}·(1-${p})^${n - k} = ${fmtNum(binomProb, rounding)}` },
      ],
    };
    setSolution(res);
    onRecordHistory('التوزيعات الاحتمالية', `Z=${z}, Bin(${n},${k})`, res.banner);
  };

  const drawHistogramAndBoxplot = useCallback(() => {
    const canvas = histCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nums = dataStr
      .split(/[\s,]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 220;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (nums.length === 0) return;

    const minV = nums[0];
    const maxV = nums[nums.length - 1];
    const range = maxV - minV || 1;
    const binsCount = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(nums.length))));
    const binW = range / binsCount;
    const counts = new Array<number>(binsCount).fill(0);
    for (const v of nums) {
      const idx = Math.min(binsCount - 1, Math.floor((v - minV) / binW));
      counts[idx]++;
    }
    const maxCount = Math.max(...counts, 1);

    const padX = 34;
    const plotW = w - padX * 2;
    const histH = h - 92;

    counts.forEach((cnt, idx) => {
      const bx = padX + (idx / binsCount) * plotW;
      const bw = plotW / binsCount - 4;
      const bh = (cnt / maxCount) * histH;
      ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.72)' : 'rgba(2, 132, 199, 0.78)';
      ctx.fillRect(bx + 2, 24 + histH - bh, bw, bh);

      if (cnt > 0) {
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(cnt), bx + bw / 2 + 2, 20 + histH - bh);
      }
    });

    // Mean vertical line
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const meanX = padX + ((mean - minV) / range) * plotW;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(meanX, 16);
    ctx.lineTo(meanX, 24 + histH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Box plot below histogram
    const quantile = (q: number) => {
      const pos = (nums.length - 1) * q;
      const base = Math.floor(pos);
      const rest = pos - base;
      return nums[base + 1] !== undefined
        ? nums[base] + rest * (nums[base + 1] - nums[base])
        : nums[base];
    };
    const q1 = quantile(0.25);
    const med = quantile(0.5);
    const q3 = quantile(0.75);
    const toBoxX = (val: number) => padX + ((val - minV) / range) * plotW;
    const boxY = h - 42;

    // Whisker line
    ctx.strokeStyle = isDark ? '#94A3B8' : '#475569';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toBoxX(minV), boxY);
    ctx.lineTo(toBoxX(maxV), boxY);
    ctx.moveTo(toBoxX(minV), boxY - 8);
    ctx.lineTo(toBoxX(minV), boxY + 8);
    ctx.moveTo(toBoxX(maxV), boxY - 8);
    ctx.lineTo(toBoxX(maxV), boxY + 8);
    ctx.stroke();

    // IQR Box
    const xQ1 = toBoxX(q1);
    const xQ3 = toBoxX(q3);
    const xMed = toBoxX(med);
    ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(16, 185, 129, 0.22)';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.fillRect(xQ1, boxY - 12, Math.max(4, xQ3 - xQ1), 24);
    ctx.strokeRect(xQ1, boxY - 12, Math.max(4, xQ3 - xQ1), 24);

    // Median line
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xMed, boxY - 12);
    ctx.lineTo(xMed, boxY + 12);
    ctx.stroke();

    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.textAlign = 'start';
    ctx.fillText(`Min:${minV}  Q1:${q1.toFixed(1)}  Med:${med.toFixed(1)}  Q3:${q3.toFixed(1)}  Max:${maxV}`, padX, h - 10);
  }, [dataStr]);

  const drawScatter = useCallback(() => {
    const canvas = scatterCanvasRef.current;
    if (!canvas || !regModel) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 460;
    const h = canvas.clientHeight || 260;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const xs = regModel.points.map((p) => p.x);
    const ys = regModel.points.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const padX = (maxX - minX || 1) * 0.15;
    const padY = (maxY - minY || 1) * 0.15;
    const x0 = minX - padX;
    const x1 = maxX + padX;
    const y0 = minY - padY;
    const y1 = maxY + padY;

    const pxX = (x: number) => 36 + ((x - x0) / (x1 - x0)) * (w - 56);
    const pxY = (y: number) => h - 28 - ((y - y0) / (y1 - y0)) * (h - 48);

    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(36, 20, w - 56, h - 48);

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pxX(x0), pxY(regModel.slope * x0 + regModel.intercept));
    ctx.lineTo(pxX(x1), pxY(regModel.slope * x1 + regModel.intercept));
    ctx.stroke();

    ctx.fillStyle = '#10B981';
    for (const pt of regModel.points) {
      ctx.beginPath();
      ctx.arc(pxX(pt.x), pxY(pt.y), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [regModel]);

  const drawBellCurve = useCallback(() => {
    const canvas = bellCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 460;
    const h = canvas.clientHeight || 240;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const zTarget = Math.max(-3.8, Math.min(3.8, Number(zInput) || 0));
    const toPxX = (z: number) => 24 + ((z + 4) / 8) * (w - 48);
    const toPxY = (p: number) => h - 28 - (p / 0.42) * (h - 50);

    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(2, 132, 199, 0.18)';
    ctx.beginPath();
    ctx.moveTo(toPxX(-4), toPxY(0));
    for (let z = -4; z <= zTarget; z += 0.05) {
      ctx.lineTo(toPxX(z), toPxY(normalPdf(z)));
    }
    ctx.lineTo(toPxX(zTarget), toPxY(0));
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let z = -4; z <= 4; z += 0.05) {
      const px = toPxX(z);
      const py = toPxY(normalPdf(z));
      if (z === -4) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(15,23,42,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, toPxY(0));
    ctx.lineTo(w - 24, toPxY(0));
    ctx.stroke();

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(toPxX(zTarget), toPxY(0));
    ctx.lineTo(toPxX(zTarget), toPxY(normalPdf(zTarget)));
    ctx.stroke();

    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = isDark ? '#FDE68A' : '#B45309';
    ctx.fillText(`Z = ${zTarget}`, Math.min(w - 65, Math.max(26, toPxX(zTarget) - 18)), h - 10);
  }, [zInput]);

  useEffect(() => {
    if (tab === 'descriptive') drawHistogramAndBoxplot();
    if (tab === 'regression') drawScatter();
    if (tab === 'distributions') drawBellCurve();
  }, [tab, drawHistogramAndBoxplot, drawScatter, drawBellCurve]);

  const exportCanvas = (ref: React.RefObject<HTMLCanvasElement | null>, name: string) => {
    const canvas = ref.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
          {[
            { id: 'descriptive' as const, label: 'الإحصاء الوصفي والمدرج التكراري' },
            { id: 'regression' as const, label: 'الانحدار الخطي ومخطط التشتت (R²)' },
            { id: 'distributions' as const, label: 'التوزيع الطبيعي Z-Score وذو الحدين' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSolution(null);
                setError(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'descriptive' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  الإحصاء الوصفي والتشتت
                </h3>
                <label className="block text-xs text-slate-500 dark:text-slate-400">
                  أدخل مجموعة البيانات مفصولة بفاصلة أو مسافة
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={dataStr}
                  onChange={(e) => setDataStr(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
                <button
                  type="button"
                  onClick={runStats}
                  className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
                >
                  تحليل البيانات إحصائياً
                </button>
              </div>

              <div className="space-y-3 border-t lg:border-t-0 lg:border-s border-slate-200 dark:border-slate-800 pt-5 lg:pt-0 lg:ps-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  التباديل (nPr) والتوافيق (nCr)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">إجمالي العناصر (n)</label>
                    <input
                      type="number"
                      min={0}
                      max={170}
                      value={nVal}
                      onChange={(e) => setNVal(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">العناصر المختارة (r)</label>
                    <input
                      type="number"
                      min={0}
                      max={170}
                      value={rVal}
                      onChange={(e) => setRVal(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={runCombinatorics}
                  className="rounded-xl bg-slate-800 dark:bg-slate-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
                >
                  احسب nPr و nCr
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  المدرج التكراري ومخطط الصندوق والربيعيات (Histogram + Box Plot)
                </span>
                <button
                  type="button"
                  onClick={() => exportCanvas(histCanvasRef, 'stats-histogram')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#070B14]">
                <canvas ref={histCanvasRef} className="w-full h-[220px] block" />
              </div>
            </div>
          </div>
        )}

        {tab === 'regression' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 space-y-3 flex flex-col justify-between">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  أزواج النقاط (x, y) — سطر لكل نقطة
                </label>
                <textarea
                  rows={6}
                  dir="ltr"
                  value={pointsText}
                  onChange={(e) => setPointsText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
              <button
                type="button"
                onClick={runRegression}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                حساب معادلة الانحدار ورسم المخطط
              </button>
            </div>
            <div className="lg:col-span-7 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[260px]">
              <canvas ref={scatterCanvasRef} className="w-full h-full block min-h-[260px]" />
              <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {regModel ? 'خط الانحدار (OLS)' : 'اضغط حساب لعرض مخطط التشتت'}
              </div>
              <button
                type="button"
                onClick={() => exportCanvas(scatterCanvasRef, 'stats-regression')}
                className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
          </div>
        )}

        {tab === 'distributions' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    الدرجة المعيارية (Z-Score) للتوزيع الطبيعي
                  </label>
                  <input type="number" step="0.05" value={zInput} onChange={(e) => setZInput(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">المحاولات (n)</label>
                    <input type="number" min={1} max={170} value={binom.n} onChange={(e) => setBinom({ ...binom, n: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">النجاحات (k)</label>
                    <input type="number" min={0} value={binom.k} onChange={(e) => setBinom({ ...binom, k: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">احتمال النجاح p</label>
                    <input type="number" step="0.01" min={0} max={1} value={binom.p} onChange={(e) => setBinom({ ...binom, p: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={runDistributions}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                حساب الاحتمالات ومنحنى التوزيع الطبيعي
              </button>
            </div>
            <div className="lg:col-span-7 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[240px]">
              <canvas ref={bellCanvasRef} className="w-full h-full block min-h-[240px]" />
              <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-math text-slate-600 dark:text-slate-300">
                Normal N(0, 1) · P(Z ≤ {zInput})
              </div>
              <button
                type="button"
                onClick={() => exportCanvas(bellCanvasRef, 'stats-normal-curve')}
                className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
          </div>
        )}

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip title="قوانين الإحصاء والاحتمالات" laws={STATS_LAWS} />
    </div>
  );
};
