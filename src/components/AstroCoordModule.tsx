import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveChristoffelSurface,
  solveCoord3D,
  solveKeplerOrbit,
  solveLorentzBoost,
  solveMohrCircle,
  solvePlaneIntersection,
  solveQuaternionRotation,
  solveRodriguesRotation,
  solveSkewLines3D,
  solveStereographic,
} from '../utils/ultraEngineCoordOr';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface AstroCoordModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type AstroTab =
  | 'coord3d'
  | 'quat'
  | 'mohr'
  | 'christoffel'
  | 'kepler'
  | 'lorentz'
  | 'skew'
  | 'planes'
  | 'rodrigues'
  | 'stereo';

const TABS: Array<{ id: AstroTab; label: string }> = [
  { id: 'coord3d', label: '41. الإحداثيات 3D' },
  { id: 'quat', label: '42. دوران الكواتيرنيون' },
  { id: 'mohr', label: '43. دائرة مور للإجهاد' },
  { id: 'christoffel', label: '44. رموز كريستوفيل' },
  { id: 'kepler', label: '45. مدار كبلر الفلكي' },
  { id: 'lorentz', label: '46. تحويلات لورنتز' },
  { id: 'skew', label: '47. المستقيمات المتخالفة 3D' },
  { id: 'planes', label: '48. تقاطع المستويات 3D' },
  { id: 'rodrigues', label: '49. صيغة رودريغز' },
  { id: 'stereo', label: '50. الإسقاط المجسامي S²' },
];

export const AstroCoordModule: React.FC<AstroCoordModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<AstroTab>('kepler');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [cMode, setCMode] = useState<'cart' | 'sph' | 'cyl'>('cart');
  const [c1, setC1] = useState('3');
  const [c2, setC2] = useState('4');
  const [c3, setC3] = useState('5');

  const [qVec, setQVec] = useState('1, 0, 0');
  const [qAx, setQAx] = useState('0, 1, 1');
  const [qAng, setQAng] = useState(90);
  const [rotVis, setRotVis] = useState<{ v: [number, number, number]; vp: [number, number, number] } | null>(null);

  const [sxx, setSxx] = useState('80');
  const [syy, setSyy] = useState('-20');
  const [txy, setTxy] = useState('40');
  const [mohrVis, setMohrVis] = useState<{ center: number; radius: number } | null>(null);

  const [surf, setSurf] = useState<'polar' | 'sphere'>('sphere');
  const [surfU, setSurfU] = useState('1.047');
  const [surfV, setSurfV] = useState('0.5');
  const [surfR, setSurfR] = useState('2');

  const [kepM, setKepM] = useState(65);
  const [kepEcc, setKepEcc] = useState(0.55);
  const [kepA, setKepA] = useState(2.2);
  const [kepVis, setKepVis] = useState<{ E: number; ecc: number; nu: number } | null>(null);

  const [lorBeta, setLorBeta] = useState(0.75);
  const [lorX, setLorX] = useState('10');
  const [lorCt, setLorCt] = useState('20');

  const [skP1, setSkP1] = useState('1, 0, 2');
  const [skD1, setSkD1] = useState('1, 2, -1');
  const [skP2, setSkP2] = useState('0, 3, 1');
  const [skD2, setSkD2] = useState('2, -1, 1');

  const [plN1, setPlN1] = useState('1, 2, -1');
  const [plD1, setPlD1] = useState('4');
  const [plN2, setPlN2] = useState('2, -1, 3');
  const [plD2, setPlD2] = useState('5');

  const [stMode, setStMode] = useState<'s2_to_r2' | 'r2_to_s2'>('s2_to_r2');
  const [stA, setStA] = useState('0.6');
  const [stB, setStB] = useState('0.0');
  const [stC, setStC] = useState('0.8');
  const [stVis, setStVis] = useState<{ x: number; z: number; X: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parse3 = (s: string): [number, number, number] => {
    const arr = s.split(',').map((v) => Number(v.trim()));
    if (arr.length < 3 || arr.some(Number.isNaN)) throw new Error('أدخل 3 إحداثيات مفصولة بفاصلة.');
    return [arr[0], arr[1], arr[2]];
  };

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'coord3d') {
        res = solveCoord3D(cMode, Number(c1), Number(c2), Number(c3), rounding);
        q = `Coord3D (${cMode}): ${c1},${c2},${c3}`;
      } else if (tab === 'quat') {
        const v = parse3(qVec);
        const ax = parse3(qAx);
        const out = solveQuaternionRotation(v[0], v[1], v[2], ax[0], ax[1], ax[2], qAng, rounding);
        setRotVis({ v, vp: out.rotated });
        res = out;
        q = `Quat rot ${qAng}°`;
      } else if (tab === 'mohr') {
        const out = solveMohrCircle(Number(sxx), Number(syy), Number(txy), rounding);
        setMohrVis({ center: out.center, radius: out.radius });
        res = out;
        q = `Mohr (${sxx}, ${syy}, ${txy})`;
      } else if (tab === 'christoffel') {
        res = solveChristoffelSurface(surf, Number(surfU), Number(surfV), Number(surfR), rounding);
        q = `Christoffel (${surf})`;
      } else if (tab === 'kepler') {
        const out = solveKeplerOrbit(kepM, kepEcc, kepA, rounding);
        setKepVis({ E: out.E, ecc: out.ecc, nu: out.trueAnomaly });
        res = out;
        q = `Kepler M=${kepM}°, e=${kepEcc}`;
      } else if (tab === 'lorentz') {
        res = solveLorentzBoost(lorBeta, Number(lorX), Number(lorCt), rounding);
        q = `Lorentz beta=${lorBeta}`;
      } else if (tab === 'skew') {
        res = solveSkewLines3D(parse3(skP1), parse3(skD1), parse3(skP2), parse3(skD2), rounding);
        q = `Skew 3D distance`;
      } else if (tab === 'planes') {
        res = solvePlaneIntersection(parse3(plN1), Number(plD1), parse3(plN2), Number(plD2), rounding);
        q = `Planes intersection`;
      } else if (tab === 'rodrigues') {
        const v = parse3(qVec);
        const k = parse3(qAx);
        const out = solveRodriguesRotation(v, k, qAng, rounding);
        setRotVis({ v, vp: out.rotated });
        res = out;
        q = `Rodrigues ${qAng}°`;
      } else {
        const out = solveStereographic(stMode, Number(stA), Number(stB), Number(stC), rounding);
        setStVis({ x: out.x, z: out.z, X: out.X });
        res = out;
        q = `Stereographic (${stMode})`;
      }
      setSolution(res);
      onRecordHistory('الإحداثيات والكواتيرنيون والفلك', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إتمام الحساب الفلكي/الهندسي.');
    }
  }, [tab, rounding, cMode, c1, c2, c3, qVec, qAx, qAng, sxx, syy, txy, surf, surfU, surfV, surfR, kepM, kepEcc, kepA, lorBeta, lorX, lorCt, skP1, skD1, skP2, skD2, plN1, plD1, plN2, plD2, stMode, stA, stB, stC, onRecordHistory]);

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

    ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    if (tab === 'mohr' && mohrVis) {
      const span = Math.max(20, Math.abs(mohrVis.center) + mohrVis.radius * 1.4);
      const scale = Math.min(w, h) * 0.42 / span;
      const cx = w / 2 + mohrVis.center * scale;
      const cy = h / 2;
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, mohrVis.radius * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(cx + mohrVis.radius * scale, cy, 5, 0, Math.PI * 2);
      ctx.arc(cx - mohrVis.radius * scale, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tab === 'kepler' && kepVis) {
      const e = kepVis.ecc;
      const rx = w * 0.36;
      const ry = rx * Math.sqrt(1 - e * e);
      const cx = w / 2 - rx * e * 0.4;
      const cy = h / 2;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const focusX = cx + rx * e;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(focusX, cy, 9, 0, Math.PI * 2);
      ctx.fill();

      const px = cx + rx * Math.cos(kepVis.E);
      const py = cy - ry * Math.sin(kepVis.E);
      ctx.strokeStyle = '#64748B';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(focusX, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (tab === 'lorentz') {
      // Minkowski light cone
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 120, h / 2 + 120);
      ctx.lineTo(w / 2 + 120, h / 2 - 120);
      ctx.moveTo(w / 2 + 120, h / 2 + 120);
      ctx.lineTo(w / 2 - 120, h / 2 - 120);
      ctx.stroke();

      // Boosted axes ct' and x'
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - lorBeta * 100, h / 2 + 100);
      ctx.lineTo(w / 2 + lorBeta * 100, h / 2 - 100);
      ctx.moveTo(w / 2 - 100, h / 2 + lorBeta * 100);
      ctx.lineTo(w / 2 + 100, h / 2 - lorBeta * 100);
      ctx.stroke();
    } else if ((tab === 'quat' || tab === 'rodrigues') && rotVis) {
      const proj = (v: [number, number, number]) => ({
        px: w / 2 + (v[0] - v[2] * 0.45) * 45,
        py: h / 2 - (v[1] - v[2] * 0.35) * 45,
      });
      const o = { px: w / 2, py: h / 2 };
      const p1 = proj(rotVis.v);
      const p2 = proj(rotVis.vp);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(o.px, o.py);
      ctx.lineTo(p1.px, p1.py);
      ctx.stroke();

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(o.px, o.py);
      ctx.lineTo(p2.px, p2.py);
      ctx.stroke();
    } else if (tab === 'stereo' && stVis) {
      const R = 75;
      const cx = w / 2;
      const cy = h / 2 + 10;
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      const px = cx + stVis.x * R;
      const pz = cy - stVis.z * R;
      const projX = cx + Math.max(-2.2, Math.min(2.2, stVis.X)) * R;
      ctx.strokeStyle = '#F59E0B';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(projX, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(px, pz, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '13px sans-serif';
      ctx.fillText('التحويلات الهندسية والفضائية ثلاثية الأبعاد محسوبة بدقة أسفله', 26, h / 2 - 8);
    }
  }, [tab, isDark, mohrVis, kepVis, lorBeta, rotVis, stVis]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر الإحداثيات الفضائية، الكواتيرنيون، التنسورات وعلم الفلك
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 أدوات فراغية وفيزيائية: الكروي والأسطواني، الكواتيرنيون، دائرة مور، كريستوفيل، مدار كبلر، لورنتز، رودريغز والإسقاط المجسامي
          </p>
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
            {tab === 'coord3d' && (
              <div className="space-y-2">
                <select value={cMode} onChange={(e) => setCMode(e.target.value as typeof cMode)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="cart">من الديكارتي (x, y, z)</option>
                  <option value="sph">من الكروي (ρ, θ°, φ°)</option>
                  <option value="cyl">من الأسطواني (r, θ°, z)</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.5" dir="ltr" value={c1} onChange={(e) => setC1(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" dir="ltr" value={c2} onChange={(e) => setC2(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.5" dir="ltr" value={c3} onChange={(e) => setC3(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {(tab === 'quat' || tab === 'rodrigues') && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={qVec} onChange={(e) => setQVec(e.target.value)} placeholder="المتجه v: 1, 0, 0" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" dir="ltr" value={qAx} onChange={(e) => setQAx(e.target.value)} placeholder="المحور k: 0, 1, 1" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <label className="flex justify-between text-xs text-slate-500"><span>زاوية الدوران θ</span><span className="font-math font-bold">{qAng}°</span></label>
                <input type="range" min={-180} max={180} step={5} value={qAng} onChange={(e) => setQAng(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'mohr' && (
              <div className="grid grid-cols-3 gap-2">
                <input type="number" dir="ltr" value={sxx} onChange={(e) => setSxx(e.target.value)} placeholder="σx" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={syy} onChange={(e) => setSyy(e.target.value)} placeholder="σy" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={txy} onChange={(e) => setTxy(e.target.value)} placeholder="τxy" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'christoffel' && (
              <div className="space-y-2">
                <select value={surf} onChange={(e) => setSurf(e.target.value as typeof surf)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="sphere">سطح الكرة S²(R)</option>
                  <option value="polar">المستوى القطبي (r, θ)</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.1" dir="ltr" value={surfU} onChange={(e) => setSurfU(e.target.value)} placeholder="θ / r" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.1" dir="ltr" value={surfV} onChange={(e) => setSurfV(e.target.value)} placeholder="φ" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.2" dir="ltr" value={surfR} onChange={(e) => setSurfR(e.target.value)} placeholder="نصف القطر R" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'kepler' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>متوسط الشذوذ M</span><span className="font-math font-bold">{kepM}°</span></label>
                <input type="range" min={0} max={360} step={5} value={kepM} onChange={(e) => setKepM(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>اللامركزية المدارية e</span><span className="font-math font-bold">{kepEcc}</span></label>
                <input type="range" min={0} max={0.9} step={0.05} value={kepEcc} onChange={(e) => setKepEcc(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>نصف المحور الأكبر a (AU)</span><span className="font-math font-bold">{kepA}</span></label>
                <input type="range" min={0.4} max={10} step={0.2} value={kepA} onChange={(e) => setKepA(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'lorentz' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>السرعة النسبية β = v/c</span><span className="font-math font-bold">{lorBeta}</span></label>
                <input type="range" min={-0.95} max={0.95} step={0.05} value={lorBeta} onChange={(e) => setLorBeta(Number(e.target.value))} className="w-full accent-sky-600" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" dir="ltr" value={lorX} onChange={(e) => setLorX(e.target.value)} placeholder="x" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={lorCt} onChange={(e) => setLorCt(e.target.value)} placeholder="ct" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'skew' && (
              <div className="grid grid-cols-2 gap-2" dir="ltr">
                <input type="text" value={skP1} onChange={(e) => setSkP1(e.target.value)} placeholder="P1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="text" value={skD1} onChange={(e) => setSkD1(e.target.value)} placeholder="d1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="text" value={skP2} onChange={(e) => setSkP2(e.target.value)} placeholder="P2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="text" value={skD2} onChange={(e) => setSkD2(e.target.value)} placeholder="d2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'planes' && (
              <div className="grid grid-cols-2 gap-2" dir="ltr">
                <input type="text" value={plN1} onChange={(e) => setPlN1(e.target.value)} placeholder="n1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" value={plD1} onChange={(e) => setPlD1(e.target.value)} placeholder="d1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="text" value={plN2} onChange={(e) => setPlN2(e.target.value)} placeholder="n2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" value={plD2} onChange={(e) => setPlD2(e.target.value)} placeholder="d2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'stereo' && (
              <div className="space-y-2">
                <select value={stMode} onChange={(e) => setStMode(e.target.value as typeof stMode)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="s2_to_r2">من الكرة S² إلى المستوى ℝ²</option>
                  <option value="r2_to_s2">الرفع من ℝ² إلى S²</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.1" dir="ltr" value={stA} onChange={(e) => setStA(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.1" dir="ltr" value={stB} onChange={(e) => setStB(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" step="0.1" dir="ltr" value={stC} onChange={(e) => setStC(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب وارسم الفضاء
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
        title="قوانين الهندسة الفراغية، النسبية والميكانيكا السماوية"
        laws={[
          { title: 'دوران الكواتيرنيون (هاميلتون)', formula: 'v′ = q · v · q⁻¹  ,  q = cos(θ/2) + û sin(θ/2)', note: 'دوران ثلاثي الأبعاد مستقر عددياً وخالٍ من قفل المحورين.' },
          { title: 'معادلة كبلر المدارية', formula: 'M = E - e·sin(E)  ,  r = a(1 - e·cos E)', note: 'تربط الزمن المداري بالمسافة الشعاعية للكواكب والأقمار الصناعية.' },
          { title: 'تحويل لورنتز للزمكان', formula: 'γ = 1/√(1-β²) ,  s² = (ct)² - x² (ثابت)', note: 'تمدد الزمن وانكماش الطول في النسبية الخاصة.' },
        ]}
      />
    </div>
  );
};
