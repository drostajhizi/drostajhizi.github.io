import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, fmtNum } from '../utils/mathEngine';
import {
  normCDF,
  normPDF,
  solveBayesNetwork,
  solveBlackScholes,
  solveContinuousDistribution,
  solveGameTheory2x2,
  solveHypothesisTest,
  solveInfoTheoryAndHuffman,
  solveKaplanMeier,
  solvePCA2D,
  solveQueueingMMc,
} from '../utils/proMathEngineC';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface StochasticGameModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type StochTab =
  | 'dist'
  | 'bayes'
  | 'game'
  | 'queue'
  | 'info'
  | 'montecarlo'
  | 'blackscholes'
  | 'pca'
  | 'hypothesis'
  | 'kaplan';

export const StochasticGameModule: React.FC<StochasticGameModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<StochTab>('blackscholes');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 41 Dist
  const [distType, setDistType] = useState<'normal' | 'student_t' | 'exponential' | 'gamma' | 'weibull'>('normal');
  const [distP1, setDistP1] = useState('0');
  const [distP2, setDistP2] = useState('1');
  const [distX, setDistX] = useState('1.2');
  const [distData, setDistData] = useState<{ range: [number, number]; p1: number; p2: number; type: typeof distType } | null>(null);

  // 42 Bayes
  const [bayesText, setBayesText] = useState('H1,0.3,0.8\nH2,0.5,0.4\nH3,0.2,0.1');
  const [bayesBars, setBayesBars] = useState<Array<{ name: string; post: number }>>([]);

  // 43 Game Theory
  const [gameMat, setGameMat] = useState([
    [3, -1],
    [-2, 4],
  ]);

  // 44 Queueing
  const [qLam, setQLam] = useState('4');
  const [qMu, setQMu] = useState('3');
  const [qServers, setQServers] = useState('2');
  const [qProbs, setQProbs] = useState<number[]>([]);

  // 45 Info Theory & Huffman
  const [infoText, setInfoText] = useState('A,0.45,0.25\nB,0.25,0.25\nC,0.2,0.25\nD,0.1,0.25');

  // 46 Monte Carlo
  const [mcMode, setMcMode] = useState<'pi' | 'integral'>('pi');
  const [mcExpr, setMcExpr] = useState('sin(x)^2');
  const [mcN, setMcN] = useState(1500);
  const [mcPts, setMcPts] = useState<Array<{ x: number; y: number; hit: boolean }>>([]);

  // 47 Black-Scholes & GBM
  const [bs, setBs] = useState({ S: '100', K: '105', T: '1', r: '0.05', vol: '0.2' });
  const [gbmPaths, setGbmPaths] = useState<number[][]>([]);

  // 48 PCA 2D
  const [pcaStr, setPcaStr] = useState('1,2 ; 2,3.1 ; 3,3.9 ; 4,5.2 ; 5,6.1 ; 2.5,2.8 ; 3.5,4.4');
  const [pcaRes, setPcaRes] = useState<{
    pts: Array<{ x: number; y: number }>;
    meanX: number;
    meanY: number;
    v1: [number, number];
    l1: number;
  } | null>(null);

  // 49 Hypothesis Test
  const [hypMode, setHypMode] = useState<'z_one' | 'welch_two'>('welch_two');
  const [hyp, setHyp] = useState({ m1: '78', s1: '8', n1: '30', m2: '72', s2: '9', n2: '28' });
  const [hypStat, setHypStat] = useState<number | null>(null);

  // 50 Kaplan-Meier
  const [kmStr, setKmStr] = useState('2,1 ; 4,1 ; 5,0 ; 7,1 ; 9,0 ; 11,1 ; 14,1');
  const [kmCurve, setKmCurve] = useState<Array<{ t: number; s: number }>>([]);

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

    if (tab === 'dist') {
      const res = solveContinuousDistribution(distType, Number(distP1), Number(distP2), Number(distX), rounding);
      const [xMin, xMax] = distData ? distData.range : res.range;
      const samples: Array<{ x: number; y: number }> = [];
      let maxY = 0.1;
      for (let i = 0; i <= 120; i++) {
        const x = xMin + (i / 120) * (xMax - xMin);
        const y = res.pdfAt(x);
        if (Number.isFinite(y)) {
          samples.push({ x, y });
          if (y > maxY) maxY = y;
        }
      }
      const toX = (x: number) => 25 + ((x - xMin) / (xMax - xMin || 1)) * (w - 50);
      const toY = (y: number) => h - 25 - (y / (maxY * 1.15)) * (h - 45);

      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(56,189,248,0.18)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toX(samples[0].x), toY(0));
      samples.forEach((p) => ctx.lineTo(toX(p.x), toY(p.y)));
      ctx.lineTo(toX(samples[samples.length - 1].x), toY(0));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const xv = Number(distX);
      if (xv >= xMin && xv <= xMax) {
        ctx.strokeStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(toX(xv), toY(0));
        ctx.lineTo(toX(xv), 15);
        ctx.stroke();
      }
    } else if (tab === 'bayes' && bayesBars.length > 0) {
      const bw = Math.min(54, (w - 80) / bayesBars.length - 12);
      bayesBars.forEach((b, i) => {
        const bh = b.post * (h - 65);
        const x = 40 + i * (bw + 16);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(x, h - 30 - bh, bw, bh);
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(b.name, x + bw / 2, h - 13);
        ctx.fillText(`${(b.post * 100).toFixed(1)}%`, x + bw / 2, h - 35 - bh);
      });
    } else if (tab === 'queue' && qProbs.length > 0) {
      const maxP = Math.max(...qProbs, 0.1);
      const bw = Math.max(12, (w - 60) / qProbs.length - 5);
      qProbs.forEach((p, i) => {
        const bh = (p / maxP) * (h - 60);
        const x = 30 + i * (bw + 5);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(x, h - 28 - bh, bw, bh);
        ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`n=${i}`, x + bw / 2, h - 12);
      });
    } else if (tab === 'montecarlo' && mcPts.length > 0) {
      if (mcMode === 'pi') {
        const sizePx = Math.min(w, h) - 30;
        const ox = (w - sizePx) / 2;
        const oy = 15;
        ctx.strokeStyle = isDark ? '#475569' : '#94A3B8';
        ctx.strokeRect(ox, oy, sizePx, sizePx);
        ctx.beginPath();
        ctx.arc(ox + sizePx / 2, oy + sizePx / 2, sizePx / 2, 0, Math.PI * 2);
        ctx.stroke();

        mcPts.slice(0, 1800).forEach((p) => {
          ctx.fillStyle = p.hit ? '#10B981' : '#F43F5E';
          ctx.fillRect(ox + ((p.x + 1) / 2) * sizePx, oy + ((1 - p.y) / 2) * sizePx, 2.2, 2.2);
        });
      } else {
        mcPts.slice(0, 1800).forEach((p) => {
          ctx.fillStyle = p.hit ? '#38BDF8' : '#F43F5E';
          ctx.fillRect(25 + (p.x / 3.1416) * (w - 50), h - 20 - p.y * (h - 45), 2.5, 2.5);
        });
      }
    } else if (tab === 'blackscholes' && gbmPaths.length > 0) {
      const all = gbmPaths.flat();
      const minP = Math.min(...all) * 0.95;
      const maxP = Math.max(...all) * 1.05;
      const colors = ['#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#EC4899'];
      gbmPaths.forEach((path, pi) => {
        ctx.strokeStyle = colors[pi % colors.length];
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        path.forEach((val, i) => {
          const px = 20 + (i / (path.length - 1)) * (w - 40);
          const py = h - 20 - ((val - minP) / (maxP - minP || 1)) * (h - 40);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      });
    } else if (tab === 'pca' && pcaRes) {
      const xs = pcaRes.pts.map((p) => p.x);
      const ys = pcaRes.pts.map((p) => p.y);
      const minX = Math.min(...xs) - 1;
      const maxX = Math.max(...xs) + 1;
      const minY = Math.min(...ys) - 1;
      const maxY = Math.max(...ys) + 1;
      const toX = (x: number) => 30 + ((x - minX) / (maxX - minX || 1)) * (w - 60);
      const toY = (y: number) => h - 25 - ((y - minY) / (maxY - minY || 1)) * (h - 50);

      pcaRes.pts.forEach((p) => {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      const scale = Math.sqrt(pcaRes.l1) * 1.8;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(toX(pcaRes.meanX - pcaRes.v1[0] * scale), toY(pcaRes.meanY - pcaRes.v1[1] * scale));
      ctx.lineTo(toX(pcaRes.meanX + pcaRes.v1[0] * scale), toY(pcaRes.meanY + pcaRes.v1[1] * scale));
      ctx.stroke();
    } else if (tab === 'hypothesis') {
      const toX = (z: number) => 25 + ((z + 4) / 8) * (w - 50);
      const toY = (y: number) => h - 25 - (y / 0.42) * (h - 45);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const z = -4 + (i / 120) * 8;
        const y = normPDF(z);
        if (i === 0) ctx.moveTo(toX(z), toY(y));
        else ctx.lineTo(toX(z), toY(y));
      }
      ctx.stroke();

      if (hypStat !== null) {
        const zClip = Math.max(-3.9, Math.min(3.9, hypStat));
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(toX(zClip), toY(0));
        ctx.lineTo(toX(zClip), 18);
        ctx.stroke();
      }
    } else if (tab === 'kaplan' && kmCurve.length > 0) {
      const maxT = Math.max(...kmCurve.map((c) => c.t), 1);
      const toX = (t: number) => 35 + (t / maxT) * (w - 60);
      const toY = (s: number) => h - 25 - s * (h - 50);

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      kmCurve.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(toX(pt.t), toY(pt.s));
        else {
          ctx.lineTo(toX(pt.t), toY(kmCurve[idx - 1].s));
          ctx.lineTo(toX(pt.t), toY(pt.s));
        }
      });
      ctx.stroke();
    }
  }, [bayesBars, distData, distP1, distP2, distType, distX, gbmPaths, hypStat, isDark, kmCurve, mcMode, mcPts, pcaRes, qProbs, rounding, tab]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      if (tab === 'dist') {
        const res = solveContinuousDistribution(distType, Number(distP1), Number(distP2), Number(distX), rounding);
        setDistData({ range: res.range, p1: Number(distP1), p2: Number(distP2), type: distType });
        setSolution(res);
        onRecordHistory('التوزيعات المستمرة', `${distType}(${distP1}, ${distP2})`, res.banner);
      } else if (tab === 'bayes') {
        const hyps = bayesText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => {
            const [name, pr, lk] = l.split(',').map((s) => s.trim());
            return { name, prior: Number(pr), likelihood: Number(lk) };
          });
        const res = solveBayesNetwork(hyps, rounding);
        setBayesBars(hyps.map((h, i) => ({ name: h.name, post: res.posteriors[i] })));
        setSolution(res);
        onRecordHistory('تحديث بايز الشبكي', `${hyps.length} فرضيات`, res.banner);
      } else if (tab === 'game') {
        const res = solveGameTheory2x2(gameMat, rounding);
        setSolution(res);
        onRecordHistory('نظرية الألعاب 2×2', 'توازن ناش', res.banner);
      } else if (tab === 'queue') {
        const res = solveQueueingMMc(Number(qLam), Number(qMu), Number(qServers), rounding);
        setQProbs(res.probs);
        setSolution(res);
        onRecordHistory('طوابير M/M/c', `λ=${qLam}, μ=${qMu}, c=${qServers}`, res.banner);
      } else if (tab === 'info') {
        const syms = infoText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => {
            const [sym, p, q] = l.split(',').map((s) => s.trim());
            return { sym, p: Number(p), q: Number(q || p) };
          });
        const res = solveInfoTheoryAndHuffman(syms, rounding);
        setSolution(res);
        onRecordHistory('إنتروبيا شانون وهوفمان', `${syms.length} رموز`, res.banner);
      } else if (tab === 'montecarlo') {
        const N = Math.max(100, Math.min(8000, mcN));
        const pts: Array<{ x: number; y: number; hit: boolean }> = [];
        let hits = 0;
        if (mcMode === 'pi') {
          for (let i = 0; i < N; i++) {
            const x = Math.random() * 2 - 1;
            const y = Math.random() * 2 - 1;
            const hit = x * x + y * y <= 1;
            if (hit) hits++;
            pts.push({ x, y, hit });
          }
          const piEst = (4 * hits) / N;
          setMcPts(pts);
          const res: SolutionResult = {
            banner: `تقدير مونت كارلو لـ π ≈ ${fmtNum(piEst, rounding)}  (خطأ = ${fmtNum(Math.abs(piEst - Math.PI), rounding)})`,
            metrics: [
              { label: 'π المقدّرة', value: fmtNum(piEst, rounding) },
              { label: 'الرميات داخل الدائرة', value: `${hits} / ${N}` },
              { label: 'نسبة الخطأ', value: fmtNum(Math.abs(piEst - Math.PI), rounding) },
            ],
            steps: [{ title: 'طريقة القبول والرفض', detail: `π ≈ 4 × (${hits}/${N}) = ${fmtNum(piEst, rounding)}` }],
          };
          setSolution(res);
        } else {
          const b = Math.PI;
          let maxH = 1.2;
          for (let i = 0; i <= 50; i++) {
            const val = evaluateExpression(mcExpr, { x: (i / 50) * b }, 'RAD');
            if (val > maxH) maxH = val;
          }
          for (let i = 0; i < N; i++) {
            const x = Math.random() * b;
            const y = Math.random() * maxH;
            const fx = evaluateExpression(mcExpr, { x }, 'RAD');
            const hit = y <= fx;
            if (hit) hits++;
            pts.push({ x, y: y / maxH, hit });
          }
          const area = (hits / N) * (b * maxH);
          setMcPts(pts);
          const res: SolutionResult = {
            banner: `تكامل مونت كارلو ∫[0, π] (${mcExpr}) dx ≈ ${fmtNum(area, rounding)}`,
            metrics: [
              { label: 'التكامل المقدر', value: fmtNum(area, rounding) },
              { label: 'نقاط تحت المنحنى', value: `${hits} / ${N}` },
            ],
            steps: [{ title: 'صندوق العينة [0, π] × [0, M]', detail: `المساحة = (${hits}/${N}) × ${fmtNum(b * maxH, rounding)}` }],
          };
          setSolution(res);
        }
      } else if (tab === 'blackscholes') {
        const S = Number(bs.S);
        const K = Number(bs.K);
        const T = Number(bs.T);
        const rf = Number(bs.r);
        const vol = Number(bs.vol);
        const res = solveBlackScholes(S, K, T, rf, vol, rounding);
        // Generate 5 GBM paths
        const paths: number[][] = [];
        const steps = 40;
        const dt = T / steps;
        for (let p = 0; p < 5; p++) {
          const arr = [S];
          for (let i = 1; i <= steps; i++) {
            const u1 = Math.max(1e-8, Math.random());
            const u2 = Math.random();
            const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
            arr.push(arr[i - 1] * Math.exp((rf - 0.5 * vol * vol) * dt + vol * Math.sqrt(dt) * z));
          }
          paths.push(arr);
        }
        setGbmPaths(paths);
        setSolution(res);
        onRecordHistory('بلاك-شولز والحركة البراونية', `S=${bs.S}, K=${bs.K}`, res.banner);
      } else if (tab === 'pca') {
        const pts = pcaStr
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((pair) => {
            const [x, y] = pair.split(',').map((v) => Number(v.trim()));
            if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('صيغة النقاط: x,y ; x,y');
            return { x, y };
          });
        const res = solvePCA2D(pts, rounding);
        setPcaRes({ pts, meanX: res.meanX, meanY: res.meanY, v1: res.v1, l1: res.l1 });
        setSolution(res);
        onRecordHistory('المكونات الرئيسية PCA', `${pts.length} نقاط`, res.banner);
      } else if (tab === 'hypothesis') {
        const res = solveHypothesisTest(
          hypMode,
          Number(hyp.m1),
          Number(hyp.s1),
          Number(hyp.n1),
          Number(hyp.m2),
          Number(hyp.s2),
          Number(hyp.n2),
          rounding
        );
        setHypStat(res.stat);
        setSolution(res);
        onRecordHistory('اختبار الفرضيات', hypMode, res.banner);
      } else if (tab === 'kaplan') {
        const events = kmStr
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((pair) => {
            const [t, ev] = pair.split(',').map((v) => Number(v.trim()));
            if (!Number.isFinite(t)) throw new Error('صيغة البيانات: الزمن,الحدث(1 أو 0) ; ...');
            return { t, event: (ev ? 1 : 0) as 0 | 1 };
          });
        const res = solveKaplanMeier(events, rounding);
        setKmCurve(res.curve);
        setSolution(res);
        onRecordHistory('منحنى البقاء كابلان-ماير', `${events.length} حالات`, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  void normCDF;

  const tabs: Array<{ id: StochTab; label: string }> = [
    { id: 'blackscholes', label: '41. بلاك-شولز والحركة البراونية' },
    { id: 'dist', label: '42. التوزيعات المستمرة PDF/CDF' },
    { id: 'bayes', label: '43. شبكة بايز التحديثية' },
    { id: 'game', label: '44. نظرية الألعاب وتوازن ناش' },
    { id: 'queue', label: '45. نظرية الطوابير M/M/c' },
    { id: 'info', label: '46. شانون وترميز هوفمان' },
    { id: 'montecarlo', label: '47. محاكاة مونت كارلو' },
    { id: 'pca', label: '48. المكونات الرئيسية PCA' },
    { id: 'hypothesis', label: '49. اختبارات الفرضيات Z / Welch' },
    { id: 'kaplan', label: '50. تحليل البقاء كابلان-ماير' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              الاحتمالات العشوائية، نظرية الألعاب، المعلومات والتمويل الكمي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              بلاك-شولز، التوزيعات المستمرة، بايز، توازن ناش، طوابير M/M/c، هوفمان، مونت كارلو، PCA، واختبارات الدلالة
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 أدوات عشوائية واقتصادية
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
            {tab === 'dist' && (
              <div className="space-y-2.5">
                <select value={distType} onChange={(e) => setDistType(e.target.value as typeof distType)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="normal">الطبيعي Normal(μ, σ)</option>
                  <option value="student_t">توزيع t لستيودنت (df)</option>
                  <option value="exponential">الأسي Exponential(λ)</option>
                  <option value="gamma">جاما Gamma(k, θ)</option>
                  <option value="weibull">وايبل Weibull(k, λ)</option>
                </select>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" step="0.2" dir="ltr" value={distP1} onChange={(e) => setDistP1(e.target.value)} placeholder="معلم 1" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.2" dir="ltr" value={distP2} onChange={(e) => setDistP2(e.target.value)} placeholder="معلم 2" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.2" dir="ltr" value={distX} onChange={(e) => setDistX(e.target.value)} placeholder="x" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'bayes' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الفرضيات (الاسم,الاحتمال القبلي,الترجيح)</label>
                <textarea rows={4} dir="ltr" value={bayesText} onChange={(e) => setBayesText(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'game' && (
              <div className="space-y-2" dir="ltr">
                <div className="text-xs text-slate-500">مصفوفة العوائد 2×2 للاعب الصفوف</div>
                {gameMat.map((row, ri) => (
                  <div key={ri} className="flex gap-2">
                    {row.map((val, ci) => (
                      <input key={ci} type="number" value={val} onChange={(e) => setGameMat((prev) => prev.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? Number(e.target.value) : c)) : r)))} className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-sm text-center" />
                    ))}
                  </div>
                ))}
              </div>
            )}

            {tab === 'queue' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">معدل الوصول λ</label>
                  <input type="number" step="0.5" dir="ltr" value={qLam} onChange={(e) => setQLam(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">معدل الخدمة μ</label>
                  <input type="number" step="0.5" dir="ltr" value={qMu} onChange={(e) => setQMu(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">عدد القنوات c</label>
                  <input type="number" min={1} max={10} dir="ltr" value={qServers} onChange={(e) => setQServers(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'info' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">الرموز (الرمز, P, Q — كل سطر رمز)</label>
                <textarea rows={4} dir="ltr" value={infoText} onChange={(e) => setInfoText(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'montecarlo' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setMcMode('pi')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${mcMode === 'pi' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>تقدير π</button>
                  <button type="button" onClick={() => setMcMode('integral')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${mcMode === 'integral' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>تكامل عشوائي</button>
                </div>
                {mcMode === 'integral' && (
                  <input type="text" dir="ltr" value={mcExpr} onChange={(e) => setMcExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                )}
                <div>
                  <label className="flex justify-between text-xs text-slate-500"><span>عدد العينات N</span><span className="font-math font-bold">{mcN}</span></label>
                  <input type="range" min={200} max={5000} step={200} value={mcN} onChange={(e) => setMcN(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>
            )}

            {tab === 'blackscholes' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" dir="ltr" value={bs.S} onChange={(e) => setBs({ ...bs, S: e.target.value })} placeholder="السعر S" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={bs.K} onChange={(e) => setBs({ ...bs, K: e.target.value })} placeholder="الإضراب K" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.1" dir="ltr" value={bs.T} onChange={(e) => setBs({ ...bs, T: e.target.value })} placeholder="الزمن T (سنوات)" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.01" dir="ltr" value={bs.r} onChange={(e) => setBs({ ...bs, r: e.target.value })} placeholder="الفائدة r" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.02" dir="ltr" value={bs.vol} onChange={(e) => setBs({ ...bs, vol: e.target.value })} placeholder="التقلب σ" className="col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'pca' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">بيانات ثنائية (x,y مفصولة بـ ;)</label>
                <textarea rows={3} dir="ltr" value={pcaStr} onChange={(e) => setPcaStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'hypothesis' && (
              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setHypMode('z_one')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${hypMode === 'z_one' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>عينة واحدة Z</button>
                  <button type="button" onClick={() => setHypMode('welch_two')} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${hypMode === 'welch_two' ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>عينتان Welch t</button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" dir="ltr" value={hyp.m1} onChange={(e) => setHyp({ ...hyp, m1: e.target.value })} placeholder="x̄₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={hyp.s1} onChange={(e) => setHyp({ ...hyp, s1: e.target.value })} placeholder="s₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={hyp.n1} onChange={(e) => setHyp({ ...hyp, n1: e.target.value })} placeholder="n₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={hyp.m2} onChange={(e) => setHyp({ ...hyp, m2: e.target.value })} placeholder="μ₀ / x̄₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={hyp.s2} onChange={(e) => setHyp({ ...hyp, s2: e.target.value })} placeholder="s₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={hyp.n2} onChange={(e) => setHyp({ ...hyp, n2: e.target.value })} placeholder="n₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'kaplan' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">بيانات البقاء (الزمن, الحدث 1 أو حجب 0)</label>
                <textarea rows={3} dir="ltr" value={kmStr} onChange={(e) => setKmStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب وشغّل المحاكاة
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
        title="قوانين الاحتمالات، المعلومات ونظرية الألعاب"
        laws={[
          { title: 'إنتروبيا شانون للمعلومات', formula: 'H(X) = - Σ pᵢ log₂(pᵢ)', note: 'أقل عدد متوسط من البتات اللازمة لترميز مصدر عشوائي دون فقد.' },
          { title: 'صيغة بلاك-شولز للخيارات', formula: 'C = S·N(d₁) - K·e^{-rT} N(d₂)', note: 'تسعير الخيارات المالية الأوروبية بافتراض حركة براونية هندسية.' },
          { title: 'قانون ليتل في الطوابير', formula: 'L = λ · W   ,   L_q = λ · W_q', note: 'يربط متوسط عدد العملاء بمتوسط زمن بقائهم ومعدل الوصول.' },
        ]}
      />
    </div>
  );
};
