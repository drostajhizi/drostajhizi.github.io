import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum, solveGcdLcmNumbers } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface RatiosLawsModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const RATIO_LAWS = [
  {
    title: 'الضرب التبادلي في التناسب',
    formula: 'A / B = C / D  ⇔  A · D = B · C',
    note: 'جداء الطرفين يساوي جداء الوسطين بشرط عدم قسمة الصفر',
  },
  {
    title: 'العلاقة بين GCD و LCM',
    formula: 'GCD(a, b) × LCM(a, b) = |a × b|',
    note: 'خاصية أساسية لعددين صحيحين غير صفريين',
  },
  {
    title: 'هامش الربح والعائد على التكلفة',
    formula: 'ROI = ((S - C) / C) × 100%  |  Margin = ((S - C) / S) × 100%',
    note: 'العائد يُنسب إلى التكلفة بينما الهامش يُنسب إلى سعر البيع',
  },
  {
    title: 'قانون الحركة المنتظمة',
    formula: 'v = d / t  |  v(m/s) = v(km/h) ÷ 3.6',
    note: 'للتحويل من كم/س إلى م/ث نقسم على 3.6 مباشرة',
  },
];

export const RatiosLawsModule: React.FC<RatiosLawsModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'prop' | 'profit' | 'gcd' | 'speed'>('prop');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [prop, setProp] = useState({ a: '3', b: '4', c: '15', d: '' });
  const [share, setShare] = useState({ total: '1200', ratio: '2:3:5' });
  const [profit, setProfit] = useState({ cost: '400', sell: '520', taxOrDiscount: '15' });
  const [gcdInput, setGcdInput] = useState('24, 36, 60');
  const [speed, setSpeed] = useState({ d: '240', v: '80', t: '' });

  const [motionProgress, setMotionProgress] = useState(0.55);
  const [isPlaying, setIsPlaying] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isPlaying || tab !== 'speed') return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = ((now - start) / 2800) % 1;
      setMotionProgress(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, tab]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 520;
    const h = canvas.clientHeight || 210;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (tab === 'prop') {
      const total = Math.max(1, Number(share.total) || 1200);
      const raw = share.ratio.trim();
      const parts = raw.includes(':')
        ? raw.split(':').map((s) => Number(s.trim())).filter((n) => n > 0)
        : [Math.max(0, Number(raw) || 25), Math.max(0, 100 - (Number(raw) || 25))];
      const sum = parts.reduce((a, b) => a + b, 0) || 1;
      const palette = ['#0284C7', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

      const barX = 28;
      const barY = 58;
      const barW = w - 56;
      const barH = 44;

      let cursorX = barX;
      parts.forEach((p, idx) => {
        const segW = (p / sum) * barW;
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(cursorX, barY, Math.max(2, segW - 2), barH);

        if (segW > 42) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${Math.round((p / sum) * 100)}%`, cursorX + segW / 2, barY + 26);
        }
        cursorX += segW;
      });

      ctx.textAlign = 'start';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.fillText(`Share Breakdown (Total = ${total})`, 28, 34);

      // Legend cards below
      let lx = 28;
      parts.slice(0, 5).forEach((p, idx) => {
        const shareVal = (total * p) / sum;
        ctx.fillStyle = palette[idx % palette.length];
        ctx.fillRect(lx, 128, 10, 10);
        ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
        ctx.fillText(`#${idx + 1}: ${shareVal.toFixed(1)}`, lx + 15, 137);
        lx += Math.min(115, (w - 56) / Math.min(5, parts.length));
      });
    } else if (tab === 'profit') {
      const cost = Math.max(1, Number(profit.cost) || 400);
      const sell = Math.max(0, Number(profit.sell) || 520);
      const taxPct = Math.max(0, Number(profit.taxOrDiscount) || 0);
      const sellWithTax = sell * (1 + taxPct / 100);
      const diff = sell - cost;
      const maxVal = Math.max(cost, sell, sellWithTax, 1);

      const items = [
        { label: 'التكلفة (Cost)', val: cost, color: '#64748B' },
        { label: 'سعر البيع (Sell)', val: sell, color: '#0284C7' },
        { label: 'مع الضريبة', val: sellWithTax, color: '#8B5CF6' },
        { label: diff >= 0 ? 'صافي الربح' : 'الخسارة', val: Math.abs(diff), color: diff >= 0 ? '#10B981' : '#F43F5E' },
      ];

      const startX = 115;
      const maxBarW = w - startX - 75;
      items.forEach((it, idx) => {
        const y = 32 + idx * 40;
        const bw = (it.val / maxVal) * maxBarW;
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.font = '600 11px "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'end';
        ctx.fillText(it.label, startX - 10, y + 15);

        ctx.fillStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)';
        ctx.fillRect(startX, y, maxBarW, 22);

        ctx.fillStyle = it.color;
        ctx.fillRect(startX, y, Math.max(4, bw), 22);

        ctx.textAlign = 'start';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.fillText(it.val.toFixed(1), startX + bw + 8, y + 15);
      });
    } else if (tab === 'gcd') {
      const nums = gcdInput
        .split(',')
        .map((s) => Math.abs(Math.trunc(Number(s.trim()))))
        .filter((n) => Number.isFinite(n) && n > 0)
        .slice(0, 6);
      const maxN = Math.max(...nums, 1);
      const gcdVal = nums.reduce((a, b) => {
        let x = a;
        let y = b;
        while (y !== 0) [x, y] = [y, x % y];
        return x;
      }, nums[0] || 1);

      const startX = 65;
      const maxBarW = w - startX - 65;
      const rowH = Math.min(34, (h - 56) / Math.max(1, nums.length));

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#38BDF8' : '#0284C7';
      ctx.fillText(`GCD = ${gcdVal}  (Step unit blocks)`, 24, 22);

      nums.forEach((n, idx) => {
        const y = 36 + idx * rowH;
        const bw = (n / maxN) * maxBarW;
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.textAlign = 'end';
        ctx.fillText(String(n), startX - 10, y + 16);

        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(startX, y + 2, bw, rowH - 10);

        // GCD tick marks
        const blocks = Math.min(30, Math.round(n / Math.max(1, gcdVal)));
        ctx.strokeStyle = isDark ? '#070B14' : '#FFFFFF';
        ctx.lineWidth = 1.5;
        for (let b = 1; b < blocks; b++) {
          const tx = startX + (b / blocks) * bw;
          ctx.beginPath();
          ctx.moveTo(tx, y + 2);
          ctx.lineTo(tx, y + rowH - 8);
          ctx.stroke();
        }
      });
      ctx.textAlign = 'start';
    } else {
      // Animated speed distance track
      const dRaw = Number(speed.d);
      const vRaw = Number(speed.v);
      const tRaw = Number(speed.t);
      const dist = Number.isFinite(dRaw) && speed.d.trim() !== '' ? dRaw : (vRaw || 80) * (tRaw || 3);
      const vel = Number.isFinite(vRaw) && speed.v.trim() !== '' ? vRaw : dist / Math.max(0.1, tRaw || 3);
      const time = Number.isFinite(tRaw) && speed.t.trim() !== '' ? tRaw : dist / Math.max(0.1, vel || 80);

      const x0 = 36;
      const x1 = w - 36;
      const roadY = 108;

      // Road line
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(15,23,42,0.22)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, roadY);
      ctx.lineTo(x1, roadY);
      ctx.stroke();

      const curX = x0 + motionProgress * (x1 - x0);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x0, roadY);
      ctx.lineTo(curX, roadY);
      ctx.stroke();

      // Moving vehicle marker
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(curX, roadY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Labels
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.fillText(`d = ${(dist * motionProgress).toFixed(1)} / ${dist.toFixed(1)} km`, curX, roadY - 24);
      ctx.fillText(
        `t = ${(time * motionProgress).toFixed(2)} / ${time.toFixed(2)} h  @  ${vel.toFixed(1)} km/h`,
        w / 2,
        158
      );
      ctx.textAlign = 'start';
    }
  }, [tab, share, profit, gcdInput, speed, motionProgress]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const exportCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `ratios-${tab}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const solveProportion = () => {
    setError(null);
    try {
      const vals = [prop.a, prop.b, prop.c, prop.d].map((s) =>
        s.trim() === '' ? null : Number(s)
      );
      const emptyCount = vals.filter((v) => v === null).length;
      if (emptyCount !== 1) {
        throw new Error('اترك حقلاً واحداً فقط فارغاً لتمثيل المجهول X.');
      }
      const idx = vals.findIndex((v) => v === null);
      let x = 0;
      if (idx === 0) x = (vals[1]! * vals[2]!) / vals[3]!;
      else if (idx === 1) x = (vals[0]! * vals[3]!) / vals[2]!;
      else if (idx === 2) x = (vals[0]! * vals[3]!) / vals[1]!;
      else x = (vals[1]! * vals[2]!) / vals[0]!;
      if (!Number.isFinite(x)) throw new Error('القسمة على صفر غير ممكنة.');

      const res: SolutionResult = {
        banner: `قيمة المجهول X = ${fmtNum(x, rounding)}`,
        steps: [
          { title: 'معادلة التناسب (A / B = C / D)', detail: `الضرب التبادلي: A × D = B × C` },
          { title: 'الحل النهائي', detail: `X = ${fmtNum(x, rounding)}` },
        ],
      };
      setSolution(res);
      onRecordHistory('النسبة والتناسب', `${prop.a}/${prop.b} = ${prop.c}/${prop.d || 'X'}`, res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'خطأ في المدخلات');
    }
  };

  const solveShare = () => {
    setError(null);
    const total = Number(share.total);
    const raw = share.ratio.trim();
    if (raw.includes(':')) {
      const parts = raw.split(':').map((s) => Number(s.trim())).filter((n) => n > 0);
      if (parts.length < 2) {
        setError('أدخل نسب تقسيم صالحة مثل 2:3:5');
        return;
      }
      const sum = parts.reduce((a, b) => a + b, 0);
      const shares = parts.map((p, i) => `الحصة ${i + 1} (${p}/${sum}) = ${fmtNum((total * p) / sum, rounding)}`);
      const res: SolutionResult = {
        banner: shares.join('  |  '),
        steps: [
          { title: 'مجموع الأجزاء', detail: `${parts.join(' + ')} = ${sum} جزءاً` },
          { title: 'قيمة الجزء الواحد', detail: `${total} ÷ ${sum} = ${fmtNum(total / sum, rounding)}` },
          { title: 'توزيع الحصص', detail: shares.join(' ، ') },
        ],
      };
      setSolution(res);
      onRecordHistory('تقسيم الحصص', `${total} بنسبة ${raw}`, res.banner);
    } else {
      const pct = Number(raw);
      const partVal = (total * pct) / 100;
      const res: SolutionResult = {
        banner: `${pct}% من ${total} = ${fmtNum(partVal, rounding)}`,
        metrics: [
          { label: 'القيمة المقتطعة', value: fmtNum(partVal, rounding) },
          { label: 'المتبقي بعد الخصم', value: fmtNum(total - partVal, rounding) },
          { label: 'الإجمالي بعد الزيادة', value: fmtNum(total + partVal, rounding) },
        ],
        steps: [
          { title: 'تطبيق النسبة المئوية', detail: `${total} × (${pct} / 100) = ${fmtNum(partVal, rounding)}` },
        ],
      };
      setSolution(res);
      onRecordHistory('النسبة المئوية', `${pct}% من ${total}`, res.banner);
    }
  };

  const solveProfit = () => {
    setError(null);
    const cost = Number(profit.cost);
    const sell = Number(profit.sell);
    const taxPct = Number(profit.taxOrDiscount) || 0;
    if (cost <= 0) {
      setError('يجب أن يكون سعر التكلفة أكبر من صفر.');
      return;
    }
    const grossDiff = sell - cost;
    const roiPct = (grossDiff / cost) * 100;
    const marginPct = sell > 0 ? (grossDiff / sell) * 100 : 0;
    const sellAfterTax = sell * (1 + taxPct / 100);

    const res: SolutionResult = {
      banner: `${grossDiff >= 0 ? 'صافي ربح' : 'خسارة'}: ${fmtNum(Math.abs(grossDiff), rounding)} (${fmtNum(Math.abs(roiPct), rounding)}%)`,
      metrics: [
        { label: grossDiff >= 0 ? 'الربح' : 'الخسارة', value: fmtNum(Math.abs(grossDiff), rounding) },
        { label: 'نسبة العائد على التكلفة', value: `${fmtNum(roiPct, rounding)}%` },
        { label: 'هامش الربح من البيع', value: `${fmtNum(marginPct, rounding)}%` },
        { label: `البيع مع ضريبة ${taxPct}%`, value: fmtNum(sellAfterTax, rounding) },
      ],
      steps: [
        { title: 'حساب الفرق بين البيع والتكلفة', detail: `${sell} - ${cost} = ${fmtNum(grossDiff, rounding)}` },
        { title: 'نسبة الربح/الخسارة والهامش', detail: `على التكلفة = ${fmtNum(roiPct, rounding)}% | هامش البيع = ${fmtNum(marginPct, rounding)}%` },
        { title: 'السعر الإجمالي بعد الضريبة', detail: `${sell} × (1 + ${taxPct}/100) = ${fmtNum(sellAfterTax, rounding)}` },
      ],
    };
    setSolution(res);
    onRecordHistory('الربح والخسارة', `تكلفة ${cost} بيع ${sell}`, res.banner);
  };

  const solveGcd = () => {
    setError(null);
    try {
      const nums = gcdInput
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n) && n !== 0);
      const res = solveGcdLcmNumbers(nums);
      setSolution(res);
      onRecordHistory('GCD / LCM', nums.join(', '), res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'أدخل أعداداً صحيحة');
    }
  };

  const solveSpeed = () => {
    setError(null);
    const dEmpty = speed.d.trim() === '';
    const vEmpty = speed.v.trim() === '';
    const tEmpty = speed.t.trim() === '';
    if ([dEmpty, vEmpty, tEmpty].filter(Boolean).length !== 1) {
      setError('اترك حقلاً واحداً فقط فارغاً (المسافة أو السرعة أو الزمن) لحسابه.');
      return;
    }

    let d = Number(speed.d);
    let v = Number(speed.v);
    let t = Number(speed.t);

    if (vEmpty) {
      if (t === 0) return setError('الزمن لا يمكن أن يساوي صفر.');
      v = d / t;
    } else if (dEmpty) {
      d = v * t;
    } else {
      if (v === 0) return setError('السرعة لا يمكن أن تساوي صفر.');
      t = d / v;
    }

    const vMs = v / 3.6;
    const res: SolutionResult = {
      banner: `المسافة d = ${fmtNum(d, rounding)} كم | السرعة v = ${fmtNum(v, rounding)} كم/س (${fmtNum(vMs, rounding)} م/ث) | الزمن t = ${fmtNum(t, rounding)} س`,
      metrics: [
        { label: 'المسافة (d)', value: `${fmtNum(d, rounding)} km` },
        { label: 'السرعة (km/h)', value: fmtNum(v, rounding) },
        { label: 'السرعة (m/s)', value: fmtNum(vMs, rounding) },
        { label: 'الزمن (hours)', value: `${fmtNum(t, rounding)} h` },
      ],
      steps: [
        { title: 'قانون الحركة المنتظمة', detail: `v = d / t  ←  d = v × t  ←  t = d / v` },
        { title: 'التحويل بين km/h و m/s', detail: `${fmtNum(v, rounding)} km/h ÷ 3.6 = ${fmtNum(vMs, rounding)} m/s` },
      ],
    };
    setSolution(res);
    setIsPlaying(true);
    onRecordHistory('السرعة والمسافة', `d=${d}, v=${v}, t=${t}`, res.banner);
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
          {[
            { id: 'prop' as const, label: 'النسبة والتناسب والحصص' },
            { id: 'profit' as const, label: 'الربح والخسارة والضريبة' },
            { id: 'gcd' as const, label: 'القاسم (GCD) والمضاعف (LCM)' },
            { id: 'speed' as const, label: 'السرعة والمسافة والزمن' },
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

        {tab === 'prop' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                حل التناسب (A / B = C / D) — اترك المجهول فارغاً
              </h3>
              <div className="grid grid-cols-2 gap-3" dir="ltr">
                {(['a', 'b', 'c', 'd'] as const).map((k) => (
                  <input
                    key={k}
                    type="number"
                    step="any"
                    placeholder={k.toUpperCase()}
                    value={prop[k]}
                    onChange={(e) => setProp({ ...prop, [k]: e.target.value })}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={solveProportion}
                className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                احسب المجهول
              </button>
            </div>

            <div className="space-y-4 border-t lg:border-t-0 lg:border-s border-slate-200 dark:border-slate-800 pt-5 lg:pt-0 lg:ps-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                النسبة المئوية أو تقسيم الحصص (مثال 2:3:5)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الإجمالي</label>
                  <input
                    type="number"
                    value={share.total}
                    onChange={(e) => setShare({ ...share, total: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">النسبة % أو الحصص</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={share.ratio}
                    onChange={(e) => setShare({ ...share, ratio: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={solveShare}
                className="rounded-xl bg-slate-800 dark:bg-slate-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 dark:hover:bg-slate-600"
              >
                احسب النسبة والحصص
              </button>
            </div>
          </div>
        )}

        {tab === 'profit' && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  سعر التكلفة
                </label>
                <input
                  type="number"
                  value={profit.cost}
                  onChange={(e) => setProfit({ ...profit, cost: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  سعر البيع
                </label>
                <input
                  type="number"
                  value={profit.sell}
                  onChange={(e) => setProfit({ ...profit, sell: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  نسبة الضريبة (%)
                </label>
                <input
                  type="number"
                  value={profit.taxOrDiscount}
                  onChange={(e) => setProfit({ ...profit, taxOrDiscount: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={solveProfit}
              className="mt-4 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              تحليل الربح والهامش
            </button>
          </div>
        )}

        {tab === 'gcd' && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              أدخل الأعداد مفصولة بفاصلة (مثال: 24, 36, 60)
            </label>
            <input
              type="text"
              dir="ltr"
              value={gcdInput}
              onChange={(e) => setGcdInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 font-math text-sm"
            />
            <button
              type="button"
              onClick={solveGcd}
              className="mt-4 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              إيجاد القواسم والتحليل الأولي
            </button>
          </div>
        )}

        {tab === 'speed' && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  المسافة (كم)
                </label>
                <input
                  type="number"
                  placeholder="اتركه فارغاً لحسابه"
                  value={speed.d}
                  onChange={(e) => setSpeed({ ...speed, d: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  السرعة (كم/ساعة)
                </label>
                <input
                  type="number"
                  placeholder="اتركه فارغاً لحسابه"
                  value={speed.v}
                  onChange={(e) => setSpeed({ ...speed, v: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  الزمن (ساعة)
                </label>
                <input
                  type="number"
                  placeholder="اتركه فارغاً لحسابه"
                  value={speed.t}
                  onChange={(e) => setSpeed({ ...speed, t: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={solveSpeed}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                احسب المجهول وحوّل الوحدات
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'إيقاف محاكاة الحركة' : 'تحريك المسار'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              التمثيل البياني المباشر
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
            <canvas ref={canvasRef} className="w-full h-[200px] block" />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip title="قوانين التناسب والأعمال والحركة" laws={RATIO_LAWS} />
    </div>
  );
};
