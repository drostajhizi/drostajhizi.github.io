import React, { useEffect, useState } from 'react';
import { Printer, Timer } from 'lucide-react';
import type { RoundingMode } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';

interface ExtrasModuleProps {
  rounding: RoundingMode;
}

type UnitCategory = 'length' | 'area' | 'mass' | 'speed' | 'temp';

const UNIT_DEFS: Record<
  Exclude<UnitCategory, 'temp'>,
  Array<{ id: string; label: string; toBase: number }>
> = {
  length: [
    { id: 'm', label: 'متر (m)', toBase: 1 },
    { id: 'km', label: 'كيلومتر (km)', toBase: 1000 },
    { id: 'cm', label: 'سنتيمتر (cm)', toBase: 0.01 },
    { id: 'mm', label: 'مليمتر (mm)', toBase: 0.001 },
    { id: 'mi', label: 'ميل (mi)', toBase: 1609.344 },
    { id: 'ft', label: 'قدم (ft)', toBase: 0.3048 },
    { id: 'in', label: 'بوصة (in)', toBase: 0.0254 },
  ],
  area: [
    { id: 'm2', label: 'متر مربع (m²)', toBase: 1 },
    { id: 'km2', label: 'كيلومتر مربع (km²)', toBase: 1e6 },
    { id: 'ha', label: 'هكتار (ha)', toBase: 10000 },
    { id: 'acre', label: 'فدان (Acre)', toBase: 4046.856 },
    { id: 'ft2', label: 'قدم مربع (ft²)', toBase: 0.092903 },
  ],
  mass: [
    { id: 'kg', label: 'كيلوجرام (kg)', toBase: 1 },
    { id: 'g', label: 'جرام (g)', toBase: 0.001 },
    { id: 't', label: 'طن متري (t)', toBase: 1000 },
    { id: 'lb', label: 'رطل (lb)', toBase: 0.453592 },
    { id: 'oz', label: 'أونصة (oz)', toBase: 0.0283495 },
  ],
  speed: [
    { id: 'ms', label: 'متر / ثانية (m/s)', toBase: 1 },
    { id: 'kmh', label: 'كم / ساعة (km/h)', toBase: 1 / 3.6 },
    { id: 'mph', label: 'ميل / ساعة (mph)', toBase: 0.44704 },
    { id: 'kn', label: 'عقدة بحرية (knot)', toBase: 0.514444 },
  ],
};

const TEMP_UNITS = [
  { id: 'C', label: 'مئوية (°C)' },
  { id: 'F', label: 'فهرنهايت (°F)' },
  { id: 'K', label: 'كلفن (K)' },
];

export const ExtrasModule: React.FC<ExtrasModuleProps> = ({ rounding }) => {
  // 1. Unit Converter
  const [cat, setCat] = useState<UnitCategory>('length');
  const [uVal, setUVal] = useState('1');
  const [uFrom, setUFrom] = useState('km');
  const [uTo, setUTo] = useState('m');

  const unitList = cat === 'temp' ? TEMP_UNITS : UNIT_DEFS[cat];

  const handleCatChange = (next: UnitCategory) => {
    setCat(next);
    const list = next === 'temp' ? TEMP_UNITS : UNIT_DEFS[next];
    setUFrom(list[0].id);
    setUTo(list[1]?.id || list[0].id);
  };

  const computeUnit = (): number => {
    const v = Number(uVal) || 0;
    if (cat === 'temp') {
      let c = v;
      if (uFrom === 'F') c = ((v - 32) * 5) / 9;
      if (uFrom === 'K') c = v - 273.15;
      if (uTo === 'C') return c;
      if (uTo === 'F') return (c * 9) / 5 + 32;
      return c + 273.15;
    }
    const defs = UNIT_DEFS[cat];
    const f = defs.find((u) => u.id === uFrom)?.toBase || 1;
    const t = defs.find((u) => u.id === uTo)?.toBase || 1;
    return (v * f) / t;
  };

  // 2. Number Base Converter
  const [baseInput, setBaseInput] = useState('255');
  const [fromBase, setFromBase] = useState<10 | 2 | 8 | 16>(10);
  const parsedInt = parseInt(baseInput.trim(), fromBase);
  const validBase = !Number.isNaN(parsedInt);

  // 3. Speed Math Challenge (4 levels + live timer bar + feedback animation)
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced' | 'olympiad'>('intermediate');
  const [quiz, setQuiz] = useState(() => createQuestion('intermediate'));
  const [userAns, setUserAns] = useState('');
  const [quizStatus, setQuizStatus] = useState<string | null>(null);
  const [quizState, setQuizState] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [streak, setStreak] = useState(0);
  const [timerSec, setTimerSec] = useState(20);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimerSec((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // 4. Printable Worksheet Generator
  const [wsTopic, setWsTopic] = useState<'algebra' | 'calculus' | 'geometry' | 'arithmetic'>('algebra');
  const [wsCount, setWsCount] = useState(6);
  const [showKey, setShowKey] = useState(false);
  const [worksheet, setWorksheet] = useState<Array<{ q: string; a: string }>>(() =>
    buildWorksheet('algebra', 6)
  );

  function buildWorksheet(topic: 'algebra' | 'calculus' | 'geometry' | 'arithmetic', count: number) {
    const list: Array<{ q: string; a: string }> = [];
    for (let i = 0; i < count; i++) {
      if (topic === 'arithmetic') {
        const a = Math.floor(Math.random() * 45) + 12;
        const b = Math.floor(Math.random() * 19) + 4;
        list.push({ q: `احسب ناتج:  ${a} × ${b} + ${a - b}`, a: String(a * b + (a - b)) });
      } else if (topic === 'algebra') {
        const x = Math.floor(Math.random() * 9) + 2;
        const m = Math.floor(Math.random() * 6) + 2;
        const c = Math.floor(Math.random() * 14) + 1;
        list.push({ q: `أوجد قيمة x في المعادلة:  ${m}x + ${c} = ${m * x + c}`, a: `x = ${x}` });
      } else if (topic === 'calculus') {
        const a = Math.floor(Math.random() * 7) + 2;
        const p = Math.floor(Math.random() * 5) + 2;
        list.push({
          q: `أوجد المشتقة الأولى f'(${p}) للدالة f(x) = ${a}x² + ${a + 1}x`,
          a: `f'(${p}) = ${2 * a * p + (a + 1)}`,
        });
      } else {
        const r = Math.floor(Math.random() * 10) + 3;
        const h = Math.floor(Math.random() * 10) + 4;
        list.push({
          q: `مثلث قاعدته ${r} سم وارتفاعه ${h} سم، احسب مساحته.`,
          a: `${(r * h) / 2} سم²`,
        });
      }
    }
    return list;
  }

  function createQuestion(diff: 'beginner' | 'intermediate' | 'advanced' | 'olympiad') {
    if (diff === 'beginner') {
      const a = Math.floor(Math.random() * 20) + 5;
      const b = Math.floor(Math.random() * 15) + 3;
      return { text: `${a} × ${b} = ?`, ans: a * b, law: 'الضرب الذهني السريع' };
    }
    if (diff === 'intermediate') {
      const x = Math.floor(Math.random() * 12) + 2;
      const m = Math.floor(Math.random() * 5) + 2;
      const c = Math.floor(Math.random() * 15) + 1;
      return { text: `أوجد x:  ${m}x + ${c} = ${m * x + c}`, ans: x, law: 'x = (R - c) / m' };
    }
    if (diff === 'advanced') {
      const r = Math.floor(Math.random() * 9) + 2;
      const p = Math.floor(Math.random() * 6) + 2;
      return { text: `أوجد المشتقة عند x = ${p} للدالة f(x) = ${r}x²`, ans: 2 * r * p, law: "f'(x) = 2ax" };
    }
    const n = Math.floor(Math.random() * 6) + 4;
    return { text: `مجموع أول ${n} حدود لمتتالية 2, 4, 6, ... هو؟`, ans: n * (n + 1), law: 'Sₙ = n(n+1)' };
  }

  const checkQuiz = () => {
    const num = Number(userAns);
    if (userAns.trim() === '' || Number.isNaN(num)) return;
    if (num === quiz.ans) {
      setStreak((s) => s + 1);
      setQuizState('ok');
      setQuizStatus(`✅ إجابة صحيحة (${quiz.law})! السلسلة: ${streak + 1}`);
      setQuiz(createQuestion(difficulty));
      setTimerSec(20);
      setUserAns('');
    } else {
      setStreak(0);
      setQuizState('bad');
      setQuizStatus(`❌ غير صحيح — الإجابة الصحيحة هي ${quiz.ans} (${quiz.law})`);
    }
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Universal Unit Converter */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            محول الوحدات الفيزيائية والهندسية
          </h3>
          <div className="space-y-3">
            <select
              value={cat}
              onChange={(e) => handleCatChange(e.target.value as UnitCategory)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium"
            >
              <option value="length">الطول والمسافة (Length)</option>
              <option value="area">المساحة (Area)</option>
              <option value="mass">الكتلة والوزن (Mass)</option>
              <option value="speed">السرعة (Speed)</option>
              <option value="temp">درجة الحرارة (°C / °F / K)</option>
            </select>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="number"
                step="any"
                value={uVal}
                onChange={(e) => setUVal(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
              />
              <select
                value={uFrom}
                onChange={(e) => setUFrom(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-medium"
              >
                {unitList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
              <select
                value={uTo}
                onChange={(e) => setUTo(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-medium"
              >
                {unitList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div
              dir="ltr"
              className="rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/25 p-4 text-center font-math text-lg font-bold text-sky-700 dark:text-sky-300 tabular-nums"
            >
              {uVal || 0} {uFrom} = {fmtNum(computeUnit(), rounding)} {uTo}
            </div>

            {cat !== 'temp' && (
              <div className="space-y-1.5 pt-2">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  مقارنة بصرية مع بقية وحدات الفئة:
                </div>
                {UNIT_DEFS[cat].slice(0, 4).map((u) => {
                  const baseVal = (Number(uVal) || 0) * (UNIT_DEFS[cat].find((d) => d.id === uFrom)?.toBase || 1);
                  const valInUnit = baseVal / u.toBase;
                  const pct = Math.min(100, Math.max(8, Math.log10(Math.abs(valInUnit) + 1) * 20));
                  return (
                    <div key={u.id} className="flex items-center gap-2 text-[11px]">
                      <span className="w-12 font-math font-semibold text-slate-600 dark:text-slate-300">{u.id}</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${pct}%` }} />
                      </div>
                      <span dir="ltr" className="w-24 text-end font-math text-slate-600 dark:text-slate-300 tabular-nums">
                        {fmtNum(valInUnit, rounding)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Number Base Converter */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            محول الأنظمة العددية (DEC / BIN / OCT / HEX)
          </h3>
          <div className="grid grid-cols-3 gap-2.5 mb-4">
            <input
              type="text"
              dir="ltr"
              value={baseInput}
              onChange={(e) => setBaseInput(e.target.value)}
              className="col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 font-math text-sm"
            />
            <select
              value={fromBase}
              onChange={(e) => setFromBase(Number(e.target.value) as 10 | 2 | 8 | 16)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 font-math text-xs font-semibold"
            >
              <option value={10}>DEC (10)</option>
              <option value={2}>BIN (2)</option>
              <option value={8}>OCT (8)</option>
              <option value={16}>HEX (16)</option>
            </select>
          </div>

          <div dir="ltr" className="grid grid-cols-2 gap-2.5 font-math text-xs">
            {[
              { label: 'DEC (10)', val: validBase ? parsedInt.toString(10) : '—' },
              { label: 'BIN (2)', val: validBase ? parsedInt.toString(2) : '—' },
              { label: 'OCT (8)', val: validBase ? parsedInt.toString(8) : '—' },
              { label: 'HEX (16)', val: validBase ? parsedInt.toString(16).toUpperCase() : '—' },
            ].map((b) => (
              <div
                key={b.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2.5"
              >
                <div className="text-[11px] text-slate-500">{b.label}</div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white break-all">
                  {b.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Speed Math Challenge Arena */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              تحدي الذكاء الرياضي السريع (متعدد المستويات)
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-math font-bold text-sky-600 dark:text-sky-400 tabular-nums">
              <Timer className="w-3.5 h-3.5" />
              {timerSec}s
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'beginner' as const, label: 'مبتدئ' },
              { id: 'intermediate' as const, label: 'متوسط' },
              { id: 'advanced' as const, label: 'متقدم' },
              { id: 'olympiad' as const, label: 'أولمبياد' },
            ]).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDifficulty(d.id);
                  setQuiz(createQuestion(d.id));
                  setQuizStatus(null);
                  setQuizState('idle');
                  setTimerSec(20);
                }}
                className={`rounded-lg px-3 py-1 text-xs font-semibold border ${
                  difficulty === d.id
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
          <div
            className={`h-full transition-all duration-1000 ${timerSec <= 5 ? 'bg-rose-500' : 'bg-sky-500'}`}
            style={{ width: `${(timerSec / 20) * 100}%` }}
          />
        </div>

        <div
          className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 text-center font-math text-xl font-bold text-slate-900 dark:text-white mb-4 ${
            quizState === 'ok' ? 'animate-pop-success' : quizState === 'bad' ? 'animate-shake-gentle' : ''
          }`}
        >
          {quiz.text}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="number"
            value={userAns}
            onChange={(e) => setUserAns(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') checkQuiz();
            }}
            placeholder="أدخل إجابتك..."
            className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
          />
          <button
            type="button"
            onClick={checkQuiz}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
          >
            تحقق
          </button>
          <button
            type="button"
            onClick={() => {
              setQuiz(createQuestion(difficulty));
              setQuizStatus(null);
              setQuizState('idle');
              setTimerSec(20);
            }}
            className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
          >
            سؤال جديد
          </button>
        </div>

        {quizStatus && (
          <div className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {quizStatus}
          </div>
        )}
      </div>

      {/* Printable Worksheet & Exam Generator */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              مولد أوراق العمل والاختبارات القابلة للطباعة
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              أنشئ نموذج اختبار تدريبي مع مفتاح الإجابات واطبعه مباشرة أو احفظه كملف PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={wsTopic}
              onChange={(e) => {
                const next = e.target.value as typeof wsTopic;
                setWsTopic(next);
                setWorksheet(buildWorksheet(next, wsCount));
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold"
            >
              <option value="algebra">الجبر والمعادلات</option>
              <option value="calculus">التفاضل والاشتقاق</option>
              <option value="geometry">الهندسة المستوية</option>
              <option value="arithmetic">الحساب السريع</option>
            </select>
            <select
              value={wsCount}
              onChange={(e) => {
                const c = Number(e.target.value);
                setWsCount(c);
                setWorksheet(buildWorksheet(wsTopic, c));
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 font-math text-xs font-semibold"
            >
              <option value={5}>5 أسئلة</option>
              <option value={8}>8 أسئلة</option>
              <option value={12}>12 سؤالاً</option>
            </select>
            <button
              type="button"
              onClick={() => setWorksheet(buildWorksheet(wsTopic, wsCount))}
              className="rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
            >
              توليد نموذج جديد
            </button>
            <button
              type="button"
              onClick={() => setShowKey((k) => !k)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {showKey ? 'إخفاء الإجابات' : 'مفتاح الإجابات'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة / PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {worksheet.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4"
            >
              <div className="text-xs font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                السؤال {idx + 1}
              </div>
              <div className="mt-1 font-math text-sm text-slate-900 dark:text-slate-100">
                {item.q}
              </div>
              {showKey && (
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 font-math text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  الإجابة: {item.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <LawStrip
        title="قوانين التحويل والأنظمة العددية"
        laws={[
          { title: 'تحويل الحرارة', formula: '°F = (9/5)°C + 32  |  K = °C + 273.15', note: 'التحويل الدقيق بين المئوية والفهرنهايت والكلفن' },
          { title: 'التمثيل الموضعي للأنظمة', formula: '(dₙ...d₀)_b = ∑ dᵢ · bⁱ', note: 'تحويل أي عدد من الأساس الثنائي أو الست عشري إلى العشري' },
        ]}
      />
    </div>
  );
};
