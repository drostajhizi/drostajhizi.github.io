import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface ComplexVectorsModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const ComplexVectorsModule: React.FC<ComplexVectorsModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<'complex' | 'vectors'>('complex');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Complex z1 = a + bi, z2 = c + di
  const [c1, setC1] = useState({ re: '3', im: '4' });
  const [c2, setC2] = useState({ re: '1', im: '-2' });
  const [powN, setPowN] = useState('3');
  const [complexOp, setComplexOp] = useState<'add' | 'sub' | 'mul' | 'div' | 'pow'>('mul');

  // Vectors 2D/3D
  const [dim, setDim] = useState<2 | 3>(3);
  const [vecA, setVecA] = useState({ x: '3', y: '4', z: '2' });
  const [vecB, setVecB] = useState({ x: '-1', y: '5', z: '3' });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 480;
    const h = canvas.clientHeight || 300;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    let ax = 0;
    let ay = 0;
    let bx = 0;
    let by = 0;
    let rx = 0;
    let ry = 0;
    let labelA = 'z₁';
    let labelB = 'z₂';
    let labelR = 'النتيجة';

    if (tab === 'complex') {
      ax = Number(c1.re) || 0;
      ay = Number(c1.im) || 0;
      bx = Number(c2.re) || 0;
      by = Number(c2.im) || 0;
      if (complexOp === 'add') {
        rx = ax + bx;
        ry = ay + by;
        labelR = 'z₁+z₂';
      } else if (complexOp === 'sub') {
        rx = ax - bx;
        ry = ay - by;
        labelR = 'z₁-z₂';
      } else if (complexOp === 'mul') {
        rx = ax * bx - ay * by;
        ry = ax * by + ay * bx;
        labelR = 'z₁·z₂';
      } else if (complexOp === 'div') {
        const denom = bx * bx + by * by || 1;
        rx = (ax * bx + ay * by) / denom;
        ry = (ay * bx - ax * by) / denom;
        labelR = 'z₁/z₂';
      } else {
        const n = Math.round(Number(powN) || 2);
        const rMod = Math.hypot(ax, ay);
        const theta = Math.atan2(ay, ax);
        rx = Math.pow(rMod, n) * Math.cos(n * theta);
        ry = Math.pow(rMod, n) * Math.sin(n * theta);
        labelR = `z₁^${n}`;
      }
    } else {
      ax = Number(vecA.x) || 0;
      ay = Number(vecA.y) || 0;
      bx = Number(vecB.x) || 0;
      by = Number(vecB.y) || 0;
      rx = ax + bx;
      ry = ay + by;
      labelA = 'A';
      labelB = 'B';
      labelR = 'A+B';
    }

    const maxCoord = Math.max(
      4,
      Math.abs(ax),
      Math.abs(ay),
      Math.abs(bx),
      Math.abs(by),
      Math.min(18, Math.abs(rx)),
      Math.min(18, Math.abs(ry))
    ) * 1.25;

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / (2 * maxCoord);
    const pxX = (x: number) => cx + x * scale;
    const pxY = (y: number) => cy - y * scale;

    // Axes
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';
    ctx.fillText(tab === 'complex' ? 'Re' : 'X', w - 22, cy - 6);
    ctx.fillText(tab === 'complex' ? 'Im' : 'Y', cx + 6, 14);

    const drawVector = (x: number, y: number, color: string, label: string, dashed = false) => {
      const tx = pxX(x);
      const ty = pxY(y);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.2;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead
      const ang = Math.atan2(ty - cy, tx - cx);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 8 * Math.cos(ang - 0.35), ty - 8 * Math.sin(ang - 0.35));
      ctx.lineTo(tx - 8 * Math.cos(ang + 0.35), ty - 8 * Math.sin(ang + 0.35));
      ctx.closePath();
      ctx.fill();

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText(label, tx + 6, ty - 6);
      ctx.restore();
    };

    drawVector(ax, ay, '#38BDF8', labelA);
    if (complexOp !== 'pow' || tab === 'vectors') {
      drawVector(bx, by, '#10B981', labelB);
    }
    if (Number.isFinite(rx) && Number.isFinite(ry) && Math.hypot(rx, ry) < 1000) {
      drawVector(rx, ry, '#F59E0B', labelR, true);
    }
  }, [c1, c2, complexOp, isDark, powN, tab, vecA, vecB]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const solveComplex = () => {
    setError(null);
    const a = Number(c1.re);
    const b = Number(c1.im);
    const c = Number(c2.re);
    const d = Number(c2.im);
    const n = Math.round(Number(powN)) || 2;

    if ([a, b, c, d].some((v) => Number.isNaN(v))) {
      setError('تأكد من إدخال أرقام صحيحة للأجزاء الحقيقية والتخيلية.');
      return;
    }

    const fmtC = (re: number, im: number) =>
      `${fmtNum(re, rounding)} ${im >= 0 ? '+' : '-'} ${fmtNum(Math.abs(im), rounding)}i`;

    let re = 0;
    let im = 0;
    let opLabel = '';
    if (complexOp === 'add') {
      re = a + c;
      im = b + d;
      opLabel = 'z₁ + z₂';
    } else if (complexOp === 'sub') {
      re = a - c;
      im = b - d;
      opLabel = 'z₁ - z₂';
    } else if (complexOp === 'mul') {
      re = a * c - b * d;
      im = a * d + b * c;
      opLabel = 'z₁ × z₂';
    } else if (complexOp === 'div') {
      const denom = c * c + d * d;
      if (denom < 1e-14) {
        setError('لا يمكن القسمة على العدد المركب 0 + 0i.');
        return;
      }
      re = (a * c + b * d) / denom;
      im = (b * c - a * d) / denom;
      opLabel = 'z₁ ÷ z₂';
    } else {
      const r1 = Math.hypot(a, b);
      const t1 = Math.atan2(b, a);
      re = Math.pow(r1, n) * Math.cos(n * t1);
      im = Math.pow(r1, n) * Math.sin(n * t1);
      opLabel = `z₁^${n}`;
    }

    const rMod = Math.hypot(re, im);
    const thetaRad = Math.atan2(im, re);
    const thetaDeg = (thetaRad * 180) / Math.PI;
    const conj = fmtC(re, -im);

    const res: SolutionResult = {
      banner: `${opLabel} = ${fmtC(re, im)}`,
      metrics: [
        { label: 'المقياس |z|', value: fmtNum(rMod, rounding) },
        { label: 'الزاوية θ (درجة)', value: `${fmtNum(thetaDeg, rounding)}°` },
        { label: 'الزاوية θ (راديان)', value: fmtNum(thetaRad, rounding) },
        { label: 'المرافق z̄', value: conj },
      ],
      steps: [
        {
          title: 'الصيغة الجبرية والمرافق',
          detail: `النتيجة = ${fmtC(re, im)}  |  المرافق = ${conj}`,
        },
        {
          title: 'الصيغة القطبية وصيغة أويلر',
          detail: `r·cis(θ) = ${fmtNum(rMod, rounding)} ∠ ${fmtNum(thetaDeg, rounding)}°  |  أويلر: ${fmtNum(rMod, rounding)}·e^(${fmtNum(thetaRad, rounding)}i)`,
        },
        {
          title: 'خواص z₁ الأصلية',
          detail: `|z₁| = ${fmtNum(Math.hypot(a, b), rounding)} ، θ₁ = ${fmtNum((Math.atan2(b, a) * 180) / Math.PI, rounding)}°`,
        },
      ],
    };
    setSolution(res);
    onRecordHistory('الأعداد المركبة', `${opLabel}`, res.banner);
  };

  const solveVectors = () => {
    setError(null);
    const ax = Number(vecA.x) || 0;
    const ay = Number(vecA.y) || 0;
    const az = dim === 3 ? Number(vecA.z) || 0 : 0;
    const bx = Number(vecB.x) || 0;
    const by = Number(vecB.y) || 0;
    const bz = dim === 3 ? Number(vecB.z) || 0 : 0;

    const magA = Math.hypot(ax, ay, az);
    const magB = Math.hypot(bx, by, bz);
    const dot = ax * bx + ay * by + az * bz;
    const cosTheta = magA > 0 && magB > 0 ? Math.max(-1, Math.min(1, dot / (magA * magB))) : 1;
    const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;

    const crossX = ay * bz - az * by;
    const crossY = az * bx - ax * bz;
    const crossZ = ax * by - ay * bx;

    const projScalar = magB > 0 ? dot / (magB * magB) : 0;
    const proj = [projScalar * bx, projScalar * by, projScalar * bz];
    const unitA = magA > 0 ? [ax / magA, ay / magA, az / magA] : [0, 0, 0];

    const fmtVec = (v: number[]) =>
      dim === 2
        ? `⟨${fmtNum(v[0], rounding)}, ${fmtNum(v[1], rounding)}⟩`
        : `⟨${fmtNum(v[0], rounding)}, ${fmtNum(v[1], rounding)}, ${fmtNum(v[2], rounding)}⟩`;

    const res: SolutionResult = {
      banner: `A · B = ${fmtNum(dot, rounding)}  |  θ = ${fmtNum(angleDeg, rounding)}°  |  A+B = ${fmtVec([ax + bx, ay + by, az + bz])}`,
      metrics: [
        { label: '|A| مقدار A', value: fmtNum(magA, rounding) },
        { label: '|B| مقدار B', value: fmtNum(magB, rounding) },
        { label: 'الضرب القياسي A·B', value: fmtNum(dot, rounding) },
        { label: 'الزاوية بينهما', value: `${fmtNum(angleDeg, rounding)}°` },
      ],
      steps: [
        {
          title: 'الجمع والطرح المتجهي',
          detail: `A + B = ${fmtVec([ax + bx, ay + by, az + bz])}  |  A - B = ${fmtVec([ax - bx, ay - by, az - bz])}`,
        },
        {
          title: 'الضرب الاتجاهي (Cross Product A × B)',
          detail:
            dim === 3
              ? `A × B = ⟨${fmtNum(crossX, rounding)}, ${fmtNum(crossY, rounding)}, ${fmtNum(crossZ, rounding)}⟩ ، مساحة متوازي الأضلاع |A×B| = ${fmtNum(Math.hypot(crossX, crossY, crossZ), rounding)}`
              : `المكون العمودي (k): ${fmtNum(crossZ, rounding)} (متجهات ثنائية البعد)`,
        },
        {
          title: 'متجه الوحدة والإسقاط العمودي',
          detail: `û_A = ${fmtVec(unitA)}  |  proj_B(A) = ${fmtVec(proj)}`,
        },
      ],
    };
    setSolution(res);
    onRecordHistory(`متجهات ${dim}D`, `${fmtVec([ax, ay, az])} & ${fmtVec([bx, by, bz])}`, res.banner);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-${tab}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 p-1.5">
          <button
            type="button"
            onClick={() => {
              setTab('complex');
              setSolution(null);
              setError(null);
            }}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'complex'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            الأعداد المركبة ومستوى أرغند
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('vectors');
              setSolution(null);
              setError(null);
            }}
            className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              tab === 'vectors'
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            المتجهات الهندسية 2D / 3D
          </button>
        </div>

        <button
          type="button"
          onClick={exportPng}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" />
          <span>حفظ الرسم PNG</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 space-y-4 flex flex-col justify-between">
          {tab === 'complex' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
                    z₁ الجزء الحقيقي (a)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={c1.re}
                    onChange={(e) => setC1({ ...c1, re: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
                    z₁ الجزء التخيلي (b·i)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={c1.im}
                    onChange={(e) => setC1({ ...c1, im: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    z₂ الجزء الحقيقي (c)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={c2.re}
                    onChange={(e) => setC2({ ...c2, re: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    z₂ الجزء التخيلي (d·i)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={c2.im}
                    onChange={(e) => setC2({ ...c2, im: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    العملية المطلوبة
                  </label>
                  <select
                    value={complexOp}
                    onChange={(e) => setComplexOp(e.target.value as typeof complexOp)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-medium"
                  >
                    <option value="add">جمع (z₁ + z₂)</option>
                    <option value="sub">طرح (z₁ - z₂)</option>
                    <option value="mul">ضرب (z₁ × z₂)</option>
                    <option value="div">قسمة (z₁ ÷ z₂)</option>
                    <option value="pow">أس ديموافر (z₁ⁿ)</option>
                  </select>
                </div>
                {complexOp === 'pow' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      الأس (n)
                    </label>
                    <input
                      type="number"
                      value={powN}
                      onChange={(e) => setPowN(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={solveComplex}
                className="w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
              >
                احسب الصيغة الجبرية والقطبية وأويلر
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-2">
                {([2, 3] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDim(d)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold border ${
                      dim === d
                        ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    فضاء {d}D
                  </button>
                ))}
              </div>

              <div className={`grid gap-3 ${dim === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {(['x', 'y', ...(dim === 3 ? ['z'] : [])] as const).map((axis) => (
                  <div key={`a-${axis}`}>
                    <label className="block text-xs font-semibold text-sky-700 dark:text-sky-400 mb-1">
                      A.{axis}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={vecA[axis as 'x' | 'y' | 'z']}
                      onChange={(e) => setVecA({ ...vecA, [axis]: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className={`grid gap-3 ${dim === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {(['x', 'y', ...(dim === 3 ? ['z'] : [])] as const).map((axis) => (
                  <div key={`b-${axis}`}>
                    <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                      B.{axis}
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={vecB[axis as 'x' | 'y' | 'z']}
                      onChange={(e) => setVecB({ ...vecB, [axis]: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={solveVectors}
                className="w-full rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
              >
                تحليل المتجهات والضرب القياسي والاتجاهي
              </button>
            </div>
          )}
        </div>

        {/* Live Canvas */}
        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[300px]">
          <canvas ref={canvasRef} className="w-full h-full block min-h-[300px]" />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            {tab === 'complex' ? 'مستوى أرغند (Re / Im)' : 'إسقاط المتجهات (X / Y)'}
          </div>
        </div>
      </div>

      <SolutionView solution={solution} error={error} />

      <LawStrip
        heading="قوانين الأعداد المركبة والمتجهات الهندسية"
        laws={[
          {
            title: 'صيغة أويلر ونظرية دي موافر',
            formula: 'z = r(cosθ + i·sinθ) = r·e^(iθ)  |  zⁿ = rⁿ·cis(nθ)',
            note: 'يضاعف الأس الزاوية بمقدار n ويرفع المقياس للقوة n.',
          },
          {
            title: 'الضرب القياسي والزاوية',
            formula: 'A · B = |A||B|cosθ = AₓBₓ + AᵧBᵧ + A_zB_z',
            note: 'إذا كان A·B = 0 فالمتجهان متعامدان تماماً (θ = 90°).',
          },
          {
            title: 'الضرب الاتجاهي والإسقاط',
            formula: '|A × B| = |A||B|sinθ  |  proj_B(A) = [(A·B)/|B|²]·B',
            note: 'مقدار الضرب الاتجاهي يساوي مساحة متوازي الأضلاع المحصور بين A وB.',
          },
        ]}
      />
    </div>
  );
};
