import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  eulerTotient,
  extendedGcd,
  fmtNum,
  getDivisors,
  isPrimeNumber,
  modPowBig,
  primeFactorize,
} from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface NumberTheoryModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const NUMBER_LAWS = [
  {
    title: 'مبرهنة فيرما الصغرى',
    formula: 'aᵖ⁻¹ ≡ 1 (mod p)  حيث p عدد أولي و gcd(a, p) = 1',
    note: 'تُستخدم لاختصار الأسس الكبيرة جداً في التشفير',
  },
  {
    title: 'تعميم أويلر ومتطابقة بيزو',
    formula: 'a^φ(m) ≡ 1 (mod m)  |  a·x + m·y = gcd(a, m)',
    note: 'المعكوس الضربي a⁻¹ mod m يوجد فقط عندما gcd(a, m) = 1',
  },
  {
    title: 'دالة أويلر للضرب والأولية',
    formula: 'φ(pᵏ) = pᵏ - pᵏ⁻¹  |  φ(p·q) = (p - 1)(q - 1)',
    note: 'أساس توليد المفاتيح في خوارزمية التشفير RSA',
  },
  {
    title: 'النسبة الذهبية ومتتالية فيبوناتشي',
    formula: 'lim (Fₙ₊₁ / Fₙ) = φ = (1 + √5) / 2 ≈ 1.6180339887',
    note: 'تظهر النسبة الذهبية في الهندسة الطبيعية والمتواليات المتكررة',
  },
];

export const NumberTheoryModule: React.FC<NumberTheoryModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'modular' | 'primes' | 'fibonacci'>('modular');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modBase, setModBase] = useState('7');
  const [modExp, setModExp] = useState('256');
  const [modN, setModN] = useState('13');
  const [animatingMod, setAnimatingMod] = useState(false);
  const [cycleLimit, setCycleLimit] = useState(12);

  const [inspectNum, setInspectNum] = useState('2026');
  const [fibCount, setFibCount] = useState('15');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!animatingMod || tab !== 'modular') return;
    const id = window.setInterval(() => {
      setCycleLimit((prev) => (prev >= 24 ? 1 : prev + 1));
    }, 380);
    return () => window.clearInterval(id);
  }, [animatingMod, tab]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 500;
    const h = canvas.clientHeight || 240;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (tab === 'modular') {
      const m = Math.max(2, Math.min(36, Math.trunc(Number(modN)) || 13));
      const a = Math.trunc(Number(modBase)) || 7;
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.36;

      // Clock ring
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      const ptAt = (val: number): [number, number] => {
        const ang = -Math.PI / 2 + (val / m) * Math.PI * 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      };

      // Power orbit lines a^1, a^2, ... mod m
      const steps = Math.min(cycleLimit, m + 1);
      let cur = ((a % m) + m) % m;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 1; k <= steps; k++) {
        const [px, py] = ptAt(cur);
        if (k === 1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        cur = (cur * (((a % m) + m) % m)) % m;
      }
      ctx.stroke();

      // Node labels 0 .. m-1
      for (let i = 0; i < m; i++) {
        const [px, py] = ptAt(i);
        ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
        ctx.beginPath();
        ctx.arc(px, py, m <= 20 ? 11 : 7, 0, Math.PI * 2);
        ctx.fill();

        if (m <= 24) {
          ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
          ctx.font = '700 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(i), px, py);
        }
      }
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'start';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#38BDF8' : '#0284C7';
      ctx.fillText(`Power Orbit mod ${m} (k = 1..${steps})`, 14, 22);
    } else if (tab === 'primes') {
      const n = Math.max(2, Math.min(1e9, Math.floor(Number(inspectNum) || 2026)));
      const divisors = n <= 1e7 ? getDivisors(n).slice(0, 16) : [1, n];
      const maxD = Math.max(...divisors, 1);
      const padX = 36;
      const plotW = w - padX * 2;
      const plotH = h - 64;
      const barW = Math.max(8, plotW / divisors.length - 6);

      divisors.forEach((d, idx) => {
        const bx = padX + (idx / divisors.length) * plotW;
        const bh = Math.max(8, (Math.log10(d + 1) / Math.log10(maxD + 1)) * plotH);
        const isP = isPrimeNumber(d);
        ctx.fillStyle = isP ? '#10B981' : '#38BDF8';
        ctx.fillRect(bx, 32 + plotH - bh, barW, bh);

        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(d), bx + barW / 2, h - 12);
      });
      ctx.textAlign = 'start';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#10B981' : '#059669';
      ctx.fillText(`Divisors of ${n} (Green = Prime, Log Scale)`, padX, 20);
    } else {
      const k = Math.max(3, Math.min(35, Math.round(Number(fibCount) || 15)));
      const seq: number[] = [0, 1];
      for (let i = 2; i < k; i++) seq.push(seq[i - 1] + seq[i - 2]);
      const ratios = seq.slice(2).map((val, idx) => val / Math.max(1, seq[idx + 1]));
      const phi = (1 + Math.sqrt(5)) / 2;

      const padX = 42;
      const padY = 28;
      const plotW = w - padX * 1.5;
      const plotH = h - padY * 2;
      const toX = (idx: number) => padX + (idx / Math.max(1, ratios.length - 1)) * plotW;
      const toY = (val: number) => padY + plotH - ((val - 0.9) / 1.2) * plotH;

      // Golden ratio target line
      const phiY = toY(phi);
      ctx.strokeStyle = '#F59E0B';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(padX, phiY);
      ctx.lineTo(padX + plotW, phiY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ratio convergence curve
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ratios.forEach((r, idx) => {
        const px = toX(idx);
        const py = toY(r);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ratios.forEach((r, idx) => {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(toX(idx), toY(r), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#F59E0B';
      ctx.fillText(`φ ≈ ${phi.toFixed(6)}`, padX + 8, phiY - 6);
    }
  }, [tab, modN, modBase, cycleLimit, inspectNum, fibCount]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const exportCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `number-theory-${tab}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const solveModular = () => {
    setError(null);
    try {
      const a = BigInt(Math.trunc(Number(modBase)));
      const b = BigInt(Math.max(0, Math.trunc(Number(modExp))));
      const m = BigInt(Math.trunc(Number(modN)));
      if (m <= 0n) throw new Error('المقياس (m) يجب أن يكون عدداً صحيحاً موجباً.');

      const powRes = modPowBig(a, b, m);
      const aNum = Number(a);
      const mNum = Number(m);
      const egcd = extendedGcd(aNum, mNum);
      const modInv =
        egcd.gcd === 1
          ? String(((egcd.x % mNum) + mNum) % mNum)
          : 'غير موجود (a و m غير أوليين نسبياً)';

      const res: SolutionResult = {
        banner: `${a}^${b} mod ${m} = ${powRes.toString()}  |  المعكوس الضربي = ${modInv}`,
        metrics: [
          { label: 'الأسّ المعياري a^b mod m', value: powRes.toString() },
          { label: 'المعكوس المعياري a⁻¹ mod m', value: modInv },
          { label: 'GCD(a, m)', value: String(egcd.gcd) },
          { label: 'معاملات بيزو (x, y)', value: `(${egcd.x}, ${egcd.y})` },
        ],
        steps: [
          {
            title: 'الأُسّية المعيارية الثنائية (Binary Exponentiation)',
            detail: `${a}^${b} ≡ ${powRes.toString()} (mod ${m})`,
          },
          {
            title: 'خوارزمية إقليدس الموسعة (Bézout Identity)',
            detail: `${aNum}·(${egcd.x}) + ${mNum}·(${egcd.y}) = ${egcd.gcd}`,
          },
          {
            title: 'قابلية المعكوس في التشفير RSA',
            detail:
              egcd.gcd === 1
                ? `المعكوس موجود لأن GCD = 1: (${aNum} × ${modInv}) mod ${mNum} = 1`
                : 'المعكوس المعياري غير موجود لأن GCD(a, m) > 1',
          },
        ],
      };
      setSolution(res);
      onRecordHistory('الحساب المعياري', `${a}^${b} mod ${m}`, powRes.toString());
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من الأعداد الصحيحة المدخلة.');
    }
  };

  const solvePrimeAnalysis = () => {
    setError(null);
    const n = Math.floor(Number(inspectNum));
    if (!Number.isFinite(n) || n < 2 || n > 1e12) {
      setError('أدخل عدداً صحيحاً بين 2 و 10¹².');
      return;
    }

    const prime = isPrimeNumber(n);
    const factors = primeFactorize(n);
    const phi = eulerTotient(n);
    const divisors = n <= 1e7 ? getDivisors(n) : [];
    const divSum = divisors.reduce((acc, d) => acc + d, 0);
    const perfectType =
      divisors.length > 0
        ? divSum - n === n
          ? 'عدد تام (Perfect)'
          : divSum - n > n
            ? 'عدد زائد (Abundant)'
            : 'عدد ناقص (Deficient)'
        : 'كبير جداً لسرد القواسم';

    const res: SolutionResult = {
      banner: `${n}: ${prime ? 'عدد أولي' : `عدد مركب (${factors})`}  |  φ(${n}) = ${phi}`,
      metrics: [
        { label: 'التصنيف', value: prime ? 'أولي (Prime)' : 'مركب (Composite)' },
        { label: 'دالة أويلر φ(n)', value: String(phi) },
        { label: 'عدد القواسم', value: divisors.length ? String(divisors.length) : '—' },
        { label: 'التصنيف الجمعي', value: perfectType },
      ],
      steps: [
        { title: 'التحليل إلى العوامل الأولية', detail: `${n} = ${factors}` },
        { title: 'دالة أويلر φ(n)', detail: `عدد الأعداد الأصغر من ${n} والأولية معه نسبياً = ${phi}` },
        ...(divisors.length > 0
          ? [
              {
                title: `القواسم (${divisors.length} قاسماً)`,
                detail: `${divisors.slice(0, 40).join(', ')}${divisors.length > 40 ? ' ...' : ''}  |  مجموع القواسم = ${divSum}`,
              },
            ]
          : []),
      ],
    };
    setSolution(res);
    onRecordHistory('نظرية الأعداد', `تحليل ${n}`, res.banner);
  };

  const solveFibonacci = () => {
    setError(null);
    const k = Math.max(2, Math.min(50, Math.round(Number(fibCount) || 15)));
    const seq: number[] = [0, 1];
    for (let i = 2; i < k; i++) seq.push(seq[i - 1] + seq[i - 2]);
    const last = seq[seq.length - 1];
    const prev = seq[seq.length - 2];
    const ratio = prev > 0 ? last / prev : 1;
    const phi = (1 + Math.sqrt(5)) / 2;

    const res: SolutionResult = {
      banner: `F(${k - 1}) = ${last}  |  F(${k - 1})/F(${k - 2}) = ${fmtNum(ratio, rounding)} ≈ φ`,
      metrics: [
        { label: 'الحد الأخير', value: String(last) },
        { label: 'مجموع الحدود', value: String(seq.reduce((a, b) => a + b, 0)) },
        { label: 'نسبة التقارب للذهبية', value: fmtNum(ratio, rounding) },
        { label: 'الخطأ عن φ', value: fmtNum(Math.abs(ratio - phi), rounding) },
      ],
      steps: [
        { title: `أول ${k} حداً في متتالية فيبوناتشي`, detail: seq.join(', ') },
        { title: 'التقارب نحو النسبة الذهبية φ = (1+√5)/2 ≈ 1.618034', detail: `النسبة الحالية = ${fmtNum(ratio, rounding)}` },
      ],
    };
    setSolution(res);
    onRecordHistory('فيبوناتشي والنسبة الذهبية', `${k} حدود`, res.banner);
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
          {[
            { id: 'modular' as const, label: 'الحساب المعياري والتشفير (mod / Inverse)' },
            { id: 'primes' as const, label: 'الأولية، القواسم ودالة أويلر φ(n)' },
            { id: 'fibonacci' as const, label: 'فيبوناتشي والنسبة الذهبية φ' },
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6">
            {tab === 'modular' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">الأساس (a)</label>
                    <input type="number" value={modBase} onChange={(e) => setModBase(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">الأس (b)</label>
                    <input type="number" min={0} value={modExp} onChange={(e) => setModExp(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">المقياس (m)</label>
                    <input type="number" min={1} value={modN} onChange={(e) => setModN(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={solveModular} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                    حساب a^b mod m والمعكوس الضربي
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnimatingMod((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {animatingMod ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{animatingMod ? 'إيقاف الدورة' : 'تحريك ساعة المقياس'}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'primes' && (
              <div className="space-y-4">
                <div className="max-w-sm">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">العدد الصحيح المطلوب فحصه</label>
                  <input type="number" min={2} value={inspectNum} onChange={(e) => setInspectNum(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm" />
                </div>
                <button type="button" onClick={solvePrimeAnalysis} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                  تحليل الأولية والعوامل و φ(n)
                </button>
              </div>
            )}

            {tab === 'fibonacci' && (
              <div className="space-y-4">
                <div className="max-w-sm">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">عدد الحدود (2 إلى 50)</label>
                  <input type="number" min={2} max={50} value={fibCount} onChange={(e) => setFibCount(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm" />
                </div>
                <button type="button" onClick={solveFibonacci} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                  توليد حدود فيبوناتشي وحساب النسبة الذهبية
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {tab === 'modular' ? 'ساعة الحساب المعياري (Modular Orbit)' : tab === 'primes' ? 'توزيع القواسم (مقياس لوغاريتمي)' : 'منحنى التقارب للنسبة الذهبية φ'}
              </span>
              <button
                type="button"
                onClick={exportCanvas}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#070B14]">
              <canvas ref={canvasRef} className="w-full h-[240px] block" />
            </div>
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip title="قوانين نظرية الأعداد والتشفير" laws={NUMBER_LAWS} />
    </div>
  );
};
