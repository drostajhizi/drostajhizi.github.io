import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveCPM,
  solveCRC8,
  solveDFADiv3,
  solveEditDistance,
  solveHamming74,
  solveKnapsack,
  solveKruskalMST,
  solveMaxFlow,
  solveRSCheckF251,
  solveTSP,
} from '../utils/ultraEnginePdeAlgo';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface AlgoCodingModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type AlgoTab =
  | 'kruskal'
  | 'maxflow'
  | 'cpm'
  | 'knapsack'
  | 'levenshtein'
  | 'hamming'
  | 'crc8'
  | 'reedsolomon'
  | 'dfa'
  | 'tsp';

const TABS: Array<{ id: AlgoTab; label: string }> = [
  { id: 'kruskal', label: '31. شجرة الامتداد كروسكال' },
  { id: 'maxflow', label: '32. التدفق الأقصى Max-Flow' },
  { id: 'cpm', label: '33. المسار الحرج CPM' },
  { id: 'knapsack', label: '34. حقيبة الظهر 0/1 DP' },
  { id: 'levenshtein', label: '35. مسافة التحرير Levenshtein' },
  { id: 'hamming', label: '36. تصحيح الأخطاء Hamming(7,4)' },
  { id: 'crc8', label: '37. فحص CRC-8 الدوري' },
  { id: 'reedsolomon', label: '38. ريد-سولومون F₂₅₁' },
  { id: 'dfa', label: '39. الأوتومات المنتهي القسمة/3' },
  { id: 'tsp', label: '40. البائع المتجول TSP' },
];

export const AlgoCodingModule: React.FC<AlgoCodingModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<AlgoTab>('kruskal');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [edgesText, setEdgesText] = useState('0-1:4, 0-2:3, 1-2:1, 1-3:2, 2-3:4, 3-4:2, 2-4:5');
  const [mstEdges, setMstEdges] = useState<Array<{ u: number; v: number; w: number }>>([]);
  const [allEdges, setAllEdges] = useState<Array<{ u: number; v: number; w: number }>>([]);

  const [flowText, setFlowText] = useState('0-1:16, 0-2:13, 1-2:10, 1-3:12, 2-1:4, 2-4:14, 3-2:9, 3-5:20, 4-3:7, 4-5:4');
  const [cpmText, setCpmText] = useState('A:4:- | B:3:A | C:5:A | D:2:B,C | E:3:D');
  const [knapW, setKnapW] = useState('2, 3, 4, 5');
  const [knapV, setKnapV] = useState('3, 4, 5, 8');
  const [knapCap, setKnapCap] = useState('7');
  const [levA, setLevA] = useState('ALGORITHM');
  const [levB, setLevB] = useState('ALTRUISTIC');
  const [hamBits, setHamBits] = useState('1011');
  const [hamFlip, setHamFlip] = useState(5);
  const [crcHex, setCrcHex] = useState('4A 2F 0C');
  const [rsStr, setRsStr] = useState('12, 45, 78, 120');
  const [dfaBin, setDfaBin] = useState('110011');
  const [tspStr, setTspStr] = useState('1,1 ; 5,2 ; 7,6 ; 4,8 ; 1,5 ; 3,3');
  const [tspPts, setTspPts] = useState<Array<{ x: number; y: number }>>([]);
  const [tspOrder, setTspOrder] = useState<number[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parseEdges = (str: string) =>
    str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((tok) => {
        const m = tok.match(/^(\d+)\s*-\s*(\d+)\s*:\s*(\d+(\.\d+)?)$/);
        if (!m) throw new Error(`صيغة حافة غير صالحة: ${tok}`);
        return { u: Number(m[1]), v: Number(m[2]), w: Number(m[3]) };
      });

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'kruskal') {
        const edges = parseEdges(edgesText);
        const maxNode = Math.max(...edges.flatMap((e) => [e.u, e.v]));
        const out = solveKruskalMST(maxNode + 1, edges);
        setAllEdges(edges);
        setMstEdges(out.mstEdges);
        res = out;
        q = `Kruskal MST (${edges.length} edges)`;
      } else if (tab === 'maxflow') {
        const edges = parseEdges(flowText);
        const maxNode = Math.max(...edges.flatMap((e) => [e.u, e.v]));
        res = solveMaxFlow(maxNode + 1, edges, 0, maxNode);
        q = `MaxFlow 0 -> ${maxNode}`;
      } else if (tab === 'cpm') {
        const tasks = cpmText
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((part) => {
            const [id, durStr, depStr] = part.split(':').map((x) => x.trim());
            const deps = depStr === '-' || !depStr ? [] : depStr.split(',').map((d) => d.trim()).filter(Boolean);
            return { id, dur: Number(durStr) || 1, deps };
          });
        res = solveCPM(tasks);
        q = `CPM (${tasks.length} tasks)`;
      } else if (tab === 'knapsack') {
        const ws = knapW.split(',').map((v) => Number(v.trim())).filter((n) => n > 0);
        const vs = knapV.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        res = solveKnapsack(ws, vs, Number(knapCap));
        q = `Knapsack cap=${knapCap}`;
      } else if (tab === 'levenshtein') {
        res = solveEditDistance(levA, levB);
        q = `Levenshtein(${levA}, ${levB})`;
      } else if (tab === 'hamming') {
        res = solveHamming74(hamBits, hamFlip);
        q = `Hamming(7,4) ${hamBits} flip=${hamFlip}`;
      } else if (tab === 'crc8') {
        res = solveCRC8(crcHex);
        q = `CRC-8 [${crcHex}]`;
      } else if (tab === 'reedsolomon') {
        const msg = rsStr.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        res = solveRSCheckF251(msg);
        q = `RS(F251) [${rsStr}]`;
      } else if (tab === 'dfa') {
        res = solveDFADiv3(dfaBin);
        q = `DFA div-3 (${dfaBin})`;
      } else {
        const pts = tspStr
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((pair) => {
            const [x, y] = pair.split(',').map(Number);
            return { x, y };
          });
        const out = solveTSP(pts, rounding);
        setTspPts(pts.slice(0, out.order.length));
        setTspOrder(out.order);
        res = out;
        q = `TSP (${pts.length} cities)`;
      }
      setSolution(res);
      onRecordHistory('الخوارزميات والترميز والأوتوماتا', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تنفيذ الخوارزمية.');
    }
  }, [tab, rounding, edgesText, flowText, cpmText, knapW, knapV, knapCap, levA, levB, hamBits, hamFlip, crcHex, rsStr, dfaBin, tspStr, onRecordHistory]);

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

    if (tab === 'kruskal' && allEdges.length > 0) {
      const n = Math.max(...allEdges.flatMap((e) => [e.u, e.v])) + 1;
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.min(w, h) * 0.35;
      const pos = Array.from({ length: n }, (_, i) => ({
        x: cx + rad * Math.cos((2 * Math.PI * i) / n - Math.PI / 2),
        y: cy + rad * Math.sin((2 * Math.PI * i) / n - Math.PI / 2),
      }));

      allEdges.forEach((e) => {
        const inMst = mstEdges.some((m) => (m.u === e.u && m.v === e.v && m.w === e.w) || (m.u === e.v && m.v === e.u && m.w === e.w));
        ctx.strokeStyle = inMst ? '#10B981' : isDark ? '#334155' : '#CBD5E1';
        ctx.lineWidth = inMst ? 3.2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(pos[e.u].x, pos[e.u].y);
        ctx.lineTo(pos[e.v].x, pos[e.v].y);
        ctx.stroke();

        ctx.fillStyle = inMst ? '#10B981' : '#64748B';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(String(e.w), (pos[e.u].x + pos[e.v].x) / 2 + 4, (pos[e.u].y + pos[e.v].y) / 2 - 4);
      });

      pos.forEach((p, i) => {
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(i), p.x, p.y + 4);
      });
      ctx.textAlign = 'start';
    } else if (tab === 'tsp' && tspPts.length > 2 && tspOrder.length > 2) {
      const pad = 34;
      const xs = tspPts.map((p) => p.x);
      const ys = tspPts.map((p) => p.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs, minX + 1);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys, minY + 1);
      const mapX = (x: number) => pad + ((x - minX) / (maxX - minX)) * (w - 2 * pad);
      const mapY = (y: number) => h - pad - ((y - minY) / (maxY - minY)) * (h - 2 * pad);

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      tspOrder.forEach((idx, k) => {
        const pt = tspPts[idx];
        if (k === 0) ctx.moveTo(mapX(pt.x), mapY(pt.y));
        else ctx.lineTo(mapX(pt.x), mapY(pt.y));
      });
      ctx.closePath();
      ctx.stroke();

      tspPts.forEach((pt, idx) => {
        ctx.fillStyle = idx === 0 ? '#10B981' : '#0EA5E9';
        ctx.beginPath();
        ctx.arc(mapX(pt.x), mapY(pt.y), 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`C${idx}`, mapX(pt.x) + 8, mapY(pt.y) - 6);
      });
    } else if (tab === 'dfa') {
      // Draw 3-state DFA q0 -> q1 -> q2
      const cx = [w * 0.25, w * 0.5, w * 0.75];
      const cy = h / 2;
      cx.forEach((x, idx) => {
        ctx.strokeStyle = idx === 0 ? '#10B981' : '#0EA5E9';
        ctx.lineWidth = idx === 0 ? 3 : 2;
        ctx.beginPath();
        ctx.arc(x, cy, 24, 0, Math.PI * 2);
        ctx.stroke();
        if (idx === 0) {
          ctx.beginPath();
          ctx.arc(x, cy, 19, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`q${idx}`, x, cy + 5);
      });
      ctx.textAlign = 'start';
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '12px sans-serif';
      ctx.fillText('الحالة q₀ (الباقي 0) تقبل الأعداد الثنائية التي تقبل القسمة على 3', 26, h - 24);
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '13px sans-serif';
      ctx.fillText('تفاصيل خطوات الخوارزمية ومؤشرات الأداء معروضة بدقة في البطاقة أسفله', 26, h / 2);
    }
  }, [tab, isDark, allEdges, mstEdges, tspPts, tspOrder]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر الخوارزميات، شبكات التدفق، أكواد التصحيح والأوتوماتا
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 خوارزميات متقدمة: كروسكال MST، ماكس فلو، المسار الحرج CPM، الحقيبة، ليفنشتاين، هامينج(7,4)، CRC-8، ريد-سولومون، DFA، وTSP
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
            {tab === 'kruskal' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الحواف u-v:weight مفصولة بفاصلة</label>
                <textarea rows={3} dir="ltr" value={edgesText} onChange={(e) => setEdgesText(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'maxflow' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">شبكة السعات الموجهة u-v:cap (المصدر 0 ← المصب الأكبر)</label>
                <textarea rows={3} dir="ltr" value={flowText} onChange={(e) => setFlowText(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'cpm' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">المهام (ID:المدة:السوابق)</label>
                <textarea rows={3} dir="ltr" value={cpmText} onChange={(e) => setCpmText(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'knapsack' && (
              <div className="space-y-2" dir="ltr">
                <input type="text" value={knapW} onChange={(e) => setKnapW(e.target.value)} placeholder="Weights: 2, 3, 4, 5" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={knapV} onChange={(e) => setKnapV(e.target.value)} placeholder="Values: 3, 4, 5, 8" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" value={knapCap} onChange={(e) => setKnapCap(e.target.value)} placeholder="Capacity" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'levenshtein' && (
              <div className="grid grid-cols-2 gap-2" dir="ltr">
                <input type="text" value={levA} onChange={(e) => setLevA(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="text" value={levB} onChange={(e) => setLevB(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'hamming' && (
              <div className="space-y-2.5">
                <input type="text" maxLength={4} dir="ltr" value={hamBits} onChange={(e) => setHamBits(e.target.value)} placeholder="4 بت بيانات (1011)" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-sm" />
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>موضع حقن الخطأ (0=بدون خطأ، 1..7)</span><span className="font-math font-bold">{hamFlip}</span></label>
                  <input type="range" min={0} max={7} step={1} value={hamFlip} onChange={(e) => setHamFlip(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>
            )}

            {tab === 'crc8' && (
              <input type="text" dir="ltr" value={crcHex} onChange={(e) => setCrcHex(e.target.value)} placeholder="Hex bytes: 4A 2F 0C" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
            )}

            {tab === 'reedsolomon' && (
              <input type="text" dir="ltr" value={rsStr} onChange={(e) => setRsStr(e.target.value)} placeholder="Message values mod 251" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
            )}

            {tab === 'dfa' && (
              <input type="text" dir="ltr" value={dfaBin} onChange={(e) => setDfaBin(e.target.value)} placeholder="Binary string e.g. 110011" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
            )}

            {tab === 'tsp' && (
              <textarea rows={3} dir="ltr" value={tspStr} onChange={(e) => setTspStr(e.target.value)} placeholder="x,y ; x,y ..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              شغّل الخوارزمية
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
        title="قوانين نظرية المخططات، البرمجة الديناميكية وتصحيح الأخطاء"
        laws={[
          { title: 'مبرهنة التدفق الأقصى والقطع الأدنى', formula: 'Max-Flow(s, t) = Min-Cut(S, T)', note: 'إدموندز-كارب يجد أقصر مسار معزز باستخدام BFS في زمن O(VE²).' },
          { title: 'متلازمة كود هامينج(7,4)', formula: 'S = H · rᵀ (mod 2)', note: 'متلازمة ثلاثية البت تحدد موقع الخطأ الأحادي بدقة وتصححه تلقائياً.' },
          { title: 'البرمجة الديناميكية لحقيبة الظهر', formula: 'dp[w] = max(dp[w], dp[w - wᵢ] + vᵢ)', note: 'توازن الوزن والقيمة لإيجاد القيمة المثلى.' },
        ]}
      />
    </div>
  );
};
