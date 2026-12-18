import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import {
  solveBodeTransfer,
  solveChebyshev,
  solveGoldenSection,
  solveGradientDescent2D,
  solveKalman1D,
  solveLagrangeConstraint,
  solveNelderMead2D,
  solvePIDStepResponse,
  solveRouthHurwitz,
  solveSimplexLP,
} from '../utils/ultraEngineOptSpec';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface OptControlModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type OptTab =
  | 'golden'
  | 'gd'
  | 'nelder'
  | 'lagrange'
  | 'simplex'
  | 'bode'
  | 'pid'
  | 'routh'
  | 'kalman'
  | 'chebyshev';

const TABS: Array<{ id: OptTab; label: string }> = [
  { id: 'golden', label: '1. البحث الذهبي' },
  { id: 'gd', label: '2. الانحدار والزخم' },
  { id: 'nelder', label: '3. نيلدر-ميد 2D' },
  { id: 'lagrange', label: '4. مضاعفات لاغرانج' },
  { id: 'simplex', label: '5. البرمجة الخطية Simplex' },
  { id: 'bode', label: '6. مخطط بود Bode' },
  { id: 'pid', label: '7. متحكم PID' },
  { id: 'routh', label: '8. معيار راوث-هورفيتز' },
  { id: 'kalman', label: '9. مرشح كالمان 1D' },
  { id: 'chebyshev', label: '10. تشيبيشيف Tn(x)' },
];

export const OptControlModule: React.FC<OptControlModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<OptTab>('pid');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // #1 Golden Section
  const [gsExpr, setGsExpr] = useState('(x - 2.3)^2 + 0.5*sin(3*x)');
  const [gsA, setGsA] = useState('-1');
  const [gsB, setGsB] = useState('5');
  const [gsRes, setGsRes] = useState<{ xMin: number; fMin: number } | null>(null);

  // #2 GD vs Momentum
  const [gdExpr, setGdExpr] = useState('(x - 1.5)^2 + 4*(y + 0.8)^2');
  const [gdX0, setGdX0] = useState('-2.5');
  const [gdY0, setGdY0] = useState('2.2');
  const [gdLr, setGdLr] = useState('0.08');
  const [gdPaths, setGdPaths] = useState<{
    gd: Array<{ x: number; y: number }>;
    mom: Array<{ x: number; y: number }>;
  } | null>(null);

  // #3 Nelder-Mead
  const [nmExpr, setNmExpr] = useState('(1 - x)^2 + 5*(y - x^2)^2');
  const [nmX0, setNmX0] = useState('-1.2');
  const [nmY0, setNmY0] = useState('1.5');
  const [nmHist, setNmHist] = useState<Array<{ x: number; y: number }>>([]);

  // #4 Lagrange
  const [lagF, setLagF] = useState('x^2 + y^2');
  const [lagG, setLagG] = useState('2*x + y - 5');
  const [lagX0, setLagX0] = useState('1');
  const [lagY0, setLagY0] = useState('1');

  // #5 Simplex LP (max c1*x1 + c2*x2 s.t. 2 constraints)
  const [lpC, setLpC] = useState('3, 5');
  const [lpA1, setLpA1] = useState('1, 0');
  const [lpA2, setLpA2] = useState('0, 2');
  const [lpA3, setLpA3] = useState('3, 2');
  const [lpB, setLpB] = useState('4, 12, 18');

  // #6 Bode
  const [bodeNum, setBodeNum] = useState('10');
  const [bodeDen, setBodeDen] = useState('1, 3, 2');
  const [bodeData, setBodeData] = useState<{ freqs: number[]; magDb: number[]; phaseDeg: number[] } | null>(null);

  // #7 PID
  const [kp, setKp] = useState(2.8);
  const [ki, setKi] = useState(1.6);
  const [kd, setKd] = useState(0.9);
  const [pidData, setPidData] = useState<{ times: number[]; outputs: number[] } | null>(null);

  // #8 Routh-Hurwitz
  const [routhCoeffs, setRouthCoeffs] = useState('1, 4, 5, 2');

  // #9 Kalman 1D
  const [kalQ, setKalQ] = useState(0.05);
  const [kalR, setKalR] = useState(0.6);
  const [kalStr, setKalStr] = useState('10.2, 9.6, 10.8, 11.4, 10.1, 12.0, 11.7, 12.4, 11.9, 12.8');
  const [kalData, setKalData] = useState<{ meas: number[]; est: number[] } | null>(null);

  // #10 Chebyshev
  const [chebN, setChebN] = useState(5);
  const [chebX, setChebX] = useState('0.4');
  const [chebRoots, setChebRoots] = useState<number[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'golden') {
        const out = solveGoldenSection(gsExpr, Number(gsA), Number(gsB), rounding);
        setGsRes({ xMin: out.xMin, fMin: out.fMin });
        res = out;
        q = `Golden [${gsA}, ${gsB}]: ${gsExpr}`;
      } else if (tab === 'gd') {
        const out = solveGradientDescent2D(gdExpr, Number(gdX0), Number(gdY0), Number(gdLr), 35, rounding);
        setGdPaths({ gd: out.gdPath, mom: out.momPath });
        res = out;
        q = `GD vs Momentum: ${gdExpr}`;
      } else if (tab === 'nelder') {
        const out = solveNelderMead2D(nmExpr, Number(nmX0), Number(nmY0), rounding);
        setNmHist(out.history);
        res = out;
        q = `Nelder-Mead: ${nmExpr}`;
      } else if (tab === 'lagrange') {
        res = solveLagrangeConstraint(lagF, lagG, Number(lagX0), Number(lagY0), rounding);
        q = `min ${lagF} s.t. ${lagG}=0`;
      } else if (tab === 'simplex') {
        const parseVec = (s: string) => s.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        const c = parseVec(lpC);
        const A = [parseVec(lpA1), parseVec(lpA2), parseVec(lpA3)].filter((row) => row.length === c.length);
        const b = parseVec(lpB).slice(0, A.length);
        if (c.length < 2 || A.length < 1 || b.length !== A.length) throw new Error('تأكد من توافق أبعاد قيود السمبلكس.');
        res = solveSimplexLP(c, A, b, rounding);
        q = `Simplex max(${lpC})`;
      } else if (tab === 'bode') {
        const num = bodeNum.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        const den = bodeDen.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        const out = solveBodeTransfer(num, den, rounding);
        setBodeData({ freqs: out.freqs, magDb: out.magDb, phaseDeg: out.phaseDeg });
        res = out;
        q = `Bode [${bodeNum}] / [${bodeDen}]`;
      } else if (tab === 'pid') {
        const out = solvePIDStepResponse(kp, ki, kd, rounding);
        setPidData({ times: out.times, outputs: out.outputs });
        res = out;
        q = `PID Kp=${kp}, Ki=${ki}, Kd=${kd}`;
      } else if (tab === 'routh') {
        const coeffs = routhCoeffs.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        res = solveRouthHurwitz(coeffs, rounding);
        q = `Routh [${routhCoeffs}]`;
      } else if (tab === 'kalman') {
        const meas = kalStr.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        if (meas.length < 2) throw new Error('أدخل قياسين رقميين على الأقل.');
        const out = solveKalman1D(kalQ, kalR, meas, rounding);
        setKalData({ meas, est: out.est });
        res = out;
        q = `Kalman Q=${kalQ}, R=${kalR}`;
      } else {
        const out = solveChebyshev(chebN, Number(chebX), rounding);
        setChebRoots(out.roots);
        res = out;
        q = `Chebyshev T_${chebN}(${chebX})`;
      }
      setSolution(res);
      onRecordHistory('التحسين ونظم التحكم', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تنفيذ الحساب.');
    }
  }, [
    tab,
    rounding,
    gsExpr,
    gsA,
    gsB,
    gdExpr,
    gdX0,
    gdY0,
    gdLr,
    nmExpr,
    nmX0,
    nmY0,
    lagF,
    lagG,
    lagX0,
    lagY0,
    lpC,
    lpA1,
    lpA2,
    lpA3,
    lpB,
    bodeNum,
    bodeDen,
    kp,
    ki,
    kd,
    routhCoeffs,
    kalQ,
    kalR,
    kalStr,
    chebN,
    chebX,
    onRecordHistory,
  ]);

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

    const gridColor = isDark ? '#1E293B' : '#E2E8F0';
    const textColor = isDark ? '#94A3B8' : '#475569';
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (h * i) / 4);
      ctx.lineTo(w, (h * i) / 4);
      ctx.stroke();
    }

    const pad = 28;

    if (tab === 'golden') {
      const a = Math.min(Number(gsA) || -1, Number(gsB) || 5);
      const b = Math.max(Number(gsA) || -1, Number(gsB) || 5);
      if (b - a < 1e-6) return;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 120; i++) {
        const x = a + ((b - a) * i) / 120;
        try {
          const y = evaluateExpression(gsExpr, { x }, 'RAD');
          if (Number.isFinite(y)) pts.push({ x, y });
        } catch {
          return;
        }
      }
      if (pts.length < 2) return;
      const ys = pts.map((p) => p.y);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys, minY + 1e-4);
      const mapX = (x: number) => pad + ((x - a) / (b - a)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / (maxY - minY)) * (h - 2 * pad);

      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();

      if (gsRes) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(mapX(gsRes.xMin), mapY(gsRes.fMin), 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tab === 'gd' && gdPaths) {
      const all = [...gdPaths.gd, ...gdPaths.mom];
      const xs = all.map((p) => p.x);
      const ys = all.map((p) => p.y);
      const minX = Math.min(...xs, -1);
      const maxX = Math.max(...xs, 3);
      const minY = Math.min(...ys, -2);
      const maxY = Math.max(...ys, 2);
      const mapX = (x: number) => pad + ((x - minX) / Math.max(1e-4, maxX - minX)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / Math.max(1e-4, maxY - minY)) * (h - 2 * pad);

      const drawTrack = (pts: Array<{ x: number; y: number }>, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
        ctx.stroke();
      };
      drawTrack(gdPaths.gd, '#F43F5E');
      drawTrack(gdPaths.mom, '#10B981');
      ctx.fillStyle = '#F43F5E';
      ctx.font = '11px monospace';
      ctx.fillText('GD (Red)', 14, 18);
      ctx.fillStyle = '#10B981';
      ctx.fillText('Momentum (Green)', 90, 18);
    } else if (tab === 'nelder' && nmHist.length > 1) {
      const xs = nmHist.map((p) => p.x);
      const ys = nmHist.map((p) => p.y);
      const minX = Math.min(...xs) - 0.5;
      const maxX = Math.max(...xs) + 0.5;
      const minY = Math.min(...ys) - 0.5;
      const maxY = Math.max(...ys) + 0.5;
      const mapX = (x: number) => pad + ((x - minX) / Math.max(1e-4, maxX - minX)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / Math.max(1e-4, maxY - minY)) * (h - 2 * pad);

      ctx.strokeStyle = '#8B5CF6';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      nmHist.forEach((p, idx) => (idx === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();
      const last = nmHist[nmHist.length - 1];
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(mapX(last.x), mapY(last.y), 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (tab === 'bode' && bodeData) {
      const minM = Math.min(...bodeData.magDb);
      const maxM = Math.max(...bodeData.magDb, minM + 5);
      const mapX = (i: number) => pad + (i / (bodeData.freqs.length - 1)) * (w - 2 * pad);
      const mapY = (m: number) => h - pad - ((m - minM) / (maxM - minM)) * (h - 2 * pad);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      bodeData.magDb.forEach((m, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(m)) : ctx.lineTo(mapX(i), mapY(m))));
      ctx.stroke();

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      bodeData.phaseDeg.forEach((p, i) => {
        const py = h - pad - ((p + 180) / 180) * (h - 2 * pad);
        if (i === 0) ctx.moveTo(mapX(i), py);
        else ctx.lineTo(mapX(i), py);
      });
      ctx.stroke();
      ctx.fillStyle = '#0EA5E9';
      ctx.font = '11px monospace';
      ctx.fillText('Magnitude (dB)', 14, 18);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText('Phase (deg)', 125, 18);
    } else if (tab === 'pid' && pidData) {
      const maxY = Math.max(1.3, ...pidData.outputs);
      const minY = Math.min(0, ...pidData.outputs);
      const maxT = pidData.times[pidData.times.length - 1] || 12;
      const mapX = (t: number) => pad + (t / maxT) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / Math.max(1e-4, maxY - minY)) * (h - 2 * pad);

      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#10B981';
      ctx.beginPath();
      ctx.moveTo(pad, mapY(1));
      ctx.lineTo(w - pad, mapY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pidData.outputs.forEach((y, i) => {
        const x = mapX(pidData.times[i]);
        const py = mapY(y);
        if (i === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      });
      ctx.stroke();
      ctx.fillStyle = textColor;
      ctx.font = '11px monospace';
      ctx.fillText('Target y=1.0', w - 95, mapY(1) - 6);
    } else if (tab === 'kalman' && kalData) {
      const all = [...kalData.meas, ...kalData.est];
      const minY = Math.min(...all) - 0.5;
      const maxY = Math.max(...all) + 0.5;
      const mapX = (i: number) => pad + (i / Math.max(1, kalData.meas.length - 1)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / Math.max(1e-4, maxY - minY)) * (h - 2 * pad);

      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      kalData.meas.forEach((m, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(m)) : ctx.lineTo(mapX(i), mapY(m))));
      ctx.stroke();

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      kalData.est.forEach((e, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(e)) : ctx.lineTo(mapX(i), mapY(e))));
      ctx.stroke();
      ctx.fillStyle = '#10B981';
      ctx.font = '11px monospace';
      ctx.fillText('Kalman Estimate', 14, 18);
    } else if (tab === 'chebyshev') {
      const mapX = (x: number) => pad + ((x + 1) / 2) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y + 1.15) / 2.3) * (h - 2 * pad);
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = -1 + (2 * i) / 160;
        const y = Math.cos(chebN * Math.acos(Math.max(-1, Math.min(1, x))));
        if (i === 0) ctx.moveTo(mapX(x), mapY(y));
        else ctx.lineTo(mapX(x), mapY(y));
      }
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      chebRoots.forEach((rt) => {
        ctx.beginPath();
        ctx.arc(mapX(rt), mapY(0), 5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      ctx.fillStyle = textColor;
      ctx.font = '13px sans-serif';
      ctx.fillText(
        tab === 'lagrange'
          ? 'شرط KKT: ∇f = λ∇g — نقطة التماس الهندسي'
          : tab === 'simplex'
            ? 'نقاط الزوايا الأساسية للبرمجة الخطية (Simplex Tableau)'
            : 'تحديد الاستقرار من إشارات العمود الأول (راوث-هورفيتز)',
        24,
        h / 2,
      );
    }
  }, [tab, isDark, gsA, gsB, gsExpr, gsRes, gdPaths, nmHist, bodeData, pidData, kalData, chebN, chebRoots]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              مختبر التحسين العددي ونظم التحكم المتقدمة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              10 أدوات احترافية: البحث الذهبي، الانحدار والزخم، نيلدر-ميد، لاغرانج، Simplex، Bode، PID، راوث-هورفيتز، كالمان وتشيبيشيف
            </p>
          </div>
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
            {tab === 'golden' && (
              <div className="space-y-2.5">
                <label className="block text-xs text-slate-500">الدالة f(x)</label>
                <input type="text" dir="ltr" value={gsExpr} onChange={(e) => setGsExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" dir="ltr" value={gsA} onChange={(e) => setGsA(e.target.value)} placeholder="a" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={gsB} onChange={(e) => setGsB(e.target.value)} placeholder="b" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'gd' && (
              <div className="space-y-2.5">
                <label className="block text-xs text-slate-500">الدالة ثنائية المتغير f(x, y)</label>
                <input type="text" dir="ltr" value={gdExpr} onChange={(e) => setGdExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.2" dir="ltr" value={gdX0} onChange={(e) => setGdX0(e.target.value)} placeholder="x₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.2" dir="ltr" value={gdY0} onChange={(e) => setGdY0(e.target.value)} placeholder="y₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.01" dir="ltr" value={gdLr} onChange={(e) => setGdLr(e.target.value)} placeholder="η" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'nelder' && (
              <div className="space-y-2.5">
                <label className="block text-xs text-slate-500">دالة الهدف f(x, y)</label>
                <input type="text" dir="ltr" value={nmExpr} onChange={(e) => setNmExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.2" dir="ltr" value={nmX0} onChange={(e) => setNmX0(e.target.value)} placeholder="x₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.2" dir="ltr" value={nmY0} onChange={(e) => setNmY0(e.target.value)} placeholder="y₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'lagrange' && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={lagF} onChange={(e) => setLagF(e.target.value)} placeholder="f(x,y)" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" dir="ltr" value={lagG} onChange={(e) => setLagG(e.target.value)} placeholder="القيد g(x,y) = 0" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" dir="ltr" value={lagX0} onChange={(e) => setLagX0(e.target.value)} placeholder="x₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={lagY0} onChange={(e) => setLagY0(e.target.value)} placeholder="y₀" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'simplex' && (
              <div className="space-y-2" dir="ltr">
                <input type="text" value={lpC} onChange={(e) => setLpC(e.target.value)} placeholder="c: 3, 5" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={lpA1} onChange={(e) => setLpA1(e.target.value)} placeholder="A1: 1, 0" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={lpA2} onChange={(e) => setLpA2(e.target.value)} placeholder="A2: 0, 2" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={lpA3} onChange={(e) => setLpA3(e.target.value)} placeholder="A3: 3, 2" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={lpB} onChange={(e) => setLpB(e.target.value)} placeholder="b: 4, 12, 18" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'bode' && (
              <div className="space-y-2.5">
                <label className="block text-xs text-slate-500">معاملات البسط والمقام (الأعلى قوة أولاً)</label>
                <input type="text" dir="ltr" value={bodeNum} onChange={(e) => setBodeNum(e.target.value)} placeholder="البسط: 10" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" dir="ltr" value={bodeDen} onChange={(e) => setBodeDen(e.target.value)} placeholder="المقام: 1, 3, 2" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'pid' && (
              <div className="space-y-2.5">
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>التناسب Kp</span><span className="font-math font-bold">{kp}</span></label>
                  <input type="range" min={0.2} max={10} step={0.1} value={kp} onChange={(e) => setKp(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>التكامل Ki</span><span className="font-math font-bold">{ki}</span></label>
                  <input type="range" min={0} max={6} step={0.1} value={ki} onChange={(e) => setKi(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>التفاضل Kd</span><span className="font-math font-bold">{kd}</span></label>
                  <input type="range" min={0} max={5} step={0.1} value={kd} onChange={(e) => setKd(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>
            )}

            {tab === 'routh' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">معاملات المميز [a_n, ..., a_0]</label>
                <input type="text" dir="ltr" value={routhCoeffs} onChange={(e) => setRouthCoeffs(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'kalman' && (
              <div className="space-y-2">
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>ضجيج العملية Q</span><span className="font-math font-bold">{kalQ}</span></label>
                  <input type="range" min={0.01} max={1} step={0.02} value={kalQ} onChange={(e) => setKalQ(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>ضجيج القياس R</span><span className="font-math font-bold">{kalR}</span></label>
                  <input type="range" min={0.05} max={3} step={0.05} value={kalR} onChange={(e) => setKalR(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <textarea rows={2} dir="ltr" value={kalStr} onChange={(e) => setKalStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'chebyshev' && (
              <div className="space-y-2.5">
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>الدرجة n</span><span className="font-math font-bold">{chebN}</span></label>
                  <input type="range" min={1} max={12} step={1} value={chebN} onChange={(e) => setChebN(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <input type="number" step="0.05" min={-1} max={1} dir="ltr" value={chebX} onChange={(e) => setChebX(e.target.value)} placeholder="x ∈ [-1, 1]" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب وارسم التحليل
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
        title="قوانين التحسين ونظرية التحكم الآلي"
        laws={[
          { title: 'مضاعفات لاغرانج KKT', formula: '∇f(x*) = λ · ∇g(x*)', note: 'عند النقطة المثلى المقيدة تتوازى متجهات التدرج للدالة والقيد.' },
          { title: 'متحكم PID الزمني', formula: 'u(t) = Kp·e(t) + Ki∫e(τ)dτ + Kd·de/dt', note: 'يوازن سرعة الاستجابة (Kp)، الخطأ الدائم (Ki)، وتخميد التجاوز (Kd).' },
          { title: 'تحديث مرشح كالمان', formula: 'K_k = P⁻/(P⁻ + R) , x̂_k = x̂⁻ + K_k(z_k - x̂⁻)', note: 'الوزن الأمثل بين تنبؤ النموذج والقياس المشوّش بالضجيج.' },
        ]}
      />
    </div>
  );
};
