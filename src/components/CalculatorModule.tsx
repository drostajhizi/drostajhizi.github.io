import React, { useEffect, useState } from 'react';
import { Check, Copy, Delete, RotateCcw, Trash2 } from 'lucide-react';
import type { AngleMode, CalcTapeItem, RoundingMode } from '../types/math';
import { decimalToFraction } from '../utils/mathEngine';
import {
  evaluateExpressionHP,
  formatHP,
  HP,
  type HPDecimal,
} from '../utils/highPrecisionEngine';
import { LawStrip } from './LawStrip';

interface CalculatorModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const CalculatorModule: React.FC<CalculatorModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [inverseMode, setInverseMode] = useState(false);
  const [precisionDigits, setPrecisionDigits] = useState<15 | 30 | 50>(30);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [ansHp, setAnsHp] = useState<HPDecimal>(() => new HP(0));
  const [memoryHp, setMemoryHp] = useState<HPDecimal>(() => new HP(0));
  const [tape, setTape] = useState<CalcTapeItem[]>([]);
  const [copiedRes, setCopiedRes] = useState(false);

  const ansNum = ansHp.toNumber();
  const fractionForm =
    !error &&
    justEvaluated &&
    Number.isFinite(ansNum) &&
    !ansHp.isInteger() &&
    ansHp.abs().gt('1e-12') &&
    ansHp.abs().lt(1e9)
      ? decimalToFraction(ansNum)
      : null;

  useEffect(() => {
    if (justEvaluated && !error && ansHp.isFinite()) {
      setResult(formatHP(ansHp, rounding, precisionDigits));
    }
  }, [rounding, precisionDigits, justEvaluated, error, ansHp]);

  const exprHasTrig = /(?:^|[^a-zA-Z])(?:a?(?:sin|cos|tan|csc|cosec|sec|cot))(?![a-zA-Z])/i.test(
    expr
  );

  const showsPiInDegWarning =
    angleMode === 'DEG' &&
    /(?:^|[^a-zA-Z])(?:a?(?:sin|cos|tan|csc|cosec|sec|cot))\s*\([^)]*(?:pi|π)/i.test(expr);

  const balanceParens = (raw: string) => {
    const clean = raw.trim().replace(/=+$/, '');
    const openCount = (clean.match(/\(/g) || []).length;
    const closeCount = (clean.match(/\)/g) || []).length;
    return openCount > closeCount ? clean + ')'.repeat(openCount - closeCount) : clean;
  };

  const counterpartReadout = (() => {
    if (error || !justEvaluated || !expr.trim() || !exprHasTrig) return null;
    const altMode: AngleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    try {
      const altVal = evaluateExpressionHP(balanceParens(expr), { ans: ansHp }, altMode);
      return {
        mode: altMode,
        text: formatHP(altVal, rounding, precisionDigits),
      };
    } catch (altErr) {
      return {
        mode: altMode,
        text: altErr instanceof Error ? altErr.message : 'غير معرف',
      };
    }
  })();

  const evaluateWithMode = (rawExpr: string, targetMode: AngleMode, recordTape: boolean) => {
    if (!rawExpr.trim()) return;
    const balanced = balanceParens(rawExpr);
    if (balanced !== expr) setExpr(balanced);
    try {
      const value = evaluateExpressionHP(balanced, { ans: ansHp }, targetMode);
      const formatted = formatHP(value, rounding, precisionDigits);
      setAnsHp(value);
      setResult(formatted);
      setError(null);
      setJustEvaluated(true);

      if (recordTape) {
        const item: CalcTapeItem = {
          id: String(Date.now()),
          expr: balanced,
          result: formatted,
          angleMode: targetMode,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setTape((prev) => [item, ...prev].slice(0, 40));
        onRecordHistory('الآلة الحاسبة', balanced, formatted);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'صيغة غير صالحة');
    }
  };

  const append = (token: string) => {
    setError(null);
    const continuesResult =
      token === '+' ||
      token === '-' ||
      token === '*' ||
      token === '/' ||
      token === '^' ||
      token === '!' ||
      token === '%' ||
      token === '°' ||
      token === '^2';
    setExpr((prev) => (justEvaluated && !continuesResult ? token : prev + token));
    setJustEvaluated(false);
  };

  const handleBackspace = () => {
    setError(null);
    setJustEvaluated(false);
    setExpr((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setJustEvaluated(false);
    setExpr('');
    setResult('0');
  };

  const handleEvaluate = () => {
    evaluateWithMode(expr, angleMode, true);
  };

  const handleToggleAngleMode = (targetMode?: AngleMode) => {
    const next = targetMode ?? (angleMode === 'DEG' ? 'RAD' : 'DEG');
    if (next === angleMode) return;
    setAngleMode(next);
    if (expr.trim() && (justEvaluated || error !== null || result !== '0')) {
      evaluateWithMode(expr, next, false);
    }
  };

  // Full keyboard support while Calculator is active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (/^[0-9a-zA-Z.+\-*/^()%!° ]$/.test(e.key)) {
        e.preventDefault();
        append(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const memAction = (op: 'MC' | 'MR' | 'M+' | 'M-') => {
    if (op === 'MC') {
      setMemoryHp(new HP(0));
      return;
    }
    if (op === 'MR') {
      append(formatHP(memoryHp, rounding, precisionDigits));
      return;
    }
    try {
      const currentHp = justEvaluated
        ? ansHp
        : expr.trim()
          ? evaluateExpressionHP(balanceParens(expr), { ans: ansHp }, angleMode)
          : new HP(result || 0);
      if (op === 'M+') setMemoryHp((m) => m.plus(currentHp));
      if (op === 'M-') setMemoryHp((m) => m.minus(currentHp));
    } catch {
      // ignore invalid expression on M+/M-
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Main Scientific Calculator Panel */}
      <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 sm:p-6 min-w-0">
        {/* Instrument Readout */}
        <div
          dir="ltr"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#070B14] px-3.5 py-3 sm:px-5 sm:py-4 text-left"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-math text-slate-400 mb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleAngleMode()}
                className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-300 hover:bg-sky-500/25 transition-colors"
              >
                {angleMode === 'DEG' ? 'DEG (درجات)' : 'RAD (راديان)'}
              </button>
              <button
                type="button"
                onClick={() => setInverseMode((v) => !v)}
                className={`rounded border px-2 py-0.5 font-semibold transition-colors ${
                  inverseMode
                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                    : 'border-slate-700 bg-slate-800 text-slate-300'
                }`}
              >
                2nd
              </button>
              {!memoryHp.isZero() && (
                <span className="text-emerald-400 font-semibold tabular-nums">
                  M = {formatHP(memoryHp, rounding, 12)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {([15, 30, 50] as const).map((digits) => (
                <button
                  key={digits}
                  type="button"
                  onClick={() => setPrecisionDigits(digits)}
                  className={`rounded border px-1.5 py-0.5 font-semibold transition-colors ${
                    precisionDigits === digits
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {digits}d
                </button>
              ))}
              <span className="text-slate-500">· 80d engine</span>
            </div>
          </div>

          <input
            type="text"
            value={expr}
            onChange={(e) => {
              setError(null);
              setJustEvaluated(false);
              setExpr(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === '=') {
                e.preventDefault();
                handleEvaluate();
              }
            }}
            placeholder="0"
            aria-label="Mathematical expression"
            className="w-full bg-transparent font-math text-base text-slate-300 placeholder:text-slate-600 focus:outline-none"
          />

          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="font-math text-2xl sm:text-4xl font-bold text-white tabular-nums break-all">
              {error ? (
                <span className="text-base font-medium text-rose-400">{error}</span>
              ) : (
                result
              )}
            </div>
            {!error && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(result);
                    setCopiedRes(true);
                    setTimeout(() => setCopiedRes(false), 1400);
                  } catch {
                    // ignore
                  }
                }}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
              >
                {copiedRes ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedRes ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            )}
          </div>
          {fractionForm && (
            <div className="mt-1.5 font-math text-xs text-sky-400 tabular-nums">
              ≈ Fraction: {fractionForm}
            </div>
          )}
          {counterpartReadout && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-800/60 px-3 py-1.5 font-math text-xs text-slate-300 tabular-nums">
              <span className="break-all">
                {counterpartReadout.mode === 'RAD' ? 'RAD (بالراديان)' : 'DEG (بالدرجات)'}:{' '}
                <strong className="text-emerald-400">{counterpartReadout.text}</strong>
              </span>
              <button
                type="button"
                onClick={() => handleToggleAngleMode(counterpartReadout.mode)}
                className="shrink-0 rounded border border-slate-600 px-2 py-0.5 text-[11px] font-semibold text-sky-300 hover:border-sky-500 hover:text-white transition-colors"
              >
                اعتماد {counterpartReadout.mode}
              </button>
            </div>
          )}
          {showsPiInDegWarning && (
            <div dir="rtl" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
              <span>تستخدم π داخل دالة مثلثية والنظام حالياً على الدرجات (DEG).</span>
              <button
                type="button"
                onClick={() => handleToggleAngleMode('RAD')}
                className="shrink-0 rounded border border-amber-400/50 bg-amber-400/20 px-2 py-0.5 font-semibold text-amber-200 hover:bg-amber-400/30"
              >
                تبديل إلى RAD
              </button>
            </div>
          )}
        </div>

        {/* Scientific Constants, Reciprocal Trig & Hyperbolic Quick Row */}
        <div dir="ltr" className="mt-3 flex flex-wrap gap-1.5">
          {[
            {
              label: inverseMode ? 'csc⁻¹' : 'csc',
              token: inverseMode ? 'acsc(' : 'csc(',
            },
            {
              label: inverseMode ? 'sec⁻¹' : 'sec',
              token: inverseMode ? 'asec(' : 'sec(',
            },
            {
              label: inverseMode ? 'cot⁻¹' : 'cot',
              token: inverseMode ? 'acot(' : 'cot(',
            },
            {
              label: inverseMode ? 'sinh⁻¹' : 'sinh',
              token: inverseMode ? 'asinh(' : 'sinh(',
            },
            {
              label: inverseMode ? 'cosh⁻¹' : 'cosh',
              token: inverseMode ? 'acosh(' : 'cosh(',
            },
            {
              label: inverseMode ? 'tanh⁻¹' : 'tanh',
              token: inverseMode ? 'atanh(' : 'tanh(',
            },
            { label: 'log₁₀', token: 'log10(' },
            { label: 'log₂', token: 'log2(' },
            { label: '°', token: '°' },
            { label: 'φ', token: 'phi' },
            { label: 'τ', token: 'tau' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => append(item.token)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1 font-math text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Memory Row */}
        <div dir="ltr" className="mt-3 grid grid-cols-5 gap-2">
          {(['MC', 'MR', 'M+', 'M-'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => memAction(op)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/70 font-math text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {op}
            </button>
          ))}
          <button
            type="button"
            onClick={() => append('ans')}
            className="h-9 rounded-lg border border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/40 font-math text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors"
          >
            ANS
          </button>
        </div>

        {/* Main 5-column Keypad */}
        <div dir="ltr" className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {/* Row 1: Trig & Logs */}
          <button
            type="button"
            onClick={() => append(inverseMode ? 'asin(' : 'sin(')}
            className="calc-btn-sci"
          >
            {inverseMode ? 'sin⁻¹' : 'sin'}
          </button>
          <button
            type="button"
            onClick={() => append(inverseMode ? 'acos(' : 'cos(')}
            className="calc-btn-sci"
          >
            {inverseMode ? 'cos⁻¹' : 'cos'}
          </button>
          <button
            type="button"
            onClick={() => append(inverseMode ? 'atan(' : 'tan(')}
            className="calc-btn-sci"
          >
            {inverseMode ? 'tan⁻¹' : 'tan'}
          </button>
          <button
            type="button"
            onClick={() => append(inverseMode ? '10^(' : 'log(')}
            className="calc-btn-sci"
          >
            {inverseMode ? '10ˣ' : 'log'}
          </button>
          <button
            type="button"
            onClick={() => append(inverseMode ? 'exp(' : 'ln(')}
            className="calc-btn-sci"
          >
            {inverseMode ? 'eˣ' : 'ln'}
          </button>

          {/* Row 2: Roots, Powers, Brackets */}
          <button
            type="button"
            onClick={() => append(inverseMode ? 'cbrt(' : 'sqrt(')}
            className="calc-btn-sci"
          >
            {inverseMode ? '∛x' : '√x'}
          </button>
          <button type="button" onClick={() => append('^')} className="calc-btn-sci">
            xʸ
          </button>
          <button type="button" onClick={() => append('(')} className="calc-btn-sci">
            (
          </button>
          <button type="button" onClick={() => append(')')} className="calc-btn-sci">
            )
          </button>
          <button type="button" onClick={() => append('!')} className="calc-btn-sci">
            n!
          </button>

          {/* Row 3: Constants & Clear */}
          <button type="button" onClick={() => append('pi')} className="calc-btn-sci">
            π
          </button>
          <button type="button" onClick={() => append('e')} className="calc-btn-sci">
            e
          </button>
          <button type="button" onClick={() => append('%')} className="calc-btn-sci">
            %
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-12 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 flex items-center justify-center text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="h-12 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 font-math text-sm font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
          >
            AC
          </button>

          {/* Row 4 */}
          {['7', '8', '9'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className="calc-btn-num">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('/')} className="calc-btn-op">
            ÷
          </button>
          <button type="button" onClick={() => append('abs(')} className="calc-btn-sci">
            |x|
          </button>

          {/* Row 5 */}
          {['4', '5', '6'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className="calc-btn-num">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('*')} className="calc-btn-op">
            ×
          </button>
          <button type="button" onClick={() => append('^2')} className="calc-btn-sci">
            x²
          </button>

          {/* Row 6 */}
          {['1', '2', '3'].map((d) => (
            <button key={d} type="button" onClick={() => append(d)} className="calc-btn-num">
              {d}
            </button>
          ))}
          <button type="button" onClick={() => append('-')} className="calc-btn-op">
            −
          </button>
          <button type="button" onClick={() => append('1/(')} className="calc-btn-sci">
            1/x
          </button>

          {/* Row 7 */}
          <button type="button" onClick={() => append('0')} className="calc-btn-num">
            0
          </button>
          <button type="button" onClick={() => append('.')} className="calc-btn-num">
            .
          </button>
          <button type="button" onClick={() => append('+')} className="calc-btn-op">
            +
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            className="col-span-2 h-12 rounded-xl bg-sky-600 font-math text-lg font-bold text-white hover:bg-sky-700 active:scale-[0.98] transition-all"
          >
            =
          </button>
        </div>
      </div>

      {/* Live Calculation Tape */}
      <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 sm:p-6 min-w-0">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            سجل العمليات الفوري (Tape)
          </h3>
          {tape.length > 0 && (
            <button
              type="button"
              onClick={() => setTape([])}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-500 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح</span>
            </button>
          )}
        </div>

        <div className="mt-4 max-h-[420px] overflow-y-auto space-y-2.5">
          {tape.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
              اضغط = أو Enter لحفظ العملية هنا وإعادة استخدامها بنقرة واحدة.
            </div>
          ) : (
            tape.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => append(item.result)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-start hover:border-sky-400 dark:hover:border-sky-500/50 transition-colors"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span dir="ltr" className="font-math truncate">
                    {item.expr}
                  </span>
                  <span className="shrink-0 ms-2">
                    {item.angleMode} · {item.timestamp}
                  </span>
                </div>
                <div dir="ltr" className="font-math text-base font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  = {item.result}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Tape Visual Magnitude Bars */}
        {tape.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              المخطط النسبي لآخر النتائج
            </div>
            <div className="flex items-end gap-1.5 h-14 rounded-lg bg-slate-50 dark:bg-slate-900/70 px-2.5 py-2 border border-slate-200 dark:border-slate-800">
              {(() => {
                const recent = tape.slice(0, 12).reverse();
                const vals = recent.map((it) => Math.abs(Number(it.result)) || 0);
                const maxV = Math.max(1, ...vals);
                return recent.map((it, idx) => {
                  const pct = Math.max(12, Math.round(((Math.abs(Number(it.result)) || 0) / maxV) * 100));
                  return (
                    <button
                      key={it.id}
                      type="button"
                      title={`${it.expr} = ${it.result}`}
                      onClick={() => append(it.result)}
                      className="flex-1 rounded-t bg-sky-500/80 hover:bg-sky-400 transition-all duration-200"
                      style={{ height: `${pct}%`, opacity: 0.45 + (idx / recent.length) * 0.55 }}
                    />
                  );
                });
              })()}
            </div>
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>دقة داخلية 80 خانة عشرية · يدعم log10 / ln / in / sinh⁻¹</span>
          <button
            type="button"
            onClick={() => {
              setExpr('sin(80)^2 + cos(80)^2');
              setError(null);
              setJustEvaluated(false);
            }}
            className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            <span>مثال</span>
          </button>
        </div>

        <LawStrip
          heading="قوانين الأسس واللوغاريتمات والمثلثات"
          laws={[
            {
              title: 'قوانين الأسس والجذور',
              formula: 'xᵃ · xᵇ = xᵃ⁺ᵇ  |  (xᵃ)ᵇ = xᵃᵇ  |  x⁻¹ = 1/x',
              note: 'أساس تبسيط التعبيرات الجبرية والقوى الكسرية.',
            },
            {
              title: 'قواعد اللوغاريتمات',
              formula: 'log(xy) = log(x) + log(y)  |  log(xⁿ) = n·log(x)',
              note: 'ln يمثل اللوغاريتم الطبيعي للأساس e ≈ 2.71828.',
            },
            {
              title: 'الدوال الزائدية',
              formula: 'sinh(x) = (eˣ - e⁻ˣ)/2  |  cosh²(x) - sinh²(x) = 1',
              note: 'تُستخدم في الهندسة والفيزياء ومقارنة السلاسل.',
            },
          ]}
        />
      </div>

      <style>{`
        .calc-btn-num {
          height: 3rem;
          border-radius: 0.75rem;
          border: 1px solid rgb(226 232 240);
          background-color: rgb(248 250 252);
          font-family: var(--font-mono);
          font-size: 1.05rem;
          font-weight: 600;
          color: rgb(15 23 42);
          transition: all 0.14s ease;
        }
        .dark .calc-btn-num {
          border-color: rgb(30 41 59);
          background-color: rgb(23 32 51);
          color: rgb(248 250 252);
        }
        .calc-btn-num:hover {
          border-color: rgb(2 132 199);
          background-color: rgb(241 245 249);
        }
        .dark .calc-btn-num:hover {
          background-color: rgb(30 41 59);
        }
        .calc-btn-sci {
          height: 3rem;
          border-radius: 0.75rem;
          border: 1px solid rgb(226 232 240);
          background-color: rgb(241 245 249);
          font-family: var(--font-mono);
          font-size: 0.85rem;
          font-weight: 600;
          color: rgb(51 65 85);
          transition: all 0.14s ease;
        }
        .dark .calc-btn-sci {
          border-color: rgb(30 41 59);
          background-color: rgb(15 23 42);
          color: rgb(148 163 184);
        }
        .calc-btn-sci:hover {
          color: rgb(2 132 199);
          border-color: rgb(56 189 248 / 0.5);
        }
        .dark .calc-btn-sci:hover {
          color: rgb(56 189 248);
        }
        .calc-btn-op {
          height: 3rem;
          border-radius: 0.75rem;
          border: 1px solid rgb(186 230 253);
          background-color: rgb(224 242 254);
          font-family: var(--font-mono);
          font-size: 1.2rem;
          font-weight: 700;
          color: rgb(3 105 161);
          transition: all 0.14s ease;
        }
        .dark .calc-btn-op {
          border-color: rgb(7 89 133 / 0.6);
          background-color: rgb(12 74 110 / 0.35);
          color: rgb(56 189 248);
        }
        .calc-btn-op:hover {
          filter: brightness(1.08);
        }
      `}</style>
    </div>
  );
};
