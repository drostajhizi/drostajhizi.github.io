import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  solveArithmeticFunctions,
  solveBooleanLogic,
  solveDiophantine,
  solveDiscreteLogAndRoot,
  solveEgyptianFraction,
  solveEllipticCurveFp,
  solveGF28,
  solveIEEE754,
  solveMillerRabinAndRho,
  solveQuadraticResidue,
} from '../utils/proMathEngineB';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface NumTheoryProModuleProps {
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
  rounding?: RoundingMode;
}

type NtTab =
  | 'diophantine'
  | 'quadres'
  | 'dlog'
  | 'arith'
  | 'egyptian'
  | 'miller'
  | 'gf28'
  | 'ecc'
  | 'boolean'
  | 'ieee754';

export const NumTheoryProModule: React.FC<NumTheoryProModuleProps> = ({
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<NtTab>('ecc');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dio, setDio] = useState({ a: '15', b: '21', c: '12' });
  const [qr, setQr] = useState({ a: '10', p: '13' });
  const [dlog, setDlog] = useState({ p: '23', g: '5', h: '8' });
  const [arithN, setArithN] = useState('36');
  const [egyp, setEgyp] = useState({ p: '5', q: '121' });
  const [mrN, setMrN] = useState('104729');
  const [gf, setGf] = useState({ a: '57', b: '83' });

  const [ecc, setEcc] = useState({ a: '2', b: '3', p: '17', px: '5', py: '1', k: '3' });
  const [eccVis, setEccVis] = useState<{
    p: number;
    pts: Array<{ x: number; y: number }>;
    kP: { x: number; y: number } | null;
  } | null>(null);

  const [boolExpr, setBoolExpr] = useState('(A & B) | (!A & C)');
  const [boolRows, setBoolRows] = useState<{ vars: string[]; rows: Array<{ inputs: number[]; out: number }> } | null>(null);

  const [ieeeVal, setIeeeVal] = useState('-13.625');
  const [ieeeBits, setIeeeBits] = useState<{ s: string; e: string; m: string; hex: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 500;
    const h = canvas.clientHeight || 260;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    if (tab === 'ecc' && eccVis) {
      const p = eccVis.p;
      const pad = 28;
      const toX = (x: number) => pad + (x / (p - 1 || 1)) * (w - 2 * pad);
      const toY = (y: number) => h - pad - (y / (p - 1 || 1)) * (h - 2 * pad);

      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
      ctx.beginPath();
      ctx.moveTo(pad, h / 2);
      ctx.lineTo(w - pad, h / 2);
      ctx.stroke();

      eccVis.pts.forEach((pt) => {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(toX(pt.x), toY(pt.y), 4.2, 0, Math.PI * 2);
        ctx.fill();
      });

      if (eccVis.kP) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(toX(eccVis.kP.x), toY(eccVis.kP.y), 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.fillText(`kP(${eccVis.kP.x},${eccVis.kP.y})`, toX(eccVis.kP.x) + 8, toY(eccVis.kP.y) - 6);
      }
    }
  }, [eccVis, isDark, tab]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const runCompute = () => {
    setError(null);
    try {
      if (tab === 'diophantine') {
        const res = solveDiophantine(Number(dio.a), Number(dio.b), Number(dio.c));
        setSolution(res);
        onRecordHistory('معادلات ديوفانتين', `${dio.a}x+${dio.b}y=${dio.c}`, res.banner);
      } else if (tab === 'quadres') {
        const res = solveQuadraticResidue(Number(qr.a), Number(qr.p));
        setSolution(res);
        onRecordHistory('تونيلي-شانكس وليجاندر', `x²≡${qr.a} mod ${qr.p}`, res.banner);
      } else if (tab === 'dlog') {
        const res = solveDiscreteLogAndRoot(Number(dlog.p), Number(dlog.g), Number(dlog.h));
        setSolution(res);
        onRecordHistory('اللوغاريتم المتقطع', `${dlog.g}^x≡${dlog.h} mod ${dlog.p}`, res.banner);
      } else if (tab === 'arith') {
        const res = solveArithmeticFunctions(Number(arithN));
        setSolution(res);
        onRecordHistory('دوال موبيوس والقواسم', `n=${arithN}`, res.banner);
      } else if (tab === 'egyptian') {
        const res = solveEgyptianFraction(Number(egyp.p), Number(egyp.q));
        setSolution(res);
        onRecordHistory('الكسور المصرية', `${egyp.p}/${egyp.q}`, res.banner);
      } else if (tab === 'miller') {
        const res = solveMillerRabinAndRho(Number(mrN));
        setSolution(res);
        onRecordHistory('اختبار ميلر-رابين', mrN, res.banner);
      } else if (tab === 'gf28') {
        const res = solveGF28(parseInt(gf.a, 16), parseInt(gf.b, 16));
        setSolution(res);
        onRecordHistory('حقل غالوا GF(2⁸)', `0x${gf.a}, 0x${gf.b}`, res.banner);
      } else if (tab === 'ecc') {
        const res = solveEllipticCurveFp(
          Number(ecc.a),
          Number(ecc.b),
          Number(ecc.p),
          Number(ecc.px),
          Number(ecc.py),
          Number(ecc.k)
        );
        setEccVis({ p: Number(ecc.p), pts: res.points, kP: res.kP });
        setSolution(res);
        onRecordHistory('المنحنيات الإهليلجية ECC', `F_${ecc.p}`, res.banner);
      } else if (tab === 'boolean') {
        const res = solveBooleanLogic(boolExpr);
        setBoolRows({ vars: res.vars, rows: res.rows });
        setSolution(res);
        onRecordHistory('الجبر المنطقي', boolExpr, res.banner);
      } else if (tab === 'ieee754') {
        const res = solveIEEE754(Number(ieeeVal));
        setIeeeBits({ s: res.signBit, e: res.expBits, m: res.mantissaBits, hex: res.hex32 });
        setSolution(res);
        onRecordHistory('تمثيل IEEE-754', ieeeVal, res.banner);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تعذر إجراء الحساب.');
    }
  };

  const tabs: Array<{ id: NtTab; label: string }> = [
    { id: 'ecc', label: '31. المنحنيات الإهليلجية F_p' },
    { id: 'diophantine', label: '32. ديوفانتين ax+by=c' },
    { id: 'quadres', label: '33. البواقي التربيعية √a mod p' },
    { id: 'dlog', label: '34. الجذر البدائي و BSGS' },
    { id: 'arith', label: '35. موبيوس μ و σ و τ' },
    { id: 'egyptian', label: '36. الكسور المصرية' },
    { id: 'miller', label: '37. ميلر-رابين والتحليل' },
    { id: 'gf28', label: '38. حقل غالوا GF(2⁸)' },
    { id: 'boolean', label: '39. جداول الصدق المنطقية' },
    { id: 'ieee754', label: '40. تشريح IEEE-754' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              نظرية الأعداد المتقدمة، التشفير الإهليلجي والمنطق الرقمي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              المنحنيات الإهليلجية، ديوفانتين، تونيلي-شانكس، اللوغاريتم المتقطع، حقل غالوا AES، وجداول الصدق
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            10 أدوات تشفير وأعداد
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
            {tab === 'diophantine' && (
              <div className="grid grid-cols-3 gap-2">
                <input type="number" dir="ltr" value={dio.a} onChange={(e) => setDio({ ...dio, a: e.target.value })} placeholder="a" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <input type="number" dir="ltr" value={dio.b} onChange={(e) => setDio({ ...dio, b: e.target.value })} placeholder="b" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <input type="number" dir="ltr" value={dio.c} onChange={(e) => setDio({ ...dio, c: e.target.value })} placeholder="c" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'quadres' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">القيمة a</label>
                  <input type="number" dir="ltr" value={qr.a} onChange={(e) => setQr({ ...qr, a: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">المقياس الأولي p</label>
                  <input type="number" dir="ltr" value={qr.p} onChange={(e) => setQr({ ...qr, p: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'dlog' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">الأولي p</label>
                  <input type="number" dir="ltr" value={dlog.p} onChange={(e) => setDlog({ ...dlog, p: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">الأساس g</label>
                  <input type="number" dir="ltr" value={dlog.g} onChange={(e) => setDlog({ ...dlog, g: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">الناتج h</label>
                  <input type="number" dir="ltr" value={dlog.h} onChange={(e) => setDlog({ ...dlog, h: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'arith' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">العدد الصحيح الموجب n</label>
                <input type="number" dir="ltr" value={arithN} onChange={(e) => setArithN(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'egyptian' && (
              <div className="grid grid-cols-2 gap-3">
                <input type="number" dir="ltr" value={egyp.p} onChange={(e) => setEgyp({ ...egyp, p: e.target.value })} placeholder="البسط p" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                <input type="number" dir="ltr" value={egyp.q} onChange={(e) => setEgyp({ ...egyp, q: e.target.value })} placeholder="المقام q" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'miller' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">العدد n (للاختبار الأولي والتحليل)</label>
                <input type="number" dir="ltr" value={mrN} onChange={(e) => setMrN(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'gf28' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">البايت a (Hex)</label>
                  <input type="text" dir="ltr" value={gf.a} onChange={(e) => setGf({ ...gf, a: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">البايت b (Hex)</label>
                  <input type="text" dir="ltr" value={gf.b} onChange={(e) => setGf({ ...gf, b: e.target.value })} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
                </div>
              </div>
            )}

            {tab === 'ecc' && (
              <div className="grid grid-cols-3 gap-2">
                <input type="number" dir="ltr" value={ecc.a} onChange={(e) => setEcc({ ...ecc, a: e.target.value })} placeholder="a" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={ecc.b} onChange={(e) => setEcc({ ...ecc, b: e.target.value })} placeholder="b" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={ecc.p} onChange={(e) => setEcc({ ...ecc, p: e.target.value })} placeholder="p" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={ecc.px} onChange={(e) => setEcc({ ...ecc, px: e.target.value })} placeholder="Px" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={ecc.py} onChange={(e) => setEcc({ ...ecc, py: e.target.value })} placeholder="Py" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
                <input type="number" dir="ltr" value={ecc.k} onChange={(e) => setEcc({ ...ecc, k: e.target.value })} placeholder="الضرب k" className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-2.5 py-1.5 font-math text-xs" />
              </div>
            )}

            {tab === 'boolean' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">التعبير المنطقي (استخدم A..D و &amp;, |, ^, !)</label>
                <input type="text" dir="ltr" value={boolExpr} onChange={(e) => setBoolExpr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'ieee754' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">العدد العشري لتحليله إلى 32-bit Float</label>
                <input type="number" step="any" dir="ltr" value={ieeeVal} onChange={(e) => setIeeeVal(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب واعرض البرهان
            </button>
          </div>

          <div className="lg:col-span-7">
            {tab === 'ecc' ? (
              <canvas ref={canvasRef} className="w-full h-[260px] rounded-xl border border-slate-200 dark:border-slate-800" />
            ) : tab === 'boolean' && boolRows ? (
              <div className="max-h-[260px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs font-math tabular-nums text-center">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500">
                    <tr>
                      {boolRows.vars.map((v) => (
                        <th key={v} className="px-2 py-1.5">{v}</th>
                      ))}
                      <th className="px-2 py-1.5 text-sky-600 dark:text-sky-400">OUT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {boolRows.rows.map((r, i) => (
                      <tr key={i}>
                        {r.inputs.map((bit, bi) => (
                          <td key={bi} className="px-2 py-1">{bit}</td>
                        ))}
                        <td className={`px-2 py-1 font-bold ${r.out ? 'text-emerald-500' : 'text-slate-400'}`}>{r.out}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : tab === 'ieee754' && ieeeBits ? (
              <div dir="ltr" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070B14] p-4 space-y-3 font-math">
                <div className="text-xs text-slate-500">توزيع البتات (Sign 1 | Exponent 8 | Mantissa 23)</div>
                <div className="flex flex-wrap gap-2 text-sm font-bold">
                  <span className="rounded-md bg-rose-500/15 text-rose-500 px-2.5 py-1">{ieeeBits.s}</span>
                  <span className="rounded-md bg-sky-500/15 text-sky-500 px-2.5 py-1">{ieeeBits.e}</span>
                  <span className="rounded-md bg-emerald-500/15 text-emerald-500 px-2.5 py-1 break-all">{ieeeBits.m}</span>
                </div>
                <div className="text-xs text-slate-400">Hex32: {ieeeBits.hex}</div>
              </div>
            ) : (
              <div className="h-[240px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#070B14] flex items-center justify-center p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                اضغط "احسب واعرض البرهان" لتوليد النتائج التفصيلية، البراهين العددية، والتحقق الجبري الفوري.
              </div>
            )}
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip
        title="قوانين نظرية الأعداد والتشفير الحديث"
        laws={[
          { title: 'معادلة ديوفانتين الخطية', formula: 'ax + by = c  ⇔  gcd(a,b) | c', note: 'تقبل حلولاً صحيحة لانهائية إذا وفقط إذا قسم القاسم المشترك الطرف الأيمن.' },
          { title: 'جمع نقاط المنحنى الإهليلجي', formula: 'y² ≡ x³ + ax + b (mod p)', note: 'أساس تشفير ECC الحديث وتوقيعات المعاملات المشفرة.' },
          { title: 'معيار أويلر للبواقي التربيعية', formula: '(a/p) ≡ a^{(p-1)/2} (mod p)', note: 'يحدد وجود جذر تربيعي مقياس العدد الأولي p.' },
        ]}
      />
    </div>
  );
};
