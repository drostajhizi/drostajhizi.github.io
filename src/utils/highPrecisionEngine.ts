import Decimal from 'decimal.js';
import type { AngleMode, RoundingMode } from '../types/math';
import { FUNCTIONS, tokenizeMath, type Token } from './mathEngine';

// 80 decimal digits internal working precision eliminates IEEE-754 rounding & cancellation errors
export const HP = Decimal.clone({
  precision: 80,
  rounding: Decimal.ROUND_HALF_UP,
  toExpPos: 24,
  toExpNeg: -10,
});

export type HPDecimal = InstanceType<typeof HP>;

const ZERO = new HP(0);
const ONE = new HP(1);
const TWO = new HP(2);
const THREE = new HP(3);
const HALF = new HP('0.5');
const PI_HP = HP.acos(-1);
const E_HP = ONE.exp();
const TAU_HP = PI_HP.times(2);
const PHI_HP = new HP(5).sqrt().plus(1).div(2);
const SQRT2_HALF_HP = TWO.sqrt().div(2);
const SQRT3_HALF_HP = THREE.sqrt().div(2);
const RAD_PER_DEG_HP = PI_HP.div(180);
const DEG_PER_RAD_HP = new HP(180).div(PI_HP);

const HP_CONSTANTS: Record<string, HPDecimal> = {
  pi: PI_HP,
  π: PI_HP,
  e: E_HP,
  tau: TAU_HP,
  phi: PHI_HP,
};

function cleanZeroHP(v: HPDecimal): HPDecimal {
  return v.abs().lt('1e-65') ? ZERO : v;
}

export function factorialHP(n: HPDecimal): HPDecimal {
  if (!n.isFinite() || n.isNeg() || !n.isInteger()) {
    throw new Error('المضروب (!) معرّف للأعداد الصحيحة غير السالبة فقط.');
  }
  const intN = n.toNumber();
  if (intN > 5000) {
    throw new Error('قيمة المضروب أكبر من الحد المسموح (n ≤ 5000).');
  }
  let acc = ONE;
  for (let i = 2; i <= intN; i++) {
    acc = acc.times(i);
  }
  return acc;
}

export function trigSinCosHP(
  arg: HPDecimal,
  angleMode: AngleMode = 'DEG'
): { sin: HPDecimal; cos: HPDecimal } {
  if (!arg.isFinite()) {
    throw new Error('قيمة غير منتهية داخل الدالة المثلثية.');
  }

  if (angleMode === 'DEG') {
    let deg = arg.mod(360);
    if (deg.isNeg()) deg = deg.plus(360);
    if (deg.minus(360).abs().lt('1e-65')) deg = ZERO;

    const nearest90 = deg.div(90).round();
    const q = ((nearest90.toNumber() % 4) + 4) % 4;
    let rDeg = deg.minus(nearest90.times(90));
    if (rDeg.abs().lt('1e-65')) rDeg = ZERO;

    let sinR: HPDecimal;
    let cosR: HPDecimal;

    if (rDeg.isZero()) {
      sinR = ZERO;
      cosR = ONE;
    } else if (rDeg.abs().minus(30).abs().lt('1e-65')) {
      sinR = rDeg.isNeg() ? HALF.neg() : HALF;
      cosR = SQRT3_HALF_HP;
    } else if (rDeg.abs().minus(45).abs().lt('1e-65')) {
      sinR = rDeg.isNeg() ? SQRT2_HALF_HP.neg() : SQRT2_HALF_HP;
      cosR = SQRT2_HALF_HP;
    } else {
      const rRad = rDeg.times(RAD_PER_DEG_HP);
      sinR = rRad.sin();
      cosR = rRad.cos();
    }

    if (q === 0) return { sin: cleanZeroHP(sinR), cos: cleanZeroHP(cosR) };
    if (q === 1) return { sin: cleanZeroHP(cosR), cos: cleanZeroHP(sinR.neg()) };
    if (q === 2) return { sin: cleanZeroHP(sinR.neg()), cos: cleanZeroHP(cosR.neg()) };
    return { sin: cleanZeroHP(cosR.neg()), cos: cleanZeroHP(sinR) };
  }

  // RAD mode: snap ONLY when arg is within 1e-60 of an exact k*pi/6 or k*pi/4 multiple
  const piDiv6 = PI_HP.div(6);
  const k6 = arg.div(piDiv6).round();
  if (arg.minus(k6.times(piDiv6)).abs().lt('1e-60')) {
    return trigSinCosHP(k6.times(30), 'DEG');
  }

  const piDiv4 = PI_HP.div(4);
  const k4 = arg.div(piDiv4).round();
  if (arg.minus(k4.times(piDiv4)).abs().lt('1e-60')) {
    return trigSinCosHP(k4.times(45), 'DEG');
  }

  // Reduce large radians mod 2*pi in 80-digit arithmetic
  const reduced = arg.mod(TAU_HP);
  return {
    sin: cleanZeroHP(reduced.sin()),
    cos: cleanZeroHP(reduced.cos()),
  };
}

export function evaluateExpressionHP(
  raw: string,
  vars: Record<string, string | number | HPDecimal> = {},
  angleMode: AngleMode = 'DEG'
): HPDecimal {
  const tokens = tokenizeMath(raw);
  if (tokens.length === 0) throw new Error('تعبير رياضي فارغ');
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

  const fromRad = (rad: HPDecimal): HPDecimal => {
    if (angleMode === 'DEG') {
      const deg = rad.times(DEG_PER_RAD_HP);
      const nearest = deg.round();
      if (deg.minus(nearest).abs().lt('1e-55')) return nearest;
      return cleanZeroHP(deg);
    }
    return cleanZeroHP(rad);
  };

  const clampUnit = (v: HPDecimal, fnName: string): HPDecimal => {
    if (v.abs().gt(1)) {
      if (v.abs().minus(1).lte('1e-60')) {
        return v.isNeg() ? ONE.neg() : ONE;
      }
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

  function evalNamedFunctionHP(name: string, arg: HPDecimal): HPDecimal {
    switch (name) {
      case 'sin':
        return trigSinCosHP(arg, angleMode).sin;
      case 'cos':
        return trigSinCosHP(arg, angleMode).cos;
      case 'tan': {
        const { sin, cos } = trigSinCosHP(arg, angleMode);
        if (cos.abs().lt('1e-60')) {
          throw new Error('غير معرف: دالة tan غير معرّفة عند 90° ± 180°k (cos = 0).');
        }
        return cleanZeroHP(sin.div(cos));
      }
      case 'cot': {
        const { sin, cos } = trigSinCosHP(arg, angleMode);
        if (sin.abs().lt('1e-60')) {
          throw new Error('غير معرف: دالة cot غير معرّفة عند 0° ± 180°k (sin = 0).');
        }
        return cleanZeroHP(cos.div(sin));
      }
      case 'sec': {
        const { cos } = trigSinCosHP(arg, angleMode);
        if (cos.abs().lt('1e-60')) {
          throw new Error('غير معرف: دالة sec = 1/cos غير معرّفة عندما cos = 0.');
        }
        return ONE.div(cos);
      }
      case 'csc':
      case 'cosec': {
        const { sin } = trigSinCosHP(arg, angleMode);
        if (sin.abs().lt('1e-60')) {
          throw new Error('غير معرف: دالة csc = 1/sin غير معرّفة عندما sin = 0.');
        }
        return ONE.div(sin);
      }
      case 'asin':
      case 'arcsin':
        return fromRad(clampUnit(arg, name).asin());
      case 'acos':
      case 'arccos':
        return fromRad(clampUnit(arg, name).acos());
      case 'atan':
      case 'arctan':
        return fromRad(arg.atan());
      case 'acsc':
      case 'acosec':
      case 'arccsc':
        if (arg.abs().lt(1) && ONE.minus(arg.abs()).gt('1e-60')) {
          throw new Error(`المجال المسموح لدالة ${name} هو |x| ≥ 1.`);
        }
        return fromRad(clampUnit(ONE.div(arg), name).asin());
      case 'asec':
      case 'arcsec':
        if (arg.abs().lt(1) && ONE.minus(arg.abs()).gt('1e-60')) {
          throw new Error(`المجال المسموح لدالة ${name} هو |x| ≥ 1.`);
        }
        return fromRad(clampUnit(ONE.div(arg), name).acos());
      case 'acot':
      case 'arccot':
        if (arg.abs().lt('1e-60')) return fromRad(PI_HP.div(2));
        return fromRad(arg.gt(0) ? ONE.div(arg).atan() : ONE.div(arg).atan().plus(PI_HP));
      case 'sinh':
        if (arg.abs().gt(1e7)) {
          throw new Error('القيمة المدخلة لدالة sinh تتجاوز الحد الحسابي المسموح.');
        }
        return cleanZeroHP(arg.sinh());
      case 'cosh':
        if (arg.abs().gt(1e7)) {
          throw new Error('القيمة المدخلة لدالة cosh تتجاوز الحد الحسابي المسموح.');
        }
        return arg.cosh();
      case 'tanh':
        return cleanZeroHP(arg.tanh());
      case 'csch':
        if (arg.abs().lt('1e-65')) {
          throw new Error('غير معرف: دالة csch(0) غير معرّفة (القسمة على صفر).');
        }
        return ONE.div(arg.sinh());
      case 'sech':
        return ONE.div(arg.cosh());
      case 'coth':
        if (arg.abs().lt('1e-65')) {
          throw new Error('غير معرف: دالة coth(0) غير معرّفة (القسمة على صفر).');
        }
        return ONE.div(arg.tanh());
      case 'asinh':
      case 'arcsinh':
        return cleanZeroHP(arg.asinh());
      case 'acosh':
      case 'arccosh':
        if (arg.lt(1)) {
          if (ONE.minus(arg).lte('1e-60')) return ZERO;
          throw new Error('المجال المسموح لدالة acosh هو x ≥ 1 فقط.');
        }
        return cleanZeroHP(arg.acosh());
      case 'atanh':
      case 'arctanh':
        if (arg.abs().gte(1)) {
          throw new Error('المجال المسموح لدالة atanh هو (-1, 1) فقط.');
        }
        return cleanZeroHP(arg.atanh());
      case 'acsch':
      case 'arccsch':
        if (arg.abs().lt('1e-65')) {
          throw new Error('غير معرف: دالة acsch(0) غير معرّفة.');
        }
        return cleanZeroHP(ONE.div(arg).asinh());
      case 'asech':
      case 'arcsech':
        if (arg.lte(0) || arg.gt(1)) {
          throw new Error('المجال المسموح لدالة asech هو (0, 1] فقط.');
        }
        return cleanZeroHP(ONE.div(arg).acosh());
      case 'acoth':
      case 'arccoth':
        if (arg.abs().lte(1)) {
          throw new Error('المجال المسموح لدالة acoth هو |x| > 1 فقط.');
        }
        return cleanZeroHP(ONE.div(arg).atanh());
      case 'sqrt':
        if (arg.lt(0)) {
          throw new Error('الجذر التربيعي لعدد سالب غير معرّف في الأعداد الحقيقية.');
        }
        return arg.sqrt();
      case 'cbrt':
        return arg.isNeg() ? arg.neg().cbrt().neg() : arg.cbrt();
      case 'abs':
        return arg.abs();
      case 'ln':
      case 'in':
        if (arg.lte(0)) {
          throw new Error('اللوغاريتم الطبيعي ln(x) غير معرّف عند x ≤ 0 في الأعداد الحقيقية.');
        }
        return cleanZeroHP(arg.ln());
      case 'log':
      case 'log10':
        if (arg.lte(0)) {
          throw new Error('اللوغاريتم العشري log(x) غير معرّف عند x ≤ 0 في الأعداد الحقيقية.');
        }
        return cleanZeroHP(arg.log(10));
      case 'log2':
        if (arg.lte(0)) {
          throw new Error('اللوغاريتم الثنائي log2(x) غير معرّف عند x ≤ 0 في الأعداد الحقيقية.');
        }
        return cleanZeroHP(arg.log(2));
      case 'exp':
        if (arg.abs().gt(1e7)) {
          throw new Error('الأس يتجاوز الحد الحسابي المسموح.');
        }
        return arg.exp();
      case 'floor':
        return arg.floor();
      case 'ceil':
        return arg.ceil();
      case 'round':
        return arg.round();
      case 'sign':
        return arg.isZero() ? ZERO : arg.isNeg() ? ONE.neg() : ONE;
      default:
        throw new Error(`دالة غير معروفة: "${name}"`);
    }
  }

  function parseExpression(): HPDecimal {
    enterDepth();
    try {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left.plus(right) : left.minus(right);
      }
      return left;
    } finally {
      leaveDepth();
    }
  }

  function parseTerm(): HPDecimal {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseUnary();
      if (op === '*') {
        left = left.times(right);
      } else {
        if (right.isZero()) {
          throw new Error('غير معرف: لا يمكن القسمة على صفر.');
        }
        left = left.div(right);
      }
    }
    return left;
  }

  function parseUnary(): HPDecimal {
    if (peek()?.type === 'op') {
      const opVal = (peek() as { type: 'op'; value: string }).value;
      if (opVal === '+' || opVal === '-') {
        consume();
        const val = parseUnary();
        return opVal === '-' ? val.neg() : val;
      }
    }
    return parsePower();
  }

  function parsePower(): HPDecimal {
    const base = parsePostfix();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exponent = parseUnary();
      if (base.isZero() && exponent.isNeg()) {
        throw new Error('غير معرف: رفع الصفر لأس سالب (قسمة على صفر).');
      }
      if (base.isNeg() && !exponent.isInteger()) {
        throw new Error('غير معرف: رفع عدد سالب لأس غير صحيح في الأعداد الحقيقية.');
      }
      return base.pow(exponent);
    }
    return base;
  }

  function parsePostfix(): HPDecimal {
    let val = parsePrimary();
    while (peek()?.type === 'op') {
      const opVal = (peek() as { type: 'op'; value: string }).value;
      if (opVal === '!') {
        consume();
        val = factorialHP(val);
      } else if (opVal === '%') {
        consume();
        val = val.div(100);
      } else if (opVal === '°') {
        consume();
        if (angleMode === 'RAD') {
          val = val.times(RAD_PER_DEG_HP);
        }
      } else {
        break;
      }
    }
    return val;
  }

  function parsePrimary(): HPDecimal {
    const tok = peek();
    if (!tok) throw new Error('نهاية غير متوقعة في التعبير الرياضي');

    if (tok.type === 'num') {
      consume();
      return new HP(tok.raw);
    }

    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('قوس إغلاق مفقود ")"');
      consume();
      return val;
    }

    if (tok.type === 'ident') {
      consume();
      let name = tok.value;

      if (FUNCTIONS.has(name)) {
        let postPower: HPDecimal | null = null;
        if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
          consume();
          const expVal = parseUnary();
          if (expVal.equals(-1) && Object.prototype.hasOwnProperty.call(INVERSE_MAP, name)) {
            name = INVERSE_MAP[name];
          } else {
            postPower = expVal;
          }
        }

        let arg: HPDecimal;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseExpression();
          if (peek()?.type !== 'rparen') throw new Error(`قوس إغلاق مفقود بعد ${name}(...)`);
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
          throw new Error(`الدالة "${name}" تحتاج قيمة أو أقواس، مثل: ${name}(x)`);
        }

        const fnVal = evalNamedFunctionHP(name, arg);
        if (postPower !== null) {
          if (fnVal.isZero() && postPower.isNeg()) {
            throw new Error('غير معرف: رفع الصفر لأس سالب.');
          }
          if (fnVal.isNeg() && !postPower.isInteger()) {
            throw new Error('غير معرف: أس غير صحيح لقيمة سالبة.');
          }
          return fnVal.pow(postPower);
        }
        return fnVal;
      }

      if (Object.prototype.hasOwnProperty.call(vars, name)) {
        const v = vars[name];
        return HP.isDecimal(v) ? v : new HP(v);
      }
      if (Object.prototype.hasOwnProperty.call(HP_CONSTANTS, name)) return HP_CONSTANTS[name];
      throw new Error(`رمز غير معروف: "${name}"`);
    }

    throw new Error('صيغة رياضية غير صالحة');
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error('رموز زائدة غير متوقعة في نهاية التعبير');
  }
  if (!result.isFinite()) {
    throw new Error('نتيجة غير منتهية أو خارج النطاق الحسابي.');
  }
  return result;
}

export function formatHP(
  val: HPDecimal,
  rounding: RoundingMode = 'auto',
  highPrecisionDigits = 30
): string {
  if (!val.isFinite()) return val.isNeg() ? '-∞' : '∞';
  if (val.isZero()) return '0';

  if (rounding === 'auto' || rounding === 'exact') {
    const sig = Math.max(12, Math.min(60, rounding === 'exact' ? Math.max(highPrecisionDigits, 40) : highPrecisionDigits));
    const rounded = val.toSignificantDigits(sig);
    return rounded.isZero() ? '0' : rounded.toString();
  }

  const decimals = parseInt(rounding, 10);
  const safeDecimals = Number.isNaN(decimals) ? 4 : Math.max(0, Math.min(12, decimals));
  if (val.abs().gte('1e21')) {
    return val.toSignificantDigits(Math.max(10, safeDecimals + 6)).toString();
  }
  const fixed = new HP(val.toFixed(safeDecimals, Decimal.ROUND_HALF_UP));
  return fixed.isZero() ? '0' : fixed.toString();
}
