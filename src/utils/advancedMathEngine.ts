import type { RoundingMode, SolutionResult } from '../types/math';
import {
  evaluateExpression,
  extendedGcd,
  fmtNum,
  isPrimeNumber,
  modPowBig,
  tokenizeMath,
  type Token,
} from './mathEngine';
import { evaluateExpressionHP, HP } from './highPrecisionEngine';

/* ============================================================================
 * 1. SYMBOLIC DIFFERENTIATION ENGINE (AST Parser + Chain/Product/Quotient)
 * ============================================================================ */

type AST =
  | { kind: 'num'; v: number }
  | { kind: 'var'; name: string }
  | { kind: 'const'; name: string }
  | { kind: 'neg'; a: AST }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/' | '^'; l: AST; r: AST }
  | { kind: 'fn'; name: string; a: AST };

function parseAST(raw: string): AST {
  const tokens = tokenizeMath(raw);
  if (tokens.length === 0) throw new Error('أدخل تعبيراً رياضياً صالحاً.');
  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpr(): AST {
    let left = parseTerm();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: '+' | '-' }).value;
      left = { kind: 'bin', op, l: left, r: parseTerm() };
    }
    return left;
  }

  function parseTerm(): AST {
    let left = parseUnary();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
      const op = (consume() as { value: '*' | '/' }).value;
      left = { kind: 'bin', op, l: left, r: parseUnary() };
    }
    return left;
  }

  function parseUnary(): AST {
    if (peek()?.type === 'op') {
      const v = (peek() as { value: string }).value;
      if (v === '+' || v === '-') {
        consume();
        const inner = parseUnary();
        return v === '-' ? { kind: 'neg', a: inner } : inner;
      }
    }
    return parsePow();
  }

  function parsePow(): AST {
    const base = parsePrim();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      return { kind: 'bin', op: '^', l: base, r: parseUnary() };
    }
    return base;
  }

  function parsePrim(): AST {
    const tok = peek();
    if (!tok) throw new Error('نهاية غير متوقعة في الصيغة');
    if (tok.type === 'num') {
      consume();
      return { kind: 'num', v: tok.value };
    }
    if (tok.type === 'lparen') {
      consume();
      const inside = parseExpr();
      if (peek()?.type !== 'rparen') throw new Error('قوس إغلاق مفقود ")"');
      consume();
      return inside;
    }
    if (tok.type === 'ident') {
      consume();
      const name = tok.value;
      const fnSet = new Set([
        'sin', 'cos', 'tan', 'csc', 'cosec', 'sec', 'cot',
        'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
        'sqrt', 'cbrt', 'ln', 'in', 'log', 'log10', 'log2', 'exp', 'abs',
      ]);
      if (fnSet.has(name)) {
        let postPow: AST | null = null;
        if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
          consume();
          postPow = parseUnary();
        }
        let arg: AST;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseExpr();
          if (peek()?.type !== 'rparen') throw new Error(`قوس إغلاق مفقود بعد ${name}(...)`);
          consume();
        } else {
          arg = parseUnary();
        }
        const fnNode: AST = { kind: 'fn', name: name === 'in' ? 'ln' : name === 'log10' ? 'log' : name, a: arg };
        return postPow ? { kind: 'bin', op: '^', l: fnNode, r: postPow } : fnNode;
      }
      if (name === 'pi' || name === 'π' || name === 'e' || name === 'tau' || name === 'phi') {
        return { kind: 'const', name: name === 'π' ? 'pi' : name };
      }
      return { kind: 'var', name };
    }
    throw new Error('رمز غير مدعوم في التعبير الرمزي');
  }

  const root = parseExpr();
  if (pos < tokens.length) throw new Error('رموز زائدة في نهاية الصيغة');
  return root;
}

const NUM = (v: number): AST => ({ kind: 'num', v });
const BIN = (op: '+' | '-' | '*' | '/' | '^', l: AST, r: AST): AST => ({ kind: 'bin', op, l, r });
const FN = (name: string, a: AST): AST => ({ kind: 'fn', name, a });

function simplifyAST(node: AST): AST {
  if (node.kind === 'neg') {
    const a = simplifyAST(node.a);
    if (a.kind === 'num') return NUM(-a.v);
    if (a.kind === 'neg') return a.a;
    return { kind: 'neg', a };
  }
  if (node.kind === 'fn') {
    return { kind: 'fn', name: node.name, a: simplifyAST(node.a) };
  }
  if (node.kind === 'bin') {
    const l = simplifyAST(node.l);
    const r = simplifyAST(node.r);
    if (l.kind === 'num' && r.kind === 'num') {
      if (node.op === '+') return NUM(l.v + r.v);
      if (node.op === '-') return NUM(l.v - r.v);
      if (node.op === '*') return NUM(l.v * r.v);
      if (node.op === '/' && r.v !== 0 && Number.isInteger(l.v / r.v)) return NUM(l.v / r.v);
      if (node.op === '^' && Number.isInteger(Math.pow(l.v, r.v))) return NUM(Math.pow(l.v, r.v));
    }
    if (node.op === '+') {
      if (l.kind === 'num' && l.v === 0) return r;
      if (r.kind === 'num' && r.v === 0) return l;
      if (r.kind === 'neg') return simplifyAST(BIN('-', l, r.a));
    }
    if (node.op === '-') {
      if (r.kind === 'num' && r.v === 0) return l;
      if (l.kind === 'num' && l.v === 0) return simplifyAST({ kind: 'neg', a: r });
    }
    if (node.op === '*') {
      if ((l.kind === 'num' && l.v === 0) || (r.kind === 'num' && r.v === 0)) return NUM(0);
      if (l.kind === 'num' && l.v === 1) return r;
      if (r.kind === 'num' && r.v === 1) return l;
      if (r.kind === 'num' && l.kind !== 'num') return simplifyAST(BIN('*', r, l));
      // Combine c1 * (c2 * u) -> (c1*c2) * u
      if (l.kind === 'num' && r.kind === 'bin' && r.op === '*' && r.l.kind === 'num') {
        return simplifyAST(BIN('*', NUM(l.v * r.l.v), r.r));
      }
      if (l.kind === 'num' && l.v === -1) return simplifyAST({ kind: 'neg', a: r });
    }
    if (node.op === '/') {
      if (l.kind === 'num' && l.v === 0) return NUM(0);
      if (r.kind === 'num' && r.v === 1) return l;
    }
    if (node.op === '^') {
      if (r.kind === 'num' && r.v === 0) return NUM(1);
      if (r.kind === 'num' && r.v === 1) return l;
      if (l.kind === 'num' && (l.v === 0 || l.v === 1)) return NUM(l.v);
    }
    return BIN(node.op, l, r);
  }
  return node;
}

function astHasVar(node: AST, vName: string): boolean {
  if (node.kind === 'var') return node.name === vName;
  if (node.kind === 'neg' || node.kind === 'fn') return astHasVar(node.a, vName);
  if (node.kind === 'bin') return astHasVar(node.l, vName) || astHasVar(node.r, vName);
  return false;
}

function diffAST(node: AST, vName: string): AST {
  switch (node.kind) {
    case 'num':
    case 'const':
      return NUM(0);
    case 'var':
      return NUM(node.name === vName ? 1 : 0);
    case 'neg':
      return { kind: 'neg', a: diffAST(node.a, vName) };
    case 'bin': {
      const u = node.l;
      const v = node.r;
      const du = diffAST(u, vName);
      const dv = diffAST(v, vName);
      if (node.op === '+') return BIN('+', du, dv);
      if (node.op === '-') return BIN('-', du, dv);
      if (node.op === '*') return BIN('+', BIN('*', du, v), BIN('*', u, dv));
      if (node.op === '/') return BIN('/', BIN('-', BIN('*', du, v), BIN('*', u, dv)), BIN('^', v, NUM(2)));
      // Power u^v
      const uHas = astHasVar(u, vName);
      const vHas = astHasVar(v, vName);
      if (!uHas && !vHas) return NUM(0);
      if (!vHas) {
        return BIN('*', BIN('*', v, BIN('^', u, BIN('-', v, NUM(1)))), du);
      }
      if (!uHas) {
        return BIN('*', BIN('*', node, FN('ln', u)), dv);
      }
      return BIN('*', node, BIN('+', BIN('*', dv, FN('ln', u)), BIN('/', BIN('*', v, du), u)));
    }
    case 'fn': {
      const u = node.a;
      const du = diffAST(u, vName);
      let outer: AST;
      switch (node.name) {
        case 'sin':
          outer = FN('cos', u);
          break;
        case 'cos':
          outer = { kind: 'neg', a: FN('sin', u) };
          break;
        case 'tan':
          outer = BIN('/', NUM(1), BIN('^', FN('cos', u), NUM(2)));
          break;
        case 'sec':
          outer = BIN('*', FN('sec', u), FN('tan', u));
          break;
        case 'csc':
        case 'cosec':
          outer = { kind: 'neg', a: BIN('*', FN('csc', u), FN('cot', u)) };
          break;
        case 'cot':
          outer = { kind: 'neg', a: BIN('/', NUM(1), BIN('^', FN('sin', u), NUM(2))) };
          break;
        case 'asin':
          outer = BIN('/', NUM(1), FN('sqrt', BIN('-', NUM(1), BIN('^', u, NUM(2)))));
          break;
        case 'acos':
          outer = { kind: 'neg', a: BIN('/', NUM(1), FN('sqrt', BIN('-', NUM(1), BIN('^', u, NUM(2))))) };
          break;
        case 'atan':
          outer = BIN('/', NUM(1), BIN('+', NUM(1), BIN('^', u, NUM(2))));
          break;
        case 'sinh':
          outer = FN('cosh', u);
          break;
        case 'cosh':
          outer = FN('sinh', u);
          break;
        case 'tanh':
          outer = BIN('/', NUM(1), BIN('^', FN('cosh', u), NUM(2)));
          break;
        case 'exp':
          outer = FN('exp', u);
          break;
        case 'ln':
          outer = BIN('/', NUM(1), u);
          break;
        case 'log':
          outer = BIN('/', NUM(1), BIN('*', u, FN('ln', NUM(10))));
          break;
        case 'log2':
          outer = BIN('/', NUM(1), BIN('*', u, FN('ln', NUM(2))));
          break;
        case 'sqrt':
          outer = BIN('/', NUM(1), BIN('*', NUM(2), FN('sqrt', u)));
          break;
        case 'cbrt':
          outer = BIN('/', NUM(1), BIN('*', NUM(3), BIN('^', FN('cbrt', u), NUM(2))));
          break;
        case 'abs':
          outer = BIN('/', u, FN('abs', u));
          break;
        default:
          throw new Error(`الاشتقاق الرمزي غير مدعوم للدالة: ${node.name}`);
      }
      return BIN('*', outer, du);
    }
  }
}

function astToString(node: AST, parentPrec = 0): string {
  if (node.kind === 'num') {
    const clean = Number(node.v.toPrecision(12));
    return clean < 0 && parentPrec > 0 ? `(${clean})` : String(clean);
  }
  if (node.kind === 'var' || node.kind === 'const') return node.name;
  if (node.kind === 'fn') return `${node.name}(${astToString(node.a, 0)})`;
  if (node.kind === 'neg') {
    const inner = astToString(node.a, 3);
    const str = `-${inner}`;
    return parentPrec > 2 ? `(${str})` : str;
  }
  const precMap: Record<'+' | '-' | '*' | '/' | '^', number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
  const myPrec = precMap[node.op];
  const lStr = astToString(node.l, myPrec);
  const rStr = astToString(node.r, node.op === '-' || node.op === '/' || node.op === '^' ? myPrec + 1 : myPrec);
  let out = '';
  if (node.op === '*') {
    if (
      node.l.kind === 'num' &&
      (node.r.kind === 'var' || node.r.kind === 'const' || node.r.kind === 'fn' || (node.r.kind === 'bin' && node.r.op === '^'))
    ) {
      out = `${lStr}*${rStr}`;
    } else {
      out = `${lStr} * ${rStr}`;
    }
  } else if (node.op === '^') {
    out = `${lStr}^${rStr}`;
  } else {
    out = `${lStr} ${node.op} ${rStr}`;
  }
  return myPrec < parentPrec ? `(${out})` : out;
}

export function solveSymbolicDerivative(
  expr: string,
  testX: number,
  rounding: RoundingMode
): SolutionResult & { d1Expr: string; d2Expr: string } {
  const ast = simplifyAST(parseAST(expr));
  const d1Ast = simplifyAST(diffAST(ast, 'x'));
  const d2Ast = simplifyAST(diffAST(d1Ast, 'x'));

  const d1Expr = astToString(d1Ast);
  const d2Expr = astToString(d2Ast);

  const fx = evaluateExpression(expr, { x: testX }, 'RAD');
  const dfExact = evaluateExpression(d1Expr, { x: testX }, 'RAD');
  const d2Exact = evaluateExpression(d2Expr, { x: testX }, 'RAD');
  const h = 1e-5;
  const dfNum = (evaluateExpression(expr, { x: testX + h }, 'RAD') - evaluateExpression(expr, { x: testX - h }, 'RAD')) / (2 * h);

  return {
    d1Expr,
    d2Expr,
    banner: `f'(x) = ${d1Expr}`,
    metrics: [
      { label: "المشتقة الأولى f'(x)", value: d1Expr },
      { label: "المشتقة الثانية f''(x)", value: d2Expr },
      { label: `f'(${fmtNum(testX, rounding)}) الرمزية`, value: fmtNum(dfExact, rounding) },
      { label: 'فرق التحقق العددي', value: fmtNum(Math.abs(dfExact - dfNum), rounding) },
    ],
    steps: [
      { title: 'الدالة الأصلية f(x)', detail: astToString(ast) },
      { title: 'تطبيق قواعد التفاضل (السلسلة / الضرب / القسمة)', detail: `f'(x) = ${d1Expr}` },
      { title: 'المشتقة الثانية f\'\'(x)', detail: `f''(x) = ${d2Expr}` },
      {
        title: `التعويض والتحقق عند x = ${fmtNum(testX, rounding)}`,
        detail: `f(${testX}) = ${fmtNum(fx, rounding)}  |  f'(${testX}) = ${fmtNum(dfExact, rounding)}  |  f''(${testX}) = ${fmtNum(d2Exact, rounding)}`,
      },
    ],
  };
}

/* ============================================================================
 * 2. NEWTON-RAPHSON & SECANT ROOT FINDER
 * ============================================================================ */

export interface RootIterationRow {
  iter: number;
  x: number;
  fx: number;
  dfx: number;
  step: number;
}

export function solveRootFinder(
  expr: string,
  x0: number,
  x1Init: number,
  method: 'newton' | 'secant',
  maxIter: number,
  r: RoundingMode
): SolutionResult & { rows: RootIterationRow[]; root: number } {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const h = 1e-6;
  const df = (x: number) => (f(x + h) - f(x - h)) / (2 * h);

  const rows: RootIterationRow[] = [];
  let xCurr = x0;
  let xPrev = x1Init;

  for (let iter = 0; iter < Math.max(1, Math.min(40, maxIter)); iter++) {
    const fx = f(xCurr);
    if (!Number.isFinite(fx)) throw new Error(`الدالة غير معرّفة عند x = ${xCurr}`);
    let xNext: number;
    let slope: number;

    if (method === 'newton') {
      slope = df(xCurr);
      if (!Number.isFinite(slope) || Math.abs(slope) < 1e-13) {
        throw new Error(`توقفت الطريقة عند التكرار ${iter}: المشتقة قريبة جداً من الصفر.`);
      }
      xNext = xCurr - fx / slope;
    } else {
      const fPrev = f(xPrev);
      slope = (fx - fPrev) / (xCurr - xPrev || 1e-12);
      if (!Number.isFinite(slope) || Math.abs(slope) < 1e-13) {
        throw new Error(`توقفت طريقة القاطع عند التكرار ${iter}: الميل يساوي صفراً.`);
      }
      xNext = xCurr - fx / slope;
    }

    const step = Math.abs(xNext - xCurr);
    rows.push({ iter, x: xCurr, fx, dfx: slope, step });
    xPrev = xCurr;
    xCurr = xNext;
    if (Math.abs(f(xCurr)) < 1e-12 && step < 1e-12) {
      rows.push({ iter: iter + 1, x: xCurr, fx: f(xCurr), dfx: df(xCurr), step: 0 });
      break;
    }
  }

  const finalFx = f(xCurr);
  return {
    rows,
    root: xCurr,
    banner: `الجذر التقريبي x* = ${fmtNum(xCurr, r)}  |  f(x*) = ${fmtNum(finalFx, r)}`,
    metrics: [
      { label: 'الجذر المكتشف x*', value: fmtNum(xCurr, r) },
      { label: 'قيمة الدالة f(x*)', value: fmtNum(finalFx, r) },
      { label: 'عدد التكرارات', value: String(rows.length - 1) },
      { label: 'الطريقة', value: method === 'newton' ? 'نيوتن-رافسون' : 'طريقة القاطع' },
    ],
    steps: rows.slice(0, 12).map((row) => ({
      title: `التكرار ${row.iter}: x = ${fmtNum(row.x, r)}`,
      detail: `f(x) = ${fmtNum(row.fx, r)}  |  الميل = ${fmtNum(row.dfx, r)}  |  |Δx| = ${fmtNum(row.step, r)}`,
    })),
  };
}

/* ============================================================================
 * 3. ADAPTIVE QUADRATURE COMPARISON (TRAPEZOID vs SIMPSON vs GAUSS-LEGENDRE 5)
 * ============================================================================ */

export function solveQuadratureComparison(
  expr: string,
  a: number,
  b: number,
  subIntervals: number,
  r: RoundingMode
): SolutionResult {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const n = Math.max(2, Math.min(200, subIntervals % 2 === 0 ? subIntervals : subIntervals + 1));
  const h = (b - a) / n;

  // Trapezoidal
  let trapSum = 0.5 * (f(a) + f(b));
  for (let i = 1; i < n; i++) trapSum += f(a + i * h);
  const trap = trapSum * h;

  // Simpson 1/3
  let simpSum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    simpSum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  const simp = (h / 3) * simpSum;

  // Composite 5-point Gauss-Legendre
  const glNodes = [
    0,
    -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
    Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
    -Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
    Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
  ];
  const glWeights = [
    128 / 225,
    (322 + 13 * Math.sqrt(70)) / 900,
    (322 + 13 * Math.sqrt(70)) / 900,
    (322 - 13 * Math.sqrt(70)) / 900,
    (322 - 13 * Math.sqrt(70)) / 900,
  ];
  const glSegs = Math.max(4, Math.min(40, Math.round(n / 2)));
  const glH = (b - a) / glSegs;
  let gl = 0;
  for (let s = 0; s < glSegs; s++) {
    const xL = a + s * glH;
    const xR = xL + glH;
    const mid = (xL + xR) / 2;
    const half = (xR - xL) / 2;
    for (let k = 0; k < 5; k++) {
      gl += half * glWeights[k] * f(mid + half * glNodes[k]);
    }
  }

  if (!Number.isFinite(trap) || !Number.isFinite(simp) || !Number.isFinite(gl)) {
    throw new Error('الدالة غير معرفة على كامل فترة التكامل.');
  }

  return {
    banner: `غاوس-ليجيندر = ${fmtNum(gl, r)}  |  سمبسون = ${fmtNum(simp, r)}`,
    metrics: [
      { label: 'غاوس-ليجيندر (5 نقاط)', value: fmtNum(gl, r) },
      { label: `سمبسون (n=${n})`, value: fmtNum(simp, r) },
      { label: `شبه المنحرف (n=${n})`, value: fmtNum(trap, r) },
      { label: 'فرق شبه المنحرف vs غاوس', value: fmtNum(Math.abs(trap - gl), r) },
    ],
    steps: [
      { title: 'شبه المنحرف (الرتبة 2: خطأ O(h²))', detail: `التكامل ≈ ${fmtNum(trap, r)}` },
      { title: 'قاعدة سمبسون 1/3 (الرتبة 4: خطأ O(h⁴))', detail: `التكامل ≈ ${fmtNum(simp, r)}` },
      { title: 'غاوس-ليجيندر 5 نقاط (دقيق لكثيرات الحدود حتى الدرجة 9)', detail: `التكامل ≈ ${fmtNum(gl, r)}` },
    ],
  };
}

/* ============================================================================
 * 4. MATRIX RREF & LU DECOMPOSITION
 * ============================================================================ */

export function solveMatrixRrefLu(matrix: number[][], r: RoundingMode): SolutionResult {
  const n = matrix.length;
  const rref = matrix.map((row) => [...row]);
  let lead = 0;
  let rank = 0;

  for (let row = 0; row < n; row++) {
    if (lead >= n) break;
    let i = row;
    while (Math.abs(rref[i][lead]) < 1e-12) {
      i++;
      if (i === n) {
        i = row;
        lead++;
        if (lead === n) break;
      }
    }
    if (lead === n) break;
    if (i !== row) {
      [rref[i], rref[row]] = [rref[row], rref[i]];
    }
    const pivot = rref[row][lead];
    if (Math.abs(pivot) > 1e-12) {
      rank++;
      for (let j = 0; j < n; j++) rref[row][j] /= pivot;
      for (let k = 0; k < n; k++) {
        if (k !== row) {
          const factor = rref[k][lead];
          for (let j = 0; j < n; j++) rref[k][j] -= factor * rref[row][j];
        }
      }
    }
    lead++;
  }

  // Gaussian upper triangular det & Doolittle LU (without pivoting check)
  const L: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );
  const U: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  let luValid = true;

  for (let i = 0; i < n; i++) {
    for (let k = i; k < n; k++) {
      let sum = 0;
      for (let j = 0; j < i; j++) sum += L[i][j] * U[j][k];
      U[i][k] = matrix[i][k] - sum;
    }
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(U[i][i]) < 1e-12) {
        luValid = false;
        break;
      }
      let sum = 0;
      for (let j = 0; j < i; j++) sum += L[k][j] * U[j][i];
      L[k][i] = (matrix[k][i] - sum) / U[i][i];
    }
    if (!luValid) break;
  }

  // Compute true determinant with partial pivoting
  const temp = matrix.map((row) => [...row]);
  let det = 1;
  for (let i = 0; i < n; i++) {
    let maxR = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(temp[k][i]) > Math.abs(temp[maxR][i])) maxR = k;
    }
    if (Math.abs(temp[maxR][i]) < 1e-12) {
      det = 0;
      break;
    }
    if (maxR !== i) {
      [temp[i], temp[maxR]] = [temp[maxR], temp[i]];
      det *= -1;
    }
    det *= temp[i][i];
    for (let k = i + 1; k < n; k++) {
      const f = temp[k][i] / temp[i][i];
      for (let j = i; j < n; j++) temp[k][j] -= f * temp[i][j];
    }
  }

  const fmtMat = (m: number[][]) =>
    m.map((row) => `[ ${row.map((v) => fmtNum(Math.abs(v) < 1e-12 ? 0 : v, r)).join('  ')} ]`).join('  |  ');

  return {
    banner: `Rank(A) = ${rank}  |  Nullity = ${n - rank}  |  det(A) = ${fmtNum(det, r)}`,
    metrics: [
      { label: 'الرتبة (Rank)', value: String(rank) },
      { label: 'البعد الصفري (Nullity)', value: String(n - rank) },
      { label: 'المحدد det(A)', value: fmtNum(det, r) },
      { label: 'تفكيك LU', value: luValid ? 'متاح مباشرة (A = L·U)' : 'يحتاج تبديل صفوف (P·A)' },
    ],
    steps: [
      { title: 'الصورة الدرجية المختزلة (RREF)', detail: fmtMat(rref) },
      ...(luValid
        ? [
            { title: 'المصفوفة السفلية L (Lower)', detail: fmtMat(L) },
            { title: 'المصفوفة العلوية U (Upper)', detail: fmtMat(U) },
          ]
        : [{ title: 'ملاحظة تفكيك LU', detail: 'توجد قيمة محورية تساوي 0 في القطر قبل التبديل.' }]),
    ],
  };
}

/* ============================================================================
 * 5. ODE SOLVER (RK4 + EULER COMPARISON)
 * ============================================================================ */

export function solveODE_RK4(
  exprXY: string,
  x0: number,
  y0: number,
  xEnd: number,
  stepsCount: number,
  r: RoundingMode
): SolutionResult & { points: Array<{ x: number; y: number }>; eulerPoints: Array<{ x: number; y: number }> } {
  const f = (x: number, y: number) => evaluateExpression(exprXY, { x, y }, 'RAD');
  const n = Math.max(4, Math.min(200, stepsCount));
  const h = (xEnd - x0) / n;

  const points: Array<{ x: number; y: number }> = [{ x: x0, y: y0 }];
  const eulerPoints: Array<{ x: number; y: number }> = [{ x: x0, y: y0 }];

  let x = x0;
  let y = y0;
  let ye = y0;

  for (let i = 0; i < n; i++) {
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h / 2) * k1);
    const k3 = f(x + h / 2, y + (h / 2) * k2);
    const k4 = f(x + h, y + h * k3);
    const yNext = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    const yeNext = ye + h * f(x, ye);

    if (!Number.isFinite(yNext)) throw new Error('تباعد الحل العددي خارج النطاق.');
    x += h;
    y = yNext;
    ye = yeNext;
    points.push({ x, y });
    eulerPoints.push({ x, y: ye });
  }

  return {
    points,
    eulerPoints,
    banner: `y(${fmtNum(xEnd, r)}) ≈ ${fmtNum(y, r)} (RK4)  |  أويلر = ${fmtNum(ye, r)}`,
    metrics: [
      { label: `RK4 عند x=${fmtNum(xEnd, r)}`, value: fmtNum(y, r) },
      { label: 'أويلر البسيطة (Euler)', value: fmtNum(ye, r) },
      { label: 'الفرق |RK4 - Euler|', value: fmtNum(Math.abs(y - ye), r) },
      { label: 'طول الخطوة h', value: fmtNum(h, r) },
    ],
    steps: [
      { title: 'المعادلة التفاضلية والشرط الابتدائي', detail: `dy/dx = ${exprXY} , y(${x0}) = ${y0}` },
      { title: 'طريقة رونج-كوتا من الرتبة الرابعة (RK4)', detail: `yₙ₊₁ = yₙ + (h/6)(k₁ + 2k₂ + 2k₃ + k₄) ← أدق بمراحل من أويلر.` },
      { title: 'الناتج النهائي', detail: `عند x = ${fmtNum(xEnd, r)} فإن y ≈ ${fmtNum(y, r)}` },
    ],
  };
}

/* ============================================================================
 * 6. LAGRANGE POLYNOMIAL INTERPOLATION
 * ============================================================================ */

export function solveLagrangeInterpolation(
  points: Array<{ x: number; y: number }>,
  evalX: number,
  r: RoundingMode
): SolutionResult & { coeffs: number[]; evalAt: (x: number) => number } {
  if (points.length < 2) throw new Error('أدخل نقطتين مختلفتين على الأقل.');
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (Math.abs(points[i].x - points[j].x) < 1e-12) {
        throw new Error('قيم x للنقاط يجب أن تكون مختلفة (لا يمكن تكرار نفس x).');
      }
    }
  }

  const n = points.length;
  // Standard ascending coeffs [c0, c1, ..., c_{n-1}]
  const coeffs = Array(n).fill(0);

  for (let i = 0; i < n; i++) {
    let basis = [1];
    let denom = 1;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      denom *= points[i].x - points[j].x;
      const next = Array(basis.length + 1).fill(0);
      for (let k = 0; k < basis.length; k++) {
        next[k] += -points[j].x * basis[k];
        next[k + 1] += basis[k];
      }
      basis = next;
    }
    const scale = points[i].y / denom;
    for (let k = 0; k < basis.length; k++) coeffs[k] += basis[k] * scale;
  }

  const evalAt = (x: number) => coeffs.reduce((acc, c, k) => acc + c * Math.pow(x, k), 0);
  const yEval = evalAt(evalX);

  const terms: string[] = [];
  for (let k = n - 1; k >= 0; k--) {
    const c = coeffs[k];
    if (Math.abs(c) < 1e-11) continue;
    const cTxt = fmtNum(c, r);
    terms.push(k === 0 ? cTxt : k === 1 ? `${cTxt}x` : `${cTxt}x^${k}`);
  }
  const polyStr = terms.length ? terms.join(' + ').replace(/\+ -/g, '- ') : '0';

  return {
    coeffs,
    evalAt,
    banner: `P(${fmtNum(evalX, r)}) = ${fmtNum(yEval, r)}  |  P(x) = ${polyStr}`,
    metrics: [
      { label: 'درجة كثير الحدود', value: String(n - 1) },
      { label: `القيمة P(${fmtNum(evalX, r)})`, value: fmtNum(yEval, r) },
      { label: 'عدد النقاط', value: String(n) },
    ],
    steps: [
      { title: 'كثير حدود لاغرانج المُبسّط', detail: `P(x) = ${polyStr}` },
      { title: `التقييم عند x = ${fmtNum(evalX, r)}`, detail: `P(${fmtNum(evalX, r)}) = ${fmtNum(yEval, r)}` },
    ],
  };
}

/* ============================================================================
 * 7–13. DISCRETE MATH (COMBINATORICS, CRT, DIJKSTRA, MARKOV, CF, RSA, POISSON)
 * ============================================================================ */

function factBig(n: number): bigint {
  let r = 1n;
  for (let i = 2; i <= n; i++) r *= BigInt(i);
  return r;
}

export function solveCombinatoricsAndBinomial(n: number, rVal: number): SolutionResult {
  const N = Math.max(0, Math.min(80, Math.trunc(n)));
  const R = Math.max(0, Math.min(N, Math.trunc(rVal)));
  const nCr = factBig(N) / (factBig(R) * factBig(N - R));
  const nPr = factBig(N) / factBig(N - R);

  const terms: string[] = [];
  if (N <= 10) {
    for (let k = 0; k <= N; k++) {
      const c = factBig(N) / (factBig(k) * factBig(N - k));
      const aExp = N - k;
      const bExp = k;
      const aPart = aExp === 0 ? '' : aExp === 1 ? 'a' : `a^${aExp}`;
      const bPart = bExp === 0 ? '' : bExp === 1 ? 'b' : `b^${bExp}`;
      terms.push(`${c === 1n && (aPart || bPart) ? '' : c.toString()}${aPart}${bPart}`);
    }
  }

  return {
    banner: `C(${N}, ${R}) = ${nCr.toString()}  |  P(${N}, ${R}) = ${nPr.toString()}`,
    metrics: [
      { label: `التوافيق C(${N},${R})`, value: nCr.toString() },
      { label: `التباديل P(${N},${R})`, value: nPr.toString() },
      { label: `مضروب ${N}!`, value: N <= 25 ? factBig(N).toString() : `${factBig(N).toString().slice(0, 14)}...` },
    ],
    steps: [
      { title: 'قانون التوافيق (بدون ترتيب)', detail: `C(${N},${R}) = ${N}! / (${R}!·${N - R}!) = ${nCr.toString()}` },
      { title: 'قانون التباديل (مع الترتيب)', detail: `P(${N},${R}) = ${N}! / ${N - R}! = ${nPr.toString()}` },
      ...(terms.length
        ? [{ title: `مفكوك ذي الحدين (a + b)^${N}`, detail: terms.join(' + ') }]
        : [{ title: 'مثلث باسكال', detail: `الصف رقم ${N} يحوي ${N + 1} معاملاً مجموعها 2^${N} = ${(1n << BigInt(N)).toString()}` }]),
    ],
  };
}

export function solveCRT(equations: Array<{ a: number; m: number }>): SolutionResult {
  if (equations.length < 2) throw new Error('أدخل تطابقين على الأقل.');
  let x = ((Math.trunc(equations[0].a) % Math.trunc(equations[0].m)) + Math.trunc(equations[0].m)) % Math.trunc(equations[0].m);
  let M = Math.trunc(equations[0].m);
  if (M <= 1) throw new Error('كل مقياس mᵢ يجب أن يكون أكبر من 1.');

  const stepLogs: Array<{ title: string; detail: string }> = [
    { title: 'التطابق الابتدائي', detail: `x ≡ ${x} (mod ${M})` },
  ];

  for (let i = 1; i < equations.length; i++) {
    const m2 = Math.trunc(equations[i].m);
    if (m2 <= 1) throw new Error('كل مقياس mᵢ يجب أن يكون أكبر من 1.');
    const a2 = ((Math.trunc(equations[i].a) % m2) + m2) % m2;
    const g = extendedGcd(M, m2);
    const diff = a2 - x;
    if (diff % g.gcd !== 0) {
      throw new Error(`لا يوجد حل مشترك لأن (${a2} - ${x}) لا يقبل القسمة على gcd(${M}, ${m2}) = ${g.gcd}.`);
    }
    const lcm = (M / g.gcd) * m2;
    const k = ((diff / g.gcd) * g.x) % (m2 / g.gcd);
    x = (((x + M * k) % lcm) + lcm) % lcm;
    M = lcm;
    stepLogs.push({
      title: `دمج مع التطابق ${i + 1}: x ≡ ${a2} (mod ${m2})`,
      detail: `الحل التراكمي: x ≡ ${x} (mod ${M})`,
    });
  }

  return {
    banner: `الحل الفريد: x ≡ ${x} (mod ${M})`,
    metrics: [
      { label: 'أصغر حل موجب x', value: String(x) },
      { label: 'المقياس الكلي M', value: String(M) },
      { label: 'الصيغة العامة', value: `${x} + ${M}k` },
    ],
    steps: stepLogs,
  };
}

export interface GraphEdge {
  u: number;
  v: number;
  w: number;
}

export function solveDijkstra(
  nodeCount: number,
  edges: GraphEdge[],
  start: number
): { distances: number[]; prev: Array<number | null>; result: SolutionResult } {
  const dist = Array(nodeCount).fill(Infinity);
  const prev: Array<number | null> = Array(nodeCount).fill(null);
  const visited = Array(nodeCount).fill(false);
  dist[start] = 0;

  for (let count = 0; count < nodeCount; count++) {
    let u = -1;
    for (let i = 0; i < nodeCount; i++) {
      if (!visited[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity) break;
    visited[u] = true;

    for (const e of edges) {
      if (e.u === u && dist[u] + e.w < dist[e.v]) {
        dist[e.v] = dist[u] + e.w;
        prev[e.v] = u;
      } else if (e.v === u && dist[u] + e.w < dist[e.u]) {
        dist[e.u] = dist[u] + e.w;
        prev[e.u] = u;
      }
    }
  }

  const labelOf = (i: number) => String.fromCharCode(65 + i);
  const pathStr = (target: number) => {
    if (!Number.isFinite(dist[target])) return 'غير متصل';
    const seq: string[] = [];
    let cur: number | null = target;
    while (cur !== null) {
      seq.unshift(labelOf(cur));
      cur = prev[cur];
    }
    return `${seq.join(' → ')} (التكلفة: ${dist[target]})`;
  };

  const result: SolutionResult = {
    banner: `أقصر المسارات من العقدة ${labelOf(start)} إلى جميع العقد`,
    metrics: dist.map((d, idx) => ({
      label: `المسافة إلى ${labelOf(idx)}`,
      value: Number.isFinite(d) ? String(d) : '∞',
    })),
    steps: dist.map((_, idx) => ({
      title: `أقصر مسار إلى العقدة ${labelOf(idx)}`,
      detail: pathStr(idx),
    })),
  };

  return { distances: dist, prev, result };
}

export function solveMarkovChain(
  P: number[][],
  init: number[],
  steps: number,
  r: RoundingMode
): SolutionResult & { steady: number[]; afterN: number[] } {
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const sum = P[i].reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 1) > 0.02 || P[i].some((v) => v < 0)) {
      throw new Error(`مجموع احتمالات الصف ${i + 1} في مصفوفة ماركوف يجب أن يساوي 1.`);
    }
  }

  const mulVecMat = (v: number[], m: number[][]) =>
    Array.from({ length: n }, (_, j) => v.reduce((acc, val, i) => acc + val * m[i][j], 0));

  let cur = [...init];
  const initSum = cur.reduce((a, b) => a + b, 0) || 1;
  cur = cur.map((v) => v / initSum);

  for (let s = 0; s < Math.max(1, Math.min(200, steps)); s++) {
    cur = mulVecMat(cur, P);
  }
  const afterN = [...cur];

  let steady = Array(n).fill(1 / n);
  for (let s = 0; s < 120; s++) {
    steady = mulVecMat(steady, P);
  }

  return {
    steady,
    afterN,
    banner: `الحالة المستقرة π* = [${steady.map((v) => fmtNum(v, r)).join(', ')}]`,
    metrics: steady.map((v, idx) => ({
      label: `الحالة المستقرة S${idx + 1}`,
      value: `${fmtNum(v * 100, r)}%`,
    })),
    steps: [
      { title: `التوزيع بعد ${steps} خطوات`, detail: `[ ${afterN.map((v) => fmtNum(v, r)).join(' , ')} ]` },
      { title: 'متجه الاستقرار π* (يحقق π*·P = π*)', detail: `[ ${steady.map((v) => fmtNum(v, r)).join(' , ')} ]` },
    ],
  };
}

export function solveContinuedFraction(
  expr: string,
  maxTerms: number
): SolutionResult & { terms: number[]; convergents: Array<{ p: string; q: string; decimal: string }> } {
  let val = evaluateExpressionHP(expr, {}, 'RAD');
  const terms: number[] = [];
  const limit = Math.max(2, Math.min(20, maxTerms));

  for (let i = 0; i < limit; i++) {
    const a = val.floor();
    terms.push(a.toNumber());
    const frac = val.minus(a);
    if (frac.abs().lt('1e-45')) break;
    val = new HP(1).div(frac);
  }

  const convergents: Array<{ p: string; q: string; decimal: string }> = [];
  let h0 = 0n;
  let h1 = 1n;
  let k0 = 1n;
  let k1 = 0n;

  for (const a of terms) {
    const bigA = BigInt(a);
    const p = bigA * h1 + h0;
    const q = bigA * k1 + k0;
    convergents.push({
      p: p.toString(),
      q: q.toString(),
      decimal: Number(Number(p) / Number(q)).toPrecision(12),
    });
    h0 = h1;
    h1 = p;
    k0 = k1;
    k1 = q;
  }

  const last = convergents[convergents.length - 1];
  return {
    terms,
    convergents,
    banner: `[${terms[0]}; ${terms.slice(1).join(', ')}] ≈ ${last.p}/${last.q}`,
    metrics: [
      { label: 'التمثيل المستمر', value: `[${terms[0]}; ${terms.slice(1).join(', ')}]` },
      { label: 'أفضل تقريب كسري', value: `${last.p} / ${last.q}` },
      { label: 'عدد الحدود', value: String(terms.length) },
    ],
    steps: convergents.map((c, idx) => ({
      title: `المتقارب ${idx + 1} (a = ${terms[idx]})`,
      detail: `${c.p} / ${c.q} ≈ ${c.decimal}`,
    })),
  };
}

export function solveRSAExample(pInput: number, qInput: number, eInput: number, msgInput: number): SolutionResult {
  const p = Math.trunc(pInput);
  const q = Math.trunc(qInput);
  if (!isPrimeNumber(p) || !isPrimeNumber(q) || p === q) {
    throw new Error('يجب أن يكون p و q عددين أوليين مختلفين (مثل 61 و 53).');
  }
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  const e = Math.trunc(eInput);
  const eg = extendedGcd(e, phi);
  if (e <= 1 || e >= phi || eg.gcd !== 1) {
    throw new Error(`يجب اختيار الأس العام e بحيث يكون 1 < e < φ(n)=${phi} و gcd(e, φ)=1.`);
  }
  const d = ((eg.x % phi) + phi) % phi;
  const m = Math.max(0, Math.min(n - 1, Math.trunc(msgInput)));
  const cipher = modPowBig(BigInt(m), BigInt(e), BigInt(n));
  const decrypted = modPowBig(cipher, BigInt(d), BigInt(n));

  return {
    banner: `المفتاح العام (${e}, ${n})  |  الخاص (${d}, ${n})  |  التشفير: ${m} → ${cipher} → ${decrypted}`,
    metrics: [
      { label: 'المقياس n = p·q', value: String(n) },
      { label: 'أويلر φ(n)', value: String(phi) },
      { label: 'المفتاح الخاص d', value: String(d) },
      { label: 'فك التشفير c^d mod n', value: decrypted.toString() },
    ],
    steps: [
      { title: '1. حساب المعامل n و φ(n)', detail: `n = ${p}×${q} = ${n}  |  φ(n) = (${p}-1)(${q}-1) = ${phi}` },
      { title: '2. إيجاد الأس الخاص d = e⁻¹ mod φ(n)', detail: `${e} × ${d} ≡ 1 (mod ${phi})` },
      { title: '3. تشفير الرسالة الرقمية', detail: `c = ${m}^${e} mod ${n} = ${cipher.toString()}` },
      { title: '4. فك التشفير والتحقق', detail: `m' = ${cipher.toString()}^${d} mod ${n} = ${decrypted.toString()}` },
    ],
  };
}

export function solvePoissonAndChiSquare(
  mode: 'poisson' | 'chi_square',
  lambda: number,
  kVal: number,
  observed: number[],
  expected: number[],
  r: RoundingMode
): SolutionResult {
  if (mode === 'poisson') {
    if (lambda <= 0 || kVal < 0 || !Number.isInteger(kVal)) {
      throw new Error('أدخل λ > 0 وعدد أحداث صحيح غير سالب k ≥ 0.');
    }
    const pmf = (k: number) => (Math.exp(-lambda) * Math.pow(lambda, k)) / Number(factBig(Math.min(170, k)));
    const pk = pmf(kVal);
    let cdf = 0;
    for (let i = 0; i <= Math.min(kVal, 100); i++) cdf += pmf(i);

    return {
      banner: `P(X = ${kVal}) = ${fmtNum(pk, r)}  |  P(X ≤ ${kVal}) = ${fmtNum(cdf, r)}`,
      metrics: [
        { label: `P(X = ${kVal})`, value: fmtNum(pk, r) },
        { label: `التراكمي P(X ≤ ${kVal})`, value: fmtNum(cdf, r) },
        { label: 'المتوسط والتباين', value: `μ = σ² = ${fmtNum(lambda, r)}` },
        { label: 'الانحراف المعياري σ', value: fmtNum(Math.sqrt(lambda), r) },
      ],
      steps: [
        { title: 'تطبيق صيغة توزيع بواسون', detail: `P(X=${kVal}) = e^(-${lambda}) · ${lambda}^${kVal} / ${kVal}! = ${fmtNum(pk, r)}` },
        { title: 'احتمال حدوث k أو أقل', detail: `P(X ≤ ${kVal}) = ${fmtNum(cdf, r)}` },
      ],
    };
  }

  if (observed.length !== expected.length || observed.length < 2) {
    throw new Error('أدخل نفس العدد من القيم المشاهدة والمتوقعة (على الأقل فئتين).');
  }
  let chi2 = 0;
  const parts: string[] = [];
  for (let i = 0; i < observed.length; i++) {
    if (expected[i] <= 0) throw new Error('القيم المتوقعة Eᵢ يجب أن تكون أكبر من صفر.');
    const term = Math.pow(observed[i] - expected[i], 2) / expected[i];
    chi2 += term;
    parts.push(`(${observed[i]}-${expected[i]})²/${expected[i]} = ${fmtNum(term, r)}`);
  }
  const df = observed.length - 1;
  const critical95 = [3.841, 5.991, 7.815, 9.488, 11.07, 12.592, 14.067, 15.507][Math.min(7, df - 1)] || df + 1.96 * Math.sqrt(2 * df);

  return {
    banner: `χ² = ${fmtNum(chi2, r)} (df = ${df})  |  ${chi2 > critical95 ? 'رفض الفرضية الصفرية عند α=0.05' : 'تطابق مقبول مع التوزيع المتوقع'}`,
    metrics: [
      { label: 'قيمة مربع كاي χ²', value: fmtNum(chi2, r) },
      { label: 'درجات الحرية df', value: String(df) },
      { label: 'القيمة الحرجة (α=0.05)', value: fmtNum(critical95, r) },
    ],
    steps: [
      { title: 'مساهمة كل فئة (O-E)²/E', detail: parts.join(' + ') },
      { title: 'المقارنة مع الجدول الحرج (α = 0.05)', detail: `χ² = ${fmtNum(chi2, r)} مقارنة بـ ${fmtNum(critical95, r)}` },
    ],
  };
}

/* ============================================================================
 * 14–20. CONICS, LINEAR PROGRAMMING 2D, COLLATZ, POLYNOMIAL DIVISION
 * ============================================================================ */

export function solveLinearProgramming2D(
  constraints: Array<{ a: number; b: number; c: number; sign: '<=' | '>=' }>,
  c1: number,
  c2: number,
  goal: 'max' | 'min',
  r: RoundingMode
): SolutionResult & {
  polygon: Array<{ x: number; y: number }>;
  optimal: { x: number; y: number; z: number };
} {
  // Always include x >= 0, y >= 0 bounding lines
  const lines: Array<{ a: number; b: number; c: number }> = [
    ...constraints.map((cn) => ({ a: cn.a, b: cn.b, c: cn.c })),
    { a: 1, b: 0, c: 0 },
    { a: 0, b: 1, c: 0 },
  ];

  const satisfiesAll = (x: number, y: number) => {
    if (x < -1e-7 || y < -1e-7) return false;
    return constraints.every((cn) => {
      const lhs = cn.a * x + cn.b * y;
      return cn.sign === '<=' ? lhs <= cn.c + 1e-7 : lhs >= cn.c - 1e-7;
    });
  };

  const rawVertices: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const det = lines[i].a * lines[j].b - lines[j].a * lines[i].b;
      if (Math.abs(det) < 1e-10) continue;
      const x = (lines[i].c * lines[j].b - lines[j].c * lines[i].b) / det;
      const y = (lines[i].a * lines[j].c - lines[j].a * lines[i].c) / det;
      if (satisfiesAll(x, y)) {
        const cleanX = Math.abs(x) < 1e-9 ? 0 : x;
        const cleanY = Math.abs(y) < 1e-9 ? 0 : y;
        if (!rawVertices.some((p) => Math.hypot(p.x - cleanX, p.y - cleanY) < 1e-6)) {
          rawVertices.push({ x: cleanX, y: cleanY });
        }
      }
    }
  }

  if (rawVertices.length === 0) {
    throw new Error('منطقة الحل الممكن فارغة — القيود متعارضة في الربع الأول (x ≥ 0, y ≥ 0).');
  }

  const cx = rawVertices.reduce((s, p) => s + p.x, 0) / rawVertices.length;
  const cy = rawVertices.reduce((s, p) => s + p.y, 0) / rawVertices.length;
  const polygon = [...rawVertices].sort(
    (p1, p2) => Math.atan2(p1.y - cy, p1.x - cx) - Math.atan2(p2.y - cy, p2.x - cx)
  );

  let best = polygon[0];
  let bestZ = c1 * best.x + c2 * best.y;
  for (const pt of polygon) {
    const z = c1 * pt.x + c2 * pt.y;
    if ((goal === 'max' && z > bestZ) || (goal === 'min' && z < bestZ)) {
      best = pt;
      bestZ = z;
    }
  }

  return {
    polygon,
    optimal: { x: best.x, y: best.y, z: bestZ },
    banner: `${goal === 'max' ? 'القيمة العظمى' : 'القيمة الصغرى'} Z* = ${fmtNum(bestZ, r)} عند (${fmtNum(best.x, r)}, ${fmtNum(best.y, r)})`,
    metrics: [
      { label: 'دالة الهدف المثلى Z*', value: fmtNum(bestZ, r) },
      { label: 'الإحداثي x*', value: fmtNum(best.x, r) },
      { label: 'الإحداثي y*', value: fmtNum(best.y, r) },
      { label: 'عدد رؤوس المنطقة', value: String(polygon.length) },
    ],
    steps: polygon.map((p, idx) => ({
      title: `الرأس ${idx + 1}: (${fmtNum(p.x, r)}, ${fmtNum(p.y, r)})`,
      detail: `Z = ${c1}(${fmtNum(p.x, r)}) + ${c2}(${fmtNum(p.y, r)}) = ${fmtNum(c1 * p.x + c2 * p.y, r)}`,
    })),
  };
}

export function solveCollatz(nInput: number): { seq: number[]; result: SolutionResult } {
  const start = Math.max(1, Math.min(1000000, Math.trunc(nInput)));
  let cur = start;
  const seq = [cur];
  while (cur !== 1 && seq.length < 600) {
    cur = cur % 2 === 0 ? cur / 2 : 3 * cur + 1;
    seq.push(cur);
  }
  const peak = Math.max(...seq);
  return {
    seq,
    result: {
      banner: `n = ${start} يصل إلى 1 بعد ${seq.length - 1} خطوة  |  الذروة = ${peak}`,
      metrics: [
        { label: 'عدد الخطوات (Stopping Time)', value: String(seq.length - 1) },
        { label: 'أعلى قمة', value: String(peak) },
        { label: 'الخطوات الزوجية ÷2', value: String(seq.slice(0, -1).filter((v) => v % 2 === 0).length) },
        { label: 'الخطوات الفردية 3n+1', value: String(seq.slice(0, -1).filter((v) => v % 2 === 1).length) },
      ],
      steps: [
        { title: 'المسار الكامل', detail: seq.slice(0, 45).join(' → ') + (seq.length > 45 ? ' → ... → 1' : '') },
      ],
    },
  };
}

export function solvePolynomialDivision(
  dividend: number[],
  divisor: number[],
  r: RoundingMode
): SolutionResult {
  const trimLeading = (arr: number[]) => {
    let i = 0;
    while (i < arr.length - 1 && Math.abs(arr[i]) < 1e-12) i++;
    return arr.slice(i);
  };
  const P = trimLeading(dividend);
  const D = trimLeading(divisor);
  if (Math.abs(D[0]) < 1e-12) throw new Error('المقسوم عليه D(x) لا يمكن أن يكون صفراً.');

  const rem = [...P];
  const quotLen = Math.max(1, P.length - D.length + 1);
  const quot = Array(quotLen).fill(0);

  if (P.length >= D.length) {
    for (let i = 0; i <= P.length - D.length; i++) {
      const coeff = rem[i] / D[0];
      quot[i] = coeff;
      for (let j = 0; j < D.length; j++) {
        rem[i + j] -= coeff * D[j];
      }
    }
  }

  const fmtPoly = (coeffs: number[]) => {
    const clean = trimLeading(coeffs);
    const deg = clean.length - 1;
    const parts: string[] = [];
    clean.forEach((c, idx) => {
      if (Math.abs(c) < 1e-11) return;
      const p = deg - idx;
      const txt = fmtNum(c, r);
      parts.push(p === 0 ? txt : p === 1 ? `${txt}x` : `${txt}x^${p}`);
    });
    return parts.length ? parts.join(' + ').replace(/\+ -/g, '- ') : '0';
  };

  const Qstr = fmtPoly(quot);
  const Rstr = fmtPoly(rem);
  return {
    banner: `خارج القسمة Q(x) = ${Qstr}  |  الباقي R(x) = ${Rstr}`,
    metrics: [
      { label: 'خارج القسمة Q(x)', value: Qstr },
      { label: 'الباقي R(x)', value: Rstr },
      { label: 'درجة P(x) ÷ D(x)', value: `${P.length - 1} ÷ ${D.length - 1}` },
    ],
    steps: [
      { title: 'المقسوم P(x)', detail: fmtPoly(P) },
      { title: 'المقسوم عليه D(x)', detail: fmtPoly(D) },
      { title: 'معادلة التحقق الجبرية', detail: `P(x) = (${fmtPoly(D)}) · (${Qstr}) + (${Rstr})` },
    ],
  };
}
