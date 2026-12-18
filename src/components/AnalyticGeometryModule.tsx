import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveCollatz,
  solveLinearProgramming2D,
  solvePolynomialDivision,
} from '../utils/advancedMathEngine';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface AnalyticGeometryModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type AnalyticTab =
  | 'conics'
  | 'polar'
  | 'transform2d'
  | 'fourier'
  | 'lp2d'
  | 'collatz'
  | 'polydiv';

export const AnalyticGeometryModule: React.FC<AnalyticGeometryModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<AnalyticTab>('conics');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 14. Conics
  const [conicType, setConicType] = useState<'parabola' | 'ellipse' | 'hyperbola'>('ellipse');
  const [conicH, setConicH] = useState('0');
  const [conicK, setConicK] = useState('0');
  const [conicA, setConicA] = useState('5');
  const [conicB, setConicB] = useState('3');
  const [conicP, setConicP] = useState('1.5');

  // 15. Polar & Parametric
  const [curveMode, setCurveMode] = useState<'polar' | 'parametric'>('polar');
  const [polarExpr, setPolarExpr] = useState('3*cos(4*theta)');
  const [paramXExpr, setParamXExpr] = useState('3*sin(3*t)');
  const [paramYExpr, setParamYExpr] = useState('3*sin(4*t)');
  const [tMaxStr, setTMaxStr] = useState('6.283185');

  // 16. 2D Transformations
  const [tfAngle, setTfAngle] = useState(35);
  const [tfScaleX, setTfScaleX] = useState(1.25);
  const [tfScaleY, setTfScaleY] = useState(0.9);
  const [tfShearX, setTfShearX] = useState(0.2);
  const [tfReflect, setTfReflect] = useState<'none' | 'x' | 'y' | 'diag'>('none');

  // 17. Fourier Series
  const [fourierWave, setFourierWave] = useState<'square' | 'sawtooth' | 'triangle'>('square');
  const [fourierN, setFourierN] = useState(7);
  const [fourierEvalX, setFourierEvalX] = useState('1');

  // 18. Linear Programming 2D
  const [lpGoal, setLpGoal] = useState<'max' | 'min'>('max');
  const [lpC1, setLpC1] = useState('40');
  const [lpC2, setLpC2] = useState('30');
  const [lpConstraints, setLpConstraints] = useState<
    Array<{ a: string; b: string; sign: '<=' | '>='; c: string }>
  >([
    { a: '2', b: '1', sign: '<=', c: '10' },
    { a: '1', b: '1', sign: '<=', c: '7' },
    { a: '1', b: '2', sign: '<=', c: '10' },
  ]);
  const [lpPolygon, setLpPolygon] = useState<{
    polygon: Array<{ x: number; y: number }>;
    optimal: { x: number; y: number; z: number };
  } | null>(null);

  // 19. Collatz & 2nd-Order Recurrence
  const [seqMode, setSeqMode] = useState<'collatz' | 'recurrence'>('collatz');
  const [collatzN, setCollatzN] = useState('27');
  const [recP, setRecP] = useState('1');
  const [recQ, setRecQ] = useState('1');
  const [recA0, setRecA0] = useState('0');
  const [recA1, setRecA1] = useState('1');
  const [recCount, setRecCount] = useState('14');
  const [seqValues, setSeqValues] = useState<number[]>([]);

  // 20. Polynomial Long Division
  const [polyDividend, setPolyDividend] = useState('1, -3, 0, -4');
  const [polyDivisor, setPolyDivisor] = useState('1, -2');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Composed 2D Matrix T = Reflect * Shear * Scale * Rotate
  const tfMatrix = useMemo(() => {
    const rad = (tfAngle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    // R = [[cos, -sin], [sin, cos]]
    // Scale = [[sx, 0], [0, sy]]
    // ShearX = [[1, sh], [0, 1]]
    const mul2 = (m1: number[][], m2: number[][]) => [
      [m1[0][0] * m2[0][0] + m1[0][1] * m2[1][0], m1[0][0] * m2[0][1] + m1[0][1] * m2[1][1]],
      [m1[1][0] * m2[0][0] + m1[1][1] * m2[1][0], m1[1][0] * m2[0][1] + m1[1][1] * m2[1][1]],
    ];
    const rot = [
      [cos, -sin],
      [sin, cos],
    ];
    const scl = [
      [tfScaleX, 0],
      [0, tfScaleY],
    ];
    const shr = [
      [1, tfShearX],
      [0, 1],
    ];
    const refMat =
      tfReflect === 'x'
        ? [
            [1, 0],
            [0, -1],
          ]
        : tfReflect === 'y'
          ? [
              [-1, 0],
              [0, 1],
            ]
          : tfReflect === 'diag'
            ? [
                [0, 1],
                [1, 0],
              ]
            : [
                [1, 0],
                [0, 1],
              ];

    const m = mul2(refMat, mul2(shr, mul2(scl, rot)));
    const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
    return { m, det };
  }, [tfAngle, tfReflect, tfScaleX, tfScaleY, tfShearX]);

  const evalFourier = useCallback(
    (x: number, N: number, wave: 'square' | 'sawtooth' | 'triangle') => {
      let sum = 0;
      if (wave === 'square') {
        for (let k = 1; k <= N; k++) {
          const n = 2 * k - 1;
          sum += (4 / Math.PI) * (Math.sin(n * x) / n);
        }
      } else if (wave === 'sawtooth') {
        for (let n = 1; n <= N; n++) {
          sum += (2 / Math.PI) * ((n % 2 === 0 ? -1 : 1) * (Math.sin(n * x) / n));
        }
      } else {
        for (let k = 0; k < N; k++) {
          const n = 2 * k + 1;
          sum += ((8 / (Math.PI * Math.PI)) * ((k % 2 === 0 ? 1 : -1) * Math.sin(n * x))) / (n * n);
        }
      }
      return sum;
    },
    []
  );

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 540;
    const h = canvas.clientHeight || 300;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const drawGridAxes = (xMin: number, xMax: number, yMin: number, yMax: number) => {
      const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
      const toY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(15,23,42,0.07)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo((w / 8) * i, 0);
        ctx.lineTo((w / 8) * i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (h / 6) * i);
        ctx.lineTo(w, (h / 6) * i);
        ctx.stroke();
      }
      ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.4)' : 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 1.4;
      if (yMin <= 0 && yMax >= 0) {
        ctx.beginPath();
        ctx.moveTo(0, toY(0));
        ctx.lineTo(w, toY(0));
        ctx.stroke();
      }
      if (xMin <= 0 && xMax >= 0) {
        ctx.beginPath();
        ctx.moveTo(toX(0), 0);
        ctx.lineTo(toX(0), h);
        ctx.stroke();
      }
      return { toX, toY };
    };

    if (tab === 'conics') {
      const hC = Number(conicH) || 0;
      const kC = Number(conicK) || 0;
      const a = Math.max(0.5, Number(conicA) || 4);
      const b = Math.max(0.5, Number(conicB) || 3);
      const p = Number(conicP) || 1.5;
      const span = Math.max(8, Math.max(a, b) * 1.8 + Math.max(Math.abs(hC), Math.abs(kC)));
      const aspect = w / h;
      const { toX, toY } = drawGridAxes(-span * aspect, span * aspect, -span, span);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;

      if (conicType === 'ellipse') {
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const ang = (i / 180) * Math.PI * 2;
          const x = hC + a * Math.cos(ang);
          const y = kC + b * Math.sin(ang);
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.stroke();
        const c = Math.sqrt(Math.abs(a * a - b * b));
        const foci = a >= b ? [[hC - c, kC], [hC + c, kC]] : [[hC, kC - c], [hC, kC + c]];
        foci.forEach(([fx, fy]) => {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(toX(fx), toY(fy), 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (conicType === 'hyperbola') {
        // Asymptotes
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(245,158,11,0.55)';
        ctx.lineWidth = 1.4;
        const slope = b / a;
        ctx.beginPath();
        ctx.moveTo(toX(hC - span), toY(kC - slope * span));
        ctx.lineTo(toX(hC + span), toY(kC + slope * span));
        ctx.moveTo(toX(hC - span), toY(kC + slope * span));
        ctx.lineTo(toX(hC + span), toY(kC - slope * span));
        ctx.stroke();
        ctx.restore();

        [-1, 1].forEach((dir) => {
          ctx.strokeStyle = '#38BDF8';
          ctx.beginPath();
          for (let i = 0; i <= 100; i++) {
            const t = -2.2 + (i / 100) * 4.4;
            const x = hC + dir * a * Math.cosh(t);
            const y = kC + b * Math.sinh(t);
            if (i === 0) ctx.moveTo(toX(x), toY(y));
            else ctx.lineTo(toX(x), toY(y));
          }
          ctx.stroke();
        });
        const c = Math.sqrt(a * a + b * b);
        [[hC - c, kC], [hC + c, kC]].forEach(([fx, fy]) => {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(toX(fx), toY(fy), 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Parabola (x - h)^2 = 4p(y - k) -> y = k + (x - h)^2 / (4p)
        const pSafe = Math.abs(p) < 0.1 ? 0.5 : p;
        ctx.beginPath();
        let st = false;
        for (let px = 0; px <= w; px += 2) {
          const x = -span * aspect + (px / w) * (2 * span * aspect);
          const y = kC + Math.pow(x - hC, 2) / (4 * pSafe);
          if (Math.abs(y) < span * 2) {
            if (!st) {
              ctx.moveTo(toX(x), toY(y));
              st = true;
            } else ctx.lineTo(toX(x), toY(y));
          } else st = false;
        }
        ctx.stroke();
        // Focus & Directrix
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toX(hC), toY(kC + pSafe), 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 1.6;
        const dy = toY(kC - pSafe);
        ctx.beginPath();
        ctx.moveTo(0, dy);
        ctx.lineTo(w, dy);
        ctx.stroke();
        ctx.restore();
      }
    } else if (tab === 'polar') {
      const span = 5.5;
      const aspect = w / h;
      const { toX, toY } = drawGridAxes(-span * aspect, span * aspect, -span, span);
      // Polar rings
      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.14)' : 'rgba(2,132,199,0.15)';
      ctx.lineWidth = 1;
      for (let rad = 1; rad <= 4; rad++) {
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          const x = rad * Math.cos(a);
          const y = rad * Math.sin(a);
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.stroke();
      }

      const tMax = Math.max(0.5, Number(tMaxStr) || Math.PI * 2);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let st = false;
      const steps = 420;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * tMax;
        try {
          let x: number;
          let y: number;
          if (curveMode === 'polar') {
            const radVal = evaluateExpression(polarExpr, { theta: t, t }, 'RAD');
            x = radVal * Math.cos(t);
            y = radVal * Math.sin(t);
          } else {
            x = evaluateExpression(paramXExpr, { t }, 'RAD');
            y = evaluateExpression(paramYExpr, { t }, 'RAD');
          }
          if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 40 && Math.abs(y) < 40) {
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
    } else if (tab === 'transform2d') {
      const span = 4;
      const aspect = w / h;
      const { toX, toY } = drawGridAxes(-span * aspect, span * aspect, -span, span);
      const shape = [
        [0, 0],
        [2, 0],
        [2, 1.5],
        [0.6, 2],
        [0, 1.5],
      ];
      // Original dashed
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = isDark ? '#94A3B8' : '#64748B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      shape.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Transformed
      const m = tfMatrix.m;
      ctx.fillStyle = 'rgba(56,189,248,0.2)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      shape.forEach(([x, y], idx) => {
        const tx = m[0][0] * x + m[0][1] * y;
        const ty = m[1][0] * x + m[1][1] * y;
        if (idx === 0) ctx.moveTo(toX(tx), toY(ty));
        else ctx.lineTo(toX(tx), toY(ty));
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (tab === 'fourier') {
      const { toX, toY } = drawGridAxes(-Math.PI * 2, Math.PI * 2, -1.8, 1.8);
      // Ideal Target Wave
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(100,116,139,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 2) {
        const x = -Math.PI * 2 + (px / w) * (Math.PI * 4);
        const mod = (((x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        let ideal = 0;
        if (fourierWave === 'square') ideal = mod >= 0 ? 1 : -1;
        else if (fourierWave === 'sawtooth') ideal = mod / Math.PI;
        else ideal = 1 - (2 * Math.abs(Math.abs(mod) - Math.PI / 2)) / Math.PI;
        if (px === 0) ctx.moveTo(toX(x), toY(ideal));
        else ctx.lineTo(toX(x), toY(ideal));
      }
      ctx.stroke();
      ctx.restore();

      // Fourier Sum
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 2) {
        const x = -Math.PI * 2 + (px / w) * (Math.PI * 4);
        const y = evalFourier(x, fourierN, fourierWave);
        if (px === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      }
      ctx.stroke();
    } else if (tab === 'lp2d') {
      const parsed = lpConstraints.map((cn) => ({
        a: Number(cn.a) || 0,
        b: Number(cn.b) || 0,
        c: Number(cn.c) || 0,
      }));
      const maxAxis = Math.max(
        10,
        ...(lpPolygon?.polygon.map((p) => Math.max(p.x, p.y) * 1.35) || [10])
      );
      const { toX, toY } = drawGridAxes(-1, maxAxis, -1, maxAxis);

      if (lpPolygon && lpPolygon.polygon.length >= 2) {
        ctx.fillStyle = 'rgba(16,185,129,0.22)';
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        lpPolygon.polygon.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Boundary lines
      const colors = ['#38BDF8', '#F59E0B', '#A855F7', '#EC4899'];
      parsed.forEach((cn, idx) => {
        ctx.strokeStyle = colors[idx % colors.length];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (Math.abs(cn.b) > 1e-6) {
          ctx.moveTo(toX(-1), toY((cn.c - cn.a * -1) / cn.b));
          ctx.lineTo(toX(maxAxis), toY((cn.c - cn.a * maxAxis) / cn.b));
        } else if (Math.abs(cn.a) > 1e-6) {
          const xVal = cn.c / cn.a;
          ctx.moveTo(toX(xVal), toY(-1));
          ctx.lineTo(toX(xVal), toY(maxAxis));
        }
        ctx.stroke();
      });

      if (lpPolygon) {
        const opt = lpPolygon.optimal;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toX(opt.x), toY(opt.y), 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillText(`(${opt.x.toFixed(1)}, ${opt.y.toFixed(1)})`, toX(opt.x) + 8, toY(opt.y) - 8);
      }
    } else if (tab === 'collatz' && seqValues.length > 0) {
      const maxV = Math.max(...seqValues, 1);
      const minV = Math.min(...seqValues, 0);
      const pad = Math.max(1, (maxV - minV) * 0.1);
      const { toX, toY } = drawGridAxes(0, Math.max(1, seqValues.length - 1), minV - pad, maxV + pad);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      seqValues.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(toX(idx), toY(v));
        else ctx.lineTo(toX(idx), toY(v));
      });
      ctx.stroke();

      seqValues.forEach((v, idx) => {
        if (seqValues.length <= 45 || v === maxV || idx === 0) {
          ctx.fillStyle = v === maxV ? '#F59E0B' : '#10B981';
          ctx.beginPath();
          ctx.arc(toX(idx), toY(v), 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    } else if (tab === 'polydiv') {
      const P = polyDividend.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
      const { toX, toY } = drawGridAxes(-4, 4, -20, 20);
      if (P.length > 0) {
        const evalP = (x: number) =>
          P.reduce((acc, c, idx) => acc + c * Math.pow(x, P.length - 1 - idx), 0);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let px = 0; px <= w; px += 2) {
          const x = -4 + (px / w) * 8;
          const y = evalP(x);
          if (px === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.stroke();
      }
    }
  }, [
    conicA,
    conicB,
    conicH,
    conicK,
    conicP,
    conicType,
    curveMode,
    evalFourier,
    fourierN,
    fourierWave,
    isDark,
    lpConstraints,
    lpPolygon,
    paramXExpr,
    paramYExpr,
    polarExpr,
    polyDividend,
    seqValues,
    tMaxStr,
    tab,
    tfMatrix,
  ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      if (tab === 'conics') {
        const h = Number(conicH);
        const k = Number(conicK);
        const a = Number(conicA);
        const b = Number(conicB);
        const p = Number(conicP);
        if (conicType === 'ellipse') {
          if (a <= 0 || b <= 0) throw new Error('يجب أن يكون a > 0 و b > 0 للقطع الناقص.');
          const major = Math.max(a, b);
          const minor = Math.min(a, b);
          const c = Math.sqrt(major * major - minor * minor);
          const ecc = c / major;
          const area = Math.PI * a * b;
          const res: SolutionResult = {
            banner: `قطع ناقص: المركز (${h}, ${k})  |  الاختلاف المركزي e = ${fmtNum(ecc, rounding)}`,
            metrics: [
              { label: 'البؤرة c', value: fmtNum(c, rounding) },
              { label: 'الاختلاف المركزي e', value: fmtNum(ecc, rounding) },
              { label: 'المساحة π·a·b', value: fmtNum(area, rounding) },
              { label: 'المحور الأكبر / الأصغر', value: `${fmtNum(2 * major, rounding)} / ${fmtNum(2 * minor, rounding)}` },
            ],
            steps: [
              { title: 'المعادلة القياسية', detail: `(x - ${h})²/${a * a} + (y - ${k})²/${b * b} = 1` },
              {
                title: 'البؤرتان (Foci)',
                detail:
                  a >= b
                    ? `(${fmtNum(h - c, rounding)}, ${k}) و (${fmtNum(h + c, rounding)}, ${k})`
                    : `(${h}, ${fmtNum(k - c, rounding)}) و (${h}, ${fmtNum(k + c, rounding)})`,
              },
            ],
          };
          setSolution(res);
          onRecordHistory('القطوع المخروطية', `قطع ناقص a=${a}, b=${b}`, res.banner);
        } else if (conicType === 'hyperbola') {
          if (a <= 0 || b <= 0) throw new Error('يجب أن يكون a > 0 و b > 0 للقطع الزائد.');
          const c = Math.sqrt(a * a + b * b);
          const ecc = c / a;
          const slope = b / a;
          const res: SolutionResult = {
            banner: `قطع زائد: البؤرتان c = ±${fmtNum(c, rounding)}  |  e = ${fmtNum(ecc, rounding)}`,
            metrics: [
              { label: 'البعد البؤري c', value: fmtNum(c, rounding) },
              { label: 'الاختلاف المركزي e > 1', value: fmtNum(ecc, rounding) },
              { label: 'ميل خطي التقارب', value: `±${fmtNum(slope, rounding)}` },
            ],
            steps: [
              { title: 'المعادلة القياسية', detail: `(x - ${h})²/${a * a} - (y - ${k})²/${b * b} = 1` },
              { title: 'خطا التقارب (Asymptotes)', detail: `y - ${k} = ±${fmtNum(slope, rounding)}(x - ${h})` },
            ],
          };
          setSolution(res);
          onRecordHistory('القطوع المخروطية', `قطع زائد a=${a}, b=${b}`, res.banner);
        } else {
          if (Math.abs(p) < 1e-9) throw new Error('البعد البؤري p لا يمكن أن يساوي صفراً.');
          const res: SolutionResult = {
            banner: `قطع مكافئ: الرأس (${h}, ${k})  |  البؤرة (${h}, ${fmtNum(k + p, rounding)})`,
            metrics: [
              { label: 'البؤرة (Focus)', value: `(${h}, ${fmtNum(k + p, rounding)})` },
              { label: 'معادلة الدليل', value: `y = ${fmtNum(k - p, rounding)}` },
              { label: 'الوتر البؤري |4p|', value: fmtNum(Math.abs(4 * p), rounding) },
            ],
            steps: [
              { title: 'المعادلة القياسية', detail: `(x - ${h})² = ${fmtNum(4 * p, rounding)}(y - ${k})` },
              { title: 'الاختلاف المركزي للقطع المكافئ', detail: 'دائماً e = 1' },
            ],
          };
          setSolution(res);
          onRecordHistory('القطوع المخروطية', `قطع مكافئ p=${p}`, res.banner);
        }
      } else if (tab === 'polar') {
        const tMax = Number(tMaxStr) || Math.PI * 2;
        // Numerical Arc Length Approximation
        const N = 240;
        const dt = tMax / N;
        let arcLen = 0;
        const getXY = (t: number) => {
          if (curveMode === 'polar') {
            const rVal = evaluateExpression(polarExpr, { theta: t, t }, 'RAD');
            return { x: rVal * Math.cos(t), y: rVal * Math.sin(t) };
          }
          return {
            x: evaluateExpression(paramXExpr, { t }, 'RAD'),
            y: evaluateExpression(paramYExpr, { t }, 'RAD'),
          };
        };
        let prevPt = getXY(0);
        for (let i = 1; i <= N; i++) {
          const pt = getXY(i * dt);
          arcLen += Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y);
          prevPt = pt;
        }
        const midPt = getXY(tMax / 2);
        const res: SolutionResult = {
          banner: `طول القوس التراكمي ≈ ${fmtNum(arcLen, rounding)}  |  نقطة النهاية (${fmtNum(prevPt.x, rounding)}, ${fmtNum(prevPt.y, rounding)})`,
          metrics: [
            { label: 'طول القوس التقريبي L', value: fmtNum(arcLen, rounding) },
            { label: 'عند منتصف الفترة', value: `(${fmtNum(midPt.x, rounding)}, ${fmtNum(midPt.y, rounding)})` },
            { label: 'نقطة النهاية', value: `(${fmtNum(prevPt.x, rounding)}, ${fmtNum(prevPt.y, rounding)})` },
          ],
          steps: [
            {
              title: curveMode === 'polar' ? 'المعادلة القطبية' : 'المعادلات الوسيطية',
              detail: curveMode === 'polar' ? `r(θ) = ${polarExpr}` : `x(t) = ${paramXExpr}  |  y(t) = ${paramYExpr}`,
            },
            { title: 'تكامل طول القوس العددي', detail: `L = ∫ √((dx)² + (dy)²) ≈ ${fmtNum(arcLen, rounding)}` },
          ],
        };
        setSolution(res);
        onRecordHistory('الراسم القطبي والوسيطي', curveMode === 'polar' ? polarExpr : `${paramXExpr}; ${paramYExpr}`, res.banner);
      } else if (tab === 'transform2d') {
        const m = tfMatrix.m;
        const det = tfMatrix.det;
        const res: SolutionResult = {
          banner: `مصفوفة التحويل 2×2  |  مقياس المساحة |det(T)| = ${fmtNum(Math.abs(det), rounding)}×`,
          metrics: [
            { label: 'الصف الأول [a, b]', value: `[${fmtNum(m[0][0], rounding)}, ${fmtNum(m[0][1], rounding)}]` },
            { label: 'الصف الثاني [c, d]', value: `[${fmtNum(m[1][0], rounding)}, ${fmtNum(m[1][1], rounding)}]` },
            { label: 'المحدد det(T)', value: fmtNum(det, rounding) },
            { label: 'الحفاظ على الاتجاه', value: det >= 0 ? 'مباشر (+)' : 'معكوس (-)' },
          ],
          steps: [
            {
              title: 'تركيب التحويلات (الدوران ← القياس ← القص ← الانعكاس)',
              detail: `T = [[${fmtNum(m[0][0], rounding)}, ${fmtNum(m[0][1], rounding)}], [${fmtNum(m[1][0], rounding)}, ${fmtNum(m[1][1], rounding)}]]`,
            },
            { title: 'تفسير المحدد الهندسي', detail: `أي مساحة تتضاعف بمقدار |det(T)| = ${fmtNum(Math.abs(det), rounding)}` },
          ],
        };
        setSolution(res);
        onRecordHistory('التحويلات الهندسية 2D', `θ=${tfAngle}°, det=${fmtNum(det, rounding)}`, res.banner);
      } else if (tab === 'fourier') {
        const xVal = evaluateExpression(fourierEvalX, {}, 'RAD');
        const approx = evalFourier(xVal, fourierN, fourierWave);
        const res: SolutionResult = {
          banner: `تقريب فورييه عند x = ${fmtNum(xVal, rounding)} (${fourierN} توافقيات) = ${fmtNum(approx, rounding)}`,
          metrics: [
            { label: `S_${fourierN}(x)`, value: fmtNum(approx, rounding) },
            { label: 'نوع الموجة', value: fourierWave === 'square' ? 'مربعة' : fourierWave === 'sawtooth' ? 'سن المنشار' : 'مثلثية' },
            { label: 'عدد التوافقيات N', value: String(fourierN) },
          ],
          steps: [
            {
              title: 'صيغة سلسلة فورييه للموجة المختارة',
              detail:
                fourierWave === 'square'
                  ? 'f(x) = (4/π) Σ sin((2k-1)x) / (2k-1)'
                  : fourierWave === 'sawtooth'
                    ? 'f(x) = (2/π) Σ (-1)ⁿ⁺¹ sin(nx) / n'
                    : 'f(x) = (8/π²) Σ (-1)ᵏ sin((2k+1)x) / (2k+1)²',
            },
            { title: 'ملاحظة ظاهرة جيبس (Gibbs Phenomenon)', detail: 'عند قفزات التقطع تبقى ذروة تذبذب ثابتة ~9% من ارتفاع القفزة مهما زاد N.' },
          ],
        };
        setSolution(res);
        onRecordHistory('متسلسلات فورييه', `${fourierWave}, N=${fourierN}`, res.banner);
      } else if (tab === 'lp2d') {
        const cns = lpConstraints.map((cn) => ({
          a: Number(cn.a),
          b: Number(cn.b),
          c: Number(cn.c),
          sign: cn.sign,
        }));
        const res = solveLinearProgramming2D(cns, Number(lpC1), Number(lpC2), lpGoal, rounding);
        setLpPolygon({ polygon: res.polygon, optimal: res.optimal });
        setSolution(res);
        onRecordHistory('البرمجة الخطية 2D', `${lpGoal} Z=${lpC1}x+${lpC2}y`, res.banner);
      } else if (tab === 'collatz') {
        if (seqMode === 'collatz') {
          const res = solveCollatz(Number(collatzN));
          setSeqValues(res.seq);
          setSolution(res.result);
          onRecordHistory('حدسية كولاتز', `n=${collatzN}`, res.result.banner);
        } else {
          const p = Number(recP);
          const q = Number(recQ);
          const N = Math.max(3, Math.min(35, Math.trunc(Number(recCount))));
          const arr = [Number(recA0), Number(recA1)];
          for (let i = 2; i < N; i++) arr.push(p * arr[i - 1] + q * arr[i - 2]);
          setSeqValues(arr);
          const disc = p * p + 4 * q;
          const r1 = disc >= 0 ? (p + Math.sqrt(disc)) / 2 : NaN;
          const r2 = disc >= 0 ? (p - Math.sqrt(disc)) / 2 : NaN;
          const res: SolutionResult = {
            banner: `المتتالية التكرارية: الحد الأخير a_${N - 1} = ${fmtNum(arr[N - 1], rounding)}`,
            metrics: [
              { label: `الحد رقم ${N - 1}`, value: fmtNum(arr[N - 1], rounding) },
              { label: 'المعادلة المميزة', value: `r² - (${p})r - (${q}) = 0` },
              { label: 'الجذور المميزة', value: disc >= 0 ? `${fmtNum(r1, rounding)}, ${fmtNum(r2, rounding)}` : 'جذران مركبان' },
            ],
            steps: [
              { title: 'علاقة التكرار الخطية', detail: `aₙ = ${p}·aₙ₋₁ + ${q}·aₙ₋₂` },
              { title: 'الحدود المحسوبة', detail: arr.map((v) => fmtNum(v, rounding)).join(' ، ') },
            ],
          };
          setSolution(res);
          onRecordHistory('علاقات التكرار', `a_n=${p}a_{n-1}+${q}a_{n-2}`, res.banner);
        }
      } else if (tab === 'polydiv') {
        const P = polyDividend.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
        const D = polyDivisor.split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
        const res = solvePolynomialDivision(P, D, rounding);
        setSolution(res);
        onRecordHistory('قسمة كثيرات الحدود', `[${polyDividend}] ÷ [${polyDivisor}]`, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: AnalyticTab; label: string }> = [
    { id: 'conics', label: 'القطوع المخروطية (Conics)' },
    { id: 'polar', label: 'الراسم القطبي والوسيطي' },
    { id: 'transform2d', label: 'التحويلات الهندسية بالمصفوفات' },
    { id: 'fourier', label: 'مُركّب متسلسلات فورييه' },
    { id: 'lp2d', label: 'البرمجة الخطية (2D Optimizer)' },
    { id: 'collatz', label: 'حدسية كولاتز والتكرار' },
    { id: 'polydiv', label: 'القسمة المطولة لكثيرات الحدود' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              الهندسة التحليلية، القطوع المخروطية ومتسلسلات فورييه
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تحليل القطوع المخروطية، المنحنيات القطبية والوسيطية، التحويلات الخطية، فورييه، والبرمجة الخطية
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            7 أدوات هندسية وتحليلية
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setSolution(null);
                setError(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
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
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* 14. Conics */}
            {tab === 'conics' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['ellipse', 'قطع ناقص'],
                      ['hyperbola', 'قطع زائد'],
                      ['parabola', 'قطع مكافئ'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setConicType(k)}
                      className={`rounded-lg py-2 text-xs font-semibold ${
                        conicType === k
                          ? 'bg-sky-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">المركز/الرأس h</label>
                    <input type="number" step="0.5" dir="ltr" value={conicH} onChange={(e) => setConicH(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">المركز/الرأس k</label>
                    <input type="number" step="0.5" dir="ltr" value={conicK} onChange={(e) => setConicK(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                </div>
                {conicType === 'parabola' ? (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">المعامل البؤري p (في (x-h)² = 4p(y-k))</label>
                    <input type="number" step="0.25" dir="ltr" value={conicP} onChange={(e) => setConicP(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">نصف المحور a</label>
                      <input type="number" step="0.5" dir="ltr" value={conicA} onChange={(e) => setConicA(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">نصف المحور b</label>
                      <input type="number" step="0.5" dir="ltr" value={conicB} onChange={(e) => setConicB(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 15. Polar & Parametric */}
            {tab === 'polar' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCurveMode('polar')}
                    className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                      curveMode === 'polar' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    قطبي r(θ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurveMode('parametric')}
                    className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                      curveMode === 'parametric' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    وسيطي (x(t), y(t))
                  </button>
                </div>

                {curveMode === 'polar' ? (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الدالة القطبية r(theta)</label>
                    <input type="text" dir="ltr" value={polarExpr} onChange={(e) => setPolarExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        ['وردة رباعية', '3*cos(4*theta)'],
                        ['قلبي (Cardioid)', '2*(1+cos(theta))'],
                        ['حلزون أرخميدس', '0.4*theta'],
                      ].map(([lbl, ex]) => (
                        <button key={lbl} type="button" onClick={() => setPolarExpr(ex)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px]">
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">x(t)</label>
                      <input type="text" dir="ltr" value={paramXExpr} onChange={(e) => setParamXExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">y(t)</label>
                      <input type="text" dir="ltr" value={paramYExpr} onChange={(e) => setParamYExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => { setParamXExpr('3*sin(3*t)'); setParamYExpr('3*sin(4*t)'); }} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px]">منحنى ليساجو</button>
                      <button type="button" onClick={() => { setParamXExpr('2*cos(t)+cos(3*t)'); setParamYExpr('2*sin(t)-sin(3*t)'); }} className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px]">دلتويد هندسي</button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs text-slate-500 mb-1">نهاية المجال t_max (راديان)</label>
                  <input type="number" step="0.5" dir="ltr" value={tMaxStr} onChange={(e) => setTMaxStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {/* 16. 2D Transformations */}
            {tab === 'transform2d' && (
              <div className="space-y-3">
                <div>
                  <label className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>زاوية الدوران θ</span>
                    <span className="font-math tabular-nums font-bold">{tfAngle}°</span>
                  </label>
                  <input type="range" min={-180} max={180} value={tfAngle} onChange={(e) => setTfAngle(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>القياس Sx</span>
                      <span className="font-math tabular-nums">{tfScaleX}</span>
                    </label>
                    <input type="range" min={0.3} max={2.2} step={0.05} value={tfScaleX} onChange={(e) => setTfScaleX(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                  <div>
                    <label className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>القياس Sy</span>
                      <span className="font-math tabular-nums">{tfScaleY}</span>
                    </label>
                    <input type="range" min={0.3} max={2.2} step={0.05} value={tfScaleY} onChange={(e) => setTfScaleY(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>معامل القص الأفقي Shear X</span>
                    <span className="font-math tabular-nums">{tfShearX}</span>
                  </label>
                  <input type="range" min={-1} max={1} step={0.05} value={tfShearX} onChange={(e) => setTfShearX(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الانعكاس</label>
                  <select value={tfReflect} onChange={(e) => setTfReflect(e.target.value as typeof tfReflect)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                    <option value="none">بدون انعكاس</option>
                    <option value="x">حول المحور X</option>
                    <option value="y">حول المحور Y</option>
                    <option value="diag">حول المستقيم y = x</option>
                  </select>
                </div>
              </div>
            )}

            {/* 17. Fourier */}
            {tab === 'fourier' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['square', 'مربعة'],
                      ['sawtooth', 'سن منشار'],
                      ['triangle', 'مثلثية'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setFourierWave(k)} className={`rounded-lg py-2 text-xs font-semibold ${fourierWave === k ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                      {lbl}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>عدد التوافقيات N (Harmonics)</span>
                    <span className="font-math font-bold tabular-nums">{fourierN}</span>
                  </label>
                  <input type="range" min={1} max={25} value={fourierN} onChange={(e) => setFourierN(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">تقييم المتسلسلة عند x (راديان)</label>
                  <input type="text" dir="ltr" value={fourierEvalX} onChange={(e) => setFourierEvalX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {/* 18. Linear Programming 2D */}
            {tab === 'lp2d' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <select value={lpGoal} onChange={(e) => setLpGoal(e.target.value as 'max' | 'min')} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 text-xs font-bold">
                    <option value="max">تعظيم Max Z =</option>
                    <option value="min">تصغير Min Z =</option>
                  </select>
                  <input type="number" dir="ltr" value={lpC1} onChange={(e) => setLpC1(e.target.value)} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs text-center" />
                  <span className="font-math text-xs">x +</span>
                  <input type="number" dir="ltr" value={lpC2} onChange={(e) => setLpC2(e.target.value)} className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs text-center" />
                  <span className="font-math text-xs">y</span>
                </div>

                <div className="space-y-1.5" dir="ltr">
                  {lpConstraints.map((cn, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input type="number" value={cn.a} onChange={(e) => setLpConstraints((prev) => prev.map((r, i) => (i === idx ? { ...r, a: e.target.value } : r)))} className="w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1 font-math text-xs text-center" />
                      <span className="text-xs font-math">x +</span>
                      <input type="number" value={cn.b} onChange={(e) => setLpConstraints((prev) => prev.map((r, i) => (i === idx ? { ...r, b: e.target.value } : r)))} className="w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1 font-math text-xs text-center" />
                      <span className="text-xs font-math">y</span>
                      <select value={cn.sign} onChange={(e) => setLpConstraints((prev) => prev.map((r, i) => (i === idx ? { ...r, sign: e.target.value as '<=' | '>=' } : r)))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-1.5 py-1 font-math text-xs">
                        <option value="<=">≤</option>
                        <option value=">=">≥</option>
                      </select>
                      <input type="number" value={cn.c} onChange={(e) => setLpConstraints((prev) => prev.map((r, i) => (i === idx ? { ...r, c: e.target.value } : r)))} className="w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1 font-math text-xs text-center" />
                      {lpConstraints.length > 2 && (
                        <button type="button" onClick={() => setLpConstraints((prev) => prev.filter((_, i) => i !== idx))} className="p-1 text-slate-400 hover:text-rose-500">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {lpConstraints.length < 5 && (
                  <button type="button" onClick={() => setLpConstraints((prev) => [...prev, { a: '1', b: '1', sign: '<=', c: '8' }])} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold">
                    <Plus className="w-3.5 h-3.5" />
                    إضافة قيد خطي
                  </button>
                )}
              </div>
            )}

            {/* 19. Collatz & Recurrence */}
            {tab === 'collatz' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSeqMode('collatz')} className={`flex-1 rounded-lg py-2 text-xs font-semibold ${seqMode === 'collatz' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                    حدسية كولاتز (3n+1)
                  </button>
                  <button type="button" onClick={() => setSeqMode('recurrence')} className={`flex-1 rounded-lg py-2 text-xs font-semibold ${seqMode === 'recurrence' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700 text-slate-500'}`}>
                    تكرار خطي من الرتبة 2
                  </button>
                </div>

                {seqMode === 'collatz' ? (
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">عدد البداية n (مثال: 27 أو 871)</label>
                    <input type="number" min={1} max={1000000} dir="ltr" value={collatzN} onChange={(e) => setCollatzN(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">p (معامل aₙ₋₁)</label>
                      <input type="number" dir="ltr" value={recP} onChange={(e) => setRecP(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">q (معامل aₙ₋₂)</label>
                      <input type="number" dir="ltr" value={recQ} onChange={(e) => setRecQ(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">عدد الحدود</label>
                      <input type="number" dir="ltr" value={recCount} onChange={(e) => setRecCount(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">a₀</label>
                      <input type="number" dir="ltr" value={recA0} onChange={(e) => setRecA0(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">a₁</label>
                      <input type="number" dir="ltr" value={recA1} onChange={(e) => setRecA1(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 20. Polynomial Division */}
            {tab === 'polydiv' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">معاملات المقسوم P(x) تنازلياً (مثال: 1, -3, 0, -4)</label>
                  <input type="text" dir="ltr" value={polyDividend} onChange={(e) => setPolyDividend(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">معاملات المقسوم عليه D(x) تنازلياً (مثال: 1, -2)</label>
                  <input type="text" dir="ltr" value={polyDivisor} onChange={(e) => setPolyDivisor(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب واعرض التحليل الهندسي
            </button>
          </div>

          {/* Canvas Column */}
          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              className="w-full h-[305px] rounded-xl border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين الهندسة التحليلية والقطوع ومتسلسلات فورييه"
        laws={[
          {
            title: 'الاختلاف المركزي للقطوع (e)',
            formula: 'e = c / a   (ناقص: e < 1 | مكافئ: e = 1 | زائد: e > 1)',
            note: 'يحدد الاختلاف المركزي مدى استطالة القطع المخروطي وبعد بؤرتيه.',
          },
          {
            title: 'طول القوس القطبي',
            formula: 'L = ∫ √(r² + (dr/dθ)²) dθ',
            note: 'يحسب المسافة الحقيقية المقطوعة على امتداد المنحنى القطبي.',
          },
          {
            title: 'محدد مصفوفة التحويل 2×2',
            formula: 'Area\' = |det(T)| · Area',
            note: 'محدد المصفوفة يساوي معامل تكبير المساحات واتجاه الدوران.',
          },
          {
            title: 'مبرهنة البرمجة الخطية',
            formula: 'Optimal Z* lies at a vertex of the feasible convex polygon',
            note: 'الحل الأمثل لأي دالة هدف خطية يقع دائماً عند أحد رؤوس منطقة الحل المحدبة.',
          },
        ]}
      />
    </div>
  );
};
