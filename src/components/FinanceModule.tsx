import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface FinanceModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

interface LoanRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

const FINANCE_LAWS = [
  {
    title: 'قانون الفائدة المركبة والعائد الفعلي',
    formula: 'A = P(1 + r/n)ⁿᵗ  |  EAR = (1 + r/n)ⁿ - 1',
    note: 'يضاعف العائد المتراكم بزيادة عدد دورات التركيب n سنوياً',
  },
  {
    title: 'قسط القرض المتساوي (EMI)',
    formula: 'M = P · [ i(1 + i)ⁿ ] / [ (1 + i)ⁿ - 1 ]',
    note: 'حيث i = المعدل السنوي / 12 و n = عدد الأقساط الشهرية',
  },
  {
    title: 'القيمة الحقيقية المعدّلة للتضخم',
    formula: 'Real Value = Nominal / (1 + inflation)ᵗ',
    note: 'تعكس القوة الشرائية الفعلية للمبلغ في المستقبل',
  },
  {
    title: 'تحليل نقطة التعادل',
    formula: 'Q_BE = Fixed Costs / (Price - Variable Cost)',
    note: 'كمية المبيعات التي يتساوى عندها الإيراد الكلي مع التكلفة الكلية',
  },
];

export const FinanceModule: React.FC<FinanceModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'compound' | 'loan' | 'breakeven'>('compound');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Compound growth
  const [comp, setComp] = useState({
    principal: '10000',
    monthly: '500',
    rate: '8',
    years: '10',
    freq: '12',
    inflation: '2.5',
  });
  const [yearlyGrowth, setYearlyGrowth] = useState<Array<{ year: number; balance: number; contributed: number; interest: number }>>([]);

  // Loan amortization
  const [loan, setLoan] = useState({ amount: '250000', rate: '5.5', years: '15' });
  const [loanRows, setLoanRows] = useState<LoanRow[]>([]);

  // Break-even
  const [be, setBe] = useState({ fixed: '18000', variable: '22', price: '45', targetUnits: '1200' });

  const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const computeCompoundSeries = useCallback(() => {
    const P = Number(comp.principal) || 0;
    const PMT = Number(comp.monthly) || 0;
    const r = (Number(comp.rate) || 0) / 100;
    const yrs = Math.max(1, Math.min(60, Math.round(Number(comp.years) || 1)));
    const n = Number(comp.freq) || 12;
    let balance = P;
    let totalContrib = P;
    const table: Array<{ year: number; balance: number; contributed: number; interest: number }> = [];
    for (let y = 1; y <= yrs; y++) {
      for (let m = 0; m < 12; m++) {
        balance += PMT;
        totalContrib += PMT;
        const monthlyRate = Math.pow(1 + r / n, n / 12) - 1;
        balance *= 1 + monthlyRate;
      }
      table.push({ year: y, balance, contributed: totalContrib, interest: balance - totalContrib });
    }
    return table;
  }, [comp]);

  const drawFinanceChart = useCallback(() => {
    const canvas = chartCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 540;
    const h = canvas.clientHeight || 230;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const padX = 48;
    const padY = 26;
    const plotW = w - padX * 1.5;
    const plotH = h - padY * 2;

    if (tab === 'compound') {
      const series = yearlyGrowth.length > 0 ? yearlyGrowth : computeCompoundSeries();
      const maxVal = Math.max(...series.map((s) => s.balance), 1);
      const inf = (Number(comp.inflation) || 0) / 100;
      const toX = (idx: number) => padX + (idx / Math.max(1, series.length - 1)) * plotW;
      const toY = (val: number) => padY + plotH - (val / maxVal) * plotH;

      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const gy = padY + (g / 4) * plotH;
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(padX + plotW, gy);
        ctx.stroke();
      }

      ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.16)';
      ctx.beginPath();
      series.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(toX(idx), toY(pt.balance)) : ctx.lineTo(toX(idx), toY(pt.balance))));
      for (let idx = series.length - 1; idx >= 0; idx--) ctx.lineTo(toX(idx), toY(series[idx].contributed));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      series.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(toX(idx), toY(pt.contributed)) : ctx.lineTo(toX(idx), toY(pt.contributed))));
      ctx.stroke();

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      series.forEach((pt, idx) => {
        const real = pt.balance / Math.pow(1 + inf, pt.year);
        if (idx === 0) ctx.moveTo(toX(idx), toY(real));
        else ctx.lineTo(toX(idx), toY(real));
      });
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      series.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(toX(idx), toY(pt.balance)) : ctx.lineTo(toX(idx), toY(pt.balance))));
      ctx.stroke();

      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('Nominal', padX + 6, 18);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText('Real', padX + 80, 18);
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('Contributed', padX + 135, 18);
    } else if (tab === 'loan') {
      const P = Math.max(1, Number(loan.amount) || 250000);
      const yrs = Math.max(1, Math.min(40, Math.round(Number(loan.years) || 15)));
      const annualR = Math.max(0, Number(loan.rate) || 5.5) / 100;
      const i = annualR / 12;
      const totalMonths = yrs * 12;
      const emi = i === 0 ? P / totalMonths : (P * (i * Math.pow(1 + i, totalMonths))) / (Math.pow(1 + i, totalMonths) - 1);
      let bal = P;
      const buckets: Array<{ principal: number; interest: number; balance: number }> = [];
      for (let y = 1; y <= yrs; y++) {
        let yp = 0;
        let yi = 0;
        for (let m = 0; m < 12; m++) {
          const intr = bal * i;
          const prin = Math.min(bal, emi - intr);
          bal = Math.max(0, bal - prin);
          yp += prin;
          yi += intr;
        }
        buckets.push({ principal: yp, interest: yi, balance: bal });
      }
      const maxY = Math.max(...buckets.map((b) => b.principal + b.interest), 1);
      const barW = Math.max(4, plotW / buckets.length - 4);
      buckets.forEach((b, idx) => {
        const x = padX + (idx / buckets.length) * plotW;
        const pH = (b.principal / maxY) * plotH;
        const iH = (b.interest / maxY) * plotH;
        ctx.fillStyle = '#10B981';
        ctx.fillRect(x, padY + plotH - pH, barW, pH);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x, padY + plotH - pH - iH, barW, iH);
      });
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      buckets.forEach((b, idx) => {
        const px = padX + ((idx + 0.5) / buckets.length) * plotW;
        const py = padY + plotH - (b.balance / P) * plotH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText('Principal', padX + 6, 18);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText('Interest', padX + 86, 18);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('Balance', padX + 160, 18);
    } else {
      const fixed = Math.max(0, Number(be.fixed) || 18000);
      const variable = Math.max(0, Number(be.variable) || 22);
      const price = Math.max(0.01, Number(be.price) || 45);
      const contrib = price - variable;
      const beUnits = contrib > 0 ? fixed / contrib : 1000;
      const maxQ = Math.max(100, Number(be.targetUnits) || 1200, beUnits * 1.7);
      const maxMoney = Math.max(fixed + variable * maxQ, price * maxQ, 1);
      const toX = (q: number) => padX + (q / maxQ) * plotW;
      const toY = (val: number) => padY + plotH - (val / maxMoney) * plotH;

      ctx.strokeStyle = '#94A3B8';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(fixed));
      ctx.lineTo(toX(maxQ), toY(fixed));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(fixed));
      ctx.lineTo(toX(maxQ), toY(fixed + variable * maxQ));
      ctx.stroke();

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(toX(0), toY(0));
      ctx.lineTo(toX(maxQ), toY(price * maxQ));
      ctx.stroke();

      if (contrib > 0 && beUnits <= maxQ) {
        const bx = toX(beUnits);
        const by = toY(beUnits * price);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDark ? '#FDE68A' : '#0F172A';
        ctx.fillText(`BE: ${Math.ceil(beUnits)} units`, Math.min(w - 95, bx + 8), Math.max(24, by - 10));
      }
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#10B981';
      ctx.fillText('Revenue', padX + 6, 18);
      ctx.fillStyle = '#F43F5E';
      ctx.fillText('Total Cost', padX + 80, 18);
    }
  }, [tab, yearlyGrowth, computeCompoundSeries, comp.inflation, loan, be]);

  useEffect(() => {
    drawFinanceChart();
  }, [drawFinanceChart]);

  const exportChart = () => {
    const canvas = chartCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `finance-${tab}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const solveCompound = () => {
    setError(null);
    const P = Number(comp.principal) || 0;
    const PMT = Number(comp.monthly) || 0;
    const r = (Number(comp.rate) || 0) / 100;
    const yrs = Math.max(1, Math.min(60, Math.round(Number(comp.years) || 1)));
    const n = Number(comp.freq) || 12;
    const inf = (Number(comp.inflation) || 0) / 100;

    let balance = P;
    let totalContrib = P;
    const table: Array<{ year: number; balance: number; contributed: number; interest: number }> = [];

    for (let y = 1; y <= yrs; y++) {
      for (let m = 0; m < 12; m++) {
        balance += PMT;
        totalContrib += PMT;
        // Effective monthly rate from nominal annual compounded n times
        const monthlyRate = Math.pow(1 + r / n, n / 12) - 1;
        balance *= 1 + monthlyRate;
      }
      table.push({
        year: y,
        balance,
        contributed: totalContrib,
        interest: balance - totalContrib,
      });
    }

    const totalInterest = balance - totalContrib;
    const realValue = balance / Math.pow(1 + inf, yrs);
    const ear = (Math.pow(1 + r / n, n) - 1) * 100;

    setYearlyGrowth(table);
    setLoanRows([]);
    const res: SolutionResult = {
      banner: `القيمة المستقبلية بعد ${yrs} سنوات = ${fmtNum(balance, rounding)}`,
      metrics: [
        { label: 'إجمالي المودَع', value: fmtNum(totalContrib, rounding) },
        { label: 'صافي الأرباح المركبة', value: fmtNum(totalInterest, rounding) },
        { label: 'القيمة الحقيقية (بعد التضخم)', value: fmtNum(realValue, rounding) },
        { label: 'العائد السنوي الفعلي EAR', value: `${fmtNum(ear, rounding)}%` },
      ],
      steps: [
        {
          title: 'النمو المركب والإيداع الشهري',
          detail: `رأس المال المبدئي ${fmtNum(P, rounding)} + إيداعات شهرية ${fmtNum(PMT, rounding)} بعائد سنوي ${comp.rate}%`,
        },
        {
          title: 'القدرة الشرائية المعدلة للتضخم',
          detail: `باحتساب تضخم سنوي ${comp.inflation}% تكون القيمة الحالية المعادلة = ${fmtNum(realValue, rounding)}`,
        },
      ],
    };
    setSolution(res);
    onRecordHistory('الرياضيات المالية', `فائدة مركبة ${yrs} سنوات`, res.banner);
  };

  const solveLoan = () => {
    setError(null);
    const P = Number(loan.amount);
    const annualR = Number(loan.rate) / 100;
    const yrs = Math.max(1, Math.min(40, Number(loan.years)));
    if (P <= 0 || annualR < 0) {
      setError('يجب أن يكون مبلغ القرض موجباً ونسبة الفائدة غير سالبة.');
      return;
    }

    const totalMonths = Math.round(yrs * 12);
    const i = annualR / 12;
    const monthlyPay =
      i === 0 ? P / totalMonths : (P * (i * Math.pow(1 + i, totalMonths))) / (Math.pow(1 + i, totalMonths) - 1);

    let bal = P;
    const rows: LoanRow[] = [];
    for (let m = 1; m <= totalMonths; m++) {
      const interest = bal * i;
      const principal = Math.min(bal, monthlyPay - interest);
      bal = Math.max(0, bal - principal);
      rows.push({
        month: m,
        payment: monthlyPay,
        principal,
        interest,
        balance: bal,
      });
    }

    const totalPaid = monthlyPay * totalMonths;
    const totalInterest = totalPaid - P;

    setLoanRows(rows);
    setYearlyGrowth([]);
    const res: SolutionResult = {
      banner: `القسط الشهري = ${fmtNum(monthlyPay, rounding)}  |  إجمالي الفوائد = ${fmtNum(totalInterest, rounding)}`,
      metrics: [
        { label: 'القسط الشهري (EMI)', value: fmtNum(monthlyPay, rounding) },
        { label: 'إجمالي المدفوعات', value: fmtNum(totalPaid, rounding) },
        { label: 'إجمالي الفوائد', value: fmtNum(totalInterest, rounding) },
        { label: 'عدد الأقساط', value: `${totalMonths} شهراً` },
      ],
      steps: [
        {
          title: 'صيغة الاستهلاك القياسية (Amortization)',
          detail: `M = P · [i(1+i)ⁿ] / [(1+i)ⁿ - 1] حيث i = ${fmtNum(i * 100, rounding)}% شهرياً`,
        },
        {
          title: 'تفصيل الدفعة الأولى',
          detail: `أصل القرض: ${fmtNum(rows[0].principal, rounding)} · الفائدة: ${fmtNum(rows[0].interest, rounding)}`,
        },
      ],
    };
    setSolution(res);
    onRecordHistory('جدول القروض', `${P} لمدة ${yrs} سنة @ ${loan.rate}%`, res.banner);
  };

  const solveBreakEven = () => {
    setError(null);
    const fixed = Number(be.fixed) || 0;
    const variable = Number(be.variable) || 0;
    const price = Number(be.price) || 0;
    const target = Number(be.targetUnits) || 0;

    const contribMargin = price - variable;
    if (contribMargin <= 0) {
      setError('يجب أن يكون سعر البيع أكبر من التكلفة المتغيرة للوحدة لتحقيق التعادل.');
      return;
    }

    const beUnits = fixed / contribMargin;
    const beRevenue = beUnits * price;
    const targetProfit = target * contribMargin - fixed;
    const marginRatio = (contribMargin / price) * 100;

    setLoanRows([]);
    setYearlyGrowth([]);
    const res: SolutionResult = {
      banner: `نقطة التعادل = ${fmtNum(Math.ceil(beUnits), rounding)} وحدة (${fmtNum(beRevenue, rounding)} إيراد)`,
      metrics: [
        { label: 'وحدات التعادل', value: fmtNum(beUnits, rounding) },
        { label: 'إيرادات التعادل', value: fmtNum(beRevenue, rounding) },
        { label: 'هامش المساهمة للوحدة', value: `${fmtNum(contribMargin, rounding)} (${fmtNum(marginRatio, rounding)}%)` },
        { label: `الربح عند ${target} وحدة`, value: fmtNum(targetProfit, rounding) },
      ],
      steps: [
        { title: 'هامش المساهمة', detail: `سعر البيع (${price}) - التكلفة المتغيرة (${variable}) = ${fmtNum(contribMargin, rounding)}` },
        { title: 'معادلة التعادل', detail: `التكاليف الثابتة (${fixed}) ÷ هامش المساهمة (${fmtNum(contribMargin, rounding)}) = ${fmtNum(beUnits, rounding)} وحدة` },
        { title: 'صافي الربح أو الخسارة المستهدفة', detail: `عند بيع ${target} وحدة ← الصافي = ${fmtNum(targetProfit, rounding)}` },
      ],
    };
    setSolution(res);
    onRecordHistory('نقطة التعادل', `ثابت ${fixed}، سعر ${price}`, res.banner);
  };

  const exportLoanCsv = () => {
    if (loanRows.length === 0) return;
    const header = 'Month,Payment,Principal,Interest,RemainingBalance\n';
    const body = loanRows
      .map(
        (r) =>
          `${r.month},${r.payment.toFixed(2)},${r.principal.toFixed(2)},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `loan-amortization-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5 mb-6">
          {[
            { id: 'compound' as const, label: 'الفائدة المركبة والنمو الاستثماري' },
            { id: 'loan' as const, label: 'حاسبة القروض وجدول السداد' },
            { id: 'breakeven' as const, label: 'تحليل نقطة التعادل والأرباح' },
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

        {tab === 'compound' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">رأس المال المبدئي</label>
                <input type="number" step="any" value={comp.principal} onChange={(e) => setComp({ ...comp, principal: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">الإيداع الشهري</label>
                <input type="number" step="any" value={comp.monthly} onChange={(e) => setComp({ ...comp, monthly: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">العائد السنوي (%)</label>
                <input type="number" step="any" value={comp.rate} onChange={(e) => setComp({ ...comp, rate: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">المدة (سنوات)</label>
                <input type="number" min={1} max={60} value={comp.years} onChange={(e) => setComp({ ...comp, years: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">دورية التركيب</label>
                <select value={comp.freq} onChange={(e) => setComp({ ...comp, freq: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm">
                  <option value="12">شهرياً (12×)</option>
                  <option value="4">ربع سنوي (4×)</option>
                  <option value="1">سنوياً (1×)</option>
                  <option value="365">يومياً (365×)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">معدل التضخم (%)</label>
                <input type="number" step="any" value={comp.inflation} onChange={(e) => setComp({ ...comp, inflation: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
            </div>
            <button type="button" onClick={solveCompound} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
              احسب النمو الاستثماري والجدول السنوي
            </button>
          </div>
        )}

        {tab === 'loan' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">مبلغ القرض</label>
                <input type="number" step="any" value={loan.amount} onChange={(e) => setLoan({ ...loan, amount: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">نسبة الفائدة السنوية (%)</label>
                <input type="number" step="any" value={loan.rate} onChange={(e) => setLoan({ ...loan, rate: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">مدة السداد (سنوات)</label>
                <input type="number" min={1} max={40} value={loan.years} onChange={(e) => setLoan({ ...loan, years: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={solveLoan} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                حساب القسط وجدول الاستهلاك
              </button>
              {loanRows.length > 0 && (
                <button type="button" onClick={exportLoanCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير جدول السداد CSV</span>
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'breakeven' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">التكاليف الثابتة</label>
                <input type="number" step="any" value={be.fixed} onChange={(e) => setBe({ ...be, fixed: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">التكلفة المتغيرة / وحدة</label>
                <input type="number" step="any" value={be.variable} onChange={(e) => setBe({ ...be, variable: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">سعر بيع الوحدة</label>
                <input type="number" step="any" value={be.price} onChange={(e) => setBe({ ...be, price: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">كمية المبيعات المستهدفة</label>
                <input type="number" step="any" value={be.targetUnits} onChange={(e) => setBe({ ...be, targetUnits: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
              </div>
            </div>
            <button type="button" onClick={solveBreakEven} className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
              حساب نقطة التعادل
            </button>
          </div>
        )}

        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              المخطط المالي التفاعلي
            </span>
            <button
              type="button"
              onClick={exportChart}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-3 h-3" />
              <span>PNG</span>
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#070B14]">
            <canvas ref={chartCanvasRef} className="w-full h-[230px] block" />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />

        {tab === 'compound' && yearlyGrowth.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-start">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-start">السنة</th>
                  <th className="px-4 py-2.5 font-semibold text-end">إجمالي الإيداعات</th>
                  <th className="px-4 py-2.5 font-semibold text-end">الأرباح المتراكمة</th>
                  <th className="px-4 py-2.5 font-semibold text-end">الرصيد النهائي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-math tabular-nums">
                {yearlyGrowth.map((row) => (
                  <tr key={row.year} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="px-4 py-2 text-start">{row.year}</td>
                    <td className="px-4 py-2 text-end">{fmtNum(row.contributed, rounding)}</td>
                    <td className="px-4 py-2 text-end text-emerald-600 dark:text-emerald-400">{fmtNum(row.interest, rounding)}</td>
                    <td className="px-4 py-2 text-end font-semibold text-sky-700 dark:text-sky-300">{fmtNum(row.balance, rounding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'loan' && loanRows.length > 0 && (
          <div className="mt-6 max-h-[340px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-start">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-start">الشهر</th>
                  <th className="px-4 py-2.5 font-semibold text-end">القسط</th>
                  <th className="px-4 py-2.5 font-semibold text-end">سداد الأصل</th>
                  <th className="px-4 py-2.5 font-semibold text-end">الفائدة</th>
                  <th className="px-4 py-2.5 font-semibold text-end">الرصيد المتبقي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-math tabular-nums">
                {loanRows.slice(0, 120).map((row) => (
                  <tr key={row.month} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="px-4 py-2 text-start">{row.month}</td>
                    <td className="px-4 py-2 text-end">{fmtNum(row.payment, rounding)}</td>
                    <td className="px-4 py-2 text-end text-emerald-600 dark:text-emerald-400">{fmtNum(row.principal, rounding)}</td>
                    <td className="px-4 py-2 text-end text-amber-600 dark:text-amber-400">{fmtNum(row.interest, rounding)}</td>
                    <td className="px-4 py-2 text-end font-semibold">{fmtNum(row.balance, rounding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <LawStrip title="قوانين الرياضيات المالية والاقتصاد" laws={FINANCE_LAWS} />
    </div>
  );
};
