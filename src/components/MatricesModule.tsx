import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface MatricesModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const MATRIX_LAWS = [
  {
    title: 'محدد المصفوفة 2×2 (المساحة الموجّهة)',
    formula: 'det(A) = a₁₁a₂₂ - a₁₂a₂₁',
    note: 'يمثل معامل تكبير المساحة؛ وإذا كان صفراً تكون المصفوفة منفردة',
  },
  {
    title: 'معكوس المصفوفة 2×2',
    formula: 'A⁻¹ = (1 / det(A)) · [[a₂₂, -a₁₂], [-a₂₁, a₁₁]]',
    note: 'يُشترط det(A) ≠ 0 لتحويل المصفوفة عكسياً',
  },
  {
    title: 'الأثر والقيم الذاتية',
    formula: 'λ² - Tr(A)λ + det(A) = 0  |  λ₁ + λ₂ = Tr(A)',
    note: 'Tr(A) = مجموع عناصر القطر الرئيسي، و λ₁·λ₂ = det(A)',
  },
  {
    title: 'قاعدة المصفوفة المنقولة والضرب',
    formula: '(A · B)ᵀ = Bᵀ · Aᵀ  |  (A · B)⁻¹ = B⁻¹ · A⁻¹',
    note: 'ضرب المصفوفات غير إبدالي عموماً: A·B ≠ B·A',
  },
];

export const MatricesModule: React.FC<MatricesModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [size, setSize] = useState<2 | 3>(2);
  const [matA, setMatA] = useState<number[][]>([
    [2, 1, 0],
    [0.5, 1.5, 0],
    [1, 0.5, 2],
  ]);
  const [matB, setMatB] = useState<number[][]>([
    [1, 2, 0],
    [3, 4, 1],
    [2, 0, 1],
  ]);
  const [morph, setMorph] = useState(1);
  const [animating, setAnimating] = useState(false);
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const subMatrix = (m: number[][], n: number) => m.slice(0, n).map((r) => r.slice(0, n));
  const formatMat = (m: number[][]) =>
    m.map((row) => `[ ${row.map((v) => fmtNum(v, rounding)).join('  ')} ]`).join('  |  ');

  const det2 = (m: number[][]) => m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const det3 = (m: number[][]) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = ((now - start) / 2400) % 1;
      const wave = 0.5 - 0.5 * Math.cos(elapsed * Math.PI * 2);
      setMorph(Number(wave.toFixed(3)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animating]);

  const drawTransformation = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 480;
    const h = canvas.clientHeight || 290;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Interpolated matrix M = (1 - morph)*I + morph*A
    const lerp = (iVal: number, aVal: number) => iVal * (1 - morph) + aVal * morph;

    if (size === 2) {
      const m00 = lerp(1, matA[0][0]);
      const m01 = lerp(0, matA[0][1]);
      const m10 = lerp(0, matA[1][0]);
      const m11 = lerp(1, matA[1][1]);

      const maxCoord = Math.max(
        3.2,
        Math.abs(m00) + Math.abs(m01) + 0.8,
        Math.abs(m10) + Math.abs(m11) + 0.8
      );
      const scale = Math.min(w, h) / (maxCoord * 2.2);
      const toPx = (x: number, y: number): [number, number] => [cx + x * scale, cy - y * scale];

      // Subtle background grid
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      for (let g = -6; g <= 6; g++) {
        const [gx] = toPx(g, 0);
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
        const [, gy] = toPx(0, g);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Transformed grid lines
      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.15)' : 'rgba(2,132,199,0.14)';
      ctx.lineWidth = 1;
      for (let g = -3; g <= 3; g++) {
        const [ax1, ay1] = toPx(m00 * g + m01 * -3, m10 * g + m11 * -3);
        const [ax2, ay2] = toPx(m00 * g + m01 * 3, m10 * g + m11 * 3);
        ctx.beginPath();
        ctx.moveTo(ax1, ay1);
        ctx.lineTo(ax2, ay2);
        ctx.stroke();

        const [bx1, by1] = toPx(m00 * -3 + m01 * g, m10 * -3 + m11 * g);
        const [bx2, by2] = toPx(m00 * 3 + m01 * g, m10 * 3 + m11 * g);
        ctx.beginPath();
        ctx.moveTo(bx1, by1);
        ctx.lineTo(bx2, by2);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(15,23,42,0.38)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      // Original unit square dashed
      const [u0x, u0y] = toPx(0, 0);
      const [u1x, u1y] = toPx(1, 0);
      const [u2x, u2y] = toPx(1, 1);
      const [u3x, u3y] = toPx(0, 1);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.45)';
      ctx.beginPath();
      ctx.moveTo(u0x, u0y);
      ctx.lineTo(u1x, u1y);
      ctx.lineTo(u2x, u2y);
      ctx.lineTo(u3x, u3y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Transformed parallelogram
      const [p0x, p0y] = toPx(0, 0);
      const [p1x, p1y] = toPx(m00, m10);
      const [p2x, p2y] = toPx(m00 + m01, m10 + m11);
      const [p3x, p3y] = toPx(m01, m11);
      const curDet = m00 * m11 - m01 * m10;

      ctx.fillStyle =
        curDet >= 0
          ? isDark
            ? 'rgba(56, 189, 248, 0.22)'
            : 'rgba(2, 132, 199, 0.16)'
          : isDark
            ? 'rgba(244, 63, 94, 0.22)'
            : 'rgba(225, 29, 72, 0.16)';
      ctx.strokeStyle = curDet >= 0 ? '#38BDF8' : '#F43F5E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Draw basis vectors i-hat & j-hat
      const drawVec = (tx: number, ty: number, color: string, label: string) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tx, ty, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.fillText(label, tx + 6, ty - 6);
      };

      drawVec(p1x, p1y, '#10B981', `î(${m00.toFixed(1)}, ${m10.toFixed(1)})`);
      drawVec(p3x, p3y, '#F59E0B', `ĵ(${m01.toFixed(1)}, ${m11.toFixed(1)})`);

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.fillText(`Area |det| = ${Math.abs(curDet).toFixed(2)}`, 12, 20);
    } else {
      // 3x3 Isometric projection of transformed basis vectors i, j, k
      const cols = [0, 1, 2].map((c) => [
        lerp(c === 0 ? 1 : 0, matA[0][c]),
        lerp(c === 1 ? 1 : 0, matA[1][c]),
        lerp(c === 2 ? 1 : 0, matA[2][c]),
      ]);
      const maxVal = Math.max(2.5, ...cols.flat().map((v) => Math.abs(v)));
      const scale = Math.min(w, h) / (maxVal * 3.1);

      const proj = (x: number, y: number, z: number): [number, number] => [
        cx + (x - y * 0.72) * scale,
        cy - (z - y * 0.35 - x * 0.18) * scale,
      ];

      // Draw faint 3D axes
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.22)';
      ctx.lineWidth = 1.2;
      [
        [3, 0, 0],
        [0, 3, 0],
        [0, 0, 3],
      ].forEach(([ax, ay, az]) => {
        const [px, py] = proj(ax, ay, az);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
      });

      const colors = ['#10B981', '#F59E0B', '#38BDF8'];
      const names = ['î', 'ĵ', 'k̂'];
      cols.forEach((vec, idx) => {
        const [px, py] = proj(vec[0], vec[1], vec[2]);
        ctx.strokeStyle = colors[idx];
        ctx.fillStyle = colors[idx];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        ctx.fillText(`${names[idx]}(${vec.map((n) => n.toFixed(1)).join(',')})`, px + 6, py - 4);
      });

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.fillText(`det(A) = ${det3(subMatrix(matA, 3)).toFixed(2)}`, 12, 20);
    }
  }, [matA, morph, size]);

  useEffect(() => {
    drawTransformation();
  }, [drawTransformation]);

  const exportCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `matrix-transform-${size}x${size}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const runOperation = (op: 'analyze' | 'multiply' | 'add') => {
    setError(null);
    const A = subMatrix(matA, size);
    const B = subMatrix(matB, size);

    try {
      if (op === 'add') {
        const sum = A.map((row, i) => row.map((v, j) => v + B[i][j]));
        const res: SolutionResult = {
          banner: `A + B = ${formatMat(sum)}`,
          steps: [{ title: 'جمع العناصر المتناظرة', detail: formatMat(sum) }],
        };
        setSolution(res);
        onRecordHistory(`مصفوفات ${size}×${size}`, 'A + B', res.banner);
        return;
      }

      if (op === 'multiply') {
        const prod = Array.from({ length: size }, (_, i) =>
          Array.from({ length: size }, (_, j) =>
            A[i].reduce((acc, v, k) => acc + v * B[k][j], 0)
          )
        );
        const res: SolutionResult = {
          banner: `A × B = ${formatMat(prod)}`,
          steps: [{ title: 'ضرب الصفوف في الأعمدة', detail: formatMat(prod) }],
        };
        setSolution(res);
        onRecordHistory(`مصفوفات ${size}×${size}`, 'A × B', res.banner);
        return;
      }

      const det = size === 2 ? det2(A) : det3(A);
      const trace = A.reduce((acc, row, i) => acc + row[i], 0);
      const trans = Array.from({ length: size }, (_, i) =>
        Array.from({ length: size }, (_, j) => A[j][i])
      );

      const rref = A.map((r) => [...r]);
      let rank = 0;
      for (let col = 0; col < size && rank < size; col++) {
        let pivot = rank;
        for (let row = rank + 1; row < size; row++) {
          if (Math.abs(rref[row][col]) > Math.abs(rref[pivot][col])) pivot = row;
        }
        if (Math.abs(rref[pivot][col]) < 1e-10) continue;
        [rref[rank], rref[pivot]] = [rref[pivot], rref[rank]];
        for (let row = rank + 1; row < size; row++) {
          const factor = rref[row][col] / rref[rank][col];
          for (let j = col; j < size; j++) rref[row][j] -= factor * rref[rank][j];
        }
        rank++;
      }

      const adj =
        size === 2
          ? [
              [A[1][1], -A[0][1]],
              [-A[1][0], A[0][0]],
            ]
          : Array.from({ length: 3 }, (_, c) =>
              Array.from({ length: 3 }, (_, r) => {
                const minor = [0, 1, 2]
                  .filter((i) => i !== r)
                  .map((i) => [0, 1, 2].filter((j) => j !== c).map((j) => A[i][j]));
                return ((r + c) % 2 === 0 ? 1 : -1) * det2(minor);
              })
            );

      let eigenDetail = '';
      if (size === 2) {
        const disc = trace * trace - 4 * det;
        if (disc >= 0) {
          const l1 = (trace + Math.sqrt(disc)) / 2;
          const l2 = (trace - Math.sqrt(disc)) / 2;
          eigenDetail = `λ₁ = ${fmtNum(l1, rounding)} ، λ₂ = ${fmtNum(l2, rounding)}  (كثيرة الحدود: λ² - (${fmtNum(trace, rounding)})λ + (${fmtNum(det, rounding)}) = 0)`;
        } else {
          const re = trace / 2;
          const im = Math.sqrt(-disc) / 2;
          eigenDetail = `λ = ${fmtNum(re, rounding)} ± ${fmtNum(im, rounding)}i`;
        }
      }

      let invText = 'المصفوفة منفردة (المحدد = 0، لا يوجد معكوس)';
      if (Math.abs(det) > 1e-12) {
        const inv = adj.map((row) => row.map((v) => v / det));
        invText = formatMat(inv);
      }

      const res: SolutionResult = {
        banner: `det(A) = ${fmtNum(det, rounding)}  |  Trace(A) = ${fmtNum(trace, rounding)}  |  Rank = ${rank}`,
        metrics: [
          { label: 'المحدد det(A)', value: fmtNum(det, rounding) },
          { label: 'أثر المصفوفة Trace', value: fmtNum(trace, rounding) },
          { label: 'رتبة المصفوفة Rank', value: `${rank} / ${size}` },
          { label: 'قابلية العكس', value: Math.abs(det) > 1e-12 ? 'قابلة للعكس' : 'منفردة' },
        ],
        steps: [
          { title: 'المبدل (Transpose Aᵀ)', detail: formatMat(trans) },
          { title: 'المصفوفة المصاحبة (Adjugate adj(A))', detail: formatMat(adj) },
          { title: 'معكوس المصفوفة (A⁻¹)', detail: invText },
          ...(eigenDetail ? [{ title: 'القيم الذاتية (Eigenvalues 2×2)', detail: eigenDetail }] : []),
        ],
      };
      setSolution(res);
      onRecordHistory(`تحليل مصفوفة ${size}×${size}`, 'det / A⁻¹ / Aᵀ', res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ في حساب المصفوفة');
    }
  };

  const renderGrid = (mat: number[][], setter: React.Dispatch<React.SetStateAction<number[][]>>, label: string) => (
    <div>
      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">{label}</div>
      <div dir="ltr" className={`grid gap-2 ${size === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {Array.from({ length: size }, (_, r) =>
          Array.from({ length: size }, (_, c) => (
            <input
              key={`${r}-${c}`}
              type="number"
              step="any"
              value={mat[r][c]}
              onChange={(e) => {
                const next = mat.map((row) => [...row]);
                next[r][c] = Number(e.target.value) || 0;
                setter(next);
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-center font-math text-sm tabular-nums"
            />
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSize(2)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border ${
                size === 2
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              مصفوفات 2 × 2
            </button>
            <button
              type="button"
              onClick={() => setSize(3)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border ${
                size === 3
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              مصفوفات 3 × 3
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'دوران 45°', m: [[0.71, -0.71, 0], [0.71, 0.71, 0], [0, 0, 1]] },
              { label: 'قص أفقي', m: [[1, 1.2, 0], [0, 1, 0], [0, 0, 1]] },
              { label: 'توسيع ×2', m: [[2, 0, 0], [0, 1.5, 0], [0, 0, 2]] },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setMatA(preset.m)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderGrid(matA, setMatA, 'المصفوفة A')}
              {renderGrid(matB, setMatB, 'المصفوفة B (للجمع والضرب)')}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => runOperation('analyze')}
                className="rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                المحدد، المعكوس A⁻¹ والمبدل Aᵀ
              </button>
              <button
                type="button"
                onClick={() => runOperation('multiply')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ضرب A × B
              </button>
              <button
                type="button"
                onClick={() => runOperation('add')}
                className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                جمع A + B
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                التحويل الخطي التفاعلي لمتجهات الأساس (I → A)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAnimating((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                    animating
                      ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                      : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {animating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{animating ? 'إيقاف' : 'تحريك التحويل'}</span>
                </button>
                <button
                  type="button"
                  onClick={exportCanvas}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#070B14]">
              <canvas ref={canvasRef} className="w-full h-[270px] block" />
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span>نسبة التحويل (t):</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={morph}
                onChange={(e) => {
                  setAnimating(false);
                  setMorph(Number(e.target.value));
                }}
                className="flex-1 accent-sky-600"
              />
              <span className="font-math tabular-nums w-10 text-end">{Math.round(morph * 100)}%</span>
            </div>
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip title="قوانين الجبر الخطي والمصفوفات" laws={MATRIX_LAWS} />
    </div>
  );
};
