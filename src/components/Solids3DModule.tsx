import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCw } from 'lucide-react';
import type { RoundingMode, Solid3DType, SolutionResult } from '../types/math';
import { calculate3DSolidResult, draw3DSolidCanvas } from '../utils/geometryEngine';
import { SolutionView } from './SolutionView';
import { LawStrip } from './LawStrip';

interface Solids3DModuleProps {
  rounding: RoundingMode;
  isDark: boolean;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

export const Solids3DModule: React.FC<Solids3DModuleProps> = ({
  rounding,
  isDark,
  onRecordHistory,
}) => {
  const [type, setType] = useState<Solid3DType>('cube');
  const [a, setA] = useState('5');
  const [b, setB] = useState('8');
  const [c, setC] = useState('4');
  const [rot, setRot] = useState({ x: 0.45, y: 0.6 });
  const [autoSpin, setAutoSpin] = useState(true);
  const [solution, setSolution] = useState<SolutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    if (!autoSpin) return;
    let frame = 0;
    const tick = () => {
      setRot((prev) => ({ x: prev.x, y: prev.y + 0.012 }));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [autoSpin]);

  useEffect(() => {
    if (canvasRef.current) {
      draw3DSolidCanvas(
        canvasRef.current,
        type,
        rot.x,
        rot.y,
        Number(a) || 1,
        Number(b) || 1,
        Number(c) || 1,
        isDark
      );
    }
  }, [type, rot, a, b, c, isDark]);

  const handleCalculate = () => {
    setError(null);
    try {
      const res = calculate3DSolidResult(
        type,
        Number(a) || 0,
        Number(b) || 0,
        Number(c) || 0,
        rounding
      );
      setSolution(res);
      onRecordHistory('هندسة 3D', type, res.banner);
    } catch (err) {
      setSolution(null);
      setError(err instanceof Error ? err.message : 'تحقق من الأبعاد');
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `mathpro-3d-${type}-${Date.now()}.png`;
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
                اختر المجسم الفراغي 3D
              </label>
              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value as Solid3DType);
                  setSolution(null);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium"
              >
                <option value="cube">مكعب (Cube)</option>
                <option value="box">متوازي مستطيلات (Rectangular Prism)</option>
                <option value="sphere">كرة (Sphere)</option>
                <option value="cylinder">أسطوانة دائرية قائمة (Cylinder)</option>
                <option value="cone">مخروط دائري قائم (Cone)</option>
                <option value="pyramid">هرم رباعي منتظم (Square Pyramid)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  {type === 'sphere' || type === 'cylinder' || type === 'cone'
                    ? 'نصف القطر (r)'
                    : type === 'box'
                      ? 'الطول (l)'
                      : 'طول الضلع (a)'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={a}
                  onChange={(e) => setA(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                />
              </div>

              {type !== 'cube' && type !== 'sphere' && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    {type === 'box' ? 'العرض (w)' : 'الارتفاع (h)'}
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

              {type === 'box' && (
                <div>
                  <label className="block text-xs text-slate-500 mb-1">الارتفاع (h)</label>
                  <input
                    type="number"
                    step="any"
                    value={c}
                    onChange={(e) => setC(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-math text-sm"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCalculate}
              className="flex-1 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
            >
              احسب الحجم والمساحات
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                autoSpin
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{autoSpin ? 'إيقاف الدوران' : 'تدوير تلقائي'}</span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Viewport */}
        <div className="lg:col-span-6 relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[340px]">
          <canvas
            ref={canvasRef}
            onMouseDown={(e) => {
              setAutoSpin(false);
              dragRef.current = { active: true, x: e.clientX, y: e.clientY };
            }}
            onMouseUp={() => {
              dragRef.current.active = false;
            }}
            onMouseLeave={() => {
              dragRef.current.active = false;
            }}
            onMouseMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.x;
              const dy = e.clientY - dragRef.current.y;
              dragRef.current = { active: true, x: e.clientX, y: e.clientY };
              setRot((prev) => ({ x: prev.x + dy * 0.01, y: prev.y + dx * 0.01 }));
            }}
            className="w-full h-full block min-h-[340px] cursor-grab active:cursor-grabbing"
          />
          <div className="absolute top-3 start-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 pointer-events-none">
            اسحب بالماوس لتدوير المجسم 3D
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
        heading="قوانين الحجم والمساحة السطحية للمجسمات 3D"
        laws={[
          {
            title: 'المكعب ومتوازي المستطيلات',
            formula: 'V_cube = a³  |  V_box = l·w·h  |  D = √(l²+w²+h²)',
            note: 'القطر الفراغي يربط بين رأسين متقابلين عبر قلب المجسم.',
          },
          {
            title: 'الكرة والأسطوانة',
            formula: 'V_sphere = (4/3)πr³ , A = 4πr²  |  V_cyl = πr²h',
            note: 'المساحة الجانبية للأسطوانة هي محيط القاعدة × الارتفاع = 2πrh.',
          },
          {
            title: 'المخروط والهرم الرباعي',
            formula: 'V_cone = (1/3)πr²h  |  V_pyr = (1/3)a²h',
            note: 'حجم المخروط أو الهرم يساوي ثلث حجم الأسطوانة أو المنشور المشترك معه بالقاعدة والارتفاع.',
          },
        ]}
      />
    </div>
  );
};
