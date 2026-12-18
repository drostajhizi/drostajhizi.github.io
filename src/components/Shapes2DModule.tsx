import React, { useEffect, useRef, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { RoundingMode, Shape2DType, SolutionResult } from '../types/math';
import { calculate2DShapeResult, draw2DShapeCanvas } from '../utils/geometryEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface Shapes2DModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

const SHAPE_OPTIONS: Array<{ id: Shape2DType; label: string }> = [
  { id: 'triangle_sss', label: 'مثلث (بمعلومية الأضلاع الثلاثة + الزوايا)' },
  { id: 'triangle_bh', label: 'مثلث (القاعدة والارتفاع)' },
  { id: 'circle', label: 'دائرة وقطاع دائري' },
  { id: 'rectangle', label: 'مستطيل (الطول والعرض والقطر)' },
  { id: 'square', label: 'مربع (الضلع والقطر)' },
  { id: 'trapezoid', label: 'شبه منحرف (القاعدتان والارتفاع)' },
  { id: 'rhombus', label: 'معين (القطران والزوايا)' },
  { id: 'parallelogram', label: 'متوازي أضلاع (ضلعان وزاوية)' },
  { id: 'polygon', label: 'مضلع منتظم (n ضلعاً)' },
  { id: 'ellipse', label: 'قطع ناقص / بيضاوي' },
];

export const Shapes2DModule: React.FC<Shapes2DModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [type, setType] = useState<Shape2DType>('triangle_sss');
  const [a, setA] = useState('5');
  const [b, setB] = useState('6');
  const [c, setC] = useState('7');
  const [n, setN] = useState('6');
  const [angle, setAngle] = useState('60');
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [animSpin, setAnimSpin] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const parsedInputs = {
    a: Number(a) || 1,
    b: Number(b) || 1,
    c: Number(c) || 1,
    n: Number(n) || 6,
    angle: Number(angle) || 60,
  };

  useEffect(() => {
    if (!animSpin) return;
    let frame = 0;
    const tick = () => {
      setAngle((prev) => String(((Number(prev) || 0) + 1) % 360));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animSpin]);

  useEffect(() => {
    if (canvasRef.current) {
      draw2DShapeCanvas(canvasRef.current, type, parsedInputs, isDark);
    }
  });

  const handleCalculate = () => {
    setError(null);
    try {
      const res = calculate2DShapeResult(type, parsedInputs, rounding);
      setSolution(res);
      onRecordHistory('هندسة 2D', SHAPE_OPTIONS.find((s) => s.id === type)?.label || type, res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من الأبعاد المدخلة');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-shape-${type}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                اختر الشكل الهندسي
              </label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as Shape2DType);
                  setSolution(null);
                  setError(null);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium"
              >
                {SHAPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {type === 'circle'
                    ? 'نصف القطر (r)'
                    : type === 'triangle_bh'
                      ? 'القاعدة (b)'
                      : type === 'trapezoid'
                        ? 'القاعدة العليا (a)'
                        : type === 'rhombus'
                          ? 'القطر الأول (d₁)'
                          : type === 'ellipse'
                            ? 'نصف المحور الأكبر (a)'
                            : type === 'polygon'
                              ? 'طول الضلع (a)'
                              : 'الضلع / البعد الأول (a)'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={a}
                  onChange={(e) => setA(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                />
              </div>

              {type !== 'square' && type !== 'circle' && type !== 'polygon' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {type === 'triangle_bh'
                      ? 'الارتفاع (h)'
                      : type === 'trapezoid'
                        ? 'القاعدة السفلى (b)'
                        : type === 'rhombus'
                          ? 'القطر الثاني (d₂)'
                          : type === 'ellipse'
                            ? 'نصف المحور الأصغر (b)'
                            : 'الضلع / العرض (b)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={b}
                    onChange={(e) => setB(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              )}

              {(type === 'triangle_sss' || type === 'trapezoid') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {type === 'triangle_sss' ? 'الضلع الثالث (c)' : 'الارتفاع (h)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={c}
                    onChange={(e) => setC(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              )}

              {type === 'polygon' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    عدد الأضلاع (n ≥ 3)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={100}
                    value={n}
                    onChange={(e) => setN(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              )}

              {(type === 'circle' || type === 'parallelogram') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    الزاوية بالدرجات (θ°)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={angle}
                    onChange={(e) => setAngle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCalculate}
              className="flex-1 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              حساب المساحة والمحيط والزوايا
            </button>
            {(type === 'circle' || type === 'parallelogram') && (
              <button
                type="button"
                onClick={() => setAnimSpin((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {animSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{animSpin ? 'إيقاف الزاوية' : 'تحريك الزاوية'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Geometric Canvas */}
        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[320px]">
          <canvas ref={canvasRef} className="w-full h-full block min-h-[320px]" />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            معاينة هندسية حية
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

      <SolutionView solution={solution} error={error} />

      <LawStrip
        heading="قوانين الأشكال الهندسية المستوية"
        laws={[
          {
            title: 'مساحة المثلث (هيرون)',
            formula: 's = (a+b+c)/2  |  Area = √(s(s-a)(s-b)(s-c))',
            note: 'تُحسب المساحة مباشرة من الأضلاع الثلاثة دون الحاجة للارتفاع.',
          },
          {
            title: 'القطاع الدائري والقطع الناقص',
            formula: 'A_sec = (θ°/360°)πr²  |  A_ellipse = π·a·b',
            note: 'طول القوس يساوي (θ°/360°) × 2πr.',
          },
          {
            title: 'المضلع المنتظم ذو n أضلاع',
            formula: 'Angle = (n - 2)×180° / n  |  Area = ½ × P × Apothem',
            note: 'مجموع الزوايا الخارجية لأي مضلع محدب يساوي دائماً 360°.',
          },
        ]}
      />
    </div>
  );
};
