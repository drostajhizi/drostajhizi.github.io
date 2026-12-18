import React, { useState } from 'react';
import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';
import { SolutionView } from './SolutionView';

interface HealthModuleProps {
  rounding: RoundingMode;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const HEALTH_LAWS = [
  {
    title: 'مؤشر كتلة الجسم (BMI)',
    formula: 'BMI = Weight(kg) / [ Height(m) ]²',
    note: 'النطاق الطبيعي للبالغين يقع بين 18.5 و 24.9',
  },
  {
    title: 'معادلة ديفين للوزن المثالي',
    formula: 'Male: 50 + 2.3·(h_in - 60)  |  Female: 45.5 + 2.3·(h_in - 60)',
    note: 'تعتمد على الطول بالبوصة (1 بوصة = 2.54 سم)',
  },
  {
    title: 'معدل الأيض الأساسي (Mifflin-St Jeor)',
    formula: 'BMR = 10W + 6.25H - 5A + s  (s = +5 للذكر، -161 للأنثى)',
    note: 'TDEE = BMR × معامل النشاط البدني اليومي',
  },
  {
    title: 'نسبة الدهون التقديرية (Deurenberg)',
    formula: 'BF% = 1.20·BMI + 0.23·Age - 10.8·Sex - 5.4',
    note: 'حيث Sex = 1 للذكر و 0 للأنثى',
  },
];

export const HealthModule: React.FC<HealthModuleProps> = ({
  rounding,
  onRecordHistory,
}) => {
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [age, setAge] = useState('22');
  const [height, setHeight] = useState('172');
  const [weight, setWeight] = useState('68');
  const [activity, setActivity] = useState('1.55');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const calculate = () => {
    setError(null);
    const a = Number(age);
    const h = Number(height);
    const w = Number(weight);
    const act = Number(activity);

    if (a < 5 || a > 120 || h < 80 || h > 250 || w < 15 || w > 350) {
      setError('يرجى إدخال قيم منطقية للعمر والطول والوزن.');
      return;
    }

    const hMeters = h / 100;
    const bmi = w / (hMeters * hMeters);
    const bmiClass =
      bmi < 18.5
        ? 'نحافة (Underweight)'
        : bmi < 25
          ? 'وزن صحي مثالي (Normal)'
          : bmi < 30
            ? 'زيادة وزن (Overweight)'
            : 'سمنة (Obese)';

    const hInches = h / 2.54;
    const devine = gender === 'male' ? 50 + 2.3 * (hInches - 60) : 45.5 + 2.3 * (hInches - 60);
    const robinson = gender === 'male' ? 52 + 1.9 * (hInches - 60) : 49 + 1.7 * (hInches - 60);
    const healthyMin = 18.5 * hMeters * hMeters;
    const healthyMax = 24.9 * hMeters * hMeters;

    // Mifflin-St Jeor BMR
    const bmr =
      gender === 'male'
        ? 10 * w + 6.25 * h - 5 * a + 5
        : 10 * w + 6.25 * h - 5 * a - 161;
    const tdee = bmr * act;

    // Deurenberg body fat %
    const sexFlag = gender === 'male' ? 1 : 0;
    const bodyFat = 1.2 * bmi + 0.23 * a - 10.8 * sexFlag - 5.4;
    const waterLiters = w * 0.033;

    const res: SolutionResult = {
      banner: `الوزن المثالي (Devine): ${fmtNum(devine, rounding)} كجم  |  BMI = ${fmtNum(bmi, rounding)} (${bmiClass})`,
      metrics: [
        { label: 'مؤشر الكتلة BMI', value: fmtNum(bmi, rounding) },
        { label: 'الأيض الأساسي BMR', value: `${fmtNum(bmr, '0')} kcal` },
        { label: 'السعرات اليومية TDEE', value: `${fmtNum(tdee, '0')} kcal` },
        { label: 'الماء اليومي المقترح', value: `${fmtNum(waterLiters, '1')} L` },
      ],
      steps: [
        {
          title: 'النطاق الصحي للوزن (BMI 18.5 – 24.9)',
          detail: `من ${fmtNum(healthyMin, rounding)} كجم إلى ${fmtNum(healthyMax, rounding)} كجم (الفرق عن ديفين: ${fmtNum(w - devine, rounding)} كجم)`,
        },
        {
          title: 'معادلات الوزن المثالي الطبية',
          detail: `Devine = ${fmtNum(devine, rounding)} كجم | Robinson = ${fmtNum(robinson, rounding)} كجم`,
        },
        {
          title: 'السعرات الحرارية ونسبة الدهون التقديرية',
          detail: `BMR (Mifflin-St Jeor) = ${fmtNum(bmr, '0')} سعرة | TDEE (مع النشاط ×${act}) = ${fmtNum(tdee, '0')} سعرة | نسبة الدهون ≈ ${fmtNum(Math.max(3, bodyFat), rounding)}%`,
        },
      ],
    };
    setSolution(res);
    onRecordHistory('الوزن المثالي والصحة', `${h}cm / ${w}kg / ${a}y`, res.banner);
  };

  const liveH = Math.max(80, Math.min(250, Number(height) || 172));
  const liveW = Math.max(15, Math.min(350, Number(weight) || 68));
  const liveA = Math.max(5, Math.min(120, Number(age) || 22));
  const liveAct = Number(activity) || 1.55;
  const liveHm = liveH / 100;
  const liveBmi = liveW / (liveHm * liveHm);
  const bmiPct = Math.max(0, Math.min(100, ((liveBmi - 12) / (40 - 12)) * 100));
  const healthyMin = 18.5 * liveHm * liveHm;
  const healthyMax = 24.9 * liveHm * liveHm;
  const liveBmr = gender === 'male' ? 10 * liveW + 6.25 * liveH - 5 * liveA + 5 : 10 * liveW + 6.25 * liveH - 5 * liveA - 161;
  const liveTdee = liveBmr * liveAct;

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              الجنس
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm"
            >
              <option value="male">ذكر (Male)</option>
              <option value="female">أنثى (Female)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              العمر (سنة)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              الطول (سم)
            </label>
            <input
              type="number"
              min={80}
              max={250}
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              الوزن (كجم)
            </label>
            <input
              type="number"
              min={15}
              max={350}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 font-math text-sm"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            مستوى النشاط البدني
          </label>
          <select
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm"
          >
            <option value="1.2">خامل (عمل مكتبي / دراسة بدون رياضة)</option>
            <option value="1.375">نشاط خفيف (1–3 أيام أسبوعياً)</option>
            <option value="1.55">نشاط متوسط (3–5 أيام أسبوعياً)</option>
            <option value="1.725">نشاط عالٍ (6–7 أيام أسبوعياً)</option>
            <option value="1.9">نشاط رياضي مكثف جداً</option>
          </select>
        </div>

        {/* Live Visual BMI Spectrum & Caloric Gauge */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              <span>مؤشر الكتلة البياني (BMI Spectrum)</span>
              <span className="font-math text-sky-600 dark:text-sky-400 tabular-nums">
                {liveBmi.toFixed(1)} kg/m²
              </span>
            </div>
            <div className="relative h-4 rounded-full overflow-hidden flex">
              <div className="h-full bg-sky-400" style={{ width: '23.2%' }} title="Underweight <18.5" />
              <div className="h-full bg-emerald-500" style={{ width: '23.2%' }} title="Normal 18.5-25" />
              <div className="h-full bg-amber-400" style={{ width: '17.8%' }} title="Overweight 25-30" />
              <div className="h-full bg-rose-500" style={{ width: '35.8%' }} title="Obese >30" />
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-slate-900 dark:bg-white shadow-sm transition-all duration-300"
                style={{ left: `calc(${bmiPct}% - 3px)` }}
              />
            </div>
            <div dir="ltr" className="mt-1.5 flex justify-between text-[10px] font-math text-slate-500 dark:text-slate-400">
              <span>12</span>
              <span>18.5</span>
              <span>25</span>
              <span>30</span>
              <span>40</span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              الوزن الصحي المقترح لطولك: {healthyMin.toFixed(1)} – {healthyMax.toFixed(1)} كجم
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              توزيع السعرات الحرارية اليومية (kcal)
            </div>
            {[
              { label: 'الأيض الأساسي (BMR)', val: liveBmr, max: 3500, color: 'bg-sky-500' },
              { label: 'إجمالي الطاقة اليومي (TDEE)', val: liveTdee, max: 3500, color: 'bg-emerald-500' },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                  <span>{bar.label}</span>
                  <span className="font-math font-semibold text-slate-800 dark:text-slate-200">
                    {Math.round(bar.val)} kcal
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${bar.color} transition-all duration-300`}
                    style={{ width: `${Math.min(100, (bar.val / bar.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={calculate}
            className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
          >
            حساب الوزن المثالي والمؤشرات الطبية
          </button>
        </div>

        <SolutionView solution={solution} error={error} />
      </div>

      <LawStrip title="القوانين الطبية والصحية المعتمدة" laws={HEALTH_LAWS} />
    </div>
  );
};
