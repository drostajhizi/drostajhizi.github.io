import React, { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { RoundingMode } from '../types/math';
import { fmtNum } from '../utils/mathEngine';
import { LawStrip } from './LawStrip';

interface CurrencyModuleProps {
  rounding: RoundingMode;
}

const CURRENCY_LAWS = [
  {
    title: 'قانون سعر الصرف المتقاطع (Cross Rate)',
    formula: 'Rate(A → B) = Rate(USD → B) / Rate(USD → A)',
    note: 'حساب سعر التحويل بين أي عملتين عبر الدولار الأمريكي كعملة وسيطة',
  },
  {
    title: 'العلاقة العكسية للصرف',
    formula: 'Rate(B → A) = 1 / Rate(A → B)',
    note: 'سعر الشراء العكسي يساوي مقلوب سعر الصرف المباشر',
  },
];

const CURRENCIES: Array<{ code: string; name: string; ratePerUsd: number }> = [
  { code: 'USD', name: 'دولار أمريكي (USD)', ratePerUsd: 1 },
  { code: 'SAR', name: 'ريال سعودي (SAR)', ratePerUsd: 3.75 },
  { code: 'EUR', name: 'يورو أوروبي (EUR)', ratePerUsd: 0.92 },
  { code: 'AED', name: 'درهم إماراتي (AED)', ratePerUsd: 3.6725 },
  { code: 'KWD', name: 'دينار كويتي (KWD)', ratePerUsd: 0.307 },
  { code: 'QAR', name: 'ريال قطري (QAR)', ratePerUsd: 3.64 },
  { code: 'BHD', name: 'دينار بحريني (BHD)', ratePerUsd: 0.376 },
  { code: 'OMR', name: 'ريال عماني (OMR)', ratePerUsd: 0.385 },
  { code: 'EGP', name: 'جنيه مصري (EGP)', ratePerUsd: 49.2 },
  { code: 'JOD', name: 'دينار أردني (JOD)', ratePerUsd: 0.709 },
  { code: 'GBP', name: 'جنيه إسترليني (GBP)', ratePerUsd: 0.79 },
  { code: 'TRY', name: 'ليرة تركية (TRY)', ratePerUsd: 34.4 },
  { code: 'JPY', name: 'ين ياباني (JPY)', ratePerUsd: 153.5 },
  { code: 'CHF', name: 'فرنك سويسري (CHF)', ratePerUsd: 0.88 },
  { code: 'CAD', name: 'دولار كندي (CAD)', ratePerUsd: 1.39 },
];

export const CurrencyModule: React.FC<CurrencyModuleProps> = ({ rounding }) => {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState('SAR');
  const [to, setTo] = useState('USD');

  const [swapFlip, setSwapFlip] = useState(false);

  const fromRate = CURRENCIES.find((c) => c.code === from)?.ratePerUsd || 1;
  const toRate = CURRENCIES.find((c) => c.code === to)?.ratePerUsd || 1;
  const numAmt = Number(amount) || 0;
  const converted = (numAmt / fromRate) * toRate;
  const unitRate = toRate / fromRate;

  const swap = () => {
    setFrom(to);
    setTo(from);
    setSwapFlip((s) => !s);
  };

  return (
    <div className="space-y-6 animate-fade-slide">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              المبلغ
            </label>
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 font-math text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              من عملة
            </label>
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={swap}
              aria-label="Swap currencies"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-sky-500 transition-transform duration-300"
              style={{ transform: swapFlip ? 'rotate(180deg)' : 'rotate(0deg)' }}
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
              إلى عملة
            </label>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/25 p-5 text-center">
          <div className="text-xs text-slate-500 dark:text-slate-400">النتيجة المحولة (أسعار مرجعية)</div>
          <div dir="ltr" className="mt-1.5 font-math text-3xl font-bold text-sky-700 dark:text-sky-300 tabular-nums">
            {fmtNum(converted, rounding)} {to}
          </div>
          <div dir="ltr" className="mt-1 font-math text-xs text-slate-500 dark:text-slate-400">
            1 {from} = {fmtNum(unitRate, rounding)} {to}
          </div>
        </div>
      </div>

      {/* Multi-currency quick grid & visual strength bars */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
          جدول التحويل المقارن لمبلغ {fmtNum(numAmt, rounding)} {from}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {CURRENCIES.filter((c) => c.code !== from)
            .slice(0, 10)
            .map((c) => {
              const val = (numAmt / fromRate) * c.ratePerUsd;
              return (
                <div
                  key={c.code}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3.5 py-3"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">{c.code}</div>
                  <div dir="ltr" className="mt-1 font-math text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmtNum(val, rounding)}
                  </div>
                </div>
              );
            })}
        </div>

        <h4 className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-3">
          مؤشر القوة النسبية للعملات الرئيسية أمام 1 {from} (مقياس بصري)
        </h4>
        <div className="space-y-2">
          {CURRENCIES.filter((c) => ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'KWD', 'CHF', 'CAD'].includes(c.code)).map((c) => {
            const usdStrength = 1 / c.ratePerUsd;
            const maxStrength = 1 / 0.307;
            const barPct = Math.min(100, (usdStrength / maxStrength) * 100);
            return (
              <div key={c.code} className="flex items-center gap-3 text-xs">
                <span className="w-10 font-math font-bold text-slate-700 dark:text-slate-300">{c.code}</span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      c.code === to ? 'bg-emerald-500' : c.code === from ? 'bg-amber-500' : 'bg-sky-500'
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
                <span dir="ltr" className="w-24 text-end font-math text-slate-500 dark:text-slate-400 tabular-nums">
                  {fmtNum((numAmt / fromRate) * c.ratePerUsd, rounding)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <LawStrip title="قوانين التحويل النقدي" laws={CURRENCY_LAWS} />
    </div>
  );
};
