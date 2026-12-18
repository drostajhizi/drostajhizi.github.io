import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveBallisticDrag,
  solveBurgersPDE,
  solveDynamicSystem,
  solveHeatPDE,
  solveLaplace2D,
  solveQuantumWell,
  solveWavePDE,
} from '../utils/ultraEnginePdeAlgo';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface PdePhysicsModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type PdeTab =
  | 'heat'
  | 'wave'
  | 'burgers'
  | 'laplace'
  | 'oscillator'
  | 'pendulum'
  | 'lorenz'
  | 'vanderpol'
  | 'ballistic'
  | 'quantum';

const TABS: Array<{ id: PdeTab; label: string }> = [
  { id: 'heat', label: '21. انتشار الحرارة 1D' },
  { id: 'wave', label: '22. معادلة الموجة 1D' },
  { id: 'burgers', label: '23. صدمة بيرغرز غير الخطية' },
  { id: 'laplace', label: '24. شبكة لابلاس الحرارية 2D' },
  { id: 'oscillator', label: '25. المهتز المخمد (فضاء الطور)' },
  { id: 'pendulum', label: '26. البندول غير الخطي' },
  { id: 'lorenz', label: '27. جاذب لورينز الغريب' },
  { id: 'vanderpol', label: '28. دورة حد فان دير بول' },
  { id: 'ballistic', label: '29. المقذوف مقابل مقاومة الهواء' },
  { id: 'quantum', label: '30. بئر الجهد الكمومي 1D' },
];

export const PdePhysicsModule: React.FC<PdePhysicsModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<PdeTab>('lorenz');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [heatAlpha, setHeatAlpha] = useState(0.15);
  const [heatT, setHeatT] = useState(0.18);
  const [waveC, setWaveC] = useState(1.0);
  const [waveT, setWaveT] = useState(0.35);
  const [burgNu, setBurgNu] = useState(0.02);
  const [burgT, setBurgT] = useState(0.28);
  const [lapTop, setLapTop] = useState(100);
  const [lapBot, setLapBot] = useState(15);
  const [dynParam, setDynParam] = useState(28);
  const [balV0, setBalV0] = useState(55);
  const [balAng, setBalAng] = useState(45);
  const [balDrag, setBalDrag] = useState(0.008);
  const [qLevel, setQLevel] = useState(3);

  const [curve1, setCurve1] = useState<number[]>([]);
  const [curve2, setCurve2] = useState<number[]>([]);
  const [grid2d, setGrid2d] = useState<number[][]>([]);
  const [phasePts, setPhasePts] = useState<Array<{ x: number; y: number }>>([]);
  const [balData, setBalData] = useState<{ vac: Array<{ x: number; y: number }>; dragPts: Array<{ x: number; y: number }> } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'heat') {
        const out = solveHeatPDE(heatAlpha, heatT, rounding);
        setCurve1(out.uInit);
        setCurve2(out.uFinal);
        res = out;
        q = `Heat alpha=${heatAlpha}, t=${heatT}`;
      } else if (tab === 'wave') {
        const out = solveWavePDE(waveC, waveT, rounding);
        setCurve2(out.uFinal);
        res = out;
        q = `Wave c=${waveC}, t=${waveT}`;
      } else if (tab === 'burgers') {
        const out = solveBurgersPDE(burgNu, burgT, rounding);
        setCurve2(out.uFinal);
        res = out;
        q = `Burgers nu=${burgNu}, t=${burgT}`;
      } else if (tab === 'laplace') {
        const out = solveLaplace2D(lapTop, lapBot, rounding);
        setGrid2d(out.grid);
        res = out;
        q = `Laplace 2D top=${lapTop}, bot=${lapBot}`;
      } else if (tab === 'oscillator' || tab === 'pendulum' || tab === 'lorenz' || tab === 'vanderpol') {
        const p = tab === 'lorenz' ? dynParam : tab === 'oscillator' ? Math.min(2, dynParam / 15) : tab === 'vanderpol' ? Math.max(0.2, dynParam / 10) : dynParam / 10;
        const out = solveDynamicSystem(tab, p, rounding);
        setPhasePts(out.pts);
        res = out;
        q = `Dyn ${tab} p=${p.toFixed(2)}`;
      } else if (tab === 'ballistic') {
        const out = solveBallisticDrag(balV0, balAng, balDrag, rounding);
        setBalData({ vac: out.vac, dragPts: out.dragPts });
        res = out;
        q = `Ballistic v=${balV0}, ang=${balAng}, k=${balDrag}`;
      } else {
        const out = solveQuantumWell(qLevel, rounding);
        setCurve1(out.psi);
        setCurve2(out.prob);
        res = out;
        q = `Quantum Well n=${qLevel}`;
      }
      setSolution(res);
      onRecordHistory('المعادلات التفاضلية والفيزياء', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ في المحاكاة الفيزيائية.');
    }
  }, [tab, rounding, heatAlpha, heatT, waveC, waveT, burgNu, burgT, lapTop, lapBot, dynParam, balV0, balAng, balDrag, qLevel, onRecordHistory]);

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

    const pad = 26;

    if (tab === 'heat' && curve2.length > 1) {
      const mapX = (i: number) => pad + (i / (curve2.length - 1)) * (w - 2 * pad);
      const mapY = (v: number) => h - pad - (v / 1.55) * (h - 2 * pad);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#64748B';
      ctx.beginPath();
      curve1.forEach((v, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(v)) : ctx.lineTo(mapX(i), mapY(v))));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      curve2.forEach((v, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(v)) : ctx.lineTo(mapX(i), mapY(v))));
      ctx.stroke();
    } else if ((tab === 'wave' || tab === 'burgers') && curve2.length > 1) {
      const minY = tab === 'wave' ? -1.1 : -1.15;
      const maxY = 1.15;
      const mapX = (i: number) => pad + (i / (curve2.length - 1)) * (w - 2 * pad);
      const mapY = (v: number) => h - pad - ((v - minY) / (maxY - minY)) * (h - 2 * pad);
      ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(pad, mapY(0));
      ctx.lineTo(w - pad, mapY(0));
      ctx.stroke();

      ctx.strokeStyle = tab === 'wave' ? '#0EA5E9' : '#EC4899';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      curve2.forEach((v, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(v)) : ctx.lineTo(mapX(i), mapY(v))));
      ctx.stroke();
    } else if (tab === 'laplace' && grid2d.length > 0) {
      const N = grid2d.length;
      const cellW = (w - 2 * pad) / N;
      const cellH = (h - 2 * pad) / N;
      const minT = Math.min(lapTop, lapBot);
      const span = Math.max(1, Math.abs(lapTop - lapBot));
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const norm = Math.max(0, Math.min(1, (grid2d[i][j] - minT) / span));
          const hue = Math.round((1 - norm) * 230);
          ctx.fillStyle = `hsl(${hue}, 82%, 52%)`;
          ctx.fillRect(pad + j * cellW, pad + i * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
    } else if ((tab === 'oscillator' || tab === 'pendulum' || tab === 'lorenz' || tab === 'vanderpol') && phasePts.length > 2) {
      const xs = phasePts.map((p) => p.x);
      const ys = phasePts.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs, minX + 1e-3);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys, minY + 1e-3);
      const mapX = (x: number) => pad + ((x - minX) / (maxX - minX)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / (maxY - minY)) * (h - 2 * pad);

      ctx.strokeStyle = tab === 'lorenz' ? '#F59E0B' : '#10B981';
      ctx.lineWidth = tab === 'lorenz' ? 1.3 : 2.1;
      ctx.beginPath();
      phasePts.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();
    } else if (tab === 'ballistic' && balData) {
      const all = [...balData.vac, ...balData.dragPts];
      const maxX = Math.max(10, ...all.map((p) => p.x));
      const maxY = Math.max(5, ...all.map((p) => p.y));
      const mapX = (x: number) => pad + (x / maxX) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - (y / maxY) * (h - 2 * pad);

      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      balData.vac.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      balData.dragPts.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.x), mapY(p.y)) : ctx.lineTo(mapX(p.x), mapY(p.y))));
      ctx.stroke();
    } else if (tab === 'quantum' && curve1.length > 1) {
      const mapX = (i: number) => pad + (i / (curve1.length - 1)) * (w - 2 * pad);
      const midY = h / 2;
      ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(pad, midY);
      ctx.lineTo(w - pad, midY);
      ctx.stroke();

      // Probability density fill
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.beginPath();
      ctx.moveTo(pad, h - pad);
      curve2.forEach((p, i) => ctx.lineTo(mapX(i), h - pad - (p / 2.2) * (h - 2 * pad)));
      ctx.lineTo(w - pad, h - pad);
      ctx.closePath();
      ctx.fill();

      // Wavefunction psi
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      curve1.forEach((v, i) => {
        const y = midY - (v / 1.6) * ((h - 2 * pad) / 2);
        if (i === 0) ctx.moveTo(mapX(i), y);
        else ctx.lineTo(mapX(i), y);
      });
      ctx.stroke();
    }
  }, [tab, isDark, curve1, curve2, grid2d, lapTop, lapBot, phasePts, balData]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر المعادلات التفاضلية الجزئية، الفوضى والفيزياء الرياضية
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 محاكيات فيزيائية: الحرارة، الموجة، بيرغرز، شبكة لابلاس، المهتز، البندول، لورينز، فان دير بول، القذف، والكمّ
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
            {tab === 'heat' && (
              <div className="space-y-2.5">
                <label className="flex justify-between text-xs text-slate-500"><span>الانتشارية الحرارية α</span><span className="font-math font-bold">{heatAlpha}</span></label>
                <input type="range" min={0.02} max={0.5} step={0.02} value={heatAlpha} onChange={(e) => setHeatAlpha(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>الزمن t</span><span className="font-math font-bold">{heatT}</span></label>
                <input type="range" min={0.02} max={0.8} step={0.02} value={heatT} onChange={(e) => setHeatT(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'wave' && (
              <div className="space-y-2.5">
                <label className="flex justify-between text-xs text-slate-500"><span>سرعة الموجة c</span><span className="font-math font-bold">{waveC}</span></label>
                <input type="range" min={0.3} max={2.5} step={0.1} value={waveC} onChange={(e) => setWaveC(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>الزمن t</span><span className="font-math font-bold">{waveT}</span></label>
                <input type="range" min={0.05} max={1.2} step={0.05} value={waveT} onChange={(e) => setWaveT(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'burgers' && (
              <div className="space-y-2.5">
                <label className="flex justify-between text-xs text-slate-500"><span>اللزوجة ν</span><span className="font-math font-bold">{burgNu}</span></label>
                <input type="range" min={0.005} max={0.12} step={0.005} value={burgNu} onChange={(e) => setBurgNu(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>زمن التطور t</span><span className="font-math font-bold">{burgT}</span></label>
                <input type="range" min={0.05} max={0.6} step={0.02} value={burgT} onChange={(e) => setBurgT(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'laplace' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">حرارة الحافة العليا (°C)</label>
                  <input type="number" dir="ltr" value={lapTop} onChange={(e) => setLapTop(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">حرارة الحافة السفلى (°C)</label>
                  <input type="number" dir="ltr" value={lapBot} onChange={(e) => setLapBot(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {(tab === 'oscillator' || tab === 'pendulum' || tab === 'lorenz' || tab === 'vanderpol') && (
              <div>
                <label className="flex justify-between text-xs text-slate-500">
                  <span>{tab === 'lorenz' ? 'عدد رايلي ρ' : 'معامل النظام الديناميكي'}</span>
                  <span className="font-math font-bold">{dynParam}</span>
                </label>
                <input type="range" min={1} max={45} step={1} value={dynParam} onChange={(e) => setDynParam(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'ballistic' && (
              <div className="space-y-2">
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>السرعة الابتدائية (m/s)</span><span className="font-math font-bold">{balV0}</span></label>
                  <input type="range" min={15} max={120} step={5} value={balV0} onChange={(e) => setBalV0(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>زاوية الإطلاق (°)</span><span className="font-math font-bold">{balAng}°</span></label>
                  <input type="range" min={10} max={80} step={1} value={balAng} onChange={(e) => setBalAng(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>معامل مقاومة الهواء k</span><span className="font-math font-bold">{balDrag}</span></label>
                  <input type="range" min={0} max={0.03} step={0.002} value={balDrag} onChange={(e) => setBalDrag(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>
            )}

            {tab === 'quantum' && (
              <div>
                <label className="flex justify-between text-xs text-slate-500"><span>المستوى الطاقي الكمي n</span><span className="font-math font-bold">{qLevel}</span></label>
                <input type="range" min={1} max={8} step={1} value={qLevel} onChange={(e) => setQLevel(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              شغّل المحاكاة الفيزيائية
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
        title="قوانين الفيزياء الرياضية والمعادلات التفاضلية الجزئية"
        laws={[
          { title: 'معادلة الانتشار الحراري', formula: '∂u/∂t = α · ∂²u/∂x²', note: 'تخمد الترددات العالية أسيّاً مع الزمن وفق شرط استقرار CFL.' },
          { title: 'نظام لورينز الفوضوي', formula: 'ẋ = σ(y-x), ẏ = x(ρ-z)-y, ż = xy - βz', note: 'أول نموذج حاسوبي كشف الحساسية المفرطة للشروط الابتدائية.' },
          { title: 'بئر الجهد الكمومي اللانهائي', formula: 'Eₙ = n² π² ℏ² / (2mL²) , |ψₙ|² = (2/L)sin²(nπx/L)', note: 'تكميم الطاقة وعدد العقد (n-1) داخل البئر.' },
        ]}
      />
    </div>
  );
};
