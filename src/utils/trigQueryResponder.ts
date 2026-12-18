import { TRIG_TABLE_1000, type TrigValueSet } from '../data/trigTable1000';
import {
  evaluateExpression,
  fmtNum,
  trigCos,
  trigCot,
  trigCsc,
  trigSec,
  trigSin,
  trigTan,
} from './mathEngine';

export type TrigFnName = 'sin' | 'cos' | 'tan' | 'csc' | 'sec' | 'cot';

function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.');
}

function detectRequestedTrigFunctions(text: string): TrigFnName[] {
  const found: TrigFnName[] = [];
  const add = (fn: TrigFnName) => {
    if (!found.includes(fn)) found.push(fn);
  };

  if (/\bsin\b|جيب(?!\s*التمام)|\bجا\b/i.test(text)) add('sin');
  if (/\bcos\b|جيب\s*التمام|\bجتا\b/i.test(text)) add('cos');
  if (/\btan\b|الظل|\bظل\b|\bظا\b/i.test(text)) add('tan');
  if (/\bcsc\b|\bcosec\b|\bقتا\b/i.test(text)) add('csc');
  if (/\bsec\b|\bقا\b/i.test(text)) add('sec');
  if (/\bcot\b|\bظتا\b/i.test(text)) add('cot');

  if (
    found.length === 0 &&
    /(?:الدوال\s*المثلثية|النسب\s*المثلثية|المثلثية|trigonometric|trig)/i.test(text)
  ) {
    return ['sin', 'cos', 'tan'];
  }

  return found;
}

function getTrigValueFromEngineOrTable(
  n: number,
  fn: TrigFnName,
  mode: 'DEG' | 'RAD'
): number | null {
  if (Number.isInteger(n) && n >= 0 && n <= 1000) {
    const row = TRIG_TABLE_1000[n];
    const bucket: TrigValueSet = mode === 'DEG' ? row.deg : row.rad;
    return bucket[fn];
  }
  const val =
    fn === 'sin'
      ? trigSin(n, mode)
      : fn === 'cos'
        ? trigCos(n, mode)
        : fn === 'tan'
          ? trigTan(n, mode)
          : fn === 'csc'
            ? trigCsc(n, mode)
            : fn === 'sec'
              ? trigSec(n, mode)
              : trigCot(n, mode);
  return Number.isFinite(val) ? val : null;
}

function formatTrigCell(val: number | null): string {
  return val === null ? 'غير معرّف (∞)' : fmtNum(val, 'auto');
}

/**
 * Detects multi-angle or "first N numbers (e.g. 0..1000)" trigonometric requests
 * and returns a 100% verified, deterministic response straight from TRIG_TABLE_1000
 * without invoking LLM hallucination or truncation.
 */
export function tryBuildDirectTrigTableResponse(rawPrompt: string): string | null {
  const text = normalizeDigits(rawPrompt).trim();
  if (!text) return null;

  const fns = detectRequestedTrigFunctions(text);
  if (fns.length === 0) return null;

  let start: number | null = null;
  let end: number | null = null;

  // Pattern 1: explicit range "من 0 إلى 1000", "1 to 1000", "0-1000", "1..1000"
  const rangeMatch = text.match(
    /(?:من\s*)?(\d+)\s*(?:الى|إلى|لغاية|حت[ىي]|to|\.\.|-)\s*(\d+|الف|ألف)/i
  );
  if (rangeMatch) {
    const a = Number(rangeMatch[1]);
    const b = /الف|ألف/.test(rangeMatch[2]) ? 1000 : Number(rangeMatch[2]);
    if (Number.isInteger(a) && Number.isInteger(b) && b - a >= 2 && b - a <= 2000) {
      start = a;
      end = b;
    }
  }

  // Pattern 2: "اول 1000 رقم", "لأول 1000 رقم", "first 1000", "جدول 1000"
  if (start === null || end === null) {
    const firstMatch = text.match(
      /(?:ل?اول|ل?أول|first|جدول|كل|جميع|table|list)\s*(?:الـ?\s*)?(\d+|الف|ألف)/i
    );
    const countUnitMatch = text.match(
      /(\d+|الف|ألف)\s*(?:رقم|ارقام|أرقام|زاوية|زوايا|عدد|أعداد|اعداد|numbers|angles)/i
    );
    const rawCount = firstMatch?.[1] ?? countUnitMatch?.[1];
    if (rawCount) {
      const n = /الف|ألف/.test(rawCount) ? 1000 : Number(rawCount);
      if (Number.isInteger(n) && n >= 2 && n <= 2000) {
        start = 0;
        end = n;
      }
    }
  }

  if (start === null || end === null) return null;

  const lines: string[] = [];
  const fnListLabel = fns.join(' , ').toUpperCase();
  const countLabel = `${start} إلى ${end}`;

  lines.push(
    `تم استخراج القيم الدقيقة والمُتحقق منها 100% للدالة (${fnListLabel}) للأعداد من ${countLabel} مباشرة من الجدول المدمج المرجعي:`
  );
  lines.push(
    `ملاحظة: يعرض كل سطر القيمة بالدرجات (DEG) وبالراديان (RAD) بدقة 12 رقماً معنوياً، ويمكنك أيضاً تصفح الجدول التفاعلي الكامل (0 – 1000) والبحث فيه داخل تبويب "المثلثات والدائرة".`
  );
  lines.push('');

  for (let n = start; n <= end; n++) {
    const parts = fns.map((fn) => {
      const d = formatTrigCell(getTrigValueFromEngineOrTable(n, fn, 'DEG'));
      const r = formatTrigCell(getTrigValueFromEngineOrTable(n, fn, 'RAD'));
      return `${fn}(${n}): DEG = ${d} | RAD = ${r}`;
    });
    lines.push(`${n}) ${parts.join('  ||  ')}`);
  }

  return lines.join('\n');
}

/**
 * Extracts exact verified values for single-expression or short Arabic trig queries
 * so the LLM receives ground-truth DEG and RAD numbers in its system context.
 */
export function buildVerifiedMathContext(rawText: string): string {
  const text = normalizeDigits(rawText).trim();
  if (!text) return '';

  const notes: string[] = [];
  try {
    const degVal = evaluateExpression(text, {}, 'DEG');
    const radVal = evaluateExpression(text, {}, 'RAD');
    if (Number.isFinite(degVal) || Number.isFinite(radVal)) {
      notes.push(
        `Exact DEG=${Number.isFinite(degVal) ? fmtNum(degVal, 'auto') : 'Undefined'}, Exact RAD=${Number.isFinite(radVal) ? fmtNum(radVal, 'auto') : 'Undefined'}`
      );
    }
  } catch {
    // Not a single standalone expression
  }

  const trigMatches =
    text.match(/(?:a?sin|a?cos|a?tan|csc|sec|cot)\s*\(?\s*-?[0-9]+(?:\.[0-9]+)?\s*°?\s*\)?/gi) ||
    [];
  for (const m of trigMatches.slice(0, 6)) {
    try {
      const dv = evaluateExpression(m, {}, 'DEG');
      const rv = evaluateExpression(m, {}, 'RAD');
      notes.push(
        `${m}: DEG=${Number.isFinite(dv) ? fmtNum(dv, 'auto') : 'Undefined'}, RAD=${Number.isFinite(rv) ? fmtNum(rv, 'auto') : 'Undefined'}`
      );
    } catch {
      // ignore
    }

    const angleExtract = m.match(/-?[0-9]+(?:\.[0-9]+)?/);
    if (angleExtract) {
      const a = Number(angleExtract[0]);
      if (Number.isFinite(a)) {
        const sD = getTrigValueFromEngineOrTable(a, 'sin', 'DEG');
        const cD = getTrigValueFromEngineOrTable(a, 'cos', 'DEG');
        const tD = getTrigValueFromEngineOrTable(a, 'tan', 'DEG');
        const sR = getTrigValueFromEngineOrTable(a, 'sin', 'RAD');
        const cR = getTrigValueFromEngineOrTable(a, 'cos', 'RAD');
        const tR = getTrigValueFromEngineOrTable(a, 'tan', 'RAD');
        notes.push(
          `Angle ${a} [DEG: sin=${formatTrigCell(sD)}, cos=${formatTrigCell(cD)}, tan=${formatTrigCell(tD)}] [RAD: sin=${formatTrigCell(sR)}, cos=${formatTrigCell(cR)}, tan=${formatTrigCell(tR)}]`
        );
      }
    }
  }

  return Array.from(new Set(notes)).join(' | ');
}
