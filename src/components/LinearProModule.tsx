import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveCholesky,
  solveCramersRule,
  solveJacobiEigen,
  solveLeastSquares,
  solveMatrixExp,
  solveMatrixNorms,
  solvePowerIteration,
  solvePseudoinverse,
  solveQRDecomposition,
  solveSVD2x2,
} from '../utils/proMathEngineA';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface LinearProModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type LinTab =
  | 'qr'
  | 'jacobi'
  | 'power'
  | 'svd'
  | 'lsq'
  | 'cholesky'
  | 'norms'
  | 'matexp'
  | 'pinv'
  | 'cramer';

export const LinearProModule: React.FC<LinearProModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<LinTab>('svd');
  const [size, setSize] = useState<2 | 3>(3);
  const [mat, setMat] = useState<number[][]>([
    [4, 1, 1],
    [1, 3, 0],
    [1, 0, 2],
  ]);
  const [mat2x2, setMat2x2] = useState<number[][]>([
    [3, 1],
    [1, 2],
  ]);
  const [rhsVec, setRhsVec] = useState<number[]>([6, 4, 3]);
  const [powerIter, setPowerIter] = useState(14);
  const [expT, setExpT] = useState('0.5');
  const [lsqInput, setLsqInput] = useState('1, 2.1 ; 2, 3.9 ; 3, 6.2 ; 4, 7.9');
  const [pinvRect, setPinvRect] = useState<number[][]>([
    [1, 0],
    [0, 1],
    [1, 1],
  ]);
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [svdVis, setSvdVis] = useState<{ s1: number; s2: number; U: number[][]; V: number[][] } | null>(null);
  const [powHist, setPowHist] = useState<number[]>([]);
  const [lsqVis, setLsqVis] = useState<{ pts: Array<{ x: number; y: number }>; m: number; c: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeSquare = (): number[][] => {
    if (tab === 'svd') return mat2x2.map((r) => [...r]);
    return mat.slice(0, size).map((r) => r.slice(0, size));
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 500;
    const h = canvas.clientHeight || 270;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (tab === 'svd') {
      const m = mat2x2;
      const maxScale = Math.max(2.5, Math.hypot(m[0][0], m[1][0]), Math.hypot(m[0][1], m[1][1])) * 1.4;
      const aspect = w / h;
      const toX = (x: number) => ((x + maxScale * aspect) / (2 * maxScale * aspect)) * w;
      const toY = (y: number) => h - ((y + maxScale) / (2 * maxScale)) * h;

      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.2)' : 'rgba(15,23,42,0.12)';
      ctx.beginPath();
      ctx.moveTo(0, toY(0));
      ctx.lineTo(w, toY(0));
      ctx.moveTo(toX(0), 0);
      ctx.lineTo(toX(0), h);
      ctx.stroke();

      // Unit Circle dashed
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? '#64748B' : '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = (i / 80) * Math.PI * 2;
        if (i === 0) ctx.moveTo(toX(Math.cos(a)), toY(Math.sin(a)));
        else ctx.lineTo(toX(Math.cos(a)), toY(Math.sin(a)));
      }
      ctx.stroke();
      ctx.restore();

      // Transformed Ellipse A(circle)
      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(56,189,248,0.14)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        const vx = Math.cos(a);
        const vy = Math.sin(a);
        const tx = m[0][0] * vx + m[0][1] * vy;
        const ty = m[1][0] * vx + m[1][1] * vy;
        if (i === 0) ctx.moveTo(toX(tx), toY(ty));
        else ctx.lineTo(toX(tx), toY(ty));
      }
      ctx.fill();
      ctx.stroke();

      if (svdVis) {
        const axes = [
          [svdVis.U[0][0] * svdVis.s1, svdVis.U[1][0] * svdVis.s1, '#10B981', 'σ₁u₁'],
          [svdVis.U[0][1] * svdVis.s2, svdVis.U[1][1] * svdVis.s2, '#F59E0B', 'σ₂u₂'],
        ] as const;
        axes.forEach(([ax, ay, col, lbl]) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(toX(0), toY(0));
          ctx.lineTo(toX(ax), toY(ay));
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.fillText(lbl, toX(ax) + 5, toY(ay) - 4);
        });
      }
    } else if (tab === 'power' && powHist.length > 0) {
      const minV = Math.min(...powHist);
      const maxV = Math.max(...powHist);
      const pad = Math.max(0.2, (maxV - minV) * 0.2);
      const toX = (i: number) => 40 + (i / Math.max(1, powHist.length - 1)) * (w - 70);
      const toY = (v: number) => h - 30 - ((v - (minV - pad)) / (maxV - minV + 2 * pad)) * (h - 60);

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      powHist.forEach((v, i) => {
        if (i === 0) ctx.moveTo(toX(i), toY(v));
        else ctx.lineTo(toX(i), toY(v));
      });
      ctx.stroke();
      powHist.forEach((v, i) => {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(toX(i), toY(v), 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tab === 'lsq' && lsqVis) {
      const { pts, m, c } = lsqVis;
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const xMin = Math.min(...xs) - 0.8;
      const xMax = Math.max(...xs) + 0.8;
      const yMin = Math.min(...ys) - 1;
      const yMax = Math.max(...ys) + 1;
      const toX = (x: number) => 35 + ((x - xMin) / (xMax - xMin)) * (w - 60);
      const toY = (y: number) => h - 25 - ((y - yMin) / (yMax - yMin)) * (h - 50);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toX(xMin), toY(m * xMin + c));
      ctx.lineTo(toX(xMax), toY(m * xMax + c));
      ctx.stroke();

      pts.forEach((p) => {
        ctx.strokeStyle = 'rgba(245,158,11,0.7)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(toX(p.x), toY(p.y));
        ctx.lineTo(toX(p.x), toY(m * p.x + c));
        ctx.stroke();

        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Visual heatmap matrix grid
      const A = tab === 'pinv' ? pinvRect : activeSquare();
      const rows = A.length;
      const cols = A[0].length;
      const maxAbs = Math.max(1, ...A.flat().map(Math.abs));
      const cellW = Math.min(82, (w - 60) / cols);
      const cellH = Math.min(56, (h - 50) / rows);
      const ox = (w - cols * cellW) / 2;
      const oy = (h - rows * cellH) / 2;
      A.forEach((row, i) => {
        row.forEach((val, j) => {
          const alpha = 0.12 + 0.45 * (Math.abs(val) / maxAbs);
          ctx.fillStyle = val >= 0 ? `rgba(14,165,233,${alpha})` : `rgba(244,63,94,${alpha})`;
          ctx.fillRect(ox + j * cellW + 2, oy + i * cellH + 2, cellW - 4, cellH - 4);
          ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
          ctx.font = 'bold 13px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(val), ox + j * cellW + cellW / 2, oy + i * cellH + cellH / 2);
        });
      });
    }
  }, [isDark, lsqVis, mat, mat2x2, pinvRect, powHist, size, svdVis, tab]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      const A = activeSquare();
      if (tab === 'qr') {
        const res = solveQRDecomposition(A, rounding);
        setSolution(res);
        onRecordHistory('تفكيك QR', `${size}×${size}`, res.banner);
      } else if (tab === 'jacobi') {
        const res = solveJacobiEigen(A, rounding);
        setSolution(res);
        onRecordHistory('أطياف جاكوبي', `${size}×${size}`, res.banner);
      } else if (tab === 'power') {
        const res = solvePowerIteration(A, powerIter, rounding);
        setPowHist(res.history);
        setSolution(res);
        onRecordHistory('تكرار القوة الطيفي', `${size}×${size}`, res.banner);
      } else if (tab === 'svd') {
        const res = solveSVD2x2(mat2x2, rounding);
        setSvdVis({ s1: res.s1, s2: res.s2, U: res.U, V: res.V });
        setSolution(res);
        onRecordHistory('تفكيك القيم المفردة SVD', '2×2', res.banner);
      } else if (tab === 'lsq') {
        const pts = lsqInput
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((pair) => {
            const [x, y] = pair.split(',').map((v) => Number(v.trim()));
            if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('صيغة النقاط: x1,y1 ; x2,y2');
            return { x, y };
          });
        const lsqA = pts.map((p) => [p.x, 1]);
        const lsqB = pts.map((p) => p.y);
        const res = solveLeastSquares(lsqA, lsqB, rounding);
        setLsqVis({ pts, m: res.xHat[0], c: res.xHat[1] });
        setSolution(res);
        onRecordHistory('المربعات الصغرى AᵀAx=Aᵀb', `${pts.length} نقاط`, res.banner);
      } else if (tab === 'cholesky') {
        const res = solveCholesky(A, rounding);
        setSolution(res);
        onRecordHistory('تفكيك تشوليسكي', `${size}×${size}`, res.banner);
      } else if (tab === 'norms') {
        const res = solveMatrixNorms(A, rounding);
        setSolution(res);
        onRecordHistory('معايير المصفوفة ورقم الشرط', `${size}×${size}`, res.banner);
      } else if (tab === 'matexp') {
        const res = solveMatrixExp(A, Number(expT), rounding);
        setSolution(res);
        onRecordHistory('أس المصفوفة e^{At}', `t=${expT}`, res.banner);
      } else if (tab === 'pinv') {
        const res = solvePseudoinverse(pinvRect, rounding);
        setSolution(res);
        onRecordHistory('شبه المعكوس A⁺', '3×2', res.banner);
      } else if (tab === 'cramer') {
        const res = solveCramersRule(A, rhsVec.slice(0, size), rounding);
        setSolution(res);
        onRecordHistory('قانون كرامر', `${size}×${size}`, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: LinTab; label: string }> = [
    { id: 'svd', label: '1. تفكيك SVD 2×2' },
    { id: 'qr', label: '2. تفكيك QR' },
    { id: 'jacobi', label: '3. أطياف جاكوبي' },
    { id: 'power', label: '4. القيمة المهيمنة (Power)' },
    { id: 'lsq', label: '5. المربعات الصغرى' },
    { id: 'cholesky', label: '6. تفكيك تشوليسكي LLᵀ' },
    { id: 'norms', label: '7. المعايير ورقم الشرط' },
    { id: 'matexp', label: '8. أسّ المصفوفة e^(At)' },
    { id: 'pinv', label: '9. شبه المعكوس A⁺' },
    { id: 'cramer', label: '10. قانون كرامر' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              مختبر الجبر الخطي والتحليل الطيفي المتقدم
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تفكيكات QR و SVD وتشوليسكي، حساب الأطياف الذاتية، المربعات الصغرى، وأسّ المصفوفة
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 أدوات خطية وطيفية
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
          <div className="lg:col-span-5 space-y-4">
            {tab === 'lsq' ? (
              <div>
                <label className="block text-xs text-slate-500 mb-1">نقاط البيانات (x,y مفصولة بـ ;)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={lsqInput}
                  onChange={(e) => setLsqInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm"
                />
              </div>
            ) : tab === 'pinv' ? (
              <div className="space-y-1.5" dir="ltr">
                <div className="text-xs text-slate-500 mb-1">مصفوفة مستطيلة A (3×2)</div>
                {pinvRect.map((row, ri) => (
                  <div key={ri} className="flex gap-2">
                    {row.map((val, ci) => (
                      <input
                        key={ci}
                        type="number"
                        value={val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setPinvRect((prev) =>
                            prev.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? v : c)) : r))
                          );
                        }}
                        className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-sm text-center"
                      />
                    ))}
                  </div>
                ))}
              </div>
            ) : tab === 'svd' ? (
              <div className="space-y-2" dir="ltr">
                <div className="text-xs text-slate-500">مصفوفة التحويل A (2×2)</div>
                {mat2x2.map((row, ri) => (
                  <div key={ri} className="flex gap-2">
                    {row.map((val, ci) => (
                      <input
                        key={ci}
                        type="number"
                        step="0.5"
                        value={val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setMat2x2((prev) =>
                            prev.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? v : c)) : r))
                          );
                        }}
                        className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-sm text-center"
                      />
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">أبعاد المصفوفة:</span>
                  {([2, 3] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSize(sz)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        size === sz ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5" dir="ltr">
                  {Array.from({ length: size }, (_, ri) => (
                    <div key={ri} className="flex items-center gap-1.5">
                      {Array.from({ length: size }, (__, ci) => (
                        <input
                          key={ci}
                          type="number"
                          step="0.5"
                          value={mat[ri][ci]}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setMat((prev) =>
                              prev.map((r, rIdx) =>
                                rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? v : c)) : r
                              )
                            );
                          }}
                          className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-sm text-center tabular-nums"
                        />
                      ))}
                      {tab === 'cramer' && (
                        <>
                          <span className="text-slate-400 font-math">=</span>
                          <input
                            type="number"
                            value={rhsVec[ri]}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setRhsVec((prev) => prev.map((x, idx) => (idx === ri ? v : x)));
                            }}
                            className="w-16 rounded-lg border border-sky-400/50 bg-sky-50/40 dark:bg-sky-950/30 px-2 py-1.5 font-math text-sm text-center tabular-nums"
                          />
                        </>
                      )}
                    </div>
                  ))}
                </div>

                {tab === 'power' && (
                  <div>
                    <label className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>عدد التكرارات</span>
                      <span className="font-math font-bold">{powerIter}</span>
                    </label>
                    <input type="range" min={5} max={35} value={powerIter} onChange={(e) => setPowerIter(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                )}

                {tab === 'matexp' && (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الزمن t (في e^(A·t))</label>
                    <input type="number" step="0.1" dir="ltr" value={expT} onChange={(e) => setExpT(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب واعرض التفكيك والنتائج
            </button>
          </div>

          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              className="w-full h-[270px] rounded-xl border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="القوانين المصفوفية والطيفية"
        laws={[
          { title: 'تفكيك القيم المفردة SVD', formula: 'A = U · Σ · Vᵀ', note: 'يحوّل أي مصفوفة إلى دوران متعامد وتمدد على المحاور الأساسية.' },
          { title: 'تفكيك QR والتعامد', formula: 'A = Q · R  ,  QᵀQ = I', note: 'يُستخدم في خوارزميات القيم الذاتية وحل أنظمة المربعات الصغرى.' },
          { title: 'معادلات المربعات الصغرى', formula: 'AᵀA x̂ = Aᵀb', note: 'تُسقط المتجه b عمودياً على فضاء أعمدة المصفوفة A.' },
        ]}
      />
    </div>
  );
};
