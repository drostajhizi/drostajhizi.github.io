import React, { useCallback, useEffect, useState, useRef } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveBezierCubic,
  solveCircleIntersection,
  solveClosestPair,
  solveConvexHull,
  solveCurvatureOsculating,
  solveGeodesicSphere,
  solveTriangleCenters,
} from '../utils/proMathEngineB';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface DiffGeomModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type DiffTab =
  | 'curvature'
  | 'bezier'
  | 'hull'
  | 'closest'
  | 'mandelbrot'
  | 'lsystem'
  | 'geodesic'
  | 'tricenters'
  | 'circles'
  | 'voronoi';

export const DiffGeomModule: React.FC<DiffGeomModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<DiffTab>('curvature');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 21 Curvature
  const [curvExpr, setCurvExpr] = useState('0.5*x^2');
  const [curvX, setCurvX] = useState('0.8');
  const [curvCircle, setCurvCircle] = useState<{ cx: number; cy: number; rad: number } | null>(null);

  // 22 Bezier
  const [bezPtsStr, setBezPtsStr] = useState('-3,-2 ; -1,3 ; 2,3 ; 3,-1');
  const [bezT, setBezT] = useState(0.45);
  const [bezExtra, setBezExtra] = useState<{
    pt: { x: number; y: number };
    level1: Array<{ x: number; y: number }>;
    level2: Array<{ x: number; y: number }>;
  } | null>(null);

  // 23-24-30 Point Cloud
  const [cloudStr, setCloudStr] = useState('0,0 ; 3,1 ; 4,3 ; 2,4 ; -1,3 ; 1,1.5 ; -2,-1 ; 2,-2');
  const [hullPts, setHullPts] = useState<Array<{ x: number; y: number }>>([]);
  const [closestPair, setClosestPair] = useState<[number, number] | null>(null);

  // 25 Mandelbrot / Julia
  const [fracMode, setFracMode] = useState<'mandelbrot' | 'julia'>('mandelbrot');
  const [fracZoom, setFracZoom] = useState(1);
  const [juliaCr, setJuliaCr] = useState('-0.7');
  const [juliaCi, setJuliaCi] = useState('0.27015');
  const [fracIter, setFracIter] = useState(48);

  // 26 L-System
  const [lsysPreset, setLsysPreset] = useState<'koch' | 'dragon' | 'sierpinski' | 'plant'>('koch');
  const [lsysDepth, setLsysDepth] = useState(3);

  // 27 Geodesic
  const [geoLat1, setGeoLat1] = useState('24.7136');
  const [geoLon1, setGeoLon1] = useState('46.6753');
  const [geoLat2, setGeoLat2] = useState('30.0444');
  const [geoLon2, setGeoLon2] = useState('31.2357');
  const [geoRadius, setGeoRadius] = useState('6371');

  // 28 Triangle Centers
  const [triStr, setTriStr] = useState('-3,-1 ; 3,-1 ; 1,3.2');
  const [triRes, setTriRes] = useState<{
    A: { x: number; y: number };
    B: { x: number; y: number };
    C: { x: number; y: number };
    G: { x: number; y: number };
    I: { x: number; y: number };
    O: { x: number; y: number };
    H: { x: number; y: number };
    circumradius: number;
    inradius: number;
  } | null>(null);

  // 29 Circle Intersection
  const [c1, setC1] = useState({ x: '-1.5', y: '0', r: '2.5' });
  const [c2, setC2] = useState({ x: '1.5', y: '0.5', r: '2.2' });
  const [cIntPts, setCIntPts] = useState<Array<{ x: number; y: number }>>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parsePts = (raw: string) =>
    raw
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => {
        const [x, y] = p.split(',').map((v) => Number(v.trim()));
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('صيغة النقاط: x1,y1 ; x2,y2');
        return { x, y };
      });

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

    const span = 5;
    const aspect = w / h;
    const toX = (x: number) => ((x + span * aspect) / (2 * span * aspect)) * w;
    const toY = (y: number) => h - ((y + span) / (2 * span)) * h;

    const drawAxes = () => {
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, toY(0));
      ctx.lineTo(w, toY(0));
      ctx.moveTo(toX(0), 0);
      ctx.lineTo(toX(0), h);
      ctx.stroke();
    };

    if (tab === 'curvature') {
      drawAxes();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let st = false;
      for (let px = 0; px <= w; px += 2) {
        const x = -span * aspect + (px / w) * (2 * span * aspect);
        try {
          const y = evaluateExpression(curvExpr, { x }, 'RAD');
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

      if (curvCircle && curvCircle.rad < 50) {
        const scalePx = w / (2 * span * aspect);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(toX(curvCircle.cx), toY(curvCircle.cy), curvCircle.rad * scalePx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toX(curvCircle.cx), toY(curvCircle.cy), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tab === 'bezier') {
      drawAxes();
      try {
        const pts = parsePts(bezPtsStr);
        if (pts.length === 4) {
          // Control polygon
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = isDark ? '#64748B' : '#94A3B8';
          ctx.beginPath();
          pts.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y))));
          ctx.stroke();
          ctx.restore();

          // Bezier curve
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 0; i <= 100; i++) {
            const t = i / 100;
            const u = 1 - t;
            const bx = u ** 3 * pts[0].x + 3 * u ** 2 * t * pts[1].x + 3 * u * t ** 2 * pts[2].x + t ** 3 * pts[3].x;
            const by = u ** 3 * pts[0].y + 3 * u ** 2 * t * pts[1].y + 3 * u * t ** 2 * pts[2].y + t ** 3 * pts[3].y;
            if (i === 0) ctx.moveTo(toX(bx), toY(by));
            else ctx.lineTo(toX(bx), toY(by));
          }
          ctx.stroke();

          if (bezExtra) {
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            bezExtra.level1.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y))));
            ctx.stroke();
            ctx.strokeStyle = '#F59E0B';
            ctx.beginPath();
            ctx.moveTo(toX(bezExtra.level2[0].x), toY(bezExtra.level2[0].y));
            ctx.lineTo(toX(bezExtra.level2[1].x), toY(bezExtra.level2[1].y));
            ctx.stroke();
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(toX(bezExtra.pt.x), toY(bezExtra.pt.y), 5.5, 0, Math.PI * 2);
            ctx.fill();
          }

          pts.forEach((p, idx) => {
            ctx.fillStyle = '#0284C7';
            ctx.beginPath();
            ctx.arc(toX(p.x), toY(p.y), 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isDark ? '#CBD5E1' : '#0F172A';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.fillText(`P${idx}`, toX(p.x) + 6, toY(p.y) - 6);
          });
        }
      } catch {
        // ignore parse preview error
      }
    } else if (tab === 'hull' || tab === 'closest') {
      drawAxes();
      try {
        const pts = parsePts(cloudStr);
        if (tab === 'hull' && hullPts.length >= 3) {
          ctx.fillStyle = 'rgba(16,185,129,0.18)';
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          hullPts.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y))));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (tab === 'closest' && closestPair) {
          const [a, b] = closestPair;
          if (pts[a] && pts[b]) {
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(toX(pts[a].x), toY(pts[a].y));
            ctx.lineTo(toX(pts[b].x), toY(pts[b].y));
            ctx.stroke();
          }
        }
        pts.forEach((p) => {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(toX(p.x), toY(p.y), 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
      } catch {
        // ignore
      }
    } else if (tab === 'mandelbrot') {
      // Lower-res fast crisp buffer (220x130 scaled smoothly)
      const rw = 220;
      const rh = 130;
      const img = ctx.createImageData(rw, rh);
      const scale = 3.2 / fracZoom;
      const crConst = Number(juliaCr) || -0.7;
      const ciConst = Number(juliaCi) || 0.27015;
      const maxIt = fracIter;

      for (let py = 0; py < rh; py++) {
        for (let px = 0; px < rw; px++) {
          const x0 = (px / rw - 0.5) * scale * (w / h) + (fracMode === 'mandelbrot' ? -0.55 : 0);
          const y0 = (py / rh - 0.5) * scale;
          let zx = fracMode === 'mandelbrot' ? 0 : x0;
          let zy = fracMode === 'mandelbrot' ? 0 : y0;
          const cx = fracMode === 'mandelbrot' ? x0 : crConst;
          const cy = fracMode === 'mandelbrot' ? y0 : ciConst;
          let it = 0;
          while (zx * zx + zy * zy <= 4 && it < maxIt) {
            const xt = zx * zx - zy * zy + cx;
            zy = 2 * zx * zy + cy;
            zx = xt;
            it++;
          }
          const idx = (py * rw + px) * 4;
          if (it === maxIt) {
            img.data[idx] = 7;
            img.data[idx + 1] = 11;
            img.data[idx + 2] = 20;
          } else {
            const t = it / maxIt;
            img.data[idx] = Math.round(14 + 240 * Math.pow(t, 0.7));
            img.data[idx + 1] = Math.round(90 + 160 * Math.sin(t * Math.PI));
            img.data[idx + 2] = Math.round(210 * (1 - 0.3 * t));
          }
          img.data[idx + 3] = 255;
        }
      }
      const off = document.createElement('canvas');
      off.width = rw;
      off.height = rh;
      off.getContext('2d')?.putImageData(img, 0, 0);
      ctx.drawImage(off, 0, 0, w, h);
    } else if (tab === 'lsystem') {
      // Turtle graphics for L-systems
      let axiom = 'F++F++F';
      let rules: Record<string, string> = { F: 'F-F++F-F' };
      let angleDeg = 60;
      if (lsysPreset === 'dragon') {
        axiom = 'FX';
        rules = { X: 'X+YF+', Y: '-FX-Y' };
        angleDeg = 90;
      } else if (lsysPreset === 'sierpinski') {
        axiom = 'F-G-G';
        rules = { F: 'F-G+F+G-F', G: 'GG' };
        angleDeg = 120;
      } else if (lsysPreset === 'plant') {
        axiom = 'X';
        rules = { X: 'F+[[X]-X]-F[-FX]+X', F: 'FF' };
        angleDeg = 25;
      }

      let seq = axiom;
      const cap = lsysPreset === 'dragon' ? Math.min(lsysDepth + 5, 10) : Math.min(lsysDepth, 4);
      for (let d = 0; d < cap; d++) {
        let next = '';
        for (const ch of seq) next += rules[ch] || ch;
        seq = next;
        if (seq.length > 18000) break;
      }

      const pts: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      let tx = 0;
      let ty = 0;
      let dir = lsysPreset === 'plant' ? -Math.PI / 2 : 0;
      const stack: Array<{ x: number; y: number; d: number }> = [];
      const radStep = (angleDeg * Math.PI) / 180;

      for (const ch of seq) {
        if (ch === 'F' || ch === 'G') {
          const nx = tx + Math.cos(dir);
          const ny = ty + Math.sin(dir);
          pts.push({ x1: tx, y1: ty, x2: nx, y2: ny });
          tx = nx;
          ty = ny;
        } else if (ch === '+') dir += radStep;
        else if (ch === '-') dir -= radStep;
        else if (ch === '[') stack.push({ x: tx, y: ty, d: dir });
        else if (ch === ']' && stack.length) {
          const s = stack.pop()!;
          tx = s.x;
          ty = s.y;
          dir = s.d;
        }
      }

      const xs = pts.flatMap((p) => [p.x1, p.x2]);
      const ys = pts.flatMap((p) => [p.y1, p.y2]);
      const minX = Math.min(...xs, 0);
      const maxX = Math.max(...xs, 1);
      const minY = Math.min(...ys, 0);
      const maxY = Math.max(...ys, 1);
      const scale = Math.min((w - 40) / (maxX - minX || 1), (h - 40) / (maxY - minY || 1));
      const ox = (w - (maxX - minX) * scale) / 2 - minX * scale;
      const oy = (h - (maxY - minY) * scale) / 2 - minY * scale;

      ctx.strokeStyle = lsysPreset === 'plant' ? '#10B981' : '#38BDF8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const s of pts) {
        ctx.moveTo(ox + s.x1 * scale, oy + s.y1 * scale);
        ctx.lineTo(ox + s.x2 * scale, oy + s.y2 * scale);
      }
      ctx.stroke();
    } else if (tab === 'geodesic') {
      // 3D Globe schematic
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.min(w, h) * 0.36;
      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.45)' : 'rgba(2,132,199,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();

      const p1x = cx - rad * 0.45;
      const p1y = cy - rad * 0.25;
      const p2x = cx + rad * 0.5;
      const p2y = cy - rad * 0.15;
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.quadraticCurveTo(cx, cy - rad * 0.65, p2x, p2y);
      ctx.stroke();
      [
        [p1x, p1y, 'P₁'],
        [p2x, p2y, 'P₂'],
      ].forEach(([px, py, lbl]) => {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(px as number, py as number, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(lbl as string, (px as number) + 8, py as number);
      });
    } else if (tab === 'tricenters') {
      drawAxes();
      try {
        const pts = parsePts(triStr);
        if (pts.length === 3) {
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(toX(pts[0].x), toY(pts[0].y));
          ctx.lineTo(toX(pts[1].x), toY(pts[1].y));
          ctx.lineTo(toX(pts[2].x), toY(pts[2].y));
          ctx.closePath();
          ctx.stroke();

          if (triRes) {
            const pxScale = w / (2 * span * aspect);
            // Circumcircle
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(168,85,247,0.55)';
            ctx.beginPath();
            ctx.arc(toX(triRes.O.x), toY(triRes.O.y), triRes.circumradius * pxScale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            // Euler Line O-G-H
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(toX(triRes.O.x), toY(triRes.O.y));
            ctx.lineTo(toX(triRes.H.x), toY(triRes.H.y));
            ctx.stroke();

            (
              [
                [triRes.G, 'G', '#10B981'],
                [triRes.I, 'I', '#38BDF8'],
                [triRes.O, 'O', '#A855F7'],
                [triRes.H, 'H', '#F59E0B'],
              ] as const
            ).forEach(([pt, lbl, col]) => {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(toX(pt.x), toY(pt.y), 4.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillText(lbl, toX(pt.x) + 6, toY(pt.y) - 5);
            });
          }
        }
      } catch {
        // ignore
      }
    } else if (tab === 'circles') {
      drawAxes();
      const pxScale = w / (2 * span * aspect);
      [
        { c: c1, col: '#38BDF8' },
        { c: c2, col: '#10B981' },
      ].forEach(({ c, col }) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(toX(Number(c.x)), toY(Number(c.y)), Math.max(0.1, Number(c.r)) * pxScale, 0, Math.PI * 2);
        ctx.stroke();
      });
      cIntPts.forEach((p) => {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.y), 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (tab === 'voronoi') {
      try {
        const sites = parsePts(cloudStr).slice(0, 8);
        const palette = ['#0284C7', '#10B981', '#F59E0B', '#A855F7', '#EC4899', '#14B8A6', '#EAB308', '#6366F1'];
        const rw = 160;
        const rh = 96;
        const img = ctx.createImageData(rw, rh);
        for (let py = 0; py < rh; py++) {
          for (let px = 0; px < rw; px++) {
            const x = -span * aspect + (px / rw) * (2 * span * aspect);
            const y = span - (py / rh) * (2 * span);
            let bestI = 0;
            let bestD = Infinity;
            sites.forEach((s, idx) => {
              const d = (s.x - x) ** 2 + (s.y - y) ** 2;
              if (d < bestD) {
                bestD = d;
                bestI = idx;
              }
            });
            const hex = palette[bestI % palette.length];
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            const i = (py * rw + px) * 4;
            img.data[i] = r;
            img.data[i + 1] = g;
            img.data[i + 2] = b;
            img.data[i + 3] = isDark ? 95 : 70;
          }
        }
        const off = document.createElement('canvas');
        off.width = rw;
        off.height = rh;
        off.getContext('2d')?.putImageData(img, 0, 0);
        ctx.drawImage(off, 0, 0, w, h);
        sites.forEach((s, idx) => {
          ctx.fillStyle = palette[idx % palette.length];
          ctx.beginPath();
          ctx.arc(toX(s.x), toY(s.y), 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      } catch {
        // ignore
      }
    }
  }, [
    bezExtra,
    bezPtsStr,
    c1,
    c2,
    cIntPts,
    closestPair,
    cloudStr,
    curvCircle,
    curvExpr,
    fracIter,
    fracMode,
    fracZoom,
    hullPts,
    isDark,
    juliaCi,
    juliaCr,
    lsysDepth,
    lsysPreset,
    tab,
    triRes,
    triStr,
  ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      if (tab === 'curvature') {
        const res = solveCurvatureOsculating(curvExpr, Number(curvX), rounding);
        setCurvCircle({ cx: res.cx, cy: res.cy, rad: res.rad });
        setSolution(res);
        onRecordHistory('التقوس ودائرة التقبيل', curvExpr, res.banner);
      } else if (tab === 'bezier') {
        const pts = parsePts(bezPtsStr);
        if (pts.length !== 4) throw new Error('أدخل 4 نقاط تحكم لمنحنى بيزييه التكعيبي.');
        const res = solveBezierCubic(pts, bezT, rounding);
        setBezExtra({ pt: res.pt, level1: res.level1, level2: res.level2 });
        setSolution(res);
        onRecordHistory('منحنى بيزييه', `t=${bezT}`, res.banner);
      } else if (tab === 'hull') {
        const pts = parsePts(cloudStr);
        const res = solveConvexHull(pts, rounding);
        setHullPts(res.hull);
        setSolution(res);
        onRecordHistory('الغلاف المحدب', `${pts.length} نقاط`, res.banner);
      } else if (tab === 'closest') {
        const pts = parsePts(cloudStr);
        const res = solveClosestPair(pts, rounding);
        setClosestPair([res.bestA, res.bestB]);
        setSolution(res);
        onRecordHistory('أقرب زوج نقاط', `${pts.length} نقاط`, res.banner);
      } else if (tab === 'mandelbrot') {
        const res: SolutionResult = {
          banner:
            fracMode === 'mandelbrot'
              ? `مجموعة ماندلبروت zₙ₊₁ = zₙ² + c  |  التكبير ${fracZoom}×`
              : `مجموعة جوليا عند c = ${juliaCr} + ${juliaCi}i`,
          metrics: [
            { label: 'أقصى تكرار', value: String(fracIter) },
            { label: 'معامل التكبير', value: `${fracZoom}×` },
          ],
          steps: [
            { title: 'معادلة الهروب العقدية', detail: 'تُختبر كل نقطة عبر zₙ₊₁ = zₙ² + c حتى |z| > 2.' },
          ],
        };
        setSolution(res);
      } else if (tab === 'lsystem') {
        const res: SolutionResult = {
          banner: `توليد فركتال L-System (${lsysPreset}) بعمق تكرار ${lsysDepth}`,
          metrics: [
            { label: 'النمط الهندسي', value: lsysPreset },
            { label: 'مستوى التكرار', value: String(lsysDepth) },
          ],
          steps: [
            { title: 'قواعد إعادة الكتابة الرمزية', detail: 'يُستبدل كل رمز هندسي وفق قواعد النمو الذاتي وتُرسم السلحفاة على اللوحة.' },
          ],
        };
        setSolution(res);
      } else if (tab === 'geodesic') {
        const res = solveGeodesicSphere(
          Number(geoLat1),
          Number(geoLon1),
          Number(geoLat2),
          Number(geoLon2),
          Number(geoRadius),
          rounding
        );
        setSolution(res);
        onRecordHistory('المسافة الجيوديسية الكروية', `${geoLat1},${geoLon1} → ${geoLat2},${geoLon2}`, res.banner);
      } else if (tab === 'tricenters') {
        const pts = parsePts(triStr);
        if (pts.length !== 3) throw new Error('أدخل 3 رؤوس للمثلث مفصولة بـ ;');
        const res = solveTriangleCenters(pts[0], pts[1], pts[2], rounding);
        setTriRes({ A: pts[0], B: pts[1], C: pts[2], G: res.G, I: res.I, O: res.O, H: res.H, circumradius: res.circumradius, inradius: res.inradius });
        setSolution(res);
        onRecordHistory('مراكز المثلث وخط أويلر', triStr, res.banner);
      } else if (tab === 'circles') {
        const res = solveCircleIntersection(
          Number(c1.x),
          Number(c1.y),
          Number(c1.r),
          Number(c2.x),
          Number(c2.y),
          Number(c2.r),
          rounding
        );
        setCIntPts(res.pts);
        setSolution(res);
        onRecordHistory('تقاطع دائرتين', `r1=${c1.r}, r2=${c2.r}`, res.banner);
      } else if (tab === 'voronoi') {
        const sites = parsePts(cloudStr);
        const res: SolutionResult = {
          banner: `تقسيم فورونوي (Voronoi Diagram) لـ ${sites.length} مواقع مولدة`,
          metrics: [{ label: 'عدد المواقع', value: String(sites.length) }],
          steps: [{ title: 'تخصيص الخلايا', detail: 'كل نقطة في المستوي تنتمي إلى خلية أقرب موقع مولّد وفق المسافة الإقليدية.' }],
        };
        setSolution(res);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: DiffTab; label: string }> = [
    { id: 'curvature', label: '21. التقوس ودائرة التقبيل' },
    { id: 'bezier', label: '22. منحنى بيزييه التكعيبي' },
    { id: 'hull', label: '23. الغلاف المحدب' },
    { id: 'closest', label: '24. أقرب زوج نقاط' },
    { id: 'mandelbrot', label: '25. ماندلبروت وجوليا' },
    { id: 'lsystem', label: '26. فركتالات L-System' },
    { id: 'geodesic', label: '27. المسافة الجيوديسية الكروية' },
    { id: 'tricenters', label: '28. مراكز المثلث وخط أويلر' },
    { id: 'circles', label: '29. تقاطع دائرتين' },
    { id: 'voronoi', label: '30. تقسيم فورونوي Voronoi' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              الهندسة التفاضلية، المنحنيات الكسرية والتوبولوجيا الحسابية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              التقوس وبيزييه، الغلاف المحدب، فركتالات ماندلبروت و L-System، الجيوديسيا، خط أويلر وفورونوي
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 أدوات هندسية وفركتالية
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
            {tab === 'curvature' && (
              <>
                <input type="text" dir="ltr" value={curvExpr} onChange={(e) => setCurvExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <div>
                  <label className="block text-xs text-slate-500 mb-1">نقطة التقبيل x₀</label>
                  <input type="number" step="0.2" dir="ltr" value={curvX} onChange={(e) => setCurvX(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </>
            )}

            {tab === 'bezier' && (
              <>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">نقاط التحكم الأربعة P₀..P₃</label>
                  <input type="text" dir="ltr" value={bezPtsStr} onChange={(e) => setBezPtsStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>الوسيط t</span>
                    <span className="font-math font-bold tabular-nums">{bezT}</span>
                  </label>
                  <input type="range" min={0} max={1} step={0.02} value={bezT} onChange={(e) => setBezT(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </>
            )}

            {(tab === 'hull' || tab === 'closest' || tab === 'voronoi') && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">سحابة النقاط / المواقع (x,y مفصولة بـ ;)</label>
                <textarea rows={3} dir="ltr" value={cloudStr} onChange={(e) => setCloudStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'mandelbrot' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setFracMode('mandelbrot')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${fracMode === 'mandelbrot' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>ماندلبروت</button>
                  <button type="button" onClick={() => setFracMode('julia')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${fracMode === 'julia' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>جوليا</button>
                </div>
                {fracMode === 'julia' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" step="0.05" dir="ltr" value={juliaCr} onChange={(e) => setJuliaCr(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                    <input type="number" step="0.05" dir="ltr" value={juliaCi} onChange={(e) => setJuliaCi(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  </div>
                )}
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>التكبير: {fracZoom}×</span><span>التكرار: {fracIter}</span></label>
                  <input type="range" min={1} max={12} step={0.5} value={fracZoom} onChange={(e) => setFracZoom(Number(e.target.value))} className="w-full accent-sky-600" />
                  <input type="range" min={20} max={100} step={4} value={fracIter} onChange={(e) => setFracIter(Number(e.target.value))} className="w-full accent-sky-600 mt-1" />
                </div>
              </div>
            )}

            {tab === 'lsystem' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['koch', 'ندفة كوخ'],
                      ['dragon', 'منحنى التنين'],
                      ['sierpinski', 'سيربنسكي'],
                      ['plant', 'نبتة فركتالية'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <button key={k} type="button" onClick={() => setLsysPreset(k)} className={`rounded-lg py-1.5 text-xs font-semibold ${lsysPreset === k ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>{lbl}</button>
                  ))}
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>عمق التكرار</span><span className="font-math font-bold">{lsysDepth}</span></label>
                  <input type="range" min={1} max={5} value={lsysDepth} onChange={(e) => setLsysDepth(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>
            )}

            {tab === 'geodesic' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="0.1" dir="ltr" value={geoLat1} onChange={(e) => setGeoLat1(e.target.value)} placeholder="Lat 1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.1" dir="ltr" value={geoLon1} onChange={(e) => setGeoLon1(e.target.value)} placeholder="Lon 1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.1" dir="ltr" value={geoLat2} onChange={(e) => setGeoLat2(e.target.value)} placeholder="Lat 2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.1" dir="ltr" value={geoLon2} onChange={(e) => setGeoLon2(e.target.value)} placeholder="Lon 2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={geoRadius} onChange={(e) => setGeoRadius(e.target.value)} placeholder="Radius (km)" className="col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'tricenters' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">رؤوس المثلث الثلاثة A ; B ; C</label>
                <input type="text" dir="ltr" value={triStr} onChange={(e) => setTriStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'circles' && (
              <div className="space-y-2" dir="ltr">
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.5" value={c1.x} onChange={(e) => setC1({ ...c1, x: e.target.value })} placeholder="x1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" value={c1.y} onChange={(e) => setC1({ ...c1, y: e.target.value })} placeholder="y1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" value={c1.r} onChange={(e) => setC1({ ...c1, r: e.target.value })} placeholder="r1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.5" value={c2.x} onChange={(e) => setC2({ ...c2, x: e.target.value })} placeholder="x2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" value={c2.y} onChange={(e) => setC2({ ...c2, y: e.target.value })} placeholder="y2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" value={c2.r} onChange={(e) => setC2({ ...c2, r: e.target.value })} placeholder="r2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب وارسم الهندسة
            </button>
          </div>

          <div className="lg:col-span-7">
            <canvas
              ref={canvasRef}
              className="w-full h-[300px] rounded-xl border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين الهندسة التفاضلية والفركتالات"
        laws={[
          { title: 'نصف قطر التقوس', formula: 'R = 1 / κ = (1 + y\'²)^{3/2} / |y\'\'|', note: 'دائرة التقبيل تشترك مع المنحنى في المماس والتقعر عند نفس النقطة.' },
          { title: 'خط أويلر للمثلث', formula: 'O, G, H collinear  &  GH = 2·OG', note: 'المركز المحيطي ومركز الثقل وملتقى الارتفاعات تقع دائماً على خط واحد.' },
          { title: 'قانون هافرساين الكروي', formula: 'hav(d/R) = hav(Δφ) + cos φ₁ cos φ₂ hav(Δλ)', note: 'يحسب أقصر مسار سطحي بين نقطتين على سطح الكرة.' },
        ]}
      />
    </div>
  );
};
