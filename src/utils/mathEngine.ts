import type { AngleMode, RoundingMode, SolutionResult } from '../types/math';
import { TRIG_TABLE_1000 } from '../data/trigTable1000';

export function fmtNum(val: number, rounding: RoundingMode = 'auto'): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return 'NaN';
  if (!Number.isFinite(val)) return val > 0 ? '∞' : '-∞';
  if (Math.abs(val) < 1e-15) return '0';
  if (rounding === 'exact') {
    return Number(val.toPrecision(14)).toString();
  }
  if (rounding === 'auto') {
    const abs = Math.abs(val);
    if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
      return Number(val.toPrecision(9)).toExponential();
    }
    return Number(val.toPrecision(12)).toString();
  }
  const decimals = parseInt(rounding, 10);
  const safeDecimals = Number.isNaN(decimals) ? 4 : Math.max(0, Math.min(10, decimals));
  return Number(val.toFixed(safeDecimals)).toString();
}

export function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return NaN;
  if (n > 170) return Infinity;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export type Token =
  | { type: 'num'; value: number; raw: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

export const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
};

export const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'csc',
  'cosec',
  'sec',
  'cot',
  'asin',
  'arcsin',
  'acos',
  'arccos',
  'atan',
  'arctan',
  'acsc',
  'acosec',
  'arccsc',
  'asec',
  'arcsec',
  'acot',
  'arccot',
  'sinh',
  'cosh',
  'tanh',
  'csch',
  'sech',
  'coth',
  'asinh',
  'arcsinh',
  'acosh',
  'arccosh',
  'atanh',
  'arctanh',
  'acsch',
  'arccsch',
  'asech',
  'arcsech',
  'acoth',
  'arccoth',
  'sqrt',
  'cbrt',
  'abs',
  'ln',
  'in',
  'log',
  'log10',
  'log2',
  'exp',
  'floor',
  'ceil',
  'round',
  'sign',
]);

function normalizeZero(v: number): number {
  return Math.abs(v) < 1e-15 ? 0 : v;
}

function lookupTrig1000(arg: number, angleMode: AngleMode) {
  if (Number.isInteger(arg) && arg >= 0 && arg <= 1000) {
    const row = TRIG_TABLE_1000[arg];
    if (row) return angleMode === 'DEG' ? row.deg : row.rad;
  }
  return null;
}

export function trigSinCos(arg: number, angleMode: AngleMode = 'DEG'): { sin: number; cos: number } {
  if (!Number.isFinite(arg)) return { sin: NaN, cos: NaN };

  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return { sin: cached.sin, cos: cached.cos };

  if (angleMode === 'DEG') {
    let deg = ((arg % 360) + 360) % 360;
    if (Math.abs(deg - 360) < 1e-12) deg = 0;

    const nearest90 = Math.round(deg / 90);
    const q = ((nearest90 % 4) + 4) % 4;
    let rDeg = deg - nearest90 * 90;
    if (Math.abs(rDeg) < 1e-12) rDeg = 0;

    let sinR: number;
    let cosR: number;
    if (rDeg === 0) {
      sinR = 0;
      cosR = 1;
    } else if (Math.abs(Math.abs(rDeg) - 30) < 1e-12) {
      sinR = Math.sign(rDeg) * 0.5;
      cosR = Math.sqrt(3) / 2;
    } else if (Math.abs(Math.abs(rDeg) - 45) < 1e-12) {
      sinR = Math.sign(rDeg) * Math.SQRT1_2;
      cosR = Math.SQRT1_2;
    } else {
      const rRad = (rDeg * Math.PI) / 180;
      sinR = Math.sin(rRad);
      cosR = Math.cos(rRad);
    }

    if (q === 0) return { sin: normalizeZero(sinR), cos: normalizeZero(cosR) };
    if (q === 1) return { sin: normalizeZero(cosR), cos: normalizeZero(-sinR) };
    if (q === 2) return { sin: normalizeZero(-sinR), cos: normalizeZero(-cosR) };
    return { sin: normalizeZero(-cosR), cos: normalizeZero(sinR) };
  }

  // RAD mode: snap exact multiples of pi/6 and pi/4 cleanly to eliminate FP drift at pi/2, pi, pi/6, pi/4, etc.
  const k6 = Math.round(arg / (Math.PI / 6));
  if (Math.abs(arg - k6 * (Math.PI / 6)) < 1e-12) {
    return trigSinCos(k6 * 30, 'DEG');
  }
  const k4 = Math.round(arg / (Math.PI / 4));
  if (Math.abs(arg - k4 * (Math.PI / 4)) < 1e-12) {
    return trigSinCos(k4 * 45, 'DEG');
  }
  return {
    sin: normalizeZero(Math.sin(arg)),
    cos: normalizeZero(Math.cos(arg)),
  };
}

export function trigSin(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.sin;
  return trigSinCos(arg, angleMode).sin;
}

export function trigCos(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.cos;
  return trigSinCos(arg, angleMode).cos;
}

export function trigTan(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.tan === null ? NaN : cached.tan;
  const { sin, cos } = trigSinCos(arg, angleMode);
  if (!Number.isFinite(sin) || !Number.isFinite(cos) || Math.abs(cos) < 1e-14) return NaN;
  return normalizeZero(sin / cos);
}

export function trigCot(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.cot === null ? NaN : cached.cot;
  const { sin, cos } = trigSinCos(arg, angleMode);
  if (!Number.isFinite(sin) || !Number.isFinite(cos) || Math.abs(sin) < 1e-14) return NaN;
  return normalizeZero(cos / sin);
}

export function trigSec(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.sec === null ? NaN : cached.sec;
  const { cos } = trigSinCos(arg, angleMode);
  if (!Number.isFinite(cos) || Math.abs(cos) < 1e-14) return NaN;
  return 1 / cos;
}

export function trigCsc(arg: number, angleMode: AngleMode = 'DEG'): number {
  const cached = lookupTrig1000(arg, angleMode);
  if (cached) return cached.csc === null ? NaN : cached.csc;
  const { sin } = trigSinCos(arg, angleMode);
  if (!Number.isFinite(sin) || Math.abs(sin) < 1e-14) return NaN;
  return 1 / sin;
}

export function tokenizeMath(raw: string): Token[] {
  if (typeof raw !== 'string' || raw.length > 1000) {
    throw new Error('التعبير الرياضي أطول من الحد المسموح (1000 حرف).');
  }
  const normalizedDigits = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.');

  const input = normalizedDigits
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁻¹/g, '^-1')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([0-9a-zA-Zπ.]+)/g, 'sqrt($1)')
    .replace(/∛\s*\(/g, 'cbrt(')
    .replace(/∛\s*([0-9a-zA-Zπ.]+)/g, 'cbrt($1)')
    .replace(/π/g, 'pi');

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) throw new Error('Invalid decimal format');
        numStr += input[i++];
      }
      if (i < input.length && (input[i] === 'e' || input[i] === 'E') && /[0-9+-]/.test(input[i + 1] || '')) {
        numStr += input[i++];
        if (input[i] === '+' || input[i] === '-') numStr += input[i++];
        while (i < input.length && /[0-9]/.test(input[i])) numStr += input[i++];
      }
      if (numStr === '.' || !/[0-9]/.test(numStr)) {
        throw new Error(`Invalid number: ${numStr}`);
      }
      const value = Number(numStr);
      if (Number.isNaN(value)) throw new Error(`Invalid number: ${numStr}`);
      rawTokens.push({ type: 'num', value, raw: numStr });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z_]/.test(input[i])) {
        ident += input[i++];
      }
      const lower = ident.toLowerCase();
      // Support log10(...) / log10 x and log2(...) / log2 x while keeping log100 as log(100)
      if (lower === 'log') {
        if (input.slice(i, i + 2) === '10' && !/[0-9.]/.test(input[i + 2] || '')) {
          i += 2;
          rawTokens.push({ type: 'ident', value: 'log10' });
          continue;
        }
        if (input[i] === '2' && !/[0-9.]/.test(input[i + 1] || '')) {
          i++;
          rawTokens.push({ type: 'ident', value: 'log2' });
          continue;
        }
      }
      if (!FUNCTIONS.has(lower) && !Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        while (i < input.length && /[0-9]/.test(input[i])) {
          ident += input[i++];
        }
      }
      rawTokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if ('+-*/^%!°'.includes(ch)) {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unsupported character: "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g., 2x, 2pi, 3(4+5), (x+1)(x-1), 30°cos(60))
  const tokens: Token[] = [];
  for (let k = 0; k < rawTokens.length; k++) {
    const curr = rawTokens[k];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'op' && (prev.value === '!' || prev.value === '%' || prev.value === '°')) ||
        (prev.type === 'ident' && !FUNCTIONS.has(prev.value));

      const currStartsValue =
        curr.type === 'num' || curr.type === 'lparen' || curr.type === 'ident';

      const isFunctionExponentBeforeParen = (() => {
        if (curr.type !== 'lparen') return false;
        let j = tokens.length - 1;
        if (tokens[j]?.type === 'rparen') {
          let depth = 1;
          j--;
          while (j >= 0 && depth > 0) {
            if (tokens[j].type === 'rparen') depth++;
            else if (tokens[j].type === 'lparen') depth--;
            j--;
          }
        } else if (tokens[j]?.type === 'num') {
          j--;
          const maybeSign = tokens[j];
          if (maybeSign?.type === 'op' && (maybeSign.value === '-' || maybeSign.value === '+')) {
            j--;
          }
        } else {
          return false;
        }
        const caret = tokens[j];
        const fnTok = tokens[j - 1];
        return (
          caret?.type === 'op' &&
          caret.value === '^' &&
          fnTok?.type === 'ident' &&
          FUNCTIONS.has(fnTok.value)
        );
      })();

      if (prevEndsValue && currStartsValue && !isFunctionExponentBeforeParen) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(curr);
  }

  return tokens;
}

export function evaluateExpression(
  raw: string,
  vars: Record<string, number> = {},
  angleMode: AngleMode = 'DEG'
): number {
  const tokens = tokenizeMath(raw);
  if (tokens.length === 0) throw new Error('Empty expression');
  let pos = 0;
  let depth = 0;
  const enterDepth = () => {
    if (++depth > 64) throw new Error('تداخل الأقواس أو التعبيرات يتجاوز الحد المسموح.');
  };
  const leaveDepth = () => {
    depth--;
  };

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  const fromRad = (rad: number) => {
    if (angleMode === 'DEG') {
      const deg = (rad * 180) / Math.PI;
      const nearest = Math.round(deg);
      return Math.abs(deg - nearest) < 1e-12 ? nearest : normalizeZero(deg);
    }
    return normalizeZero(rad);
  };
  const clampUnit = (v: number, fnName: string) => {
    if (Math.abs(v) > 1 && Math.abs(v) <= 1 + 1e-12) return Math.sign(v);
    if (Math.abs(v) > 1) {
      throw new Error(`المجال المسموح لدالة ${fnName} هو [-1, 1] فقط.`);
    }
    return v;
  };

  const INVERSE_MAP: Record<string, string> = {
    sin: 'asin',
    cos: 'acos',
    tan: 'atan',
    csc: 'acsc',
    cosec: 'acsc',
    sec: 'asec',
    cot: 'acot',
    sinh: 'asinh',
    cosh: 'acosh',
    tanh: 'atanh',
    csch: 'acsch',
    sech: 'asech',
    coth: 'acoth',
  };

  function evalNamedFunction(name: string, arg: number): number {
    switch (name) {
      case 'sin':
        return trigSin(arg, angleMode);
      case 'cos':
        return trigCos(arg, angleMode);
      case 'tan':
        return trigTan(arg, angleMode);
      case 'csc':
      case 'cosec':
        return trigCsc(arg, angleMode);
      case 'sec':
        return trigSec(arg, angleMode);
      case 'cot':
        return trigCot(arg, angleMode);
      case 'asin':
      case 'arcsin':
        return fromRad(Math.asin(clampUnit(arg, name)));
      case 'acos':
      case 'arccos':
        return fromRad(Math.acos(clampUnit(arg, name)));
      case 'atan':
      case 'arctan':
        return fromRad(Math.atan(arg));
      case 'acsc':
      case 'acosec':
      case 'arccsc':
        if (Math.abs(arg) < 1 - 1e-12) {
          throw new Error(`المجال المسموح لدالة ${name} هو |x| ≥ 1.`);
        }
        return fromRad(Math.asin(clampUnit(1 / arg, name)));
      case 'asec':
      case 'arcsec':
        if (Math.abs(arg) < 1 - 1e-12) {
          throw new Error(`المجال المسموح لدالة ${name} هو |x| ≥ 1.`);
        }
        return fromRad(Math.acos(clampUnit(1 / arg, name)));
      case 'acot':
      case 'arccot':
        if (Math.abs(arg) < 1e-12) return fromRad(Math.PI / 2);
        return fromRad(arg > 0 ? Math.atan(1 / arg) : Math.atan(1 / arg) + Math.PI);
      case 'sinh':
        return Math.sinh(arg);
      case 'cosh':
        return Math.cosh(arg);
      case 'tanh':
        return Math.tanh(arg);
      case 'csch':
        return Math.abs(arg) < 1e-14 ? NaN : 1 / Math.sinh(arg);
      case 'sech':
        return 1 / Math.cosh(arg);
      case 'coth':
        return Math.abs(arg) < 1e-14 ? NaN : 1 / Math.tanh(arg);
      case 'asinh':
      case 'arcsinh':
        return Math.asinh(arg);
      case 'acosh':
      case 'arccosh':
        return arg < 1 ? NaN : Math.acosh(arg);
      case 'atanh':
      case 'arctanh':
        return Math.abs(arg) >= 1 ? NaN : Math.atanh(arg);
      case 'acsch':
      case 'arccsch':
        return Math.abs(arg) < 1e-14 ? NaN : Math.asinh(1 / arg);
      case 'asech':
      case 'arcsech':
        return arg <= 0 || arg > 1 ? NaN : Math.acosh(1 / arg);
      case 'acoth':
      case 'arccoth':
        return Math.abs(arg) <= 1 ? NaN : Math.atanh(1 / arg);
      case 'sqrt':
        return arg < 0 ? NaN : Math.sqrt(arg);
      case 'cbrt':
        return Math.cbrt(arg);
      case 'abs':
        return Math.abs(arg);
      case 'ln':
      case 'in':
        return arg <= 0 ? NaN : Math.log(arg);
      case 'log':
      case 'log10':
        return arg <= 0 ? NaN : Math.log10(arg);
      case 'log2':
        return arg <= 0 ? NaN : Math.log2(arg);
      case 'exp':
        return Math.exp(arg);
      case 'floor':
        return Math.floor(arg);
      case 'ceil':
        return Math.ceil(arg);
      case 'round':
        return Math.round(arg);
      case 'sign':
        return Math.sign(arg);
      default:
        throw new Error(`Unknown function: "${name}"`);
    }
  }

  function parseExpression(): number {
    enterDepth();
    try {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    } finally {
      leaveDepth();
    }
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseUnary();
      if (op === '*') left *= right;
      else left /= right;
    }
    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op') {
      const opVal = (peek() as { type: 'op'; value: string }).value;
      if (opVal === '+' || opVal === '-') {
        consume();
        const val = parseUnary();
        return opVal === '-' ? -val : val;
      }
    }
    return parsePower();
  }

  function parsePower(): number {
    const base = parsePostfix();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exponent = parseUnary();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'op') {
      const opVal = (peek() as { type: 'op'; value: string }).value;
      if (opVal === '!') {
        consume();
        val = factorial(val);
      } else if (opVal === '%') {
        consume();
        val = val / 100;
      } else if (opVal === '°') {
        consume();
        if (angleMode === 'RAD') {
          val = (val * Math.PI) / 180;
        }
      } else {
        break;
      }
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis ")"');
      consume();
      return val;
    }

    if (tok.type === 'ident') {
      consume();
      let name = tok.value;

      if (FUNCTIONS.has(name)) {
        // Handle trig powers and inverse exponent notation: sin^2(30), sin^-1(0.5), cos²(x)
        let postPower: number | null = null;
        if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
          consume();
          const expVal = parseUnary();
          if (expVal === -1 && Object.prototype.hasOwnProperty.call(INVERSE_MAP, name)) {
            name = INVERSE_MAP[name];
          } else {
            postPower = expVal;
          }
        }

        let arg: number;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseExpression();
          if (peek()?.type !== 'rparen') throw new Error(`Missing ")" after ${name}(...)`);
          consume();
        } else if (
          peek()?.type === 'num' ||
          peek()?.type === 'ident' ||
          (peek()?.type === 'op' &&
            ((peek() as { type: 'op'; value: string }).value === '+' ||
              (peek() as { type: 'op'; value: string }).value === '-'))
        ) {
          arg = parseUnary();
        } else {
          throw new Error(`Function "${name}" requires an argument or parentheses, e.g. ${name}(x)`);
        }

        const fnVal = evalNamedFunction(name, arg);
        return postPower !== null ? Math.pow(fnVal, postPower) : fnVal;
      }

      if (Object.prototype.hasOwnProperty.call(vars, name)) return vars[name];
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) return CONSTANTS[name];
      throw new Error(`Unknown symbol: "${name}"`);
    }

    throw new Error('Unexpected token in expression');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing input in expression');
  }
  return result;
}

/* ============================================================================
 * EQUATIONS SOLVERS
 * ============================================================================ */

export function solveQuadraticEquation(
  a: number,
  b: number,
  c: number,
  r: RoundingMode
): SolutionResult {
  if (Math.abs(a) < 1e-14) {
    if (Math.abs(b) < 1e-14) {
      return {
        banner: Math.abs(c) < 1e-14 ? 'عدد لا نهائي من الحلول (0 = 0)' : 'لا يوجد حل (تناقض رياضي)',
        steps: [{ title: 'تحليل المعادلة', detail: 'بما أن a = 0 و b = 0، تتحول المعادلة لثابت فقط.' }],
      };
    }
    const x = -c / b;
    return {
      banner: `معادلة خطية (a = 0): x = ${fmtNum(x, r)}`,
      steps: [
        { title: 'تحويل لمعادلة من الدرجة الأولى', detail: `${b}x + ${c} = 0` },
        { title: 'إيجاد قيمة x', detail: `x = -c / b = ${-c} / ${b} = ${fmtNum(x, r)}` },
      ],
    };
  }

  const delta = b * b - 4 * a * c;
  const vertexX = -b / (2 * a);
  const vertexY = a * vertexX * vertexX + b * vertexX + c;

  if (delta > 1e-12) {
    const sqrtD = Math.sqrt(delta);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    return {
      banner: `x₁ = ${fmtNum(x1, r)}  |  x₂ = ${fmtNum(x2, r)}`,
      metrics: [
        { label: 'المميز (Δ)', value: fmtNum(delta, r) },
        { label: 'مجموع الجذرين', value: fmtNum(x1 + x2, r) },
        { label: 'حاصل الضرب', value: fmtNum(x1 * x2, r) },
        { label: 'رأس القطع', value: `(${fmtNum(vertexX, r)}, ${fmtNum(vertexY, r)})` },
      ],
      steps: [
        { title: 'الصيغة القياسية للمعادلة', detail: `${a}x² + (${b})x + (${c}) = 0` },
        { title: 'حساب المميز Δ = b² - 4ac', detail: `Δ = (${b})² - 4(${a})(${c}) = ${fmtNum(delta, r)} > 0 (جذران حقيقيان مختلفان)` },
        { title: 'تطبيق القانون العام', detail: `x = (-b ± √Δ) / (2a) = (${-b} ± ${fmtNum(sqrtD, r)}) / ${2 * a}` },
        { title: 'الجذور النهائية', detail: `x₁ = ${fmtNum(x1, r)} ، x₂ = ${fmtNum(x2, r)}` },
      ],
    };
  }

  if (Math.abs(delta) <= 1e-12) {
    const x = -b / (2 * a);
    return {
      banner: `جذر حقيقي مكرر: x = ${fmtNum(x, r)}`,
      metrics: [
        { label: 'المميز (Δ)', value: '0' },
        { label: 'الجذر المكرر', value: fmtNum(x, r) },
      ],
      steps: [
        { title: 'حساب المميز Δ', detail: `Δ = (${b})² - 4(${a})(${c}) = 0` },
        { title: 'الجذر الوحيد المكرر', detail: `x = -b / (2a) = ${-b} / ${2 * a} = ${fmtNum(x, r)}` },
      ],
    };
  }

  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(-delta) / Math.abs(2 * a);
  return {
    banner: `جذور مركبة: x₁ = ${fmtNum(realPart, r)} + ${fmtNum(imagPart, r)}i  |  x₂ = ${fmtNum(realPart, r)} - ${fmtNum(imagPart, r)}i`,
    metrics: [
      { label: 'المميز (Δ)', value: fmtNum(delta, r) },
      { label: 'الجزء الحقيقي', value: fmtNum(realPart, r) },
      { label: 'الجزء التخيلي', value: `±${fmtNum(imagPart, r)}i` },
    ],
    steps: [
      { title: 'حساب المميز Δ', detail: `Δ = ${fmtNum(delta, r)} < 0 (لا توجد جذور حقيقية، الجذران مركبان مترافقان)` },
      { title: 'فصل الجزء الحقيقي والتخيلي', detail: `Re = -b/(2a) = ${fmtNum(realPart, r)} ، Im = √(-Δ)/(2a) = ${fmtNum(imagPart, r)}` },
      { title: 'الجذران المركبان', detail: `x = ${fmtNum(realPart, r)} ± ${fmtNum(imagPart, r)}i` },
    ],
  };
}

export function solveCubicEquation(
  a: number,
  b: number,
  c: number,
  d: number,
  r: RoundingMode
): SolutionResult {
  if (Math.abs(a) < 1e-14) {
    return solveQuadraticEquation(b, c, d, r);
  }

  const A = b / a;
  const B = c / a;
  const C = d / a;
  const p = B - (A * A) / 3;
  const q = (2 * A * A * A) / 27 - (A * B) / 3 + C;
  const disc = (q * q) / 4 + (p * p * p) / 27;

  if (disc > 1e-12) {
    const sqrtDisc = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + sqrtDisc);
    const v = Math.cbrt(-q / 2 - sqrtDisc);
    const x1 = u + v - A / 3;
    const real = -(u + v) / 2 - A / 3;
    const imag = (Math.sqrt(3) / 2) * Math.abs(u - v);

    const banner = `x₁ = ${fmtNum(x1, r)} | x₂ = ${fmtNum(real, r)}+${fmtNum(imag, r)}i | x₃ = ${fmtNum(real, r)}-${fmtNum(imag, r)}i`;
    return {
      banner,
      metrics: [
        { label: 'معامل الاختزال p', value: fmtNum(p, r) },
        { label: 'معامل الاختزال q', value: fmtNum(q, r) },
        { label: 'مميز كاردانو Δ', value: fmtNum(disc, r) },
      ],
      steps: [
        { title: 'التطبيع (القسمة على a)', detail: `x³ + (${fmtNum(A, r)})x² + (${fmtNum(B, r)})x + (${fmtNum(C, r)}) = 0` },
        { title: 'تحويل كاردانو (إزالة حد x² بتعويض x = t - A/3)', detail: `t³ + (${fmtNum(p, r)})t + (${fmtNum(q, r)}) = 0` },
        { title: 'مميز كاردانو Δ = (q/2)² + (p/3)³', detail: `Δ = ${fmtNum(disc, r)} > 0 ← جذر حقيقي واحد وجذران مركبان مترافقان.` },
        { title: 'الجذور الثلاثة', detail: banner },
      ],
    };
  }

  if (Math.abs(disc) <= 1e-12) {
    if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
      const x = -A / 3;
      return {
        banner: `جذر حقيقي ثلاثي التكرار: x₁ = x₂ = x₃ = ${fmtNum(x, r)}`,
        steps: [{ title: 'حالة خاصة (Δ = 0, p = 0, q = 0)', detail: `x = -b/(3a) = ${fmtNum(x, r)}` }],
      };
    }
    const u = Math.cbrt(-q / 2);
    const x1 = 2 * u - A / 3;
    const x2 = -u - A / 3;
    return {
      banner: `x₁ = ${fmtNum(x1, r)} | x₂ = x₃ = ${fmtNum(x2, r)}`,
      steps: [
        { title: 'مميز كاردانو Δ = 0', detail: 'توجد جذور حقيقية مع جذر مكرر.' },
        { title: 'الجذور', detail: `x₁ = ${fmtNum(x1, r)} ، x₂ = x₃ = ${fmtNum(x2, r)}` },
      ],
    };
  }

  // Three distinct real roots (Casus irreducibilis via Vieta trigonometric method)
  const rho = Math.sqrt((-p * p * p) / 27);
  const cosPhi = Math.max(-1, Math.min(1, -q / (2 * rho)));
  const phi = Math.acos(cosPhi);
  const m = 2 * Math.cbrt(rho);
  const x1 = m * Math.cos(phi / 3) - A / 3;
  const x2 = m * Math.cos((phi + 2 * Math.PI) / 3) - A / 3;
  const x3 = m * Math.cos((phi + 4 * Math.PI) / 3) - A / 3;

  const sorted = [x1, x2, x3].sort((u, v) => u - v);
  const banner = `x₁ = ${fmtNum(sorted[0], r)} | x₂ = ${fmtNum(sorted[1], r)} | x₃ = ${fmtNum(sorted[2], r)}`;
  return {
    banner,
    metrics: [
      { label: 'p', value: fmtNum(p, r) },
      { label: 'q', value: fmtNum(q, r) },
      { label: 'عدد الجذور الحقيقية', value: '3' },
    ],
    steps: [
      { title: 'التطبيع وتحويل كاردانو', detail: `t³ + (${fmtNum(p, r)})t + (${fmtNum(q, r)}) = 0` },
      { title: 'مميز كاردانو Δ < 0 (ثلاثة جذور حقيقية متميزة)', detail: `Δ = ${fmtNum(disc, r)} ← نستخدم الصيغة المثلثية لفييت.` },
      { title: 'حساب الزاوية φ والجذور', detail: `φ = arccos(-q / 2√(-p³/27)) = ${fmtNum((phi * 180) / Math.PI, r)}°` },
      { title: 'الجذور الحقيقية الثلاثة', detail: banner },
    ],
  };
}

export function solvePolynomialN(coeffs: number[], r: RoundingMode): SolutionResult {
  if (coeffs.length < 2 || Math.abs(coeffs[0]) < 1e-14) {
    throw new Error('Leading coefficient must be non-zero and degree >= 1.');
  }
  const deg = coeffs.length - 1;
  const norm = coeffs.map((c) => c / coeffs[0]);

  let roots: Array<[number, number]> = Array.from({ length: deg }, (_, k) => {
    const angle = (2 * Math.PI * k) / deg + 0.37;
    const radius = 1 + 0.25 * (k % 3);
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });

  // Durand-Kerner iterative root finder
  for (let iter = 0; iter < 350; iter++) {
    let maxStep = 0;
    for (let j = 0; j < deg; j++) {
      const [zr, zi] = roots[j];
      let pr = 1;
      let pi = 0;
      for (let c = 1; c <= deg; c++) {
        const nr = pr * zr - pi * zi + norm[c];
        const ni = pr * zi + pi * zr;
        pr = nr;
        pi = ni;
      }

      let dr = 1;
      let di = 0;
      for (let k = 0; k < deg; k++) {
        if (k === j) continue;
        const xr = zr - roots[k][0];
        const xi = zi - roots[k][1];
        const ndr = dr * xr - di * xi;
        const ndi = dr * xi + di * xr;
        dr = ndr;
        di = ndi;
      }

      const denom = dr * dr + di * di || 1e-24;
      const stepR = (pr * dr + pi * di) / denom;
      const stepI = (pi * dr - pr * di) / denom;
      roots[j] = [zr - stepR, zi - stepI];
      maxStep = Math.max(maxStep, Math.hypot(stepR, stepI));
    }
    if (maxStep < 1e-12) break;
  }

  roots = roots.map(([re, im]) => [Math.abs(re) < 1e-9 ? 0 : re, Math.abs(im) < 1e-7 ? 0 : im]);
  const realCount = roots.filter(([, im]) => im === 0).length;
  const complexCount = deg - realCount;

  const formatted = roots.map(([re, im], i) => {
    if (im === 0) return `x${i + 1} = ${fmtNum(re, r)}`;
    const sign = im >= 0 ? '+' : '-';
    return `x${i + 1} = ${fmtNum(re, r)} ${sign} ${fmtNum(Math.abs(im), r)}i`;
  });

  const vietaSum = -norm[1];
  const vietaProd = (deg % 2 === 0 ? 1 : -1) * norm[deg];

  return {
    banner: formatted.join('  |  '),
    metrics: [
      { label: 'درجة المعادلة', value: String(deg) },
      { label: 'جذور حقيقية', value: String(realCount) },
      { label: 'جذور مركبة', value: String(complexCount) },
      { label: 'مجموع الجذور (فييت)', value: fmtNum(vietaSum, r) },
    ],
    steps: [
      { title: 'تطبيع كثيرة الحدود', detail: `قسمة جميع المعاملات على المعامل الرئيسي (${coeffs[0]})` },
      { title: 'التقريب العددي بطريقة دوراند-كيرنر', detail: `إيجاد جميع جذور الدرجة ${deg} في المستوى المركب بدقة 10⁻¹²` },
      { title: 'تحقق علاقات فييت', detail: `مجموع الجذور = ${fmtNum(vietaSum, r)} ، حاصل ضرب الجذور = ${fmtNum(vietaProd, r)}` },
      { title: 'قائمة الجذور', detail: formatted.join('  ،  ') },
    ],
  };
}

export function solveSystem2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
  r: RoundingMode
): SolutionResult {
  const D = a1 * b2 - a2 * b1;
  const Dx = c1 * b2 - c2 * b1;
  const Dy = a1 * c2 - a2 * c1;

  if (Math.abs(D) < 1e-12) {
    const infinite = Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12;
    return {
      banner: infinite ? 'عدد لا نهائي من الحلول (مستقيمان منطبقان)' : 'لا يوجد حل (مستقيمان متوازيان)',
      steps: [
        { title: 'حساب المحدد الرئيسي D', detail: `D = (${a1})(${b2}) - (${a2})(${b1}) = 0` },
        { title: 'تحليل التطابق', detail: `Dx = ${fmtNum(Dx, r)} ، Dy = ${fmtNum(Dy, r)}` },
      ],
    };
  }

  const x = Dx / D;
  const y = Dy / D;
  return {
    banner: `x = ${fmtNum(x, r)}  |  y = ${fmtNum(y, r)}`,
    metrics: [
      { label: 'المحدد D', value: fmtNum(D, r) },
      { label: 'المحدد Dx', value: fmtNum(Dx, r) },
      { label: 'المحدد Dy', value: fmtNum(Dy, r) },
    ],
    steps: [
      { title: 'حساب محدد المعاملات D', detail: `D = a₁b₂ - a₂b₁ = (${a1})(${b2}) - (${a2})(${b1}) = ${fmtNum(D, r)}` },
      { title: 'حساب Dx و Dy (قاعدة كرامر)', detail: `Dx = ${fmtNum(Dx, r)} ، Dy = ${fmtNum(Dy, r)}` },
      { title: 'الحل النهائي', detail: `x = Dx/D = ${fmtNum(x, r)} ، y = Dy/D = ${fmtNum(y, r)}` },
    ],
  };
}

export function solveSystem3x3(m: number[][], r: RoundingMode): SolutionResult {
  // m is 3x4 augmented matrix [a, b, c, d]
  const det3 = (g: number[][]) =>
    g[0][0] * (g[1][1] * g[2][2] - g[1][2] * g[2][1]) -
    g[0][1] * (g[1][0] * g[2][2] - g[1][2] * g[2][0]) +
    g[0][2] * (g[1][0] * g[2][1] - g[1][1] * g[2][0]);

  const A = m.map((row) => [row[0], row[1], row[2]]);
  const D = det3(A);
  if (Math.abs(D) < 1e-12) {
    return {
      banner: 'المحدد D = 0 — النظام ليس له حل وحيد (متوازي أو معتمد خطياً)',
      steps: [{ title: 'المحدد الرئيسي D', detail: 'D = 0' }],
    };
  }
  const Dx = det3(m.map((row) => [row[3], row[1], row[2]]));
  const Dy = det3(m.map((row) => [row[0], row[3], row[2]]));
  const Dz = det3(m.map((row) => [row[0], row[1], row[3]]));

  const x = Dx / D;
  const y = Dy / D;
  const z = Dz / D;

  return {
    banner: `x = ${fmtNum(x, r)}  |  y = ${fmtNum(y, r)}  |  z = ${fmtNum(z, r)}`,
    metrics: [
      { label: 'D', value: fmtNum(D, r) },
      { label: 'Dx', value: fmtNum(Dx, r) },
      { label: 'Dy', value: fmtNum(Dy, r) },
      { label: 'Dz', value: fmtNum(Dz, r) },
    ],
    steps: [
      { title: 'حساب محدد مصفوفة المعاملات D', detail: `D = ${fmtNum(D, r)}` },
      { title: 'محددات كرامر الفرعية', detail: `Dx = ${fmtNum(Dx, r)} ، Dy = ${fmtNum(Dy, r)} ، Dz = ${fmtNum(Dz, r)}` },
      { title: 'المجاهيل الثلاثة', detail: `x = ${fmtNum(x, r)} ، y = ${fmtNum(y, r)} ، z = ${fmtNum(z, r)}` },
    ],
  };
}

/* ============================================================================
 * CALCULUS & ANALYSIS
 * ============================================================================ */

export function solveCalculus(
  expr: string,
  op: 'derivative' | 'integral' | 'limit',
  pointX: number,
  lowerA: number,
  upperB: number,
  r: RoundingMode
): SolutionResult {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');

  if (op === 'derivative') {
    const h = 1e-4;
    const fx = f(pointX);
    // 5-point central difference for high accuracy
    const d1 = (-f(pointX + 2 * h) + 8 * f(pointX + h) - 8 * f(pointX - h) + f(pointX - 2 * h)) / (12 * h);
    const d2 = (-f(pointX + 2 * h) + 16 * f(pointX + h) - 30 * fx + 16 * f(pointX - h) - f(pointX - 2 * h)) / (12 * h * h);
    if (!Number.isFinite(fx) || !Number.isFinite(d1) || !Number.isFinite(d2)) {
      throw new Error('الدالة غير معرفة عند نقطة الاشتقاق (خط تقارب رأسي أو خارج المجال).');
    }
    const tangentB = fx - d1 * pointX;

    return {
      banner: `f'(${fmtNum(pointX, r)}) = ${fmtNum(d1, r)}  |  f''(${fmtNum(pointX, r)}) = ${fmtNum(d2, r)}`,
      metrics: [
        { label: `f(${fmtNum(pointX, r)})`, value: fmtNum(fx, r) },
        { label: `المشتقة الأولى f'`, value: fmtNum(d1, r) },
        { label: `المشتقة الثانية f''`, value: fmtNum(d2, r) },
        { label: 'التقعر', value: d2 > 1e-6 ? 'مقعر لأعلى ∪' : d2 < -1e-6 ? 'مقعر لأسفل ∩' : 'نقطة انعطاف محتملة' },
      ],
      steps: [
        { title: 'قيمة الدالة عند النقطة', detail: `f(${fmtNum(pointX, r)}) = ${fmtNum(fx, r)}` },
        { title: 'المشتقة الأولى (ميل المماس)', detail: `f'(${fmtNum(pointX, r)}) = ${fmtNum(d1, r)}` },
        { title: 'معادلة المماس عند النقطة', detail: `y = ${fmtNum(d1, r)}x + (${fmtNum(tangentB, r)})` },
        { title: 'المشتقة الثانية والتقعر', detail: `f''(${fmtNum(pointX, r)}) = ${fmtNum(d2, r)}` },
      ],
    };
  }

  if (op === 'integral') {
    const n = 400; // Simpson's 1/3 rule with 400 subintervals
    const h = (upperB - lowerA) / n;
    const fa = f(lowerA);
    const fb = f(upperB);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
      throw new Error('الدالة غير معرفة عند أحد حدي التكامل.');
    }
    let sum = fa + fb;
    let absSum = Math.abs(fa) + Math.abs(fb);
    for (let i = 1; i < n; i++) {
      const weight = i % 2 === 0 ? 2 : 4;
      const val = f(lowerA + i * h);
      if (!Number.isFinite(val)) {
        throw new Error('توجد نقطة عدم اتصال أو خط تقارب رأسي داخل فترة التكامل.');
      }
      sum += weight * val;
      absSum += weight * Math.abs(val);
    }
    const integral = (h / 3) * sum;
    const totalArea = (h / 3) * absSum;
    const avgVal = upperB !== lowerA ? integral / (upperB - lowerA) : fa;

    return {
      banner: `∫[${fmtNum(lowerA, r)} → ${fmtNum(upperB, r)}] f(x) dx = ${fmtNum(integral, r)}`,
      metrics: [
        { label: 'التكامل المحدد', value: fmtNum(integral, r) },
        { label: 'المساحة الهندسية |f|', value: fmtNum(totalArea, r) },
        { label: 'متوسط الدالة', value: fmtNum(avgVal, r) },
      ],
      steps: [
        { title: 'تطبيق قاعدة سيمبسون المركبة (n = 400)', detail: `حساب التكامل على الفترة [${lowerA}, ${upperB}]` },
        { title: 'صافي التكامل المحدد', detail: `∫ f(x) dx = ${fmtNum(integral, r)}` },
        { title: 'المساحة الكلية المحصورة مع محور X', detail: `∫ |f(x)| dx = ${fmtNum(totalArea, r)}` },
      ],
    };
  }

  // Limit
  const eps = [1e-2, 1e-4, 1e-6];
  const leftVals = eps.map((d) => f(pointX - d));
  const rightVals = eps.map((d) => f(pointX + d));
  const left = leftVals[leftVals.length - 1];
  const right = rightVals[rightVals.length - 1];
  const exists = Number.isFinite(left) && Number.isFinite(right) && Math.abs(left - right) < 1e-3;
  const limitVal = exists ? (left + right) / 2 : NaN;

  return {
    banner: exists
      ? `lim (x → ${fmtNum(pointX, r)}) = ${fmtNum(limitVal, r)}`
      : `النهاية غير متساوية (يسار: ${fmtNum(left, r)} ≠ يمين: ${fmtNum(right, r)})`,
    metrics: [
      { label: 'النهاية اليسرى x⁻', value: fmtNum(left, r) },
      { label: 'النهاية اليمنى x⁺', value: fmtNum(right, r) },
      { label: 'الوجود', value: exists ? 'موجودة ومتصلة' : 'غير موجودة' },
    ],
    steps: [
      { title: 'الاقتراب من اليسار (x → c⁻)', detail: `القيم: ${leftVals.map((v) => fmtNum(v, r)).join(' → ')}` },
      { title: 'الاقتراب من اليمين (x → c⁺)', detail: `القيم: ${rightVals.map((v) => fmtNum(v, r)).join(' → ')}` },
      { title: 'الخلاصة', detail: exists ? `النهاية = ${fmtNum(limitVal, r)}` : 'النهاية اليمنى لا تساوي اليسرى.' },
    ],
  };
}

/* ============================================================================
 * PRIME FACTORIZATION, GCD, LCM, MATRICES, STATISTICS
 * ============================================================================ */

export function primeFactorize(n: number): string {
  let num = Math.abs(Math.floor(n));
  if (num < 2) return String(num);
  const factors: Array<[number, number]> = [];
  for (let p = 2; p * p <= num; p++) {
    if (num % p === 0) {
      let count = 0;
      while (num % p === 0) {
        num /= p;
        count++;
      }
      factors.push([p, count]);
    }
  }
  if (num > 1) factors.push([num, 1]);
  return factors.map(([p, c]) => (c > 1 ? `${p}^${c}` : `${p}`)).join(' × ');
}

export function solveGcdLcmNumbers(nums: number[]): SolutionResult {
  const clean = nums.map((n) => Math.abs(Math.round(n))).filter((n) => n > 0);
  if (clean.length < 2) {
    throw new Error('أدخل عددين صحيحين موجبين على الأقل.');
  }
  const gcd2 = (a: number, b: number): number => (b === 0 ? a : gcd2(b, a % b));
  const lcm2 = (a: number, b: number): number => (a * b) / gcd2(a, b);
  const g = clean.reduce(gcd2);
  const l = clean.reduce(lcm2);

  return {
    banner: `GCD = ${g}  |  LCM = ${l}`,
    metrics: [
      { label: 'القاسم المشترك الأكبر (GCD)', value: String(g) },
      { label: 'المضاعف المشترك الأصغر (LCM)', value: String(l) },
      { label: 'عدد الأعداد', value: String(clean.length) },
    ],
    steps: [
      ...clean.map((n) => ({
        title: `التحليل الأولي للعدد ${n}`,
        detail: `${n} = ${primeFactorize(n)}`,
      })),
      {
        title: 'استخراج GCD و LCM',
        detail: `GCD = ${g} (${primeFactorize(g)}) | LCM = ${l} (${primeFactorize(l)})`,
      },
    ],
  };
}

export function calculateStatistics(numbers: number[], r: RoundingMode): SolutionResult {
  if (numbers.length === 0) throw new Error('أدخل مجموعة أرقام صالحة.');
  const sorted = [...numbers].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const val of sorted) {
    const f = (freq.get(val) || 0) + 1;
    freq.set(val, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = maxFreq > 1 ? [...freq.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

  const sqDiffs = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
  const popVariance = sqDiffs / n;
  const popStd = Math.sqrt(popVariance);
  const sampleVariance = n > 1 ? sqDiffs / (n - 1) : 0;
  const sampleStd = Math.sqrt(sampleVariance);

  const percentile = (p: number) => {
    const idx = (p / 100) * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  };
  const q1 = percentile(25);
  const q3 = percentile(75);

  return {
    banner: `المتوسط (Mean) = ${fmtNum(mean, r)}  |  الوسيط = ${fmtNum(median, r)}  |  الانحراف المعياري (σ) = ${fmtNum(popStd, r)}`,
    metrics: [
      { label: 'المجموع (Sum)', value: fmtNum(sum, r) },
      { label: 'المتوسط الحسابي', value: fmtNum(mean, r) },
      { label: 'الوسيط (Median)', value: fmtNum(median, r) },
      { label: 'الانحراف المعياري (σ)', value: fmtNum(popStd, r) },
    ],
    steps: [
      { title: 'ترتيب البيانات تصاعدياً', detail: sorted.map((v) => fmtNum(v, r)).join(', ') },
      { title: 'مقاييس النزعة المركزية', detail: `المتوسط = ${fmtNum(mean, r)} | الوسيط = ${fmtNum(median, r)} | المنوال = ${modes.length ? modes.map((v) => fmtNum(v, r)).join(', ') : 'لا يوجد منوال متكرر'}` },
      { title: 'مقاييس التشتت والربيعيات', detail: `المدى = ${fmtNum(sorted[n - 1] - sorted[0], r)} | Q1 = ${fmtNum(q1, r)} | Q3 = ${fmtNum(q3, r)} | IQR = ${fmtNum(q3 - q1, r)}` },
      { title: 'التباين والانحراف المعياري', detail: `مجتمع: σ² = ${fmtNum(popVariance, r)}, σ = ${fmtNum(popStd, r)} | عينة: s² = ${fmtNum(sampleVariance, r)}, s = ${fmtNum(sampleStd, r)}` },
    ],
  };
}

/* ============================================================================
 * FRACTION APPROXIMATION, INEQUALITIES, TAYLOR, REGRESSION, PROBABILITY
 * ============================================================================ */

export function decimalToFraction(value: number, maxDenominator = 10000): string | null {
  if (!Number.isFinite(value)) return null;
  if (Number.isInteger(value)) return `${value}/1`;
  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);
  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = absVal;
  for (let i = 0; i < 32; i++) {
    const a = Math.floor(b);
    const auxH = h1;
    h1 = a * h1 + h2;
    h2 = auxH;
    const auxK = k1;
    k1 = a * k1 + k2;
    k2 = auxK;
    if (k1 > maxDenominator) break;
    if (Math.abs(absVal - h1 / k1) < 1e-10) {
      return `${sign}${h1}/${k1}`;
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  if (k2 > 0 && k2 <= maxDenominator && Math.abs(absVal - h2 / k2) < 1e-10) {
    return `${sign}${h2}/${k2}`;
  }
  return null;
}

export type InequalitySign = '>' | '>=' | '<' | '<=';

export function solveInequality(
  a: number,
  b: number,
  c: number,
  sign: InequalitySign,
  r: RoundingMode
): SolutionResult {
  const strict = sign === '>' || sign === '<';
  const wantPositive = sign === '>' || sign === '>=';
  const lb = strict ? '(' : '[';
  const rb = strict ? ')' : ']';

  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      const holds =
        sign === '>'
          ? c > 0
          : sign === '>='
            ? c >= 0
            : sign === '<'
              ? c < 0
              : c <= 0;
      return {
        banner: holds ? 'جميع الأعداد الحقيقية ℝ = (-∞, ∞)' : 'مجموعة الحل فارغة ∅',
        steps: [
          {
            title: 'متباينة ثابتة',
            detail: `${fmtNum(c, r)} ${sign} 0 ← ${holds ? 'عبارة صحيحة دائماً' : 'عبارة خاطئة دائماً'}`,
          },
        ],
      };
    }
    const root = -c / b;
    const greaterDir = wantPositive ? b > 0 : b < 0;
    const interval = greaterDir
      ? `${lb}${fmtNum(root, r)}, ∞)`
      : `(-∞, ${fmtNum(root, r)}${rb}`;
    return {
      banner: `مجموعة الحل: ${interval}`,
      metrics: [
        { label: 'النقطة الحرجة', value: fmtNum(root, r) },
        { label: 'اتجاه الفترة', value: greaterDir ? `x ${strict ? '>' : '≥'} ${fmtNum(root, r)}` : `x ${strict ? '<' : '≤'} ${fmtNum(root, r)}` },
      ],
      steps: [
        { title: 'تحويل المتباينة الخطية', detail: `${b}x + (${c}) ${sign} 0` },
        { title: 'عزل المتغير x', detail: `النقطة الحرجة x = ${fmtNum(root, r)} ← الفترة: ${interval}` },
      ],
    };
  }

  const disc = b * b - 4 * a * c;
  if (disc < -1e-12) {
    const alwaysPositive = a > 0;
    const allReal = wantPositive ? alwaysPositive : !alwaysPositive;
    return {
      banner: allReal ? 'مجموعة الحل: جميع الأعداد الحقيقية ℝ = (-∞, ∞)' : 'مجموعة الحل فارغة ∅',
      metrics: [
        { label: 'المميز Δ', value: fmtNum(disc, r) },
        { label: 'الإشارة الدائمة', value: alwaysPositive ? 'موجبة دائماً (+)' : 'سالبة دائماً (-)' },
      ],
      steps: [
        { title: 'حساب المميز Δ', detail: `Δ = ${fmtNum(disc, r)} < 0 ← لا توجد جذور حقيقية، والإشارة تتبع إشارة المعامل a (${a > 0 ? '+' : '-'})` },
        { title: 'النتيجة', detail: allReal ? 'المتباينة محققة لكل x ∈ ℝ' : 'لا توجد أي قيمة حقيقية تحقق المتباينة.' },
      ],
    };
  }

  if (Math.abs(disc) <= 1e-12) {
    const root = -b / (2 * a);
    const sameSign = (wantPositive && a > 0) || (!wantPositive && a < 0);
    let interval = '∅';
    if (sameSign) {
      interval = strict ? `(-∞, ${fmtNum(root, r)}) ∪ (${fmtNum(root, r)}, ∞)` : '(-∞, ∞)';
    } else if (!strict) {
      interval = `{${fmtNum(root, r)}}`;
    }
    return {
      banner: `مجموعة الحل: ${interval}`,
      metrics: [
        { label: 'الجذر المكرر', value: fmtNum(root, r) },
        { label: 'المميز Δ', value: '0' },
      ],
      steps: [
        { title: 'تحليل المربع الكامل', detail: `الجذر الوحيد x = ${fmtNum(root, r)}` },
        { title: 'دراسة الإشارة', detail: `الفترة الناتجة: ${interval}` },
      ],
    };
  }

  const s = Math.sqrt(disc);
  const r1 = (-b - s) / (2 * a);
  const r2 = (-b + s) / (2 * a);
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);

  // Outside roots matches sign of 'a'; between roots is opposite sign of 'a'
  const outsideRoots = (wantPositive && a > 0) || (!wantPositive && a < 0);
  const interval = outsideRoots
    ? `(-∞, ${fmtNum(lo, r)}${rb} ∪ ${lb}${fmtNum(hi, r)}, ∞)`
    : `${lb}${fmtNum(lo, r)}, ${fmtNum(hi, r)}${rb}`;

  return {
    banner: `مجموعة الحل: ${interval}`,
    metrics: [
      { label: 'الجذر الأصغر', value: fmtNum(lo, r) },
      { label: 'الجذر الأكبر', value: fmtNum(hi, r) },
      { label: 'المميز Δ', value: fmtNum(disc, r) },
      { label: 'التمثيل', value: outsideRoots ? 'خارج الجذرين' : 'بين الجذرين' },
    ],
    steps: [
      { title: 'إيجاد الجذور الحدية', detail: `x₁ = ${fmtNum(lo, r)} ، x₂ = ${fmtNum(hi, r)}` },
      { title: 'جدول الإشارة على خط الأعداد', detail: `إشارة (${a > 0 ? '+' : '-'}) خارج [${fmtNum(lo, r)}, ${fmtNum(hi, r)}] وعكسها داخله.` },
      { title: 'فترة الحل النهائية', detail: interval },
    ],
  };
}

export function solveTaylorExpansion(
  expr: string,
  centerA: number,
  evalX: number,
  degree: number,
  r: RoundingMode
): SolutionResult {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const deg = Math.max(1, Math.min(6, Math.round(degree)));
  const h = 0.05;

  // Finite difference stencils at centerA up to order 6
  const nthDeriv = (n: number): number => {
    if (n === 0) return f(centerA);
    // Forward/central recursive finite difference with step h
    let sum = 0;
    for (let k = 0; k <= n; k++) {
      const binom = factorial(n) / (factorial(k) * factorial(n - k));
      const sign = k % 2 === 0 ? 1 : -1;
      const offset = (n / 2 - k) * h;
      sum += sign * binom * f(centerA + offset);
    }
    return sum / Math.pow(h, n);
  };

  const terms: string[] = [];
  let approxVal = 0;
  for (let n = 0; n <= deg; n++) {
    const deriv = nthDeriv(n);
    const coeff = deriv / factorial(n);
    approxVal += coeff * Math.pow(evalX - centerA, n);
    if (Math.abs(coeff) > 1e-8) {
      const cStr = fmtNum(coeff, r);
      const base =
        n === 0
          ? ''
          : centerA === 0
            ? n === 1
              ? 'x'
              : `x^${n}`
            : n === 1
              ? `(x - ${centerA})`
              : `(x - ${centerA})^${n}`;
      terms.push(`${cStr}${base}`);
    }
  }

  const exactVal = f(evalX);
  const absErr = Math.abs(exactVal - approxVal);

  return {
    banner: `P${deg}(${fmtNum(evalX, r)}) = ${fmtNum(approxVal, r)}  |  f(${fmtNum(evalX, r)}) = ${fmtNum(exactVal, r)}`,
    metrics: [
      { label: `تقريب تايلور P${deg}(x)`, value: fmtNum(approxVal, r) },
      { label: 'القيمة الحقيقية f(x)', value: fmtNum(exactVal, r) },
      { label: 'الخطأ المطلق |f - P|', value: fmtNum(absErr, r) },
    ],
    steps: [
      {
        title: `متعددة حدود تايلور من الدرجة ${deg} حول a = ${centerA}`,
        detail: terms.length ? terms.join(' + ').replace(/\+ -/g, '- ') : '0',
      },
      {
        title: `المقارنة العددية عند x = ${evalX}`,
        detail: `التقريب = ${fmtNum(approxVal, r)} ، الدقيق = ${fmtNum(exactVal, r)} ، دقة الخطأ = ${fmtNum(absErr, r)}`,
      },
    ],
  };
}

export function calculateLinearRegression(
  points: Array<{ x: number; y: number }>,
  r: RoundingMode
): {
  slope: number;
  intercept: number;
  pearsonR: number;
  rSquared: number;
  solution: SolutionResult;
} {
  if (points.length < 2) {
    throw new Error('أدخل نقطتين (x, y) على الأقل لحساب خط الانحدار.');
  }
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;

  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXX += p.x * p.x;
    sumYY += p.y * p.y;
    sumXY += p.x * p.y;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;
  const sxx = sumXX - n * meanX * meanX;
  const syy = sumYY - n * meanY * meanY;
  const sxy = sumXY - n * meanX * meanY;

  if (Math.abs(sxx) < 1e-12) {
    throw new Error('قيم X متطابقة تماماً ولا يمكن تعريف ميل خط الانحدار.');
  }

  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  const denomR = Math.sqrt(sxx * syy);
  const pearsonR = denomR > 1e-12 ? sxy / denomR : 0;
  const rSquared = pearsonR * pearsonR;

  const eqStr = `y = ${fmtNum(slope, r)}x ${intercept >= 0 ? '+' : '-'} ${fmtNum(Math.abs(intercept), r)}`;
  const strength =
    Math.abs(pearsonR) >= 0.85
      ? 'ارتباط قوي جداً'
      : Math.abs(pearsonR) >= 0.6
        ? 'ارتباط متوسط إلى قوي'
        : 'ارتباط ضعيف';

  return {
    slope,
    intercept,
    pearsonR,
    rSquared,
    solution: {
      banner: `معادلة الانحدار: ${eqStr}  |  R² = ${fmtNum(rSquared, r)}`,
      metrics: [
        { label: 'الميل (m)', value: fmtNum(slope, r) },
        { label: 'المقطع (b)', value: fmtNum(intercept, r) },
        { label: 'معامل بيرسون (r)', value: fmtNum(pearsonR, r) },
        { label: 'معامل التحديد (R²)', value: fmtNum(rSquared, r) },
      ],
      steps: [
        { title: 'المتوسطات والمجاميع', detail: `x̄ = ${fmtNum(meanX, r)} ، ȳ = ${fmtNum(meanY, r)} ، عدد النقاط = ${n}` },
        { title: 'معادلة خط الأفضل مطابقة (OLS)', detail: eqStr },
        { title: 'قوة العلاقة الخطية', detail: `r = ${fmtNum(pearsonR, r)} (${strength}) ، يفسر النموذج ${fmtNum(rSquared * 100, r)}% من التباين.` },
      ],
    },
  };
}

export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

export function normalPdf(z: number): number {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * z * z);
}

export function modPowBig(base: bigint, exp: bigint, mod: bigint): bigint {
  if (mod <= 0n) throw new Error('Modulus must be positive');
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e % 2n === 1n) result = (result * b) % mod;
    e /= 2n;
    b = (b * b) % mod;
  }
  return result;
}

export function extendedGcd(a: number, b: number): { gcd: number; x: number; y: number } {
  let oldR = a;
  let r = b;
  let oldS = 1;
  let s = 0;
  let oldT = 0;
  let t = 1;
  while (r !== 0) {
    const q = Math.trunc(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  return { gcd: Math.abs(oldR), x: oldR < 0 ? -oldS : oldS, y: oldR < 0 ? -oldT : oldT };
}

export function eulerTotient(n: number): number {
  let num = Math.floor(Math.abs(n));
  if (num < 1) return 0;
  let result = num;
  for (let p = 2; p * p <= num; p++) {
    if (num % p === 0) {
      while (num % p === 0) num /= p;
      result -= result / p;
    }
  }
  if (num > 1) result -= result / num;
  return Math.round(result);
}

export function isPrimeNumber(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2 || n === 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export function getDivisors(n: number): number[] {
  const num = Math.floor(Math.abs(n));
  if (num === 0 || num > 1e7) return [];
  const small: number[] = [];
  const large: number[] = [];
  for (let i = 1; i * i <= num; i++) {
    if (num % i === 0) {
      small.push(i);
      if (i !== num / i) large.unshift(num / i);
    }
  }
  return [...small, ...large];
}

