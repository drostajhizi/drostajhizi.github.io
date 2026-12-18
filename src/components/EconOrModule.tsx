import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveActuarialAnnuity,
  solveAssignmentExact,
  solveBondMetrics,
  solveCobbDouglas,
  solveCournotBertrand,
  solveEOQAndNewsvendor,
  solveHoltForecast,
  solveISLM,
  solveMarkowitzFrontier,
  solveTransportation,
} from '../utils/ultraEngineCoordOr';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface EconOrModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type EconTab =
  | 'markowitz'
  | 'transport'
  | 'hungarian'
  | 'eoq'
  | 'islm'
  | 'cobb'
  | 'cournot'
  | 'holt'
  | 'bond'
  | 'actuarial';

const TABS: Array<{ id: EconTab; label: string }> = [
  { id: 'markowitz', label: '51. حدّ ماركويتز الفعال' },
  { id: 'transport', label: '52. مشكلة النقل الأمثل' },
  { id: 'hungarian', label: '53. التخصيص المجري Exact' },
  { id: 'eoq', label: '54. المخزون EOQ والصحفي' },
  { id: 'islm', label: '55. توازن الاقتصاد IS-LM' },
  { id: 'cobb', label: '56. دالة كوب-دوغلاس' },
  { id: 'cournot', label: '57. احتكار كورنو وبرتراند' },
  { id: 'holt', label: '58. تنبؤ هولت الأسي' },
  { id: 'bond', label: '59. تسعير السندات والمدة' },
  { id: 'actuarial', label: '60. جداول الحياة الاكتوارية' },
];

export const EconOrModule: React.FC<EconOrModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<EconTab>('markowitz');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mkMu1, setMkMu1] = useState('0.12');
  const [mkMu2, setMkMu2] = useState('0.07');
  const [mkSig1, setMkSig1] = useState('0.20');
  const [mkSig2, setMkSig2] = useState('0.10');
  const [mkRho, setMkRho] = useState(-0.25);
  const [mkFrontier, setMkFrontier] = useState<Array<{ w1: number; mu: number; sig: number }>>([]);
  const [mkMin, setMkMin] = useState<{ sig: number; mu: number } | null>(null);

  const [trCosts, setTrCosts] = useState('4, 8, 8\n16, 24, 16\n8, 16, 24');
  const [trSup, setTrSup] = useState('56, 82, 77');
  const [trDem, setTrDem] = useState('72, 102, 41');

  const [hungMat, setHungMat] = useState('9, 2, 7\n3, 6, 4\n5, 8, 1');

  const [eoqD, setEoqD] = useState('12000');
  const [eoqK, setEoqK] = useState('150');
  const [eoqH, setEoqH] = useState('4');
  const [nvP, setNvP] = useState('20');
  const [nvC, setNvC] = useState('12');
  const [nvS, setNvS] = useState('5');

  const [islmG, setIslmG] = useState(300);
  const [islmM, setIslmM] = useState(250);

  const [cdAlpha, setCdAlpha] = useState(0.4);
  const [cdBudget, setCdBudget] = useState('1000');
  const [cdP1, setCdP1] = useState('25');
  const [cdP2, setCdP2] = useState('15');

  const [crA, setCrA] = useState('120');
  const [crB, setCrB] = useState('2');
  const [crC1, setCrC1] = useState('20');
  const [crC2, setCrC2] = useState('24');

  const [holtStr, setHoltStr] = useState('12, 14, 17, 19, 23, 25, 29, 32');
  const [holtAlpha, setHoltAlpha] = useState(0.4);
  const [holtBeta, setHoltBeta] = useState(0.25);
  const [holtVis, setHoltVis] = useState<{ actual: number[]; fitted: number[]; fc: number[] } | null>(null);

  const [bondFace, setBondFace] = useState('1000');
  const [bondCoup, setBondCoup] = useState('6');
  const [bondYtm, setBondYtm] = useState('5');
  const [bondYears, setBondYears] = useState('10');

  const [actAge, setActAge] = useState(40);
  const [actRate, setActRate] = useState('4');
  const [actBen, setActBen] = useState('100000');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parseRows = (text: string): number[][] =>
    text
      .trim()
      .split(/\n+/)
      .map((line) => line.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n)));

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'markowitz') {
        const out = solveMarkowitzFrontier(Number(mkMu1), Number(mkMu2), Number(mkSig1), Number(mkSig2), mkRho, rounding);
        setMkFrontier(out.frontier);
        setMkMin({ sig: out.minVarSig, mu: out.minVarMu });
        res = out;
        q = `Markowitz rho=${mkRho}`;
      } else if (tab === 'transport') {
        const costs = parseRows(trCosts);
        const sup = trSup.split(',').map((v) => Number(v.trim()));
        const dem = trDem.split(',').map((v) => Number(v.trim()));
        res = solveTransportation(costs, sup, dem, rounding);
        q = `Transportation ${sup.length}x${dem.length}`;
      } else if (tab === 'hungarian') {
        const mat = parseRows(hungMat);
        if (mat.length < 2 || mat.some((row) => row.length !== mat.length)) throw new Error('أدخل مصفوفة مربعة صالحة 3×3 أو 4×4.');
        res = solveAssignmentExact(mat, rounding);
        q = `Assignment ${mat.length}x${mat.length}`;
      } else if (tab === 'eoq') {
        res = solveEOQAndNewsvendor(Number(eoqD), Number(eoqK), Number(eoqH), Number(nvP), Number(nvC), Number(nvS), rounding);
        q = `EOQ D=${eoqD}, K=${eoqK}`;
      } else if (tab === 'islm') {
        res = solveISLM(100, 0.75, 150, 20, islmG, islmM, 0.5, 25, rounding);
        q = `IS-LM G=${islmG}, M/P=${islmM}`;
      } else if (tab === 'cobb') {
        res = solveCobbDouglas(cdAlpha, Number(cdBudget), Number(cdP1), Number(cdP2), rounding);
        q = `Cobb-Douglas alpha=${cdAlpha}`;
      } else if (tab === 'cournot') {
        res = solveCournotBertrand(Number(crA), Number(crB), Number(crC1), Number(crC2), rounding);
        q = `Cournot a=${crA}, b=${crB}`;
      } else if (tab === 'holt') {
        const arr = holtStr.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        const out = solveHoltForecast(arr, holtAlpha, holtBeta, 4, rounding);
        setHoltVis({ actual: arr, fitted: out.fitted, fc: out.forecast });
        res = out;
        q = `Holt Forecast alpha=${holtAlpha}`;
      } else if (tab === 'bond') {
        res = solveBondMetrics(Number(bondFace), Number(bondCoup), Number(bondYtm), Number(bondYears), rounding);
        q = `Bond ${bondCoup}% YTM=${bondYtm}%`;
      } else {
        res = solveActuarialAnnuity(actAge, Number(actRate), Number(actBen), rounding);
        q = `Actuarial age=${actAge}`;
      }
      setSolution(res);
      onRecordHistory('بحوث العمليات والاقتصاد الرياضي', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إتمام التحليل الاقتصادي.');
    }
  }, [tab, rounding, mkMu1, mkMu2, mkSig1, mkSig2, mkRho, trCosts, trSup, trDem, hungMat, eoqD, eoqK, eoqH, nvP, nvC, nvS, islmG, islmM, cdAlpha, cdBudget, cdP1, cdP2, crA, crB, crC1, crC2, holtStr, holtAlpha, holtBeta, bondFace, bondCoup, bondYtm, bondYears, actAge, actRate, actBen, onRecordHistory]);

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

    const pad = 32;
    ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
    ctx.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);

    if (tab === 'markowitz' && mkFrontier.length > 1) {
      const sigs = mkFrontier.map((p) => p.sig);
      const mus = mkFrontier.map((p) => p.mu);
      const minS = Math.min(...sigs) * 0.9;
      const maxS = Math.max(...sigs) * 1.05;
      const minM = Math.min(...mus) * 0.9;
      const maxM = Math.max(...mus) * 1.05;
      const mapX = (s: number) => pad + ((s - minS) / Math.max(1e-4, maxS - minS)) * (w - 2 * pad);
      const mapY = (m: number) => h - pad - ((m - minM) / Math.max(1e-4, maxM - minM)) * (h - 2 * pad);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      mkFrontier.forEach((p, i) => (i === 0 ? ctx.moveTo(mapX(p.sig), mapY(p.mu)) : ctx.lineTo(mapX(p.sig), mapY(p.mu))));
      ctx.stroke();

      if (mkMin) {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(mapX(mkMin.sig), mapY(mkMin.mu), 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tab === 'holt' && holtVis) {
      const all = [...holtVis.actual, ...holtVis.fc];
      const minV = Math.min(...all) * 0.95;
      const maxV = Math.max(...all) * 1.05;
      const totalPts = holtVis.actual.length + holtVis.fc.length;
      const mapX = (i: number) => pad + (i / Math.max(1, totalPts - 1)) * (w - 2 * pad);
      const mapY = (v: number) => h - pad - ((v - minV) / Math.max(1e-4, maxV - minV)) * (h - 2 * pad);

      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      holtVis.actual.forEach((v, i) => (i === 0 ? ctx.moveTo(mapX(i), mapY(v)) : ctx.lineTo(mapX(i), mapY(v))));
      ctx.stroke();

      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const lastActIdx = holtVis.actual.length - 1;
      ctx.moveTo(mapX(lastActIdx), mapY(holtVis.actual[lastActIdx]));
      holtVis.fc.forEach((v, k) => ctx.lineTo(mapX(lastActIdx + 1 + k), mapY(v)));
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (tab === 'islm') {
      // Draw stylized IS downward & LM upward curves
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pad + 20, pad + 30);
      ctx.lineTo(w - pad - 20, h - pad - 30);
      ctx.stroke();

      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pad + 20, h - pad - 30);
      ctx.lineTo(w - pad - 20, pad + 30);
      ctx.stroke();

      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '13px sans-serif';
      ctx.fillText('نتائج التحسين المالي والاقتصادي والجدول الأمثل معروضة بدقة أسفله', 36, h / 2);
    }
  }, [tab, isDark, mkFrontier, mkMin, holtVis]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر بحوث العمليات، الاقتصاد الرياضي والعلوم الاكتوارية
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 نماذج اقتصادية ومالية: ماركويتز، النقل، التخصيص المجري، EOQ، IS-LM، كوب-دوغلاس، كورنو، هولت، السندات والاكتوارية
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
            {tab === 'markowitz' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" dir="ltr" value={mkMu1} onChange={(e) => setMkMu1(e.target.value)} placeholder="μ₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.01" dir="ltr" value={mkMu2} onChange={(e) => setMkMu2(e.target.value)} placeholder="μ₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.01" dir="ltr" value={mkSig1} onChange={(e) => setMkSig1(e.target.value)} placeholder="σ₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" step="0.01" dir="ltr" value={mkSig2} onChange={(e) => setMkSig2(e.target.value)} placeholder="σ₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
                <label className="flex justify-between text-xs text-slate-500"><span>معامل الارتباط ρ</span><span className="font-math font-bold">{mkRho}</span></label>
                <input type="range" min={-0.95} max={0.95} step={0.05} value={mkRho} onChange={(e) => setMkRho(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'transport' && (
              <div className="space-y-2" dir="ltr">
                <textarea rows={3} value={trCosts} onChange={(e) => setTrCosts(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={trSup} onChange={(e) => setTrSup(e.target.value)} placeholder="Supply" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="text" value={trDem} onChange={(e) => setTrDem(e.target.value)} placeholder="Demand" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'hungarian' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">مصفوفة تكاليف التخصيص (صف لكل سطر)</label>
                <textarea rows={3} dir="ltr" value={hungMat} onChange={(e) => setHungMat(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            {tab === 'eoq' && (
              <div className="grid grid-cols-3 gap-2">
                <input type="number" dir="ltr" value={eoqD} onChange={(e) => setEoqD(e.target.value)} placeholder="D" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={eoqK} onChange={(e) => setEoqK(e.target.value)} placeholder="K" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={eoqH} onChange={(e) => setEoqH(e.target.value)} placeholder="H" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={nvP} onChange={(e) => setNvP(e.target.value)} placeholder="سعر p" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={nvC} onChange={(e) => setNvC(e.target.value)} placeholder="تكلفة c" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={nvS} onChange={(e) => setNvS(e.target.value)} placeholder="تصفية s" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'islm' && (
              <div className="space-y-2.5">
                <label className="flex justify-between text-xs text-slate-500"><span>الإنفاق الحكومي G</span><span className="font-math font-bold">{islmG}</span></label>
                <input type="range" min={50} max={800} step={25} value={islmG} onChange={(e) => setIslmG(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>عرض النقود الحقيقي M/P</span><span className="font-math font-bold">{islmM}</span></label>
                <input type="range" min={50} max={800} step={25} value={islmM} onChange={(e) => setIslmM(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'cobb' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>مرونة السلعة الأولى α</span><span className="font-math font-bold">{cdAlpha}</span></label>
                <input type="range" min={0.1} max={0.9} step={0.05} value={cdAlpha} onChange={(e) => setCdAlpha(Number(e.target.value))} className="w-full accent-sky-600" />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" dir="ltr" value={cdBudget} onChange={(e) => setCdBudget(e.target.value)} placeholder="الميزانية M" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={cdP1} onChange={(e) => setCdP1(e.target.value)} placeholder="p₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={cdP2} onChange={(e) => setCdP2(e.target.value)} placeholder="p₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            {tab === 'cournot' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" dir="ltr" value={crA} onChange={(e) => setCrA(e.target.value)} placeholder="الحد a" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={crB} onChange={(e) => setCrB(e.target.value)} placeholder="الميل b" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={crC1} onChange={(e) => setCrC1(e.target.value)} placeholder="تكلفة c₁" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={crC2} onChange={(e) => setCrC2(e.target.value)} placeholder="تكلفة c₂" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'holt' && (
              <div className="space-y-2">
                <input type="text" dir="ltr" value={holtStr} onChange={(e) => setHoltStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
                <label className="flex justify-between text-xs text-slate-500"><span>α (المستوى)</span><span className="font-math font-bold">{holtAlpha}</span></label>
                <input type="range" min={0.05} max={0.95} step={0.05} value={holtAlpha} onChange={(e) => setHoltAlpha(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>β (الاتجاه)</span><span className="font-math font-bold">{holtBeta}</span></label>
                <input type="range" min={0.05} max={0.95} step={0.05} value={holtBeta} onChange={(e) => setHoltBeta(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'bond' && (
              <div className="grid grid-cols-2 gap-2">
                <input type="number" dir="ltr" value={bondFace} onChange={(e) => setBondFace(e.target.value)} placeholder="القيمة الاسمية" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.2" dir="ltr" value={bondCoup} onChange={(e) => setBondCoup(e.target.value)} placeholder="الكوبون %" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" step="0.2" dir="ltr" value={bondYtm} onChange={(e) => setBondYtm(e.target.value)} placeholder="العائد YTM %" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={bondYears} onChange={(e) => setBondYears(e.target.value)} placeholder="السنوات" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'actuarial' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>العمر الحالي x</span><span className="font-math font-bold">{actAge}</span></label>
                <input type="range" min={20} max={85} step={1} value={actAge} onChange={(e) => setActAge(Number(e.target.value))} className="w-full accent-sky-600" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.5" dir="ltr" value={actRate} onChange={(e) => setActRate(e.target.value)} placeholder="معدل الفائدة %" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                  <input type="number" dir="ltr" value={actBen} onChange={(e) => setActBen(e.target.value)} placeholder="مبلغ التغطية" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب النموذج الاقتصادي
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
        title="قوانين بحوث العمليات والاقتصاد الرياضي"
        laws={[
          { title: 'تباين محفظة ماركويتز', formula: 'σ²_p = w₁²σ₁² + w₂²σ₂² + 2w₁w₂ρσ₁σ₂', note: 'التنويع بأصول ذات ارتباط منخفض أو سالب يقلص المخاطرة الكلية.' },
          { title: 'كمية الطلب الاقتصادية EOQ', formula: 'Q* = √(2·D·K / H)', note: 'توازن تكلفة إعداد الطلب K مع تكلفة التخزين السنوية H.' },
          { title: 'مدة ماكولي المعدلة للسندات', formula: 'ΔP/P ≈ -D_mod · Δy + ½ Convexity · (Δy)²', note: 'تقيس حساسية السندات لتقلبات أسعار الفائدة.' },
        ]}
      />
    </div>
  );
};
