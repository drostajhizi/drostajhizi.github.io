import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import {
  buildMagicSquare,
  getLifePreset,
  solveBenfordLaw,
  solveCayleyGroup,
  solveFareyAndFord,
  solveModularEnvelope,
  solveNimGame,
  solveProbabilityParadox,
  solveSudokuGrid,
  solveWolframCA,
  stepConwayLife,
} from '../utils/ultraEnginePure';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface PureVisualModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type PureTab =
  | 'cayley'
  | 'cardioid'
  | 'wolfram'
  | 'life'
  | 'sudoku'
  | 'nim'
  | 'farey'
  | 'magic'
  | 'paradox'
  | 'benford';

const TABS: Array<{ id: PureTab; label: string }> = [
  { id: 'cayley', label: '61. جداول الزمر Cayley' },
  { id: 'cardioid', label: '62. أغلفة الضرب النمطي' },
  { id: 'wolfram', label: '63. أوتومات ولفرام 1D' },
  { id: 'life', label: '64. لعبة الحياة Conway' },
  { id: 'sudoku', label: '65. حالّ سودوكو الذكي' },
  { id: 'nim', label: '66. نظرية نيم XOR' },
  { id: 'farey', label: '67. متتالية فاري ودوائر فورد' },
  { id: 'magic', label: '68. المربعات السحرية' },
  { id: 'paradox', label: '69. مفارقات الاحتمالات' },
  { id: 'benford', label: '70. قانون بنفورد للتدقيق' },
];

const SUDOKU_PRESET_9 = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
];

export const PureVisualModule: React.FC<PureVisualModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [tab, setTab] = useState<PureTab>('cardioid');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // #61 Cayley
  const [grpType, setGrpType] = useState<'Z' | 'D'>('D');
  const [grpN, setGrpN] = useState(3);
  const [cayleyData, setCayleyData] = useState<{ labels: string[]; table: string[][] } | null>(null);

  // #62 Modular Cardioid
  const [modN, setModN] = useState(120);
  const [modM, setModM] = useState(2);
  const [chords, setChords] = useState<Array<{ i: number; j: number }>>([]);

  // #63 Wolfram CA
  const [caRule, setCaRule] = useState(90);
  const [caGrid, setCaGrid] = useState<number[][]>([]);

  // #64 Game of Life
  const [lifeBoard, setLifeBoard] = useState<number[][]>(() => getLifePreset('glider', 20));
  const [lifePlaying, setLifePlaying] = useState(false);

  // #65 Sudoku
  const [sudoku, setSudoku] = useState<number[][]>(() => SUDOKU_PRESET_9.map((r) => [...r]));

  // #66 Nim
  const [nimStr, setNimStr] = useState('3, 5, 7');

  // #67 Farey / Ford
  const [fareyN, setFareyN] = useState(7);
  const [fordSeq, setFordSeq] = useState<Array<{ p: number; q: number; val: number; radius: number }>>([]);

  // #68 Magic square
  const [magN, setMagN] = useState(5);
  const [magicSq, setMagicSq] = useState<number[][]>([]);

  // #69 Paradoxes
  const [pxMode, setPxMode] = useState<'birthday' | 'monty' | 'stpetersburg'>('birthday');
  const [pxParam, setPxParam] = useState(23);

  // #70 Benford's Law
  const [benStr, setBenStr] = useState('12, 18, 25, 104, 155, 290, 312, 410, 19, 1450, 2340, 560, 11, 89, 71, 134, 211, 640, 188');
  const [benVis, setBenVis] = useState<{ obs: number[]; exp: number[] } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (tab !== 'life' || !lifePlaying) return;
    const id = window.setInterval(() => {
      setLifeBoard((prev) => stepConwayLife(prev));
    }, 180);
    return () => window.clearInterval(id);
  }, [tab, lifePlaying]);

  const runCompute = useCallback(() => {
    setError(null);
    try {
      let res: SolutionResult;
      let q = '';
      if (tab === 'cayley') {
        const out = solveCayleyGroup(grpType, grpN, rounding);
        setCayleyData({ labels: out.labels, table: out.table });
        res = out;
        q = `Cayley ${grpType}_${grpN}`;
      } else if (tab === 'cardioid') {
        const out = solveModularEnvelope(modN, modM);
        setChords(out.chords);
        res = out;
        q = `Cardioid N=${modN}, M=${modM}`;
      } else if (tab === 'wolfram') {
        const out = solveWolframCA(caRule, 30, 61);
        setCaGrid(out.grid);
        res = out;
        q = `Wolfram Rule ${caRule}`;
      } else if (tab === 'life') {
        const alive = lifeBoard.flat().reduce((a, b) => a + b, 0);
        res = {
          banner: `لعبة الحياة لكونواي (شبكة حلقية 20×20): الخلايا الحية الآن = ${alive}`,
          metrics: [
            { label: 'الخلايا الحية', value: String(alive) },
            { label: 'القواعد', value: 'B3/S23 (ولادة بـ 3، بقاء بـ 2 أو 3)' },
          ],
          steps: [{ title: 'تورينغ الشاملة في الأتمت ثنائي البعد', detail: 'تُنتج الطائرات الشراعية (Gliders) سلوكاً ديناميكياً معقداً من 3 قواعد بسيطة.' }],
        };
        q = `Game of Life (alive=${alive})`;
      } else if (tab === 'sudoku') {
        const out = solveSudokuGrid(sudoku);
        setSudoku(out.solved);
        res = out;
        q = `Sudoku 9x9 (${out.backtracks} backtracks)`;
      } else if (tab === 'nim') {
        const piles = nimStr.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        res = solveNimGame(piles);
        q = `Nim [${nimStr}]`;
      } else if (tab === 'farey') {
        const out = solveFareyAndFord(fareyN);
        setFordSeq(out.seq);
        res = out;
        q = `Farey F_${fareyN}`;
      } else if (tab === 'magic') {
        const out = buildMagicSquare(magN);
        setMagicSq(out.square);
        res = out;
        q = `Magic Square ${magN}x${magN}`;
      } else if (tab === 'paradox') {
        res = solveProbabilityParadox(pxMode, pxParam, rounding);
        q = `Paradox ${pxMode} (${pxParam})`;
      } else {
        const nums = benStr.split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
        const out = solveBenfordLaw(nums, rounding);
        setBenVis({ obs: out.observed, exp: out.expected });
        res = out;
        q = `Benford (${nums.length} numbers)`;
      }
      setSolution(res);
      onRecordHistory('الرياضيات البحتة والتناظرات البصرية', q, res.banner);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تنفيذ التحليل الرياضي.');
    }
  }, [tab, rounding, grpType, grpN, modN, modM, caRule, lifeBoard, sudoku, nimStr, fareyN, magN, pxMode, pxParam, benStr, onRecordHistory]);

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

    if (tab === 'cardioid' && chords.length > 0) {
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.43;
      ctx.strokeStyle = isDark ? '#1E293B' : '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(2, 132, 199, 0.5)';
      ctx.lineWidth = 0.9;
      chords.forEach(({ i, j }) => {
        const a1 = (2 * Math.PI * i) / modN - Math.PI;
        const a2 = (2 * Math.PI * j) / modN - Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + R * Math.cos(a1), cy + R * Math.sin(a1));
        ctx.lineTo(cx + R * Math.cos(a2), cy + R * Math.sin(a2));
        ctx.stroke();
      });
    } else if (tab === 'wolfram' && caGrid.length > 0) {
      const rows = caGrid.length;
      const cols = caGrid[0].length;
      const cw = (w - 20) / cols;
      const ch = (h - 20) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (caGrid[r][c] === 1) {
            ctx.fillStyle = '#0EA5E9';
            ctx.fillRect(10 + c * cw, 10 + r * ch, cw + 0.3, ch + 0.3);
          }
        }
      }
    } else if (tab === 'life') {
      const N = lifeBoard.length;
      const cell = Math.min((w - 20) / N, (h - 20) / N);
      const ox = (w - N * cell) / 2;
      const oy = (h - N * cell) / 2;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          ctx.fillStyle = lifeBoard[i][j] === 1 ? '#10B981' : isDark ? '#0F172A' : '#F1F5F9';
          ctx.fillRect(ox + j * cell + 0.8, oy + i * cell + 0.8, cell - 1.6, cell - 1.6);
        }
      }
    } else if (tab === 'farey' && fordSeq.length > 0) {
      const pad = 28;
      const spanX = w - 2 * pad;
      const baseY = h - 32;
      ctx.strokeStyle = isDark ? '#334155' : '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(pad, baseY);
      ctx.lineTo(w - pad, baseY);
      ctx.stroke();

      fordSeq.forEach((f) => {
        const cx = pad + f.val * spanX;
        const rad = f.radius * spanX;
        if (rad < 1) return;
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, baseY - rad, rad, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (tab === 'benford' && benVis) {
      const pad = 34;
      const barW = (w - 2 * pad) / 9;
      for (let i = 0; i < 9; i++) {
        const x = pad + i * barW;
        const hObs = benVis.obs[i] * (h - 2 * pad) * 2.1;
        const hExp = benVis.exp[i] * (h - 2 * pad) * 2.1;
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(x + 4, h - pad - hObs, barW * 0.42, hObs);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(x + 4 + barW * 0.44, h - pad - hExp, barW * 0.36, hExp);
        ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
        ctx.font = '11px monospace';
        ctx.fillText(String(i + 1), x + barW * 0.35, h - 14);
      }
      ctx.fillStyle = '#0EA5E9';
      ctx.font = '11px sans-serif';
      ctx.fillText('الملحوظ (أزرق) مقابل بنفورد النظري (ذهبي)', 24, 20);
    } else if (tab === 'cayley' && cayleyData) {
      const n = cayleyData.labels.length;
      const cell = Math.min((w - 30) / (n + 1), (h - 20) / (n + 1));
      const ox = (w - (n + 1) * cell) / 2;
      const oy = (h - (n + 1) * cell) / 2;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      cayleyData.labels.forEach((lbl, idx) => {
        ctx.fillStyle = '#0EA5E9';
        ctx.fillText(lbl, ox + (idx + 1.5) * cell, oy + cell * 0.65);
        ctx.fillText(lbl, ox + cell * 0.5, oy + (idx + 1.65) * cell);
      });
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const val = cayleyData.table[i][j];
          const colorIdx = cayleyData.labels.indexOf(val);
          ctx.fillStyle = `hsla(${(colorIdx * 360) / n}, 70%, 45%, 0.25)`;
          ctx.fillRect(ox + (j + 1) * cell + 1, oy + (i + 1) * cell + 1, cell - 2, cell - 2);
          ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
          ctx.fillText(val, ox + (j + 1.5) * cell, oy + (i + 1.65) * cell);
        }
      }
      ctx.textAlign = 'start';
    } else if (tab === 'magic' && magicSq.length > 0) {
      const n = magicSq.length;
      const cell = Math.min((w - 30) / n, (h - 20) / n);
      const ox = (w - n * cell) / 2;
      const oy = (h - n * cell) / 2;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          ctx.strokeStyle = isDark ? '#334155' : '#CBD5E1';
          ctx.strokeRect(ox + j * cell, oy + i * cell, cell, cell);
          ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
          ctx.fillText(String(magicSq[i][j]), ox + (j + 0.5) * cell, oy + (i + 0.62) * cell);
        }
      }
      ctx.textAlign = 'start';
    } else if (tab === 'sudoku') {
      const cell = Math.min((w - 20) / 9, (h - 20) / 9);
      const ox = (w - 9 * cell) / 2;
      const oy = (h - 9 * cell) / 2;
      ctx.textAlign = 'center';
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
          ctx.strokeStyle = (i % 3 === 0 || j % 3 === 0) ? (isDark ? '#64748B' : '#94A3B8') : (isDark ? '#1E293B' : '#E2E8F0');
          ctx.strokeRect(ox + j * cell, oy + i * cell, cell, cell);
          const v = sudoku[i][j];
          if (v !== 0) {
            ctx.fillStyle = isDark ? '#38BDF8' : '#0284C7';
            ctx.font = 'bold 13px monospace';
            ctx.fillText(String(v), ox + (j + 0.5) * cell, oy + (i + 0.66) * cell);
          }
        }
      }
      ctx.textAlign = 'start';
    } else {
      ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
      ctx.font = '13px sans-serif';
      ctx.fillText('التحليل الرياضي الدقيق ونظرية الألعاب معروضة في البطاقة أسفله', 26, h / 2);
    }
  }, [tab, isDark, chords, modN, caGrid, lifeBoard, fordSeq, benVis, cayleyData, magicSq, sudoku]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, solution]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 shadow-sm">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            مختبر الرياضيات البحتة، التناظرات والأتمت الخلوي والمفارقات
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            10 أدوات بصرية عميقة: جداول الزمر Cayley، أغلفة القلبيات، ولفرام، لعبة الحياة، سودوكو، نيم XOR، دوائر فورد، المربعات السحرية وبنفورد
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 mt-4">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setLifePlaying(false);
                setTab(item.id);
              }}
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
            {tab === 'cayley' && (
              <div className="space-y-2">
                <select value={grpType} onChange={(e) => setGrpType(e.target.value as 'Z' | 'D')} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="D">زمرة التناظر الثنائي Dₙ</option>
                  <option value="Z">الزمرة الدائرية (Zₙ, +)</option>
                </select>
                <label className="flex justify-between text-xs text-slate-500"><span>الرتبة n</span><span className="font-math font-bold">{grpN}</span></label>
                <input type="range" min={grpType === 'D' ? 3 : 2} max={grpType === 'D' ? 5 : 8} step={1} value={grpN} onChange={(e) => setGrpN(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'cardioid' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>عدد نقاط الدائرة N</span><span className="font-math font-bold">{modN}</span></label>
                <input type="range" min={30} max={220} step={10} value={modN} onChange={(e) => setModN(Number(e.target.value))} className="w-full accent-sky-600" />
                <label className="flex justify-between text-xs text-slate-500"><span>معامل الضرب M (2=قلبي, 3=كلوي)</span><span className="font-math font-bold">{modM}</span></label>
                <input type="range" min={2} max={12} step={0.5} value={modM} onChange={(e) => setModM(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'wolfram' && (
              <div className="space-y-2">
                <label className="flex justify-between text-xs text-slate-500"><span>رقم القاعدة (0..255)</span><span className="font-math font-bold">{caRule}</span></label>
                <input type="range" min={0} max={255} step={1} value={caRule} onChange={(e) => setCaRule(Number(e.target.value))} className="w-full accent-sky-600" />
                <div className="flex gap-2">
                  {[30, 90, 110, 184].map((rNum) => (
                    <button key={rNum} type="button" onClick={() => setCaRule(rNum)} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1 text-xs font-math">
                      Rule {rNum}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'life' && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button type="button" onClick={() => setLifePlaying((p) => !p)} className="flex-1 rounded-lg bg-emerald-600 text-white py-1.5 text-xs font-semibold">
                    {lifePlaying ? 'إيقاف مؤقت' : 'تشغيل مستمر'}
                  </button>
                  <button type="button" onClick={() => setLifeBoard((b) => stepConwayLife(b))} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1.5 text-xs font-semibold">
                    خطوة واحدة
                  </button>
                </div>
                <div className="flex gap-2">
                  {(['glider', 'rpentomino', 'pulsar'] as const).map((preset) => (
                    <button key={preset} type="button" onClick={() => setLifeBoard(getLifePreset(preset, 20))} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1 text-[11px] font-semibold">
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'sudoku' && (
              <div className="flex gap-2">
                <button type="button" onClick={() => setSudoku(SUDOKU_PRESET_9.map((r) => [...r]))} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 py-1.5 text-xs font-semibold">
                  إعادة تعيين اللغز
                </button>
              </div>
            )}

            {tab === 'nim' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">أحجام الأكوام (مفصولة بفاصلة)</label>
                <input type="text" dir="ltr" value={nimStr} onChange={(e) => setNimStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-sm" />
              </div>
            )}

            {tab === 'farey' && (
              <div>
                <label className="flex justify-between text-xs text-slate-500"><span>مرتبة فاري n</span><span className="font-math font-bold">{fareyN}</span></label>
                <input type="range" min={2} max={14} step={1} value={fareyN} onChange={(e) => setFareyN(Number(e.target.value))} className="w-full accent-sky-600" />
              </div>
            )}

            {tab === 'magic' && (
              <div className="flex gap-2">
                {[3, 4, 5, 7, 8].map((sz) => (
                  <button key={sz} type="button" onClick={() => setMagN(sz)} className={`flex-1 rounded-lg py-1.5 text-xs font-math font-bold ${magN === sz ? 'bg-sky-600 text-white' : 'border border-slate-200 dark:border-slate-700'}`}>
                    {sz}×{sz}
                  </button>
                ))}
              </div>
            )}

            {tab === 'paradox' && (
              <div className="space-y-2">
                <select value={pxMode} onChange={(e) => setPxMode(e.target.value as typeof pxMode)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 text-xs font-semibold">
                  <option value="birthday">مفارقة عيد الميلاد</option>
                  <option value="monty">مسألة مونتي هول (N أبواب)</option>
                  <option value="stpetersburg">مفارقة سانت بطرسبرغ</option>
                </select>
                <input type="number" dir="ltr" value={pxParam} onChange={(e) => setPxParam(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-1.5 font-math text-sm" />
              </div>
            )}

            {tab === 'benford' && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">بيانات رقمية حقيقية أو فواتير مفصولة بفاصلة</label>
                <textarea rows={3} dir="ltr" value={benStr} onChange={(e) => setBenStr(e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1424] px-3 py-2 font-math text-xs" />
              </div>
            )}

            <button
              type="button"
              onClick={runCompute}
              className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              احسب وارسم التناظر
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
        title="قوانين الجبر المجرد، الأتمت الخلوي والمفارقات الإحصائية"
        laws={[
          { title: 'دوائر فورد ومتتالية فاري', formula: 'r(p/q) = 1 / (2q²)  ,  |p₁q₂ - p₂q₁| = 1', note: 'أي كسرين متجاورين في فاري تتلامس دائرتاهما تماماً في نقطة واحدة.' },
          { title: 'قاعدة قانون بنفورد', formula: 'P(d) = log₁₀(1 + 1/d) , d ∈ {1..9}', note: 'الرقم 1 يظهر في بداية الأرقام الطبيعية بنسبة 30.1% مقابل 4.6% للرقم 9.' },
          { title: 'مبرهنة نيم (Sprague-Grundy)', formula: 'Winning ⇔ a₁ ⊕ a₂ ⊕ ... ⊕ aₙ ≠ 0', note: 'الجمع الثنائي الحصري XOR يحدد استراتيجية الفوز الحتمي.' },
        ]}
      />
    </div>
  );
};
