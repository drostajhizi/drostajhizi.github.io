import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, Search } from 'lucide-react';
import type { AngleMode, RoundingMode, SolutionResult, TrigMode } from '../types/math';
import { evaluateExpression, fmtNum, trigCos, trigSin, trigTan } from '../utils/mathEngine';
import { drawUnitCircleCanvas, solveTrigMode } from '../utils/geometryEngine';
import { TRIG_TABLE_1000 } from '../data/trigTable1000';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface TrigonometryModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const TrigonometryModule: React.FC<TrigonometryModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [mode, setMode] = useState<TrigMode | 'general_sss'>('ratios');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [v1, setV1] = useState('30');
  const [v2, setV2] = useState('8');
  const [v3, setV3] = useState('60');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [orbiting, setOrbiting] = useState(false);
  const [tableQuery, setTableQuery] = useState('');
  const [tableBucket, setTableBucket] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const visibleTableRows = useMemo(() => {
    const q = tableQuery.trim();
    if (q !== '') {
      const exactNum = Number(q);
      if (Number.isInteger(exactNum) && exactNum >= 0 && exactNum <= 1000) {
        return TRIG_TABLE_1000.filter((r) => String(r.n) === q || String(r.n).startsWith(q)).slice(0, 60);
      }
      return TRIG_TABLE_1000.filter((r) => String(r.n).includes(q)).slice(0, 60);
    }
    const start = tableBucket * 100;
    const end = tableBucket === 9 ? 1000 : start + 99;
    return TRIG_TABLE_1000.slice(start, end + 1);
  }, [tableQuery, tableBucket]);

  const parseAngleOrExpr = (raw: string, fallback: number): number => {
    const num = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(num)) return num;
    try {
      const val = evaluateExpression(raw, {}, angleMode);
      return Number.isFinite(val) ? val : fallback;
    } catch {
      return fallback;
    }
  };

  useEffect(() => {
    if (!orbiting) return;
    let frame = 0;
    const tick = () => {
      setV1((prev) => {
        const cur = parseAngleOrExpr(prev, 0);
        if (angleMode === 'RAD') {
          return String(Number(((cur + 0.025) % (Math.PI * 2)).toFixed(4)));
        }
        return String(Number(((cur + 1.2) % 360).toFixed(1)));
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [orbiting, angleMode]);

  const rawAngleVal =
    mode === 'ratios' || mode === 'deg_rad'
      ? parseAngleOrExpr(v1, 30)
      : mode === 'general_sss'
        ? 45
        : mode === 'inverse'
          ? 30
          : Number(v3) || 45;

  const previewDeg =
    mode === 'ratios' && angleMode === 'RAD'
      ? (rawAngleVal * 180) / Math.PI
      : rawAngleVal;

  useEffect(() => {
    if (canvasRef.current) {
      drawUnitCircleCanvas(canvasRef.current, previewDeg, isDark);
    }
    const waveCanvas = waveCanvasRef.current;
    if (waveCanvas) {
      const ctx = waveCanvas.getContext('2d');
      if (ctx) {
        const dpr = window.devicePixelRatio || 1;
        const w = waveCanvas.clientWidth || 500;
        const h = waveCanvas.clientHeight || 150;
        waveCanvas.width = w * dpr;
        waveCanvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        ctx.fillStyle = isDark ? '#070B14' : '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        const cy = h / 2;
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.stroke();

        const plotWave = (fn: (rad: number) => number, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let px = 0; px <= w; px += 2) {
            const rad = (px / w) * Math.PI * 2;
            const py = cy - fn(rad) * (h * 0.36);
            if (px === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        };

        plotWave(Math.sin, '#F59E0B');
        plotWave(Math.cos, '#10B981');

        let normDeg = ((previewDeg % 360) + 360) % 360;
        if (previewDeg > 0 && Math.abs(previewDeg % 360) < 1e-9) {
          normDeg = 360;
        }
        const xMarker = (normDeg / 360) * w;
        const sinV = trigSin(previewDeg, 'DEG');
        const cosV = trigCos(previewDeg, 'DEG');

        ctx.strokeStyle = '#38BDF8';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(xMarker, 8);
        ctx.lineTo(xMarker, h - 8);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(xMarker, cy - sinV * (h * 0.36), 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(xMarker, cy - cosV * (h * 0.36), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  useEffect(() => {
    setError(null);
    try {
      if (mode === 'ratios' || mode === 'inverse' || mode === 'deg_rad') {
        if (!v1.trim() || (mode === 'deg_rad' && !v2.trim())) {
          setSolution(null);
          return;
        }
        const parsedV1 =
          mode === 'ratios' || mode === 'inverse'
            ? evaluateExpression(v1, {}, angleMode)
            : Number(v1);
        const parsedV2 = mode === 'deg_rad' ? Number(v2) : Number(v2) || 0;
        if (!Number.isFinite(parsedV1) || (mode === 'deg_rad' && !Number.isFinite(parsedV2))) {
          setSolution(null);
          return;
        }
        setSolution(solveTrigMode(mode, parsedV1, parsedV2, Number(v3) || 0, rounding, angleMode));
      } else {
        setSolution(null);
      }
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : null);
    }
  }, [mode, v1, v2, v3, angleMode, rounding]);

  const handleAngleModeSwitch = (nextMode: AngleMode) => {
    if (nextMode === angleMode) return;
    if (mode === 'ratios') {
      const curVal = parseAngleOrExpr(v1, NaN);
      if (Number.isFinite(curVal)) {
        if (nextMode === 'RAD') {
          const degPresets: Record<string, string> = {
            '0': '0',
            '30': 'pi/6',
            '45': 'pi/4',
            '60': 'pi/3',
            '90': 'pi/2',
            '120': '2*pi/3',
            '135': '3*pi/4',
            '150': '5*pi/6',
            '180': 'pi',
            '270': '3*pi/2',
            '360': '2*pi',
          };
          const cleanKey = String(Math.round(curVal));
          setV1(
            Math.abs(curVal - Number(cleanKey)) < 1e-9 && cleanKey in degPresets
              ? degPresets[cleanKey]
              : String(Number(((curVal * Math.PI) / 180).toFixed(6)))
          );
        } else {
          const degVal = (curVal * 180) / Math.PI;
          const nearest = Math.round(degVal);
          setV1(String(Math.abs(degVal - nearest) < 1e-6 ? nearest : Number(degVal.toFixed(4))));
        }
      }
    }
    setAngleMode(nextMode);
  };

  const handleSolve = () => {
    setError(null);
    try {
      if (mode === 'general_sss') {
        const a = Number(v1);
        const b = Number(v2);
        const c = Number(v3);
        if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) {
          throw new Error('الأضلاع لا تحقق متباينة المثلث (مجموع كل ضلعين أكبر من الثالث).');
        }
        const s = (a + b + c) / 2;
        const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
        const cosA = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
        const cosB = Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)));
        const A = (Math.acos(cosA) * 180) / Math.PI;
        const B = (Math.acos(cosB) * 180) / Math.PI;
        const C = 180 - A - B;
        const circumR = (a * b * c) / (4 * area);
        const inR = area / s;
        const res: SolutionResult = {
          banner: `المساحة = ${fmtNum(area, rounding)} | A=${fmtNum(A, rounding)}° B=${fmtNum(B, rounding)}° C=${fmtNum(C, rounding)}°`,
          metrics: [
            { label: 'المساحة (هيرون)', value: fmtNum(area, rounding) },
            { label: 'المحيط', value: fmtNum(a + b + c, rounding) },
            { label: 'نصف قطر الدائرة المحيطة R', value: fmtNum(circumR, rounding) },
            { label: 'نصف قطر الدائرة الداخلية r', value: fmtNum(inR, rounding) },
          ],
          steps: [
            { title: 'الزوايا الداخلية الثلاث', detail: `A = ${fmtNum(A, rounding)}° ، B = ${fmtNum(B, rounding)}° ، C = ${fmtNum(C, rounding)}°` },
            { title: 'الدوائر الهندسية للمثلث', detail: `R (المحيطة) = ${fmtNum(circumR, rounding)} | r (الداخلية) = ${fmtNum(inR, rounding)}` },
          ],
        };
        setSolution(res);
        onRecordHistory('حل المثلث العام SSS', `${a}, ${b}, ${c}`, res.banner);
        return;
      }

      const parsedV1 =
        mode === 'ratios' || mode === 'inverse'
          ? evaluateExpression(v1, {}, angleMode)
          : Number(v1);
      const res = solveTrigMode(mode, parsedV1, Number(v2), Number(v3), rounding, angleMode);
      setSolution(res);
      onRecordHistory('حساب المثلثات', `${mode} (${v1} ${mode === 'ratios' || mode === 'inverse' ? angleMode : ''})`, res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من القيم المدخلة');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-unit-circle-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const liveTan = trigTan(previewDeg, 'DEG');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  اختر العملية المثلثية أو الهندسية
                </label>
                <select
                  value={mode}
                  onChange={(e) => {
                    const next = e.target.value as TrigMode | 'general_sss';
                    setMode(next);
                    setSolution(null);
                    setError(null);
                    if (next === 'ratios') setV1(angleMode === 'DEG' ? '30' : 'pi/6');
                    if (next === 'inverse') setV1('0.5');
                    if (next === 'law_cos') {
                      setV1('6');
                      setV2('8');
                      setV3('60');
                    }
                    if (next === 'law_sin') {
                      setV1('10');
                      setV2('45');
                      setV3('60');
                    }
                    if (next === 'general_sss') {
                      setV1('7');
                      setV2('8');
                      setV3('9');
                    }
                    if (next === 'pythagoras') {
                      setV1('3');
                      setV2('4');
                    }
                    if (next === 'deg_rad') {
                      setV1('180');
                      setV2('1.5708');
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="ratios">جميع النسب المثلثية لزاوية (sin, cos, tan, csc, sec, cot)</option>
                  <option value="inverse">الدوال المثلثية العكسية (sin⁻¹, cos⁻¹, tan⁻¹, csc⁻¹, sec⁻¹, cot⁻¹)</option>
                  <option value="law_cos">قانون جيب التمام (ضلعان وزاوية محصورة SAS)</option>
                  <option value="law_sin">قانون الجيوب (ضلع وزاويتان AAS / ASA)</option>
                  <option value="general_sss">حل المثلث العام بمعلومية 3 أضلاع (SSS + R, r)</option>
                  <option value="pythagoras">نظرية فيثاغورس والمثلث القائم</option>
                  <option value="deg_rad">التحويل بين الدرجات والراديان (DMS)</option>
                </select>
              </div>

              {(mode === 'ratios' || mode === 'inverse') && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 py-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    نظام الزاوية (Degrees / Radians)
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-slate-800 p-0.5 text-xs font-bold">
                    {(['DEG', 'RAD'] as AngleMode[]).map((am) => (
                      <button
                        key={am}
                        type="button"
                        onClick={() => handleAngleModeSwitch(am)}
                        className={`rounded-md px-3 py-1 transition-colors ${
                          angleMode === am
                            ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {am}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'ratios' && (
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    <span>{angleMode === 'DEG' ? 'الزاوية بالدرجات (θ°)' : 'الزاوية بالراديان (مثلاً pi/6 أو 1.57)'}</span>
                    <span dir="ltr" className="font-math text-sky-600 dark:text-sky-400 tabular-nums">
                      {fmtNum(previewDeg, '4')}° · sin={fmtNum(trigSin(previewDeg, 'DEG'), '6')} · cos={fmtNum(trigCos(previewDeg, 'DEG'), '6')} · tan={Number.isFinite(liveTan) ? fmtNum(liveTan, '6') : 'غير معرف'}
                    </span>
                  </div>
                  <input
                    type="text"
                    dir="ltr"
                    value={v1}
                    onChange={(e) => setV1(e.target.value)}
                    placeholder={angleMode === 'DEG' ? '30' : 'pi/6'}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm mb-2.5"
                  />
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={Math.max(0, Math.min(360, previewDeg))}
                    onChange={(e) => {
                      const d = Number(e.target.value);
                      setV1(angleMode === 'DEG' ? String(d) : String(Number(((d * Math.PI) / 180).toFixed(4))));
                    }}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                  <div dir="ltr" className="mt-2.5 flex flex-wrap gap-1.5">
                    {(angleMode === 'DEG'
                      ? ['0', '30', '45', '60', '90', '120', '135', '150', '180', '270', '360']
                      : ['0', 'pi/6', 'pi/4', 'pi/3', 'pi/2', '2*pi/3', 'pi', '3*pi/2', '2*pi']
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setV1(preset)}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 font-math text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                      >
                        {angleMode === 'DEG' ? `${preset}°` : preset.replace('pi', 'π')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'inverse' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    القيمة العددية x (يدعم: 0.5, sqrt(3)/2, 1, 2, -1)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={v1}
                    onChange={(e) => setV1(e.target.value)}
                    placeholder="0.5"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
                  />
                  <div dir="ltr" className="mt-2.5 flex flex-wrap gap-1.5">
                    {['0', '0.5', 'sqrt(2)/2', 'sqrt(3)/2', '1', '-0.5', '-sqrt(2)/2', '-sqrt(3)/2', '-1', 'sqrt(3)', '2'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setV1(preset)}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 font-math text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'law_cos' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع a</label>
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع b</label>
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الزاوية المحصورة C°</label>
                    <input type="number" step="any" value={v3} onChange={(e) => setV3(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}

              {mode === 'law_sin' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع a</label>
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الزاوية المقابلة A°</label>
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الزاوية B°</label>
                    <input type="number" step="any" value={v3} onChange={(e) => setV3(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}

              {mode === 'pythagoras' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع القائم الأول (a)</label>
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع القائم الثاني (b)</label>
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}

              {mode === 'deg_rad' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الدرجات (DEG → RAD)</label>
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الراديان (RAD → DEG)</label>
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}
              {mode === 'general_sss' && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع a</label>
                    <input type="number" step="any" value={v1} onChange={(e) => setV1(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع b</label>
                    <input type="number" step="any" value={v2} onChange={(e) => setV2(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">الضلع c</label>
                    <input type="number" step="any" value={v3} onChange={(e) => setV3(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm" />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSolve}
                className="flex-1 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
              >
                احسب النسب والزوايا
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mode !== 'ratios' && mode !== 'deg_rad') setMode('ratios');
                  setOrbiting((o) => !o);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {orbiting ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{orbiting ? 'إيقاف الدوران' : 'تدوير الزاوية'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[280px]">
            <canvas ref={canvasRef} className="w-full h-full block min-h-[280px]" />
            <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-math text-slate-600 dark:text-slate-300">
              Unit Circle · cos(x) / sin(y)
            </div>
            <button
              type="button"
              onClick={exportPng}
              className="absolute top-3 end-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-sky-600"
            >
              <Download className="w-3 h-3" />
              <span>PNG</span>
            </button>
          </div>
        </div>

        {/* Synchronized Live Sine & Cosine Wave Canvas */}
        <div className="mt-5 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden h-[150px]">
          <canvas ref={waveCanvasRef} className="w-full h-full block" />
          <div className="absolute top-2.5 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-math text-slate-600 dark:text-slate-300">
            sin(θ) [البرتقالي] · cos(θ) [الأخضر] (0° → 360°)
          </div>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      {/* Embedded Exact 0-1000 Trigonometric Lookup Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              الجدول المدمج لأول 1000 زاوية دقيقة (0 – 1000) · {angleMode === 'DEG' ? 'بالدرجات DEG' : 'بالراديان RAD'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              جميع القيم مخزنة ومحسوبة بدقة كاملة (12 رقماً) — انقر على أي صف لتحميل الزاوية في المختبر فوراً.
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              dir="ltr"
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              placeholder="ابحث عن رقم (مثلاً 80)..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 ps-8 pe-3 py-2 font-math text-xs"
            />
          </div>
        </div>

        {!tableQuery.trim() && (
          <div dir="ltr" className="flex flex-wrap gap-1.5 mb-3">
            {Array.from({ length: 10 }, (_, idx) => {
              const s = idx * 100;
              const e = idx === 9 ? 1000 : s + 99;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTableBucket(idx)}
                  className={`rounded-lg px-2.5 py-1 font-math text-[11px] font-semibold transition-colors ${
                    tableBucket === idx
                      ? 'bg-sky-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-sky-500'
                  }`}
                >
                  {s}–{e}
                </button>
              );
            })}
          </div>
        )}

        <div className="max-h-[340px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table dir="ltr" className="w-full text-left border-collapse font-math text-xs tabular-nums">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2.5">{angleMode === 'DEG' ? 'θ°' : 'θ rad'}</th>
                <th className="px-3 py-2.5">sin</th>
                <th className="px-3 py-2.5">cos</th>
                <th className="px-3 py-2.5">tan</th>
                <th className="px-3 py-2.5">csc</th>
                <th className="px-3 py-2.5">sec</th>
                <th className="px-3 py-2.5">cot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {visibleTableRows.map((row) => {
                const vals = angleMode === 'DEG' ? row.deg : row.rad;
                const fmtCell = (v: number | null) => (v === null ? 'غير معرف' : fmtNum(v, rounding));
                return (
                  <tr
                    key={row.n}
                    onClick={() => {
                      setMode('ratios');
                      setV1(String(row.n));
                    }}
                    className="cursor-pointer hover:bg-sky-50/70 dark:hover:bg-sky-950/30 transition-colors"
                  >
                    <td className="px-3 py-2 font-bold text-sky-600 dark:text-sky-400">
                      {row.n}{angleMode === 'DEG' ? '°' : ''}
                    </td>
                    <td className="px-3 py-2">{fmtNum(vals.sin, rounding)}</td>
                    <td className="px-3 py-2">{fmtNum(vals.cos, rounding)}</td>
                    <td className="px-3 py-2">{fmtCell(vals.tan)}</td>
                    <td className="px-3 py-2">{fmtCell(vals.csc)}</td>
                    <td className="px-3 py-2">{fmtCell(vals.sec)}</td>
                    <td className="px-3 py-2">{fmtCell(vals.cot)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <LawStrip
        heading="المتطابقات والقوانين المثلثية الكاملة"
        laws={[
          {
            title: 'المتطابقات الفيثاغورية',
            formula: 'sin²θ + cos²θ = 1  |  1 + tan²θ = sec²θ',
            note: 'تُشتق مباشرة من معادلة دائرة الوحدة x² + y² = 1.',
          },
          {
            title: 'قانون الجيوب وجيب التمام',
            formula: 'a/sinA = b/sinB = c/sinC = 2R  |  c² = a²+b²-2ab·cosC',
            note: 'لحل أي مثلث عام وإيجاد نصف قطر الدائرة المحيطة R.',
          },
          {
            title: 'متطابقات ضعف الزاوية',
            formula: 'sin(2θ) = 2sinθcosθ  |  cos(2θ) = cos²θ - sin²θ',
            note: 'أساسية في تبسيط التكاملات المثلثية وحل المعادلات.',
          },
        ]}
      />
    </div>
  );
};
