import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveCRT,
  solveCombinatoricsAndBinomial,
  solveContinuedFraction,
  solveDijkstra,
  solveMarkovChain,
  solvePoissonAndChiSquare,
  solveRSAExample,
  type GraphEdge,
} from '../utils/advancedMathEngine';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface DiscreteMathModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type DiscreteTab =
  | 'combinatorics'
  | 'crt'
  | 'dijkstra'
  | 'markov'
  | 'cf'
  | 'sets_rsa'
  | 'stats_adv';

export const DiscreteMathModule: React.FC<DiscreteMathModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<DiscreteTab>('combinatorics');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 7. Combinatorics & Pascal
  const [combN, setCombN] = useState('7');
  const [combR, setCombR] = useState('3');
  const [pascalRows, setPascalRows] = useState(8);

  // 8. CRT
  const [crtRows, setCrtRows] = useState<Array<{ a: string; m: string }>>([
    { a: '2', m: '3' },
    { a: '3', m: '5' },
    { a: '2', m: '7' },
  ]);
  const [crtSolution, setCrtSolution] = useState<{ x: number; M: number } | null>(null);

  // 9. Dijkstra
  const [nodeCount, setNodeCount] = useState(6);
  const [edgesText, setEdgesText] = useState(
    'A,B,4\nA,C,2\nB,C,1\nB,D,5\nC,D,8\nC,E,10\nD,E,2\nD,F,6\nE,F,3'
  );
  const [startNode, setStartNode] = useState(0);
  const [dijkstraState, setDijkstraState] = useState<{
    edges: GraphEdge[];
    distances: number[];
    prev: Array<number | null>;
  } | null>(null);

  // 10. Markov
  const [markovSize, setMarkovSize] = useState<2 | 3>(3);
  const [markovMat, setMarkovMat] = useState<number[][]>([
    [0.7, 0.2, 0.1],
    [0.2, 0.5, 0.3],
    [0.1, 0.3, 0.6],
  ]);
  const [markovInit, setMarkovInit] = useState<number[]>([1, 0, 0]);
  const [markovSteps, setMarkovSteps] = useState(12);
  const [markovRes, setMarkovRes] = useState<{ steady: number[]; afterN: number[] } | null>(null);

  // 11. Continued Fractions
  const [cfExpr, setCfExpr] = useState('pi');
  const [cfTermsCount, setCfTermsCount] = useState(10);
  const [cfData, setCfData] = useState<{
    terms: number[];
    convergents: Array<{ p: string; q: string; decimal: string }>;
  } | null>(null);

  // 12. Sets Venn + RSA
  const [setAStr, setSetAStr] = useState('1, 2, 3, 4, 5');
  const [setBStr, setSetBStr] = useState('4, 5, 6, 7, 8');
  const [vennFocus, setVennFocus] = useState<'all' | 'inter' | 'aOnly' | 'bOnly'>('inter');
  const [rsaP, setRsaP] = useState('61');
  const [rsaQ, setRsaQ] = useState('53');
  const [rsaE, setRsaE] = useState('17');
  const [rsaMsg, setRsaMsg] = useState('65');

  // 13. Poisson & Chi-Square
  const [advStatsMode, setAdvStatsMode] = useState<'poisson' | 'chi_square'>('poisson');
  const [lambdaVal, setLambdaVal] = useState('4.5');
  const [kVal, setKVal] = useState('3');
  const [obsStr, setObsStr] = useState('28, 35, 19, 18');
  const [expStr, setExpStr] = useState('25, 25, 25, 25');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parseEdges = useCallback(
    (txt: string, count: number): GraphEdge[] => {
      const lines = txt
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed: GraphEdge[] = [];
      for (const line of lines) {
        const [uRaw, vRaw, wRaw] = line.split(',').map((s) => s.trim());
        if (!uRaw || !vRaw || !wRaw) continue;
        const u = uRaw.toUpperCase().charCodeAt(0) - 65;
        const v = vRaw.toUpperCase().charCodeAt(0) - 65;
        const w = Number(wRaw);
        if (u < 0 || u >= count || v < 0 || v >= count || !Number.isFinite(w) || w < 0) {
          throw new Error(`حافة غير صالحة: "${line}". استخدم أحرف العقد A..${String.fromCharCode(64 + count)} وأوزاناً ≥ 0.`);
        }
        parsed.push({ u, v, w });
      }
      if (parsed.length === 0) throw new Error('أدخل حافة واحدة على الأقل.');
      return parsed;
    },
    []
  );

  // Pascal's Triangle precomputed rows
  const pascalGrid = useMemo(() => {
    const rows: number[][] = [];
    for (let i = 0; i <= pascalRows; i++) {
      const row: number[] = [];
      for (let j = 0; j <= i; j++) {
        row.push(j === 0 || j === i ? 1 : rows[i - 1][j - 1] + rows[i - 1][j]);
      }
      rows.push(row);
    }
    return rows;
  }, [pascalRows]);

  // Set Algebra parsed values
  const setAlgebra = useMemo(() => {
    const parseSet = (s: string) =>
      Array.from(
        new Set(
          s
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        )
      );
    const A = parseSet(setAStr);
    const B = parseSet(setBStr);
    const setB = new Set(B);
    const setA = new Set(A);
    const inter = A.filter((x) => setB.has(x));
    const aOnly = A.filter((x) => !setB.has(x));
    const bOnly = B.filter((x) => !setA.has(x));
    const union = Array.from(new Set([...A, ...B]));
    const symDiff = [...aOnly, ...bOnly];
    return { A, B, inter, aOnly, bOnly, union, symDiff };
  }, [setAStr, setBStr]);

  // Canvas visualizations for CRT, Dijkstra, Markov, CF, Stats
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 540;
    const h = canvas.clientHeight || 290;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (tab === 'dijkstra' && dijkstraState) {
      const { edges, distances, prev } = dijkstraState;
      const cx = w / 2;
      const cy = h / 2;
      const rad = Math.min(w, h) * 0.34;
      const pos = Array.from({ length: nodeCount }, (_, i) => {
        const ang = -Math.PI / 2 + (i / nodeCount) * Math.PI * 2;
        return { x: cx + rad * Math.cos(ang), y: cy + rad * Math.sin(ang) };
      });

      const isTreeEdge = (u: number, v: number) => prev[v] === u || prev[u] === v;

      // Edges
      edges.forEach((e) => {
        const p1 = pos[e.u];
        const p2 = pos[e.v];
        const active = isTreeEdge(e.u, e.v);
        ctx.strokeStyle = active
          ? '#10B981'
          : isDark
            ? 'rgba(148,163,184,0.28)'
            : 'rgba(100,116,139,0.35)';
        ctx.lineWidth = active ? 3.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        ctx.fillStyle = isDark ? '#0B1120' : '#F8FAFC';
        ctx.fillRect(mx - 10, my - 9, 20, 17);
        ctx.fillStyle = active ? '#10B981' : isDark ? '#94A3B8' : '#475569';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(e.w), mx, my);
      });

      // Nodes
      pos.forEach((p, idx) => {
        const isStart = idx === startNode;
        ctx.fillStyle = isStart ? '#F59E0B' : '#0284C7';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isDark ? '#0F172A' : '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String.fromCharCode(65 + idx), p.x, p.y - 3);

        ctx.font = '10px JetBrains Mono, monospace';
        const dText = Number.isFinite(distances[idx]) ? `d=${distances[idx]}` : '∞';
        ctx.fillStyle = isDark ? '#CBD5E1' : '#0F172A';
        ctx.fillText(dText, p.x, p.y + 30);
      });
    } else if (tab === 'markov') {
      const n = markovSize;
      const cx = w / 2;
      const cy = h / 2;
      const rad = n === 2 ? Math.min(w, h) * 0.25 : Math.min(w, h) * 0.32;
      const pos = Array.from({ length: n }, (_, i) => {
        const ang = n === 2 ? (i === 0 ? Math.PI : 0) : -Math.PI / 2 + (i / n) * Math.PI * 2;
        return { x: cx + rad * Math.cos(ang), y: cy + rad * Math.sin(ang) };
      });

      const colors = ['#38BDF8', '#10B981', '#F59E0B'];
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const p = markovMat[i][j];
          if (p <= 0.005 || i === j) continue;
          const a = pos[i];
          const b = pos[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const cpx = (a.x + b.x) / 2 + nx * 24;
          const cpy = (a.y + b.y) / 2 + ny * 24;

          ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.45)' : 'rgba(71,85,105,0.45)';
          ctx.lineWidth = Math.max(1.2, p * 4);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(cpx, cpy, b.x, b.y);
          ctx.stroke();

          ctx.fillStyle = isDark ? '#E2E8F0' : '#1E293B';
          ctx.font = 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(p.toFixed(2), cpx, cpy);
        }
      }

      pos.forEach((p, i) => {
        const prob = markovRes ? markovRes.steady[i] : markovInit[i];
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`S${i + 1}`, p.x, p.y - 5);
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(`${(prob * 100).toFixed(1)}%`, p.x, p.y + 9);
      });
    } else if (tab === 'cf' && cfData) {
      const conv = cfData.convergents;
      const barW = Math.max(14, (w - 60) / Math.max(1, conv.length) - 6);
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '11px sans-serif';
      ctx.fillText('تقارب المتسلسلات الكسرية pₖ/qₖ (الارتفاع نسبي لقيمة المقام log₁₀ qₖ)', 16, 20);

      const maxLogQ = Math.max(...conv.map((c) => Math.log10(Math.max(2, Number(c.q)))), 1);
      conv.forEach((c, idx) => {
        const lq = Math.log10(Math.max(1.5, Number(c.q)));
        const bh = Math.max(14, (lq / maxLogQ) * (h - 75));
        const x = 30 + idx * (barW + 6);
        const y = h - 30 - bh;
        ctx.fillStyle = idx === conv.length - 1 ? '#10B981' : '#0284C7';
        ctx.fillRect(x, y, barW, bh);
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`a=${cfData.terms[idx]}`, x + barW / 2, h - 14);
      });
    } else if (tab === 'crt') {
      const eqs = crtRows.map((r) => ({ a: Number(r.a), m: Number(r.m) })).filter((r) => r.m > 1);
      const yStep = (h - 40) / Math.max(1, eqs.length + 1);
      const maxX = crtSolution ? Math.min(Math.max(crtSolution.x + 12, 30), crtSolution.M + 5) : 36;
      const toX = (val: number) => 40 + (val / maxX) * (w - 65);

      eqs.forEach((eq, rowIdx) => {
        const y = 30 + rowIdx * yStep;
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.25)' : 'rgba(100,116,139,0.3)';
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(w - 25, y);
        ctx.stroke();

        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillText(`m=${eq.m}`, 8, y + 3);

        const aNorm = ((eq.a % eq.m) + eq.m) % eq.m;
        for (let x = aNorm; x <= maxX; x += eq.m) {
          const isMatch = crtSolution && x === crtSolution.x;
          ctx.fillStyle = isMatch ? '#10B981' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(toX(x), y, isMatch ? 6 : 4, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      if (crtSolution) {
        const xMatch = toX(crtSolution.x);
        ctx.strokeStyle = '#10B981';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(xMatch, 16);
        ctx.lineTo(xMatch, h - 16);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#10B981';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillText(`x*=${crtSolution.x}`, xMatch + 6, h - 14);
      }
    } else if (tab === 'stats_adv') {
      if (advStatsMode === 'poisson') {
        const lam = Math.max(0.2, Number(lambdaVal) || 4);
        const targetK = Math.max(0, Math.trunc(Number(kVal) || 0));
        const maxK = Math.max(12, Math.ceil(lam + 3 * Math.sqrt(lam) + 2));
        const probs: number[] = [];
        let fact = 1;
        for (let i = 0; i <= maxK; i++) {
          if (i > 0) fact *= i;
          probs.push((Math.exp(-lam) * Math.pow(lam, i)) / fact);
        }
        const maxP = Math.max(...probs, 0.05);
        const barW = Math.max(10, (w - 60) / (maxK + 1) - 4);
        probs.forEach((p, i) => {
          const bh = (p / maxP) * (h - 65);
          const x = 30 + i * (barW + 4);
          const y = h - 30 - bh;
          ctx.fillStyle = i === targetK ? '#F59E0B' : i < targetK ? '#10B981' : '#0284C7';
          ctx.fillRect(x, y, barW, bh);
          if (maxK <= 18 || i % 2 === 0) {
            ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(i), x + barW / 2, h - 14);
          }
        });
      } else {
        const obs = obsStr.split(',').map((v) => Number(v.trim())).filter(Number.isFinite);
        const exp = expStr.split(',').map((v) => Number(v.trim())).filter(Number.isFinite);
        const len = Math.min(obs.length, exp.length);
        const maxV = Math.max(...obs, ...exp, 1);
        const groupW = (w - 60) / Math.max(1, len);
        for (let i = 0; i < len; i++) {
          const bw = Math.min(26, groupW * 0.35);
          const xBase = 35 + i * groupW;
          const hObs = (obs[i] / maxV) * (h - 65);
          const hExp = (exp[i] / maxV) * (h - 65);
          ctx.fillStyle = '#0284C7';
          ctx.fillRect(xBase, h - 30 - hObs, bw, hObs);
          ctx.fillStyle = '#10B981';
          ctx.fillRect(xBase + bw + 4, h - 30 - hExp, bw, hExp);
          ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`C${i + 1}`, xBase + bw, h - 13);
        }
      }
    }
  }, [
    advStatsMode,
    cfData,
    crtRows,
    crtSolution,
    dijkstraState,
    expStr,
    isDark,
    kVal,
    lambdaVal,
    markovInit,
    markovMat,
    markovRes,
    markovSize,
    nodeCount,
    obsStr,
    startNode,
    tab,
  ]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = (overrideN?: number, overrideR?: number) => {
    setError(null);
    try {
      if (tab === 'combinatorics') {
        const nVal = overrideN ?? Number(combN);
        const rVal = overrideR ?? Number(combR);
        const res = solveCombinatoricsAndBinomial(nVal, rVal);
        setSolution(res);
        onRecordHistory('الرياضيات المتقطعة', `C(${nVal}, ${rVal})`, res.banner);
      } else if (tab === 'crt') {
        const eqs = crtRows.map((row) => ({ a: Number(row.a), m: Number(row.m) }));
        const res = solveCRT(eqs);
        const xMatch = Number(res.metrics?.[0]?.value || 0);
        const mMatch = Number(res.metrics?.[1]?.value || 1);
        setCrtSolution({ x: xMatch, M: mMatch });
        setSolution(res);
        onRecordHistory('باقي القسمة الصيني CRT', `${eqs.length} تطابقات`, res.banner);
      } else if (tab === 'dijkstra') {
        const edges = parseEdges(edgesText, nodeCount);
        const res = solveDijkstra(nodeCount, edges, startNode);
        setDijkstraState({ edges, distances: res.distances, prev: res.prev });
        setSolution(res.result);
        onRecordHistory(
          'خوارزمية ديكسترا',
          `العقدة ${String.fromCharCode(65 + startNode)}`,
          res.result.banner
        );
      } else if (tab === 'markov') {
        const subMat = markovMat.slice(0, markovSize).map((row) => row.slice(0, markovSize));
        const subInit = markovInit.slice(0, markovSize);
        const res = solveMarkovChain(subMat, subInit, markovSteps, rounding);
        setMarkovRes({ steady: res.steady, afterN: res.afterN });
        setSolution(res);
        onRecordHistory('سلاسل ماركوف', `${markovSize}×${markovSize} (${markovSteps} خطوة)`, res.banner);
      } else if (tab === 'cf') {
        const res = solveContinuedFraction(cfExpr, cfTermsCount);
        setCfData({ terms: res.terms, convergents: res.convergents });
        setSolution(res);
        onRecordHistory('الكسور المستمرة', cfExpr, res.banner);
      } else if (tab === 'sets_rsa') {
        const res = solveRSAExample(Number(rsaP), Number(rsaQ), Number(rsaE), Number(rsaMsg));
        setSolution(res);
        onRecordHistory('تشفير RSA', `p=${rsaP}, q=${rsaQ}, m=${rsaMsg}`, res.banner);
      } else if (tab === 'stats_adv') {
        const obs = obsStr.split(',').map((v) => Number(v.trim())).filter(Number.isFinite);
        const exp = expStr.split(',').map((v) => Number(v.trim())).filter(Number.isFinite);
        const res = solvePoissonAndChiSquare(
          advStatsMode,
          Number(lambdaVal),
          Number(kVal),
          obs,
          exp,
          rounding
        );
        setSolution(res);
        onRecordHistory(
          advStatsMode === 'poisson' ? 'توزيع بواسون' : 'اختبار مربع كاي χ²',
          advStatsMode === 'poisson' ? `λ=${lambdaVal}, k=${kVal}` : `df=${obs.length - 1}`,
          res.banner
        );
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: DiscreteTab; label: string }> = [
    { id: 'combinatorics', label: 'التوافيق ومثلث باسكال' },
    { id: 'crt', label: 'باقي القسمة الصيني CRT' },
    { id: 'dijkstra', label: 'أقصر مسار (ديكسترا)' },
    { id: 'markov', label: 'سلاسل ماركوف' },
    { id: 'cf', label: 'الكسور المستمرة 80d' },
    { id: 'sets_rsa', label: 'المجموعات وتشفير RSA' },
    { id: 'stats_adv', label: 'بواسون ومربع كاي χ²' },
  ];

  const highlightN = Math.max(0, Math.min(pascalRows, Math.trunc(Number(combN) || 0)));
  const highlightR = Math.max(0, Math.min(highlightN, Math.trunc(Number(combR) || 0)));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              الرياضيات المتقطعة، الرسوم البيانية والاحتمالات المتقدمة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              التوافيق الكبرى، تطابقات CRT، خوارزمية ديكسترا، سلاسل ماركوف، الكسور المستمرة، تشفير RSA، وبواسون
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            7 أدوات متقطعة واحتمالية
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

        {/* Tab 7: Combinatorics & Interactive Pascal Triangle */}
        {tab === 'combinatorics' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">العدد الكلي n</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={combN}
                    onChange={(e) => setCombN(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">المختار r</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={combR}
                    onChange={(e) => setCombR(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  صفوف مثلث باسكال المعروضة: <span className="tabular-nums font-bold">{pascalRows}</span>
                </label>
                <input
                  type="range"
                  min={4}
                  max={12}
                  value={pascalRows}
                  onChange={(e) => setPascalRows(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>
              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                احسب nCr و nPr والمفكوك
              </button>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                انقر على أي رقم داخل مثلث باسكال لاختيار <span dir="ltr" className="font-math">C(n, r)</span> مباشرة ومشاهدة خاصية باسكال <span dir="ltr" className="font-math">C(n-1, r-1) + C(n-1, r) = C(n, r)</span>.
              </div>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#070B14] p-4 overflow-x-auto">
              <div className="min-w-[420px] flex flex-col items-center gap-1.5">
                {pascalGrid.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-center justify-center gap-1.5">
                    {row.map((val, cIdx) => {
                      const isTarget = rIdx === highlightN && cIdx === highlightR;
                      const isParent =
                        rIdx === highlightN - 1 && (cIdx === highlightR - 1 || cIdx === highlightR);
                      return (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => {
                            setCombN(String(rIdx));
                            setCombR(String(cIdx));
                            runCompute(rIdx, cIdx);
                          }}
                          title={`C(${rIdx}, ${cIdx}) = ${val}`}
                          className={`min-w-[34px] h-8 px-1.5 rounded-lg font-math text-xs font-bold tabular-nums transition-colors ${
                            isTarget
                              ? 'bg-sky-600 text-white'
                              : isParent
                                ? 'bg-emerald-600/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:border-sky-400'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 8: CRT */}
        {tab === 'crt' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="space-y-2">
                {crtRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-math text-xs text-slate-500 w-7">x ≡</span>
                    <input
                      type="number"
                      value={row.a}
                      onChange={(e) =>
                        setCrtRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, a: e.target.value } : r))
                        )
                      }
                      dir="ltr"
                      className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-sm text-center"
                    />
                    <span className="font-math text-xs text-slate-500">(mod</span>
                    <input
                      type="number"
                      min={2}
                      value={row.m}
                      onChange={(e) =>
                        setCrtRows((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, m: e.target.value } : r))
                        )
                      }
                      dir="ltr"
                      className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-sm text-center"
                    />
                    <span className="font-math text-xs text-slate-500">)</span>
                    {crtRows.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setCrtRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-rose-500"
                        aria-label="Remove congruence"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {crtRows.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setCrtRows((prev) => [...prev, { a: '1', m: '11' }])}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    إضافة تطابق
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setCrtRows([
                      { a: '2', m: '3' },
                      { a: '3', m: '5' },
                      { a: '2', m: '7' },
                    ])
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300"
                >
                  لغز سون تزو الكلاسيكي
                </button>
              </div>
              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                حل النظام بالتطابق الصيني CRT
              </button>
            </div>
            <div className="lg:col-span-7">
              <canvas
                ref={canvasRef}
                className="w-full h-[270px] rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        )}

        {/* Tab 9: Dijkstra */}
        {tab === 'dijkstra' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">عدد العقد</label>
                  <select
                    value={nodeCount}
                    onChange={(e) => {
                      const cnt = Number(e.target.value);
                      setNodeCount(cnt);
                      if (startNode >= cnt) setStartNode(0);
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold"
                  >
                    {[4, 5, 6, 7].map((c) => (
                      <option key={c} value={c}>
                        {c} عقد (A..{String.fromCharCode(64 + c)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">عقدة البداية</label>
                  <select
                    value={startNode}
                    onChange={(e) => setStartNode(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold"
                  >
                    {Array.from({ length: nodeCount }, (_, i) => (
                      <option key={i} value={i}>
                        العقدة {String.fromCharCode(65 + i)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  الحواف (العقدة1, العقدة2, الوزن — كل سطر حافة)
                </label>
                <textarea
                  rows={6}
                  dir="ltr"
                  value={edgesText}
                  onChange={(e) => setEdgesText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                احسب أقصر المسارات (Dijkstra)
              </button>
            </div>
            <div className="lg:col-span-7">
              <canvas
                ref={canvasRef}
                className="w-full h-[290px] rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        )}

        {/* Tab 10: Markov Chain */}
        {tab === 'markov' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold text-slate-500">حجم السلسلة:</span>
                {([2, 3] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setMarkovSize(sz);
                      if (sz === 2) {
                        setMarkovMat([
                          [0.8, 0.2, 0],
                          [0.35, 0.65, 0],
                          [0, 0, 1],
                        ]);
                        setMarkovInit([1, 0, 0]);
                      } else {
                        setMarkovMat([
                          [0.7, 0.2, 0.1],
                          [0.2, 0.5, 0.3],
                          [0.1, 0.3, 0.6],
                        ]);
                        setMarkovInit([1, 0, 0]);
                      }
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                      markovSize === sz
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {sz} حالات
                  </button>
                ))}
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  مصفوفة الانتقال الاحتمالية P (مجموع كل صف = 1)
                </div>
                <div className="space-y-1.5" dir="ltr">
                  {Array.from({ length: markovSize }, (_, rIdx) => (
                    <div key={rIdx} className="flex items-center gap-1.5">
                      <span className="text-[11px] font-math text-slate-400 w-7">S{rIdx + 1}→</span>
                      {Array.from({ length: markovSize }, (__, cIdx) => (
                        <input
                          key={cIdx}
                          type="number"
                          step="0.05"
                          min={0}
                          max={1}
                          value={markovMat[rIdx][cIdx]}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setMarkovMat((prev) =>
                              prev.map((row, ri) =>
                                ri === rIdx
                                  ? row.map((cell, ci) => (ci === cIdx ? val : cell))
                                  : row
                              )
                            );
                          }}
                          className="w-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs text-center tabular-nums"
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    الحالة الابتدائية π₀
                  </label>
                  <div className="flex gap-1.5" dir="ltr">
                    {Array.from({ length: markovSize }, (_, i) => (
                      <input
                        key={i}
                        type="number"
                        step="0.1"
                        value={markovInit[i]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setMarkovInit((prev) => prev.map((x, idx) => (idx === i ? v : x)));
                        }}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs text-center"
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">
                    الخطوات: <span className="tabular-nums font-bold">{markovSteps}</span>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={50}
                    value={markovSteps}
                    onChange={(e) => setMarkovSteps(Number(e.target.value))}
                    className="w-full accent-sky-600 mt-2"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                احسب التوزيع والحالة المستقرة π*
              </button>
            </div>
            <div className="lg:col-span-6">
              <canvas
                ref={canvasRef}
                className="w-full h-[290px] rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        )}

        {/* Tab 11: Continued Fractions */}
        {tab === 'cf' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  العدد أو التعبير الرياضي (دقة داخلية 80 خانة)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={cfExpr}
                  onChange={(e) => setCfExpr(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['pi', 'e', 'sqrt(2)', '(1+sqrt(5))/2', 'sqrt(7)', '355/113'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCfExpr(p)}
                    dir="ltr"
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-math text-[11px] hover:border-sky-400"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  أقصى عدد حدود: <span className="tabular-nums font-bold">{cfTermsCount}</span>
                </label>
                <input
                  type="range"
                  min={4}
                  max={18}
                  value={cfTermsCount}
                  onChange={(e) => setCfTermsCount(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>
              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                فكّك إلى كسر مستمر ومتقاربات
              </button>
            </div>
            <div className="lg:col-span-7">
              <canvas
                ref={canvasRef}
                className="w-full h-[270px] rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        )}

        {/* Tab 12: Set Theory Venn Diagram & RSA */}
        {tab === 'sets_rsa' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Interactive Set Theory Venn Card */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-900/35">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                جبر المجموعات ومخطط فين (Venn) التفاعلي
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">المجموعة A</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={setAStr}
                    onChange={(e) => setSetAStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">المجموعة B</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={setBStr}
                    onChange={(e) => setSetBStr(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['inter', 'التقاطع A ∩ B'],
                    ['all', 'الاتحاد A ∪ B'],
                    ['aOnly', 'الفرق A \\ B'],
                    ['bOnly', 'الفرق B \\ A'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setVennFocus(k)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      vennFocus === k
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <svg viewBox="0 0 320 155" className="w-full h-40 rounded-lg bg-white dark:bg-[#070B14] border border-slate-200 dark:border-slate-800">
                <circle
                  cx="122"
                  cy="78"
                  r="54"
                  fill={vennFocus === 'all' || vennFocus === 'aOnly' ? 'rgba(2,132,199,0.28)' : 'rgba(2,132,199,0.08)'}
                  stroke="#0284C7"
                  strokeWidth="2"
                />
                <circle
                  cx="198"
                  cy="78"
                  r="54"
                  fill={vennFocus === 'all' || vennFocus === 'bOnly' ? 'rgba(16,185,129,0.28)' : 'rgba(16,185,129,0.08)'}
                  stroke="#10B981"
                  strokeWidth="2"
                />
                {vennFocus === 'inter' && (
                  <ellipse cx="160" cy="78" rx="16" ry="39" fill="rgba(245,158,11,0.35)" />
                )}
                <text x="86" y="34" fill="#38BDF8" fontSize="12" fontWeight="bold">A</text>
                <text x="228" y="34" fill="#10B981" fontSize="12" fontWeight="bold">B</text>
                <text x="95" y="82" textAnchor="middle" fill={isDark ? '#E2E8F0' : '#0F172A'} fontSize="10" className="font-math">
                  {setAlgebra.aOnly.slice(0, 4).join(',')}
                </text>
                <text x="160" y="82" textAnchor="middle" fill="#F59E0B" fontSize="11" fontWeight="bold" className="font-math">
                  {setAlgebra.inter.join(',') || '∅'}
                </text>
                <text x="225" y="82" textAnchor="middle" fill={isDark ? '#E2E8F0' : '#0F172A'} fontSize="10" className="font-math">
                  {setAlgebra.bOnly.slice(0, 4).join(',')}
                </text>
              </svg>

              <div className="grid grid-cols-2 gap-2 text-xs font-math" dir="ltr">
                <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800">
                  A ∪ B = {'{'}{setAlgebra.union.join(', ')}{'}'}
                </div>
                <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800">
                  A △ B = {'{'}{setAlgebra.symDiff.join(', ')}{'}'}
                </div>
              </div>
            </div>

            {/* RSA Cryptosystem Card */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/60 dark:bg-slate-900/35">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                توليد مفاتيح التشفير RSA (اختبار عملي)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الأولي p</label>
                  <input type="number" dir="ltr" value={rsaP} onChange={(e) => setRsaP(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الأولي q</label>
                  <input type="number" dir="ltr" value={rsaQ} onChange={(e) => setRsaQ(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الأس العام e</label>
                  <input type="number" dir="ltr" value={rsaE} onChange={(e) => setRsaE(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الرسالة m</label>
                  <input type="number" dir="ltr" value={rsaMsg} onChange={(e) => setRsaMsg(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRsaP('61');
                    setRsaQ('53');
                    setRsaE('17');
                    setRsaMsg('65');
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs"
                >
                  مثال (61, 53, 17)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRsaP('101');
                    setRsaQ('103');
                    setRsaE('7');
                    setRsaMsg('420');
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs"
                >
                  مثال (101, 103, 7)
                </button>
              </div>
              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                ولّد المفاتيح وشَفّر الرسالة RSA
              </button>
            </div>
          </div>
        )}

        {/* Tab 13: Poisson & Chi-Square */}
        {tab === 'stats_adv' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAdvStatsMode('poisson')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                    advStatsMode === 'poisson'
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  توزيع بواسون Poisson(λ)
                </button>
                <button
                  type="button"
                  onClick={() => setAdvStatsMode('chi_square')}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                    advStatsMode === 'chi_square'
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  جودة التطابق χ²
                </button>
              </div>

              {advStatsMode === 'poisson' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">المعدل λ</label>
                    <input type="number" step="0.2" dir="ltr" value={lambdaVal} onChange={(e) => setLambdaVal(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">عدد الأحداث k</label>
                    <input type="number" min={0} dir="ltr" value={kVal} onChange={(e) => setKVal(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">القيم المشاهدة Observed (Oᵢ)</label>
                    <input type="text" dir="ltr" value={obsStr} onChange={(e) => setObsStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">القيم المتوقعة Expected (Eᵢ)</label>
                    <input type="text" dir="ltr" value={expStr} onChange={(e) => setExpStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => runCompute()}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                {advStatsMode === 'poisson' ? 'احسب احتمالات بواسون' : 'احسب إحصاء مربع كاي χ²'}
              </button>
            </div>

            <div className="lg:col-span-7">
              <canvas
                ref={canvasRef}
                className="w-full h-[270px] rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          </div>
        )}

        {/* CF Convergents Quick Table */}
        {tab === 'cf' && cfData && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-start font-math tabular-nums">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500">
                <tr>
                  <th className="px-3 py-2">k</th>
                  <th className="px-3 py-2">aₖ</th>
                  <th className="px-3 py-2">المتقارب pₖ / qₖ</th>
                  <th className="px-3 py-2">القيمة العشرية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {cfData.convergents.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-1.5">{idx}</td>
                    <td className="px-3 py-1.5">{cfData.terms[idx]}</td>
                    <td className="px-3 py-1.5 text-sky-600 dark:text-sky-400">
                      {row.p} / {row.q}
                    </td>
                    <td className="px-3 py-1.5">{row.decimal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {markovRes && tab === 'markov' && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {markovRes.steady.map((v, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3"
              >
                <div className="text-xs text-slate-500">احتمال الاستقرار S{i + 1}</div>
                <div className="font-math text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {fmtNum(v * 100, rounding)}%
                </div>
              </div>
            ))}
          </div>
        )}

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين ونظريات المختبر المتقطع والاحتمالي"
        laws={[
          {
            title: 'متطابقة باسكال',
            formula: 'C(n, r) = C(n-1, r-1) + C(n-1, r)',
            note: 'كل عنصر في مثلث باسكال يساوي مجموع العنصرين اللذين فوقه مباشرة.',
          },
          {
            title: 'نظرية الباقي الصينية (CRT)',
            formula: 'x ≡ Σ aᵢ·Mᵢ·yᵢ (mod Π mᵢ)',
            note: 'لأي منظومة تطابقات بمقاسات أولية فيما بينها يوجد حل فريد.',
          },
          {
            title: 'حالة الاستقرار لماركوف',
            formula: 'π* · P = π* ,  Σ π*ᵢ = 1',
            note: 'متجه الاحتمال طويل الأمد لا يتغير بمضاعفة الضرب في مصفوفة الانتقال.',
          },
          {
            title: 'توزيع بواسون ومربع كاي',
            formula: 'P(k) = e⁻λ λᵏ / k!   |   χ² = Σ (Oᵢ - Eᵢ)² / Eᵢ',
            note: 'يقيس بواسون عدد الأحداث النادرة، بينما يختبر χ² تطابق التوزيع التجريبي.',
          },
        ]}
      />
    </div>
  );
};
