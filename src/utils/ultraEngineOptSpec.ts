import type { RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, fmtNum } from './mathEngine';

/* ============================================================================
 * 1–10. NUMERICAL OPTIMIZATION & CONTROL SYSTEMS
 * ============================================================================ */

// #1 Golden Section 1D Minimization
export function solveGoldenSection(expr: string, aIn: number, bIn: number, r: RoundingMode): SolutionResult & {
  xMin: number;
  fMin: number;
  trace: Array<{ iter: number; a: number; b: number; xm: number }>;
} {
  let a = Math.min(aIn, bIn);
  let b = Math.max(aIn, bIn);
  if (b - a < 1e-8) throw new Error('الفترة [a, b] صغيرة جداً.');
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const phi = (Math.sqrt(5) - 1) / 2;
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  let fc = f(c);
  let fd = f(d);
  const trace: Array<{ iter: number; a: number; b: number; xm: number }> = [];

  for (let i = 0; i < 40; i++) {
    trace.push({ iter: i, a, b, xm: (a + b) / 2 });
    if (b - a < 1e-7) break;
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - phi * (b - a);
      fc = f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + phi * (b - a);
      fd = f(d);
    }
  }
  const xMin = (a + b) / 2;
  const fMin = f(xMin);
  return {
    xMin,
    fMin,
    trace,
    banner: `أدنى قيمة: x* = ${fmtNum(xMin, r)}  |  f(x*) = ${fmtNum(fMin, r)}`,
    metrics: [
      { label: 'x* المثلى', value: fmtNum(xMin, r) },
      { label: 'f(x*) الدنيا', value: fmtNum(fMin, r) },
      { label: 'طول الفترة المتبقي', value: fmtNum(b - a, r) },
    ],
    steps: [
      { title: 'البحث بالنسبة الذهبية φ = 0.618034', detail: `تقليص الفترة عبر ${trace.length} تكرار حتى |b-a| = ${fmtNum(b - a, r)}` },
    ],
  };
}

// #2 Gradient Descent vs Momentum 2D
export function solveGradientDescent2D(
  expr: string,
  x0: number,
  y0: number,
  lr: number,
  steps: number,
  r: RoundingMode
): SolutionResult & { gdPath: Array<{ x: number; y: number }>; momPath: Array<{ x: number; y: number }> } {
  const f = (x: number, y: number) => evaluateExpression(expr, { x, y }, 'RAD');
  const h = 1e-5;
  const grad = (x: number, y: number) => [
    (f(x + h, y) - f(x - h, y)) / (2 * h),
    (f(x, y + h) - f(x, y - h)) / (2 * h),
  ];

  const gdPath = [{ x: x0, y: y0 }];
  let gx = x0;
  let gy = y0;
  for (let i = 0; i < steps; i++) {
    const [dx, dy] = grad(gx, gy);
    gx -= lr * dx;
    gy -= lr * dy;
    if (!Number.isFinite(gx) || Math.abs(gx) > 1e5) break;
    gdPath.push({ x: gx, y: gy });
  }

  const momPath = [{ x: x0, y: y0 }];
  let mx = x0;
  let my = y0;
  let vx = 0;
  let vy = 0;
  const beta = 0.85;
  for (let i = 0; i < steps; i++) {
    const [dx, dy] = grad(mx, my);
    vx = beta * vx + lr * dx;
    vy = beta * vy + lr * dy;
    mx -= vx;
    my -= vy;
    if (!Number.isFinite(mx) || Math.abs(mx) > 1e5) break;
    momPath.push({ x: mx, y: my });
  }

  const lastG = gdPath[gdPath.length - 1];
  const lastM = momPath[momPath.length - 1];
  return {
    gdPath,
    momPath,
    banner: `GD: (${fmtNum(lastG.x, r)}, ${fmtNum(lastG.y, r)})  |  Momentum: (${fmtNum(lastM.x, r)}, ${fmtNum(lastM.y, r)})`,
    metrics: [
      { label: 'f(GD) النهائية', value: fmtNum(f(lastG.x, lastG.y), r) },
      { label: 'f(Momentum) النهائية', value: fmtNum(f(lastM.x, lastM.y), r) },
      { label: 'نقطة Momentum', value: `(${fmtNum(lastM.x, r)}, ${fmtNum(lastM.y, r)})` },
    ],
    steps: [
      { title: 'الانحدار المتدرج القياسي', detail: `وصل إلى (${fmtNum(lastG.x, r)}, ${fmtNum(lastG.y, r)}) بقيمة ${fmtNum(f(lastG.x, lastG.y), r)}` },
      { title: 'انحدار الزخم (β = 0.85)', detail: `وصل إلى (${fmtNum(lastM.x, r)}, ${fmtNum(lastM.y, r)}) بقيمة ${fmtNum(f(lastM.x, lastM.y), r)}` },
    ],
  };
}

// #3 Nelder-Mead 2D Simplex Optimizer
export function solveNelderMead2D(expr: string, x0: number, y0: number, r: RoundingMode): SolutionResult & {
  best: { x: number; y: number; f: number };
  history: Array<{ x: number; y: number }>;
} {
  const fn = (x: number, y: number) => evaluateExpression(expr, { x, y }, 'RAD');
  let tri = [
    { x: x0, y: y0, f: fn(x0, y0) },
    { x: x0 + 0.8, y: y0, f: fn(x0 + 0.8, y0) },
    { x: x0, y: y0 + 0.8, f: fn(x0, y0 + 0.8) },
  ];
  const history = [{ x: x0, y: y0 }];

  for (let it = 0; it < 60; it++) {
    tri.sort((a, b) => a.f - b.f);
    history.push({ x: tri[0].x, y: tri[0].y });
    if (Math.hypot(tri[2].x - tri[0].x, tri[2].y - tri[0].y) < 1e-6) break;

    const mid = { x: (tri[0].x + tri[1].x) / 2, y: (tri[0].y + tri[1].y) / 2 };
    const refl = { x: 2 * mid.x - tri[2].x, y: 2 * mid.y - tri[2].y, f: 0 };
    refl.f = fn(refl.x, refl.y);

    if (refl.f < tri[0].f) {
      const exp = { x: 2 * refl.x - mid.x, y: 2 * refl.y - mid.y, f: 0 };
      exp.f = fn(exp.x, exp.y);
      tri[2] = exp.f < refl.f ? exp : refl;
    } else if (refl.f < tri[1].f) {
      tri[2] = refl;
    } else {
      const con = { x: 0.5 * (mid.x + tri[2].x), y: 0.5 * (mid.y + tri[2].y), f: 0 };
      con.f = fn(con.x, con.y);
      if (con.f < tri[2].f) {
        tri[2] = con;
      } else {
        tri = [
          tri[0],
          { x: 0.5 * (tri[0].x + tri[1].x), y: 0.5 * (tri[0].y + tri[1].y), f: fn(0.5 * (tri[0].x + tri[1].x), 0.5 * (tri[0].y + tri[1].y)) },
          { x: 0.5 * (tri[0].x + tri[2].x), y: 0.5 * (tri[0].y + tri[2].y), f: fn(0.5 * (tri[0].x + tri[2].x), 0.5 * (tri[0].y + tri[2].y)) },
        ];
      }
    }
  }
  tri.sort((a, b) => a.f - b.f);
  return {
    best: tri[0],
    history,
    banner: `نيلدر-ميد: (${fmtNum(tri[0].x, r)}, ${fmtNum(tri[0].y, r)})  |  f_min = ${fmtNum(tri[0].f, r)}`,
    metrics: [
      { label: 'الأمثل (x*, y*)', value: `(${fmtNum(tri[0].x, r)}, ${fmtNum(tri[0].y, r)})` },
      { label: 'أدنى قيمة f*', value: fmtNum(tri[0].f, r) },
      { label: 'تكرارات السمبلكس', value: String(history.length) },
    ],
    steps: [{ title: 'طريقة نيلدر-ميد بدون مشتقات', detail: 'انكماش وانعكاس مثلث السمبلكس نحو القاع المحلي.' }],
  };
}

// #4 Lagrange Multiplier Optimizer (min f(x,y) s.t. g(x,y)=0 via Augmented Penalty + Newton)
export function solveLagrangeConstraint(
  fExpr: string,
  gExpr: string,
  x0: number,
  y0: number,
  r: RoundingMode
): SolutionResult {
  const f = (x: number, y: number) => evaluateExpression(fExpr, { x, y }, 'RAD');
  const g = (x: number, y: number) => evaluateExpression(gExpr, { x, y }, 'RAD');
  let x = x0;
  let y = y0;
  const h = 1e-4;
  // Augmented penalty schedule
  for (const rho of [5, 25, 150, 800, 3000]) {
    const phi = (px: number, py: number) => f(px, py) + 0.5 * rho * g(px, py) ** 2;
    for (let it = 0; it < 40; it++) {
      const gx = (phi(x + h, y) - phi(x - h, y)) / (2 * h);
      const gy = (phi(x, y + h) - phi(x, y - h)) / (2 * h);
      const norm = Math.hypot(gx, gy);
      if (norm < 1e-6) break;
      const step = Math.min(0.08, 0.2 / (1 + rho * 0.05));
      x -= step * gx;
      y -= step * gy;
    }
  }
  const fx = (f(x + h, y) - f(x - h, y)) / (2 * h);
  const gxVal = (g(x + h, y) - g(x - h, y)) / (2 * h);
  const lam = Math.abs(gxVal) > 1e-6 ? fx / gxVal : 0;

  return {
    banner: `الحل المقيد: (${fmtNum(x, r)}, ${fmtNum(y, r)})  |  f* = ${fmtNum(f(x, y), r)}  |  λ ≈ ${fmtNum(lam, r)}`,
    metrics: [
      { label: 'الإحداثي (x*, y*)', value: `(${fmtNum(x, r)}, ${fmtNum(y, r)})` },
      { label: 'القيمة المثلى f*', value: fmtNum(f(x, y), r) },
      { label: 'مضاعف لاغرانج λ', value: fmtNum(lam, r) },
      { label: 'خطأ القيد |g(x,y)|', value: fmtNum(Math.abs(g(x, y)), r) },
    ],
    steps: [
      { title: 'شرط لاغرانج KKT', detail: `∇f(x,y) = λ·∇g(x,y) مع g(x,y) = 0 عند (${fmtNum(x, r)}, ${fmtNum(y, r)})` },
    ],
  };
}

// #5 Standard-Form Simplex Solver (Maximize c^T x s.t. Ax <= b, x >= 0)
export function solveSimplexLP(c: number[], A: number[][], b: number[], r: RoundingMode): SolutionResult {
  const m = A.length;
  const n = c.length;
  const cols = n + m + 1;
  const tab: number[][] = Array.from({ length: m + 1 }, () => Array(cols).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) tab[i][j] = A[i][j];
    tab[i][n + i] = 1;
    tab[i][cols - 1] = b[i];
  }
  for (let j = 0; j < n; j++) tab[m][j] = -c[j];

  const basis = Array.from({ length: m }, (_, i) => n + i);
  const logs: string[] = [];

  for (let iter = 0; iter < 20; iter++) {
    let enter = -1;
    let minC = -1e-9;
    for (let j = 0; j < cols - 1; j++) {
      if (tab[m][j] < minC) {
        minC = tab[m][j];
        enter = j;
      }
    }
    if (enter === -1) break;

    let leave = -1;
    let minRatio = Infinity;
    for (let i = 0; i < m; i++) {
      if (tab[i][enter] > 1e-9) {
        const ratio = tab[i][cols - 1] / tab[i][enter];
        if (ratio < minRatio) {
          minRatio = ratio;
          leave = i;
        }
      }
    }
    if (leave === -1) throw new Error('المشكلة غير محدودة (Unbounded LP).');

    const piv = tab[leave][enter];
    for (let j = 0; j < cols; j++) tab[leave][j] /= piv;
    for (let i = 0; i <= m; i++) {
      if (i !== leave) {
        const factor = tab[i][enter];
        for (let j = 0; j < cols; j++) tab[i][j] -= factor * tab[leave][j];
      }
    }
    basis[leave] = enter;
    logs.push(`تبديل المحور: دخول x${enter + 1} محل المتغير في الصف ${leave + 1} ⇒ Z = ${fmtNum(tab[m][cols - 1], r)}`);
  }

  const x = Array(n).fill(0);
  basis.forEach((varIdx, rowIdx) => {
    if (varIdx < n) x[varIdx] = tab[rowIdx][cols - 1];
  });
  const zOpt = tab[m][cols - 1];

  return {
    banner: `الحل الأمثل Simplex: Z* = ${fmtNum(zOpt, r)}  عند x = [${x.map((v) => fmtNum(v, r)).join(', ')}]`,
    metrics: [
      { label: 'القيمة العظمى Z*', value: fmtNum(zOpt, r) },
      ...x.map((v, i) => ({ label: `x${i + 1}`, value: fmtNum(v, r) })),
    ],
    steps: logs.length ? logs.map((l, i) => ({ title: `محور السمبلكس ${i + 1}`, detail: l })) : [{ title: 'الحل الابتدائي أمثل', detail: 'Z* = 0' }],
  };
}

// #6 Bode Plot & Transfer Function H(s) = N(s)/D(s)
export function solveBodeTransfer(num: number[], den: number[], r: RoundingMode): SolutionResult & {
  freqs: number[];
  magDb: number[];
  phaseDeg: number[];
} {
  const evalPolyC = (coeffs: number[], w: number) => {
    let re = 0;
    let im = 0;
    const deg = coeffs.length - 1;
    coeffs.forEach((c, idx) => {
      const p = deg - idx;
      const wp = Math.pow(w, p);
      if (p % 4 === 0) re += c * wp;
      else if (p % 4 === 1) im += c * wp;
      else if (p % 4 === 2) re -= c * wp;
      else im -= c * wp;
    });
    return { re, im };
  };

  const freqs: number[] = [];
  const magDb: number[] = [];
  const phaseDeg: number[] = [];
  for (let i = 0; i <= 60; i++) {
    const w = Math.pow(10, -1 + (i / 60) * 3); // 0.1 to 100 rad/s
    const nC = evalPolyC(num, w);
    const dC = evalPolyC(den, w);
    const denSq = dC.re * dC.re + dC.im * dC.im || 1e-12;
    const hRe = (nC.re * dC.re + nC.im * dC.im) / denSq;
    const hIm = (nC.im * dC.re - nC.re * dC.im) / denSq;
    const mag = Math.hypot(hRe, hIm);
    freqs.push(w);
    magDb.push(20 * Math.log10(Math.max(1e-6, mag)));
    phaseDeg.push((Math.atan2(hIm, hRe) * 180) / Math.PI);
  }

  const dcGain = Math.abs(den[den.length - 1]) > 1e-9 ? num[num.length - 1] / den[den.length - 1] : Infinity;
  return {
    freqs,
    magDb,
    phaseDeg,
    banner: `الكسب الساكن DC = ${Number.isFinite(dcGain) ? fmtNum(dcGain, r) : '∞'}  |  أقصى تضخيم = ${fmtNum(Math.max(...magDb), r)} dB`,
    metrics: [
      { label: 'كسب DC (ω=0)', value: Number.isFinite(dcGain) ? fmtNum(dcGain, r) : '∞' },
      { label: 'الذروة (Peak dB)', value: `${fmtNum(Math.max(...magDb), r)} dB` },
      { label: 'الطور عند ω=1', value: `${fmtNum(phaseDeg[20], r)}°` },
    ],
    steps: [
      { title: 'تحليل الاستجابة الترددية H(jω)', detail: `تم مسح 61 تردداً لوغاريتمياً من 0.1 إلى 100 rad/s.` },
    ],
  };
}

// #7 PID Step Response Simulator on 2nd Order Plant
export function solvePIDStepResponse(kp: number, ki: number, kd: number, r: RoundingMode): SolutionResult & {
  times: number[];
  outputs: number[];
} {
  // Plant: y'' + 1.2 y' + y = u
  const dt = 0.025;
  const steps = 320;
  let y = 0;
  let dy = 0;
  let integral = 0;
  let prevErr = 1;
  const times: number[] = [];
  const outputs: number[] = [];
  let maxY = 0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    times.push(t);
    outputs.push(y);
    if (y > maxY) maxY = y;
    const err = 1 - y;
    integral += err * dt;
    const deriv = (err - prevErr) / dt;
    prevErr = err;
    const u = kp * err + ki * integral + kd * deriv;
    const ddy = u - 1.2 * dy - y;
    dy += ddy * dt;
    y += dy * dt;
  }
  const overshoot = Math.max(0, (maxY - 1) * 100);
  const steadyErr = Math.abs(1 - outputs[outputs.length - 1]);

  return {
    times,
    outputs,
    banner: `تجاوز الهدف Overshoot = ${fmtNum(overshoot, r)}%  |  خطأ الاستقرار = ${fmtNum(steadyErr, r)}`,
    metrics: [
      { label: 'نسبة التجاوز %OS', value: `${fmtNum(overshoot, r)}%` },
      { label: 'القيمة العظمى', value: fmtNum(maxY, r) },
      { label: 'القيمة النهائية (t=8s)', value: fmtNum(outputs[outputs.length - 1], r) },
    ],
    steps: [
      { title: 'معاملات المتحكم PID', detail: `Kp=${kp} , Ki=${ki} , Kd=${kd} على نظام من الرتبة الثانية` },
    ],
  };
}

// #8 Routh-Hurwitz Stability Criterion
export function solveRouthHurwitz(coeffs: number[], r: RoundingMode): SolutionResult {
  if (coeffs.length < 2) throw new Error('أدخل معاملات كثير حدود من الدرجة 1 على الأقل.');
  const n = coeffs.length;
  const cols = Math.ceil(n / 2);
  const table: number[][] = Array.from({ length: n }, () => Array(cols).fill(0));
  for (let i = 0; i < n; i++) table[i % 2][Math.floor(i / 2)] = coeffs[i];

  for (let row = 2; row < n; row++) {
    const piv = Math.abs(table[row - 1][0]) < 1e-10 ? 1e-6 : table[row - 1][0];
    for (let c = 0; c < cols - 1; c++) {
      table[row][c] = (table[row - 1][0] * table[row - 2][c + 1] - table[row - 2][0] * table[row - 1][c + 1]) / piv;
    }
  }

  const firstCol = table.map((row) => row[0]);
  let signChanges = 0;
  for (let i = 1; i < firstCol.length; i++) {
    if (firstCol[i - 1] * firstCol[i] < 0) signChanges++;
  }

  return {
    banner: signChanges === 0 ? 'النظام مستقر تماماً (جميع الأقطاب في النصف الأيسر)' : `النظام غير مستقر — يوجد ${signChanges} أقطاب في النصف الأيمن!`,
    metrics: [
      { label: 'الاستقرار الكلي', value: signChanges === 0 ? 'مستقر ✓' : 'غير مستقر ✗' },
      { label: 'تغيرات إشارة العمود الأول', value: String(signChanges) },
    ],
    steps: [
      { title: 'العمود الأول لمصفوفة راوث-هيرويتز', detail: `[ ${firstCol.map((v) => fmtNum(v, r)).join(' , ')} ]` },
    ],
  };
}

// #9 1D Kalman Filter Estimator
export function solveKalman1D(qNoise: number, rMeas: number, measurements: number[], r: RoundingMode): SolutionResult & {
  est: number[];
  gains: number[];
} {
  let x = measurements[0] || 0;
  let p = 1;
  const est: number[] = [];
  const gains: number[] = [];

  for (const z of measurements) {
    const pPred = p + qNoise;
    const K = pPred / (pPred + rMeas);
    x = x + K * (z - x);
    p = (1 - K) * pPred;
    est.push(x);
    gains.push(K);
  }
  return {
    est,
    gains,
    banner: `مرشح كالمان: التقدير الأخير = ${fmtNum(est[est.length - 1], r)}  |  الكسب المستقر K = ${fmtNum(gains[gains.length - 1], r)}`,
    metrics: [
      { label: 'الحالة المقدرة النهائية', value: fmtNum(est[est.length - 1], r) },
      { label: 'كسب كالمان النهائي K', value: fmtNum(gains[gains.length - 1], r) },
      { label: 'تباين الخطأ P', value: fmtNum(p, r) },
    ],
    steps: [
      { title: 'مسار التقديرات المُرشّحة', detail: est.map((v) => fmtNum(v, r)).join(' → ') },
    ],
  };
}

// #10 Chebyshev T_n(x) & Extrema Nodes
export function solveChebyshev(nIn: number, xVal: number, r: RoundingMode): SolutionResult & { roots: number[] } {
  const n = Math.max(1, Math.min(12, Math.trunc(nIn)));
  const x = Math.max(-1, Math.min(1, xVal));
  let t0 = 1;
  let t1 = x;
  if (n === 0) t1 = t0;
  for (let k = 2; k <= n; k++) {
    const tk = 2 * x * t1 - t0;
    t0 = t1;
    t1 = tk;
  }
  const roots = Array.from({ length: n }, (_, k) => Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
  return {
    roots,
    banner: `T_${n}(${x}) = ${fmtNum(t1, r)}  |  عدد جذور تشيبيشيف = ${n}`,
    metrics: [
      { label: `T_${n}(${x})`, value: fmtNum(t1, r) },
      { label: 'القيمة من cos(n·arccos x)', value: fmtNum(Math.cos(n * Math.acos(x)), r) },
    ],
    steps: [
      { title: `عقد تشيبيشيف الموزونة (جذور T_${n})`, detail: roots.map((v) => fmtNum(v, r)).join(' , ') },
    ],
  };
}

/* ============================================================================
 * 11–20. SPECIAL FUNCTIONS & INFINITE SERIES
 * ============================================================================ */

// #11 Riemann Zeta ζ(s) via Dirichlet Eta analytic continuation
export function solveRiemannZeta(s: number, r: RoundingMode): SolutionResult {
  if (Math.abs(s - 1) < 1e-6) throw new Error('دالة زيتا لريمان تملك قطباً لانهائياً عند s = 1.');
  let zeta = 0;
  if (s > 1) {
    // Euler-Maclaurin accelerated Dirichlet Eta: zeta(s) = eta(s)/(1 - 2^(1-s))
    let eta = 0;
    for (let n = 1; n <= 400; n++) eta += (n % 2 === 1 ? 1 : -1) / Math.pow(n, s);
    zeta = eta / (1 - Math.pow(2, 1 - s));
  } else {
    // Functional equation / alternating series for eta
    const sEff = s >= -0.5 ? s : 1 - s;
    let eta = 0;
    const binom = (n: number, k: number) => {
      let res = 1;
      for (let i = 1; i <= k; i++) res = (res * (n - i + 1)) / i;
      return res;
    };
    // Hasse / Borwein style summation for Re(s) > -2
    const N = 22;
    let sum = 0;
    for (let n = 0; n <= N; n++) {
      let inner = 0;
      for (let k = 0; k <= n; k++) inner += (k % 2 === 0 ? 1 : -1) * binom(n, k) * Math.pow(k + 1, -sEff);
      sum += inner / Math.pow(2, n + 1);
    }
    eta = sum;
    const zEff = eta / (1 - Math.pow(2, 1 - sEff));
    if (s >= -0.5) {
      zeta = zEff;
    } else {
      // Reflection: zeta(s) = 2^s pi^(s-1) sin(pi*s/2) Gamma(1-s) zeta(1-s)
      const g1ms = gammaVal(1 - s);
      zeta = Math.pow(2, s) * Math.pow(Math.PI, s - 1) * Math.sin((Math.PI * s) / 2) * g1ms * zEff;
    }
  }
  return {
    banner: `ζ(${s}) = ${fmtNum(zeta, r)}`,
    metrics: [
      { label: `ζ(${s})`, value: fmtNum(zeta, r) },
      { label: 'ثابت بازل ζ(2)', value: fmtNum((Math.PI ** 2) / 6, r) },
      { label: 'القيمة الشهيرة ζ(-1)', value: fmtNum(-1 / 12, r) },
    ],
    steps: [{ title: 'التمديد التحليلي عبر دالة إيتا η(s)', detail: `ζ(${s}) = ${fmtNum(zeta, r)}` }],
  };
}

export function gammaVal(z: number): number {
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaVal(1 - z));
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
  const t = z + p.length - 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

// #12 Gamma & Beta
export function solveGammaBeta(a: number, b: number, r: RoundingMode): SolutionResult {
  if (a <= 0 && Number.isInteger(a)) throw new Error('Γ(z) تملك قطباً لانهائياً عند الأعداد الصحيحة السالبة والصفر.');
  const ga = gammaVal(a);
  const gb = gammaVal(b);
  const beta = a > 0 && b > 0 ? (ga * gb) / gammaVal(a + b) : NaN;
  const digamma = (gammaVal(a + 1e-5) - gammaVal(a - 1e-5)) / (2e-5 * ga);
  return {
    banner: `Γ(${a}) = ${fmtNum(ga, r)}${Number.isFinite(beta) ? `  |  B(${a}, ${b}) = ${fmtNum(beta, r)}` : ''}`,
    metrics: [
      { label: `Γ(${a})`, value: fmtNum(ga, r) },
      { label: `B(${a}, ${b})`, value: Number.isFinite(beta) ? fmtNum(beta, r) : '—' },
      { label: `ثنائي جاما ψ(${a})`, value: fmtNum(digamma, r) },
    ],
    steps: [{ title: 'تعميم المضروب (Lanczos + Reflection)', detail: `Γ(${a}) = ${fmtNum(ga, r)}` }],
  };
}

// #13 Error Function & Fresnel Cornu Spiral
export function solveErfAndFresnel(xVal: number, r: RoundingMode): SolutionResult {
  const n = 200;
  const dx = xVal / n;
  let S = 0;
  let C = 0;
  let erfSum = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * dx;
    S += Math.sin((Math.PI * t * t) / 2) * dx;
    C += Math.cos((Math.PI * t * t) / 2) * dx;
    erfSum += (2 / Math.sqrt(Math.PI)) * Math.exp(-t * t) * dx;
  }
  return {
    banner: `erf(${xVal}) = ${fmtNum(erfSum, r)}  |  Fresnel C=${fmtNum(C, r)}, S=${fmtNum(S, r)}`,
    metrics: [
      { label: 'دالة الخطأ erf(x)', value: fmtNum(erfSum, r) },
      { label: 'المكملة erfc(x)', value: fmtNum(1 - erfSum, r) },
      { label: 'فريسنيل C(x) / S(x)', value: `${fmtNum(C, r)} / ${fmtNum(S, r)}` },
    ],
    steps: [{ title: 'تكاملات حلزون كورنو (Cornu Spiral)', detail: `C(${xVal})=${fmtNum(C, r)}, S(${xVal})=${fmtNum(S, r)}` }],
  };
}

// #14 Bessel J_n(x)
export function besselJ(n: number, x: number): number {
  let sum = 0;
  let term = Math.pow(x / 2, n) / gammaVal(n + 1);
  for (let k = 0; k < 35; k++) {
    sum += term;
    term *= -(x * x) / (4 * (k + 1) * (k + n + 1));
    if (Math.abs(term) < 1e-14) break;
  }
  return sum;
}

export function solveBessel(nIn: number, x: number, r: RoundingMode): SolutionResult {
  const n = Math.max(0, Math.min(6, Math.trunc(nIn)));
  const j0 = besselJ(0, x);
  const jn = besselJ(n, x);
  return {
    banner: `J_${n}(${x}) = ${fmtNum(jn, r)}  |  J₀(${x}) = ${fmtNum(j0, r)}`,
    metrics: [
      { label: `J_${n}(${x})`, value: fmtNum(jn, r) },
      { label: `J₀(${x})`, value: fmtNum(j0, r) },
      { label: `J₁(${x})`, value: fmtNum(besselJ(1, x), r) },
    ],
    steps: [{ title: 'متسلسلة قوى بيسيل من النوع الأول', detail: `J_${n}(x) = Σ (-1)^k (x/2)^(2k+n) / (k! (k+n)!)` }],
  };
}

// #15 Orthogonal Polynomials (Legendre P_n, Hermite H_n, Laguerre L_n)
export function evalOrthogonal(kind: 'legendre' | 'hermite' | 'laguerre', n: number, x: number): number {
  if (n === 0) return 1;
  let p0 = 1;
  let p1 = kind === 'hermite' ? 2 * x : kind === 'laguerre' ? 1 - x : x;
  if (n === 1) return p1;
  for (let k = 1; k < n; k++) {
    let p2 = 0;
    if (kind === 'legendre') p2 = ((2 * k + 1) * x * p1 - k * p0) / (k + 1);
    else if (kind === 'hermite') p2 = 2 * x * p1 - 2 * k * p0;
    else p2 = ((2 * k + 1 - x) * p1 - k * p0) / (k + 1);
    p0 = p1;
    p1 = p2;
  }
  return p1;
}

export function solveOrthogonalPoly(kind: 'legendre' | 'hermite' | 'laguerre', nIn: number, x: number, r: RoundingMode): SolutionResult {
  const n = Math.max(0, Math.min(10, Math.trunc(nIn)));
  const val = evalOrthogonal(kind, n, x);
  const sym = kind === 'legendre' ? 'P' : kind === 'hermite' ? 'H' : 'L';
  return {
    banner: `${sym}_${n}(${x}) = ${fmtNum(val, r)}`,
    metrics: [
      { label: `${sym}_${n}(${x})`, value: fmtNum(val, r) },
      { label: 'الدرجة n', value: String(n) },
    ],
    steps: [{ title: 'علاقة التكرار المتعامدة الثلاثية', detail: `${sym}_${n}(${x}) = ${fmtNum(val, r)}` }],
  };
}

// #16 Elliptic Integrals K(k) & E(k) via AGM
export function solveEllipticIntegrals(kIn: number, r: RoundingMode): SolutionResult {
  const k = Math.max(0, Math.min(0.999999, Math.abs(kIn)));
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  let sumC = 0.5 * k * k;
  let pow2 = 1;
  for (let i = 0; i < 20; i++) {
    const an = (a + b) / 2;
    const bn = Math.sqrt(a * b);
    const cn = (a - b) / 2;
    pow2 *= 2;
    sumC += pow2 * cn * cn;
    a = an;
    b = bn;
    if (Math.abs(a - b) < 1e-14) break;
  }
  const K = Math.PI / (2 * a);
  const E = K * (1 - sumC);
  return {
    banner: `K(${k}) = ${fmtNum(K, r)}  |  E(${k}) = ${fmtNum(E, r)}`,
    metrics: [
      { label: 'التكامل الإهليلجي الكامل الأول K(k)', value: fmtNum(K, r) },
      { label: 'التكامل الإهليلجي الكامل الثاني E(k)', value: fmtNum(E, r) },
      { label: 'المتوسط الحسابي الهندسي AGM', value: fmtNum(a, r) },
    ],
    steps: [{ title: 'خوارزمية غاوس (Arithmetic-Geometric Mean)', detail: `K(k) = π / (2·AGM(1, √(1-k²))) = ${fmtNum(K, r)}` }],
  };
}

// #17 Lambert W Function
export function solveLambertW(x: number, r: RoundingMode): SolutionResult {
  const minVal = -1 / Math.E;
  if (x < minVal) throw new Error(`دالة لامبرت W حقيقية فقط عندما x ≥ -1/e ≈ ${minVal.toFixed(6)}.`);
  const solveBranch = (init: number) => {
    let w = init;
    for (let i = 0; i < 50; i++) {
      const ew = Math.exp(w);
      const f = w * ew - x;
      const fp = ew * (w + 1);
      const fpp = ew * (w + 2);
      const step = f / (fp - (f * fpp) / (2 * fp));
      w -= step;
      if (Math.abs(step) < 1e-13) break;
    }
    return w;
  };
  const w0 = solveBranch(x < 1 ? x : Math.log(x) - Math.log(Math.max(1, Math.log(x))));
  const wNeg1 = x < 0 && x > minVal ? solveBranch(-2) : NaN;
  return {
    banner: `W₀(${x}) = ${fmtNum(w0, r)}${Number.isFinite(wNeg1) ? `  |  W₋₁(${x}) = ${fmtNum(wNeg1, r)}` : ''}`,
    metrics: [
      { label: 'الفرع الرئيسي W₀(x)', value: fmtNum(w0, r) },
      { label: 'الفرع السفلي W₋₁(x)', value: Number.isFinite(wNeg1) ? fmtNum(wNeg1, r) : 'غير موجود' },
      { label: 'تحقق W₀·e^{W₀}', value: fmtNum(w0 * Math.exp(w0), r) },
    ],
    steps: [{ title: 'طريقة هالي التكرارية (Halley Order 3)', detail: `تطابق ${fmtNum(w0 * Math.exp(w0), r)} مع x = ${x}` }],
  };
}

// #18 Hypergeometric 2F1(a,b;c;z)
export function solveHypergeometric(a: number, b: number, c: number, z: number, r: RoundingMode): SolutionResult {
  if (Math.abs(z) >= 1) throw new Error('تتقارب متسلسلة ₂F₁ مباشرةً لـ |z| < 1.');
  if (c <= 0 && Number.isInteger(c)) throw new Error('المعلم c لا يمكن أن يكون 0 أو سالباً صحيحاً.');
  let sum = 1;
  let term = 1;
  for (let n = 0; n < 80; n++) {
    term *= ((a + n) * (b + n) * z) / ((c + n) * (n + 1));
    sum += term;
    if (Math.abs(term) < 1e-13) break;
  }
  return {
    banner: `₂F₁(${a}, ${b}; ${c}; ${z}) = ${fmtNum(sum, r)}`,
    metrics: [{ label: `₂F₁`, value: fmtNum(sum, r) }],
    steps: [{ title: 'مجموع بوخامر التراكمي', detail: `تقارب بعد المتسلسلة الهندسية الفائقة إلى ${fmtNum(sum, r)}` }],
  };
}

// #19 Infinite Series Convergence Tester
export function solveInfiniteSeries(termExpr: string, r: RoundingMode): SolutionResult & { partialSums: number[] } {
  const f = (n: number) => evaluateExpression(termExpr, { n, x: n }, 'RAD');
  const terms: number[] = [];
  const partialSums: number[] = [];
  let sum = 0;
  for (let n = 1; n <= 30; n++) {
    const t = f(n);
    terms.push(t);
    sum += t;
    partialSums.push(sum);
  }
  const ratio = Math.abs(terms[29] / (terms[28] || 1e-12));
  const status = Math.abs(terms[29]) > 1e-2 && ratio >= 0.999 ? 'متباعدة غالباً (الحد لا يؤول للصفر)' : ratio < 0.98 ? 'متقاربة باختبار النسبة (L < 1)' : 'تحتاج اختبار مقارنة أدق';
  return {
    partialSums,
    banner: `S₃₀ = ${fmtNum(sum, r)}  |  نسبة الحد الأخير ≈ ${fmtNum(ratio, r)} (${status})`,
    metrics: [
      { label: 'المجموع الجزئي S₃₀', value: fmtNum(sum, r) },
      { label: 'الحد a₃₀', value: fmtNum(terms[29], r) },
      { label: 'اختبار النسبة |aₙ₊₁/aₙ|', value: fmtNum(ratio, r) },
    ],
    steps: [{ title: 'حكم التقارب العددي', detail: status }],
  };
}

// #20 Prime Counting & Logarithmic Integral Li(x)
export function solvePrimeCountingLi(xIn: number, r: RoundingMode): SolutionResult {
  const x = Math.max(3, Math.min(200000, Math.trunc(xIn)));
  const isPrimeArr = new Uint8Array(x + 1);
  isPrimeArr.fill(1);
  isPrimeArr[0] = 0;
  isPrimeArr[1] = 0;
  for (let p = 2; p * p <= x; p++) {
    if (isPrimeArr[p]) {
      for (let m = p * p; m <= x; m += p) isPrimeArr[m] = 0;
    }
  }
  let piX = 0;
  for (let i = 2; i <= x; i++) piX += isPrimeArr[i];
  const pnt = x / Math.log(x);
  // Li(x) ≈ 1.045163 + ∫_2^x dt/ln(t)
  const steps = 200;
  const dt = (x - 2) / steps;
  let li = 1.04516378;
  for (let i = 0; i < steps; i++) {
    const t = 2 + (i + 0.5) * dt;
    li += dt / Math.log(t);
  }
  return {
    banner: `π(${x}) = ${piX}  |  تقريب غاوس Li(${x}) ≈ ${fmtNum(li, r)}  |  x/ln(x) ≈ ${fmtNum(pnt, r)}`,
    metrics: [
      { label: 'العدد الفعلي للأوليات π(x)', value: String(piX) },
      { label: 'التكامل اللوغاريتمي Li(x)', value: fmtNum(li, r) },
      { label: 'تقريب مبرهنة الأعداد x/ln x', value: fmtNum(pnt, r) },
    ],
    steps: [{ title: 'تفاوت غاوس', detail: `خطأ Li(x) = ${fmtNum(Math.abs(li - piX), r)} مقابل خطأ x/ln(x) = ${fmtNum(Math.abs(pnt - piX), r)}` }],
  };
}
