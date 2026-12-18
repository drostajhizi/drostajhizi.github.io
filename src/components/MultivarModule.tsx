import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveArcAndSurfaceRev,
  solveConvolution,
  solveDFT,
  solveDoubleIntegral,
  solveGradient2D,
  solveHessian2D,
  solveJacobian2D,
  solveLineIntegral,
  solvePadeVsTaylor,
  solveVectorField2D,
} from '../utils/proMathEngineA';
import { evaluateExpression } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface MultivarModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type MultiTab =
  | 'gradient'
  | 'hessian'
  | 'jacobian'
  | 'doubleint'
  | 'lineint'
  | 'divcurl'
  | 'dft'
  | 'conv'
  | 'revolution'
  | 'pade';

export const MultivarModule: React.FC<MultivarModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<MultiTab>('gradient');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fxyExpr, setFxyExpr] = useState('x^2 + 2*y^2 - 2*x');
  const [ptX, setPtX] = useState('1');
  const [ptY, setPtY] = useState('0');
  const [dirUx, setDirUx] = useState('3');
  const [dirUy, setDirUy] = useState('4');

  const [jacF1, setJacF1] = useState('x^2 - y^2');
  const [jacF2, setJacF2] = useState('2*x*y');

  const [dblBounds, setDblBounds] = useState({ ax: '0', bx: '2', ay: '0', by: '1', n: '16' });

  const [lineF, setLineF] = useState('x^2 + y^2');
  const [lineX, setLineX] = useState('2*cos(t)');
  const [lineY, setLineY] = useState('2*sin(t)');
  const [lineT0, setLineT0] = useState('0');
  const [lineT1, setLineT1] = useState('3.14159');

  const [vfP, setVfP] = useState('-y');
  const [vfQ, setVfQ] = useState('x');

  const [dftSamplesStr, setDftSamplesStr] = useState('1, 0.707, 0, -0.707, -1, -0.707, 0, 0.707');
  const [convXStr, setConvXStr] = useState('1, 2, 3, 2');
  const [convHStr, setConvHStr] = useState('1, 0.5, -0.5');

  const [revExpr, setRevExpr] = useState('sqrt(x)');
  const [revA, setRevA] = useState('0');
  const [revB, setRevB] = useState('4');

  const [padeExpr, setPadeExpr] = useState('exp(x)');
  const [padeX, setPadeX] = useState('1.5');

  const [dftBins, setDftBins] = useState<Array<{ k: number; mag: number }>>([]);
  const [convOut, setConvOut] = useState<number[]>([]);
  const [padeData, setPadeData] = useState<{ taylor: number[]; pNum: number[]; pDen: number[] } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    if (tab === 'divcurl') {
      const span = 4;
      const aspect = w / h;
      const toX = (x: number) => ((x + span * aspect) / (2 * span * aspect)) * w;
      const toY = (y: number) => h - ((y + span) / (2 * span)) * h;

      for (let gx = -5; gx <= 5; gx += 1) {
        for (let gy = -3; gy <= 3; gy += 1) {
          try {
            const vx = evaluateExpression(vfP, { x: gx, y: gy }, 'RAD');
            const vy = evaluateExpression(vfQ, { x: gx, y: gy }, 'RAD');
            const mag = Math.hypot(vx, vy) || 1;
            const scale = Math.min(0.75, mag * 0.25) / mag;
            const x1 = toX(gx);
            const y1 = toY(gy);
            const x2 = toX(gx + vx * scale);
            const y2 = toY(gy + vy * scale);
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.fillStyle = '#10B981';
            ctx.beginPath();
            ctx.arc(x2, y2, 2.3, 0, Math.PI * 2);
            ctx.fill();
          } catch {
            // ignore evaluation gaps
          }
        }
      }
    } else if (tab === 'dft' && dftBins.length > 0) {
      const maxM = Math.max(...dftBins.map((b) => b.mag), 0.1);
      const bw = Math.max(12, (w - 60) / dftBins.length - 5);
      dftBins.forEach((b, i) => {
        const bh = (b.mag / maxM) * (h - 60);
        const x = 30 + i * (bw + 5);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(x, h - 28 - bh, bw, bh);
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`k${b.k}`, x + bw / 2, h - 12);
      });
    } else if (tab === 'conv' && convOut.length > 0) {
      const maxAbs = Math.max(...convOut.map(Math.abs), 1);
      const bw = Math.max(16, (w - 60) / convOut.length - 6);
      const yMid = h / 2;
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.25)';
      ctx.beginPath();
      ctx.moveTo(20, yMid);
      ctx.lineTo(w - 20, yMid);
      ctx.stroke();
      convOut.forEach((v, i) => {
        const bh = (v / maxAbs) * (h * 0.38);
        const x = 30 + i * (bw + 6);
        ctx.fillStyle = v >= 0 ? '#10B981' : '#F43F5E';
        ctx.fillRect(x, bh >= 0 ? yMid - bh : yMid, bw, Math.abs(bh));
      });
    } else if (tab === 'lineint') {
      const span = 4;
      const aspect = w / h;
      const toX = (x: number) => ((x + span * aspect) / (2 * span * aspect)) * w;
      const toY = (y: number) => h - ((y + span) / (2 * span)) * h;
      const t0 = Number(lineT0) || 0;
      const t1 = Number(lineT1) || Math.PI;
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const t = t0 + (i / 120) * (t1 - t0);
        try {
          const x = evaluateExpression(lineX, { t }, 'RAD');
          const y = evaluateExpression(lineY, { t }, 'RAD');
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        } catch {
          // ignore
        }
      }
      ctx.stroke();
    } else if (tab === 'revolution' || tab === 'pade') {
      const xMin = tab === 'revolution' ? Number(revA) - 0.5 : -2.5;
      const xMax = tab === 'revolution' ? Number(revB) + 0.5 : 2.5;
      const yMin = -4;
      const yMax = 6;
      const toX = (x: number) => ((x - xMin) / (xMax - xMin || 1)) * w;
      const toY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.35)' : 'rgba(15,23,42,0.3)';
      ctx.beginPath();
      ctx.moveTo(0, toY(0));
      ctx.lineTo(w, toY(0));
      ctx.stroke();

      const expr = tab === 'revolution' ? revExpr : padeExpr;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      let st = false;
      for (let px = 0; px <= w; px += 2) {
        const x = xMin + (px / w) * (xMax - xMin);
        try {
          const y = evaluateExpression(expr, { x }, 'RAD');
          if (Number.isFinite(y)) {
            if (!st) {
              ctx.moveTo(toX(x), toY(y));
              st = true;
            } else ctx.lineTo(toX(x), toY(y));
          } else st = false;
        } catch {
          st = false;
        }
      }
      ctx.stroke();

      if (tab === 'revolution') {
        // Mirror profile around X axis to show surface of revolution envelope
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#F59E0B';
        ctx.beginPath();
        st = false;
        for (let px = 0; px <= w; px += 2) {
          const x = xMin + (px / w) * (xMax - xMin);
          try {
            const y = -evaluateExpression(revExpr, { x }, 'RAD');
            if (Number.isFinite(y)) {
              if (!st) {
                ctx.moveTo(toX(x), toY(y));
                st = true;
              } else ctx.lineTo(toX(x), toY(y));
            } else st = false;
          } catch {
            st = false;
          }
        }
        ctx.stroke();
        ctx.restore();
      } else if (tab === 'pade' && padeData) {
        // Pade curve in emerald
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let px = 0; px <= w; px += 2) {
          const x = xMin + (px / w) * (xMax - xMin);
          const [a0, a1, a2] = padeData.pNum;
          const [b0, b1, b2] = padeData.pDen;
          const py = (a0 + a1 * x + a2 * x * x) / (b0 + b1 * x + b2 * x * x || 1e-9);
          if (Math.abs(py) < 12) {
            if (px === 0) ctx.moveTo(toX(x), toY(py));
            else ctx.lineTo(toX(x), toY(py));
          }
        }
        ctx.stroke();
      }
    } else {
      // Heatmap contour for f(x,y) on [-3, 3] x [-3, 3]
      const cols = 32;
      const rows = 20;
      const cw = w / cols;
      const ch = h / rows;
      const vals: number[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = -3 + (c / (cols - 1)) * 6;
          const y = 3 - (r / (rows - 1)) * 6;
          try {
            vals.push(evaluateExpression(fxyExpr, { x, y }, 'RAD'));
          } catch {
            vals.push(0);
          }
        }
      }
      const minV = Math.min(...vals);
      const maxV = Math.max(...vals, minV + 0.1);
      vals.forEach((v, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const t = (v - minV) / (maxV - minV);
        ctx.fillStyle = `rgba(14, 165, 233, ${0.1 + t * 0.65})`;
        ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
      });
      const px0 = ((Number(ptX) + 3) / 6) * w;
      const py0 = ((3 - Number(ptY)) / 6) * h;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(px0, py0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [convOut, dftBins, fxyExpr, isDark, lineT0, lineT1, lineX, lineY, padeData, padeExpr, ptX, ptY, revA, revB, revExpr, tab, vfP, vfQ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      const x0 = Number(ptX);
      const y0 = Number(ptY);
      if (tab === 'gradient') {
        const res = solveGradient2D(fxyExpr, x0, y0, Number(dirUx), Number(dirUy), rounding);
        setSolution(res);
        onRecordHistory('التدرج والمشتقة الاتجاهية', fxyExpr, res.banner);
      } else if (tab === 'hessian') {
        const res = solveHessian2D(fxyExpr, x0, y0, rounding);
        setSolution(res);
        onRecordHistory('مصفوفة هيسيان', fxyExpr, res.banner);
      } else if (tab === 'jacobian') {
        const res = solveJacobian2D(jacF1, jacF2, x0, y0, rounding);
        setSolution(res);
        onRecordHistory('مصفوفة ياكوبي', `${jacF1}; ${jacF2}`, res.banner);
      } else if (tab === 'doubleint') {
        const res = solveDoubleIntegral(
          fxyExpr,
          Number(dblBounds.ax),
          Number(dblBounds.bx),
          Number(dblBounds.ay),
          Number(dblBounds.by),
          Number(dblBounds.n),
          rounding
        );
        setSolution(res);
        onRecordHistory('التكامل الثنائي ∬', fxyExpr, res.banner);
      } else if (tab === 'lineint') {
        const res = solveLineIntegral(lineF, lineX, lineY, Number(lineT0), Number(lineT1), rounding);
        setSolution(res);
        onRecordHistory('التكامل الخطي ∫ds', lineF, res.banner);
      } else if (tab === 'divcurl') {
        const res = solveVectorField2D(vfP, vfQ, x0, y0, rounding);
        setSolution(res);
        onRecordHistory('التباعد والالتفاف div/curl', `(${vfP}, ${vfQ})`, res.banner);
      } else if (tab === 'dft') {
        const arr = dftSamplesStr.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
        const res = solveDFT(arr, rounding);
        setDftBins(res.bins);
        setSolution(res);
        onRecordHistory('تحويل فورييه المتقطع DFT', `${arr.length} عينات`, res.banner);
      } else if (tab === 'conv') {
        const xArr = convXStr.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
        const hArr = convHStr.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
        const res = solveConvolution(xArr, hArr, rounding);
        setConvOut(res.conv);
        setSolution(res);
        onRecordHistory('الالتفاف المتقطع x*h', `${xArr.length}*${hArr.length}`, res.banner);
      } else if (tab === 'revolution') {
        const res = solveArcAndSurfaceRev(revExpr, Number(revA), Number(revB), rounding);
        setSolution(res);
        onRecordHistory('السطح الدوراني وطول القوس', revExpr, res.banner);
      } else if (tab === 'pade') {
        const res = solvePadeVsTaylor(padeExpr, Number(padeX), rounding);
        setPadeData({ taylor: res.taylorCoeffs, pNum: res.padeNum, pDen: res.padeDen });
        setSolution(res);
        onRecordHistory('تقريب بادي [2/2] vs تايلور', padeExpr, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: MultiTab; label: string }> = [
    { id: 'gradient', label: '11. التدرج ∇f' },
    { id: 'hessian', label: '12. هيسيان والنقاط الحرجة' },
    { id: 'jacobian', label: '13. مصفوفة ياكوبي' },
    { id: 'doubleint', label: '14. التكامل الثنائي ∬' },
    { id: 'lineint', label: '15. التكامل الخطي ∫ds' },
    { id: 'divcurl', label: '16. التباعد والالتفاف div/curl' },
    { id: 'dft', label: '17. تحليل الطيف DFT' },
    { id: 'conv', label: '18. الالتفاف x * h' },
    { id: 'revolution', label: '19. السطح الدوراني والقوس' },
    { id: 'pade', label: '20. تقريب بادي vs تايلور' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              التفاضل متعدد المتغيرات، الحقول المتجهية وتحليل الطيف
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              التدرج وهيسيان وياكوبي، التكاملات الثنائية والخطية، حقول المتجهات، DFT، الالتفاف، وتقريب بادي
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 أدوات تحليلية وإشارية
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSolution(null);
                setError(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            {(tab === 'gradient' || tab === 'hessian' || tab === 'doubleint') && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الدالة f(x, y)</label>
                <input type="text" dir="ltr" value={fxyExpr} onChange={(e) => setFxyExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {(tab === 'gradient' || tab === 'hessian' || tab === 'jacobian' || tab === 'divcurl') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">النقطة x₀</label>
                  <input type="number" step="0.5" dir="ltr" value={ptX} onChange={(e) => setPtX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">النقطة y₀</label>
                  <input type="number" step="0.5" dir="ltr" value={ptY} onChange={(e) => setPtY(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'gradient' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">اتجاه الوحدة uₓ</label>
                  <input type="number" dir="ltr" value={dirUx} onChange={(e) => setDirUx(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">اتجاه الوحدة uᵧ</label>
                  <input type="number" dir="ltr" value={dirUy} onChange={(e) => setDirUy(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'jacobian' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">f₁(x, y)</label>
                  <input type="text" dir="ltr" value={jacF1} onChange={(e) => setJacF1(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">f₂(x, y)</label>
                  <input type="text" dir="ltr" value={jacF2} onChange={(e) => setJacF2(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'doubleint' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" dir="ltr" value={dblBounds.ax} onChange={(e) => setDblBounds({ ...dblBounds, ax: e.target.value })} placeholder="x min" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={dblBounds.bx} onChange={(e) => setDblBounds({ ...dblBounds, bx: e.target.value })} placeholder="x max" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={dblBounds.ay} onChange={(e) => setDblBounds({ ...dblBounds, ay: e.target.value })} placeholder="y min" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={dblBounds.by} onChange={(e) => setDblBounds({ ...dblBounds, by: e.target.value })} placeholder="y max" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'lineint' && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={lineF} onChange={(e) => setLineF(e.target.value)} placeholder="f(x,y)" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" dir="ltr" value={lineX} onChange={(e) => setLineX(e.target.value)} placeholder="x(t)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="text" dir="ltr" value={lineY} onChange={(e) => setLineY(e.target.value)} placeholder="y(t)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" dir="ltr" value={lineT0} onChange={(e) => setLineT0(e.target.value)} placeholder="t0" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" dir="ltr" value={lineT1} onChange={(e) => setLineT1(e.target.value)} placeholder="t1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'divcurl' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">مركبة المجال P(x, y)</label>
                  <input type="text" dir="ltr" value={vfP} onChange={(e) => setVfP(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">مركبة المجال Q(x, y)</label>
                  <input type="text" dir="ltr" value={vfQ} onChange={(e) => setVfQ(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'dft' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">عينات الإشارة x[n] مفصولة بفواصل</label>
                <input type="text" dir="ltr" value={dftSamplesStr} onChange={(e) => setDftSamplesStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'conv' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الإشارة x[n]</label>
                  <input type="text" dir="ltr" value={convXStr} onChange={(e) => setConvXStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">المرشح h[n]</label>
                  <input type="text" dir="ltr" value={convHStr} onChange={(e) => setConvHStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'revolution' && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={revExpr} onChange={(e) => setRevExpr(e.target.value)} placeholder="y = f(x)" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.5" dir="ltr" value={revA} onChange={(e) => setRevA(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" dir="ltr" value={revB} onChange={(e) => setRevB(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'pade' && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={padeExpr} onChange={(e) => setPadeExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <div>
                  <label className="block text-xs text-slate-500 mb-1">نقطة التقييم x</label>
                  <input type="number" step="0.2" dir="ltr" value={padeX} onChange={(e) => setPadeX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب واعرض التحليل والتمثيل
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
        title="قوانين التحليل المتجهي والإشاري"
        laws={[
          { title: 'المشتقة الاتجاهية', formula: 'Dᵤf = ∇f · û = ||∇f|| cos θ', note: 'أقصى معدل تغير للدالة يكون في اتجاه متجه التدرج.' },
          { title: 'تصنيف هيسيان', formula: 'D = fₓₓ fᵧᵧ - fₓᵧ²', note: 'موجب يعطي صغرى/عظمى محلية، وسالب يدل على نقطة سرج.' },
          { title: 'تحويل فورييه المتقطع', formula: 'X[k] = Σ x[n] e^{-i 2π k n / N}', note: 'يحول الإشارة الزمنية إلى مكوناتها الترددية والسعوية.' },
        ]}
      />
    </div>
  );
};
