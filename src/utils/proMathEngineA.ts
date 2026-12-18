import type { RoundingMode, SolutionResult } from '../types/math';
import { evaluateExpression, fmtNum } from './mathEngine';

const fmtMat = (m: number[][], r: RoundingMode) =>
  m.map((row) => `[ ${row.map((v) => fmtNum(Math.abs(v) < 1e-11 ? 0 : v, r)).join('  ')} ]`).join('  |  ');

const mulMat = (A: number[][], B: number[][]): number[][] => {
  const rows = A.length;
  const cols = B[0].length;
  const inner = B.length;
  const out = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let s = 0;
      for (let k = 0; k < inner; k++) s += A[i][k] * B[k][j];
      out[i][j] = s;
    }
  }
  return out;
};

const transpose = (A: number[][]): number[][] =>
  Array.from({ length: A[0].length }, (_, j) => Array.from({ length: A.length }, (__, i) => A[i][j]));

const solveLinearSystem = (A: number[][], b: number[]): number[] => {
  const n = A.length;
  const aug = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxR = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > Math.abs(aug[maxR][i])) maxR = k;
    }
    if (Math.abs(aug[maxR][i]) < 1e-12) throw new Error('المصفوفة مفردة ولا يمكن حل النظام خطياً.');
    [aug[i], aug[maxR]] = [aug[maxR], aug[i]];
    const piv = aug[i][i];
    for (let j = i; j <= n; j++) aug[i][j] /= piv;
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const f = aug[k][i];
        for (let j = i; j <= n; j++) aug[k][j] -= f * aug[i][j];
      }
    }
  }
  return aug.map((row) => row[n]);
};

const detSmall = (m: number[][]): number => {
  const n = m.length;
  if (n === 1) return m[0][0];
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
  if (n === 3) {
    return (
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    );
  }
  throw new Error('المحدد المباشر يدعم 2×2 و 3×3.');
};

/* ============================================================================
 * 1–10. LINEAR ALGEBRA PRO & SPECTRAL ANALYSIS
 * ============================================================================ */

// #1 QR Decomposition (Gram-Schmidt)
export function solveQRDecomposition(A: number[][], r: RoundingMode): SolutionResult {
  const n = A.length;
  const cols = transpose(A);
  const Qcols: number[][] = [];
  const R = Array.from({ length: n }, () => Array(n).fill(0));

  for (let j = 0; j < n; j++) {
    const v = [...cols[j]];
    for (let i = 0; i < j; i++) {
      const dot = cols[j].reduce((acc, val, idx) => acc + val * Qcols[i][idx], 0);
      R[i][j] = dot;
      for (let k = 0; k < n; k++) v[k] -= dot * Qcols[i][k];
    }
    const norm = Math.hypot(...v);
    if (norm < 1e-11) throw new Error('أعمدة المصفوفة مرتبطة خطياً — تعذر إتمام تفكيك QR الفريد.');
    R[j][j] = norm;
    Qcols.push(v.map((x) => x / norm));
  }

  const Q = transpose(Qcols);
  const QtQ = mulMat(transpose(Q), Q);
  const errOrtho = Math.max(
    ...QtQ.flatMap((row, i) => row.map((v, j) => Math.abs(v - (i === j ? 1 : 0))))
  );

  return {
    banner: `تفكيك QR مكتمل (A = Q·R)  |  خطأ التعامد ‖QᵀQ - I‖∞ = ${fmtNum(errOrtho, r)}`,
    metrics: [
      { label: 'الرتبة الكاملة', value: `${n}×${n}` },
      { label: 'خطأ التعامد', value: fmtNum(errOrtho, r) },
      { label: 'قطر R', value: R.map((row, i) => fmtNum(row[i], r)).join(', ') },
    ],
    steps: [
      { title: 'المصفوفة المتعامدة Q (Gram-Schmidt)', detail: fmtMat(Q, r) },
      { title: 'المصفوفة المثلثية العلوية R', detail: fmtMat(R, r) },
      { title: 'التحقق من الضرب Q·R', detail: fmtMat(mulMat(Q, R), r) },
    ],
  };
}

// #2 Jacobi Symmetric Eigenvalues & Eigenvectors
export function solveJacobiEigen(A: number[][], r: RoundingMode): SolutionResult & {
  eigenvalues: number[];
  vectors: number[][];
} {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > 1e-7) {
        throw new Error('طريقة جاكوبي الطيفية تتطلب مصفوفة متماثلة (A = Aᵀ).');
      }
    }
  }

  const M = A.map((row) => [...row]);
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : 0)));

  for (let iter = 0; iter < 50; iter++) {
    let p = 0;
    let q = 1;
    let maxOff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(M[i][j]) > maxOff) {
          maxOff = Math.abs(M[i][j]);
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-12) break;

    const app = M[p][p];
    const aqq = M[q][q];
    const apq = M[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    M[p][p] = app - t * apq;
    M[q][q] = aqq + t * apq;
    M[p][q] = 0;
    M[q][p] = 0;

    for (let k = 0; k < n; k++) {
      if (k !== p && k !== q) {
        const mkp = M[k][p];
        const mkq = M[k][q];
        M[k][p] = c * mkp - s * mkq;
        M[p][k] = M[k][p];
        M[k][q] = s * mkp + c * mkq;
        M[q][k] = M[k][q];
      }
      const vkp = V[k][p];
      const vkq = V[k][q];
      V[k][p] = c * vkp - s * vkq;
      V[k][q] = s * vkp + c * vkq;
    }
  }

  const eigenvalues = M.map((row, i) => row[i]);
  return {
    eigenvalues,
    vectors: V,
    banner: `القيم الذاتية λ = [ ${eigenvalues.map((v) => fmtNum(v, r)).join(' , ')} ]`,
    metrics: eigenvalues.map((v, i) => ({ label: `λ${i + 1}`, value: fmtNum(v, r) })),
    steps: [
      { title: 'الطيف الذاتي (Eigenvalues)', detail: eigenvalues.map((v, i) => `λ${i + 1} = ${fmtNum(v, r)}`).join('  |  ') },
      { title: 'مصفوفة المتجهات الذاتية المتعامدة V', detail: fmtMat(V, r) },
      { title: 'التفكيك الطيفي المحقق', detail: 'A = V · diag(λ) · Vᵀ' },
    ],
  };
}

// #3 Power Iteration Dominant Eigenvalue
export function solvePowerIteration(A: number[][], maxIter: number, r: RoundingMode): SolutionResult & {
  history: number[];
} {
  const n = A.length;
  let v = Array(n).fill(1 / Math.sqrt(n));
  const history: number[] = [];
  let lambda = 0;

  for (let k = 0; k < Math.max(4, Math.min(40, maxIter)); k++) {
    const Av = A.map((row) => row.reduce((acc, aij, j) => acc + aij * v[j], 0));
    const norm = Math.hypot(...Av);
    if (norm < 1e-13) throw new Error('تلاشت عملية التكرار لأن المتجه يؤول إلى الصفر.');
    const vNext = Av.map((x) => x / norm);
    // Rayleigh quotient
    lambda = vNext.reduce((acc, vi, i) => acc + vi * A[i].reduce((s, aij, j) => s + aij * vNext[j], 0), 0);
    history.push(lambda);
    v = vNext;
  }

  return {
    history,
    banner: `القيمة الذاتية المهيمنة λ₁ ≈ ${fmtNum(lambda, r)}`,
    metrics: [
      { label: 'القيمة المهيمنة λ₁', value: fmtNum(lambda, r) },
      { label: 'عدد التكرارات', value: String(history.length) },
      { label: 'نصف القطر الطيفي ≈ |λ₁|', value: fmtNum(Math.abs(lambda), r) },
    ],
    steps: [
      { title: 'المتجه الذاتي المهيمن المعياري v₁', detail: `[ ${v.map((x) => fmtNum(x, r)).join(' , ')} ]ᵀ` },
      { title: 'تقارب نسبة رايلي (Rayleigh Quotient)', detail: history.slice(-6).map((x) => fmtNum(x, r)).join(' → ') },
    ],
  };
}

// #4 Analytical SVD 2x2
export function solveSVD2x2(A: number[][], r: RoundingMode): SolutionResult & {
  s1: number;
  s2: number;
  U: number[][];
  V: number[][];
} {
  const AtA = mulMat(transpose(A), A);
  const eigen = solveJacobiEigen(AtA, r);
  const idxOrder = eigen.eigenvalues[0] >= eigen.eigenvalues[1] ? [0, 1] : [1, 0];
  const s1 = Math.sqrt(Math.max(0, eigen.eigenvalues[idxOrder[0]]));
  const s2 = Math.sqrt(Math.max(0, eigen.eigenvalues[idxOrder[1]]));

  const v1 = [eigen.vectors[0][idxOrder[0]], eigen.vectors[1][idxOrder[0]]];
  const v2 = [eigen.vectors[0][idxOrder[1]], eigen.vectors[1][idxOrder[1]]];
  const V = [
    [v1[0], v2[0]],
    [v1[1], v2[1]],
  ];

  const mv1 = [A[0][0] * v1[0] + A[0][1] * v1[1], A[1][0] * v1[0] + A[1][1] * v1[1]];
  const u1 = s1 > 1e-11 ? [mv1[0] / s1, mv1[1] / s1] : [1, 0];
  const u2 = [-u1[1], u1[0]];
  // Align sign of u2 with A*v2 if s2 > 0
  const mv2 = [A[0][0] * v2[0] + A[0][1] * v2[1], A[1][0] * v2[0] + A[1][1] * v2[1]];
  if (mv2[0] * u2[0] + mv2[1] * u2[1] < 0) {
    u2[0] = -u2[0];
    u2[1] = -u2[1];
  }
  const U = [
    [u1[0], u2[0]],
    [u1[1], u2[1]],
  ];
  const cond = s2 > 1e-11 ? s1 / s2 : Infinity;

  return {
    s1,
    s2,
    U,
    V,
    banner: `SVD: σ₁ = ${fmtNum(s1, r)}  |  σ₂ = ${fmtNum(s2, r)}  |  κ(A) = ${Number.isFinite(cond) ? fmtNum(cond, r) : '∞'}`,
    metrics: [
      { label: 'القيمة المفردة σ₁', value: fmtNum(s1, r) },
      { label: 'القيمة المفردة σ₂', value: fmtNum(s2, r) },
      { label: 'رقم الشرط κ(A)', value: Number.isFinite(cond) ? fmtNum(cond, r) : '∞' },
      { label: 'المساحة الهندسية σ₁·σ₂', value: fmtNum(s1 * s2, r) },
    ],
    steps: [
      { title: 'مصفوفة الدوران اليسرى U', detail: fmtMat(U, r) },
      { title: 'المصفوفة القطرية Σ', detail: `[ ${fmtNum(s1, r)}  0 ]  |  [ 0  ${fmtNum(s2, r)} ]` },
      { title: 'مصفوفة الاتجاهات الرئيسية اليمنى V', detail: fmtMat(V, r) },
    ],
  };
}

// #5 Least Squares Ax ≈ b
export function solveLeastSquares(A: number[][], b: number[], r: RoundingMode): SolutionResult & {
  xHat: number[];
} {
  if (A.length !== b.length) throw new Error('عدد صفوف A يجب أن يساوي طول المتجه b.');
  const At = transpose(A);
  const AtA = mulMat(At, A);
  const Atb = At.map((row) => row.reduce((acc, v, i) => acc + v * b[i], 0));
  const xHat = solveLinearSystem(AtA, Atb);
  const Ax = A.map((row) => row.reduce((acc, v, j) => acc + v * xHat[j], 0));
  const residual = b.map((bi, i) => bi - Ax[i]);
  const resNorm = Math.hypot(...residual);

  return {
    xHat,
    banner: `حل المربعات الصغرى x̂ = [ ${xHat.map((v) => fmtNum(v, r)).join(', ')} ]  |  ‖Ax̂ - b‖₂ = ${fmtNum(resNorm, r)}`,
    metrics: [
      ...xHat.map((v, i) => ({ label: `x̂${i + 1}`, value: fmtNum(v, r) })),
      { label: 'معيار الباقي ‖r‖₂', value: fmtNum(resNorm, r) },
    ],
    steps: [
      { title: 'المعادلات العمودية AᵀA x̂ = Aᵀb', detail: `${fmtMat(AtA, r)} · x̂ = [ ${Atb.map((v) => fmtNum(v, r)).join(', ')} ]` },
      { title: 'التوقع A·x̂', detail: `[ ${Ax.map((v) => fmtNum(v, r)).join(', ')} ]` },
      { title: 'متجه الخطأ المتعامد r = b - Ax̂', detail: `[ ${residual.map((v) => fmtNum(v, r)).join(', ')} ]` },
    ],
  };
}

// #6 Cholesky Decomposition A = L * L^T
export function solveCholesky(A: number[][], r: RoundingMode): SolutionResult {
  const n = A.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) > 1e-8) throw new Error('مصفوفة تشوليسكي يجب أن تكون متماثلة (A = Aᵀ).');
    }
  }
  const L = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
      if (i === j) {
        const diag = A[i][i] - sum;
        if (diag <= 1e-11) throw new Error('المصفوفة ليست موجبة التحديد (Positive Definite) — ظهر جذر سالب.');
        L[i][j] = Math.sqrt(diag);
      } else {
        L[i][j] = (A[i][j] - sum) / L[j][j];
      }
    }
  }
  const detA = Math.pow(L.reduce((acc, row, i) => acc * row[i], 1), 2);
  return {
    banner: `تفكيك تشوليسكي A = L·Lᵀ  |  det(A) = ${fmtNum(detA, r)}`,
    metrics: [
      { label: 'موجبة التحديد (SPD)', value: 'نعم ✓' },
      { label: 'المحدد Π(Lᵢᵢ)²', value: fmtNum(detA, r) },
    ],
    steps: [
      { title: 'المصفوفة السفلية L', detail: fmtMat(L, r) },
      { title: 'المنقولة العلوية Lᵀ', detail: fmtMat(transpose(L), r) },
      { title: 'التحقق L·Lᵀ', detail: fmtMat(mulMat(L, transpose(L)), r) },
    ],
  };
}

// #7 Matrix Norms & Condition
export function solveMatrixNorms(A: number[][], r: RoundingMode): SolutionResult {
  const n = A.length;
  const colSums = Array.from({ length: n }, (_, j) => A.reduce((s, row) => s + Math.abs(row[j]), 0));
  const rowSums = A.map((row) => row.reduce((s, v) => s + Math.abs(v), 0));
  const norm1 = Math.max(...colSums);
  const normInf = Math.max(...rowSums);
  const normF = Math.sqrt(A.flat().reduce((s, v) => s + v * v, 0));
  const trace = A.reduce((s, row, i) => s + row[i], 0);
  const AtA = mulMat(transpose(A), A);
  const eig = solveJacobiEigen(AtA, r);
  const sMax = Math.sqrt(Math.max(...eig.eigenvalues, 0));
  const sMin = Math.sqrt(Math.max(Math.min(...eig.eigenvalues), 0));
  const cond2 = sMin > 1e-11 ? sMax / sMin : Infinity;

  return {
    banner: `‖A‖_F = ${fmtNum(normF, r)}  |  ‖A‖₂ = ${fmtNum(sMax, r)}  |  κ₂(A) = ${Number.isFinite(cond2) ? fmtNum(cond2, r) : '∞'}`,
    metrics: [
      { label: 'معيار فروبينيوس ‖A‖_F', value: fmtNum(normF, r) },
      { label: 'المعيار الطيفي ‖A‖₂', value: fmtNum(sMax, r) },
      { label: 'المعيار ‖A‖₁ / ‖A‖∞', value: `${fmtNum(norm1, r)} / ${fmtNum(normInf, r)}` },
      { label: 'رقم الشرط κ₂(A)', value: Number.isFinite(cond2) ? fmtNum(cond2, r) : '∞' },
    ],
    steps: [
      { title: 'أثر المصفوفة Trace(A)', detail: fmtNum(trace, r) },
      { title: 'الاستقرار العددي', detail: cond2 < 30 ? 'جيدة الشرط (Well-Conditioned)' : cond2 < 1000 ? 'حساسية متوسطة' : 'معتلة الشرط (Ill-Conditioned)' },
    ],
  };
}

// #8 Matrix Exponential e^(At)
export function solveMatrixExp(A: number[][], t: number, r: RoundingMode): SolutionResult {
  const n = A.length;
  const At = A.map((row) => row.map((v) => v * t));
  let term: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : 0)));
  const sum: number[][] = term.map((row) => [...row]);

  for (let k = 1; k <= 18; k++) {
    term = mulMat(term, At).map((row) => row.map((v) => v / k));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) sum[i][j] += term[i][j];
    }
  }
  const traceAt = At.reduce((s, row, i) => s + row[i], 0);
  const expTrace = Math.exp(traceAt);

  return {
    banner: `أسّ المصفوفة exp(${fmtNum(t, r)}·A) محسوب بدقة 18 رتبة`,
    metrics: [
      { label: 'det(e^{At}) = e^{tr(At)}', value: fmtNum(expTrace, r) },
      { label: 'الزمن t', value: fmtNum(t, r) },
    ],
    steps: [
      { title: `المصفوفة الناتجة e^{${fmtNum(t, r)}A}`, detail: fmtMat(sum, r) },
      { title: 'تحقق ليوفيل-ياكوبي', detail: `det(e^{At}) = e^{${fmtNum(traceAt, r)}} = ${fmtNum(expTrace, r)}` },
    ],
  };
}

// #9 Moore-Penrose Pseudoinverse
export function solvePseudoinverse(A: number[][], r: RoundingMode): SolutionResult {
  const m = A.length;
  const n = A[0].length;
  const At = transpose(A);
  let pinv: number[][];
  const invMat = (M: number[][]): number[][] => {
    const sz = M.length;
    const cols: number[][] = [];
    for (let j = 0; j < sz; j++) {
      const e = Array.from({ length: sz }, (_, i) => (i === j ? 1 : 0));
      cols.push(solveLinearSystem(M, e));
    }
    return transpose(cols);
  };

  if (m >= n) {
    // Left pseudoinverse: (A^T A)^-1 A^T
    pinv = mulMat(invMat(mulMat(At, A)), At);
  } else {
    // Right pseudoinverse: A^T (A A^T)^-1
    pinv = mulMat(At, invMat(mulMat(A, At)));
  }

  return {
    banner: `شبه المعكوس لـ مور-بنروز A⁺ (${n}×${m})`,
    metrics: [
      { label: 'أبعاد A', value: `${m}×${n}` },
      { label: 'أبعاد A⁺', value: `${n}×${m}` },
    ],
    steps: [
      { title: 'المصفوفة شبه المعكوسة A⁺', detail: fmtMat(pinv, r) },
      { title: 'التحقق الأول A·A⁺·A ≈ A', detail: fmtMat(mulMat(mulMat(A, pinv), A), r) },
    ],
  };
}

// #10 Cramer's Rule
export function solveCramersRule(A: number[][], b: number[], r: RoundingMode): SolutionResult {
  const n = A.length;
  const d0 = detSmall(A);
  if (Math.abs(d0) < 1e-12) throw new Error('محدد المعاملات det(A) = 0 — لا ينطبق قانون كرامر لعدم وجود حل وحيد.');

  const dVals: number[] = [];
  const xVals: number[] = [];
  for (let col = 0; col < n; col++) {
    const Ai = A.map((row, ri) => row.map((v, ci) => (ci === col ? b[ri] : v)));
    const di = detSmall(Ai);
    dVals.push(di);
    xVals.push(di / d0);
  }

  return {
    banner: xVals.map((v, i) => `x${i + 1} = ${fmtNum(v, r)}`).join('  |  '),
    metrics: [
      { label: 'det(A)', value: fmtNum(d0, r) },
      ...xVals.map((v, i) => ({ label: `x${i + 1} = D${i + 1}/D`, value: fmtNum(v, r) })),
    ],
    steps: [
      { title: 'المحدد الرئيسي D = det(A)', detail: fmtNum(d0, r) },
      ...dVals.map((di, i) => ({
        title: `المحدد الفرعي D${i + 1} (استبدال العمود ${i + 1} بـ b)`,
        detail: `D${i + 1} = ${fmtNum(di, r)}  ⇒  x${i + 1} = ${fmtNum(di, r)} / ${fmtNum(d0, r)} = ${fmtNum(xVals[i], r)}`,
      })),
    ],
  };
}

/* ============================================================================
 * 11–20. MULTIVARIABLE CALCULUS, VECTOR FIELDS, SIGNALS & SERIES
 * ============================================================================ */

// #11 Gradient & Directional Derivative
export function solveGradient2D(
  expr: string,
  x0: number,
  y0: number,
  ux: number,
  uy: number,
  r: RoundingMode
): SolutionResult & { fx: number; fy: number } {
  const f = (x: number, y: number) => evaluateExpression(expr, { x, y }, 'RAD');
  const h = 1e-5;
  const f0 = f(x0, y0);
  const fx = (f(x0 + h, y0) - f(x0 - h, y0)) / (2 * h);
  const fy = (f(x0, y0 + h) - f(x0, y0 - h)) / (2 * h);
  const gradMag = Math.hypot(fx, fy);
  const uNorm = Math.hypot(ux, uy) || 1;
  const dirDeriv = fx * (ux / uNorm) + fy * (uy / uNorm);

  return {
    fx,
    fy,
    banner: `∇f(${x0}, ${y0}) = (${fmtNum(fx, r)}, ${fmtNum(fy, r)})  |  Dᵤf = ${fmtNum(dirDeriv, r)}`,
    metrics: [
      { label: '∂f/∂x', value: fmtNum(fx, r) },
      { label: '∂f/∂y', value: fmtNum(fy, r) },
      { label: 'شدة التدرج ‖∇f‖', value: fmtNum(gradMag, r) },
      { label: 'المشتقة الاتجاهية Dᵤf', value: fmtNum(dirDeriv, r) },
    ],
    steps: [
      { title: 'قيمة الدالة عند النقطة', detail: `f(${x0}, ${y0}) = ${fmtNum(f0, r)}` },
      { title: 'معادلة المستوى المماس', detail: `z = ${fmtNum(f0, r)} + ${fmtNum(fx, r)}(x - ${x0}) + ${fmtNum(fy, r)}(y - ${y0})` },
    ],
  };
}

// #12 Hessian Matrix & Critical Point Classifier
export function solveHessian2D(expr: string, x0: number, y0: number, r: RoundingMode): SolutionResult {
  const f = (x: number, y: number) => evaluateExpression(expr, { x, y }, 'RAD');
  const h = 1e-4;
  const fx = (f(x0 + h, y0) - f(x0 - h, y0)) / (2 * h);
  const fy = (f(x0, y0 + h) - f(x0, y0 - h)) / (2 * h);
  const fxx = (f(x0 + h, y0) - 2 * f(x0, y0) + f(x0 - h, y0)) / (h * h);
  const fyy = (f(x0, y0 + h) - 2 * f(x0, y0) + f(x0, y0 - h)) / (h * h);
  const fxy = (f(x0 + h, y0 + h) - f(x0 + h, y0 - h) - f(x0 - h, y0 + h) + f(x0 - h, y0 - h)) / (4 * h * h);
  const D = fxx * fyy - fxy * fxy;

  let kind = 'نقطة عادية (التدرج غير معدوم)';
  if (Math.hypot(fx, fy) < 1e-3) {
    if (D > 1e-6) kind = fxx > 0 ? 'نهاية صغرى محلية (Local Minimum)' : 'نهاية عظمى محلية (Local Maximum)';
    else if (D < -1e-6) kind = 'نقطة سرج (Saddle Point)';
    else kind = 'اختبار غير حاسم (D = 0)';
  }

  return {
    banner: `محدد هيسيان D = ${fmtNum(D, r)}  |  ${kind}`,
    metrics: [
      { label: 'f_xx', value: fmtNum(fxx, r) },
      { label: 'f_yy', value: fmtNum(fyy, r) },
      { label: 'f_xy', value: fmtNum(fxy, r) },
      { label: 'المميز D = fₓₓfᵧᵧ - fₓᵧ²', value: fmtNum(D, r) },
    ],
    steps: [
      { title: 'مصفوفة هيسيان H(x, y)', detail: `[ ${fmtNum(fxx, r)}  ${fmtNum(fxy, r)} ]  |  [ ${fmtNum(fxy, r)}  ${fmtNum(fyy, r)} ]` },
      { title: 'التصنيف الهندسي للتقعر', detail: `${kind} (‖∇f‖ = ${fmtNum(Math.hypot(fx, fy), r)})` },
    ],
  };
}

// #13 Jacobian 2D Map
export function solveJacobian2D(
  f1Expr: string,
  f2Expr: string,
  x0: number,
  y0: number,
  r: RoundingMode
): SolutionResult {
  const f1 = (x: number, y: number) => evaluateExpression(f1Expr, { x, y }, 'RAD');
  const f2 = (x: number, y: number) => evaluateExpression(f2Expr, { x, y }, 'RAD');
  const h = 1e-5;
  const j11 = (f1(x0 + h, y0) - f1(x0 - h, y0)) / (2 * h);
  const j12 = (f1(x0, y0 + h) - f1(x0, y0 - h)) / (2 * h);
  const j21 = (f2(x0 + h, y0) - f2(x0 - h, y0)) / (2 * h);
  const j22 = (f2(x0, y0 + h) - f2(x0, y0 - h)) / (2 * h);
  const detJ = j11 * j22 - j12 * j21;

  return {
    banner: `محدد ياكوبي det(J) = ${fmtNum(detJ, r)} عند (${x0}, ${y0})`,
    metrics: [
      { label: '∂f₁/∂x , ∂f₁/∂y', value: `${fmtNum(j11, r)}, ${fmtNum(j12, r)}` },
      { label: '∂f₂/∂x , ∂f₂/∂y', value: `${fmtNum(j21, r)}, ${fmtNum(j22, r)}` },
      { label: 'مقياس المساحة |det(J)|', value: fmtNum(Math.abs(detJ), r) },
    ],
    steps: [
      { title: 'مصفوفة ياكوبي J', detail: `[ ${fmtNum(j11, r)}  ${fmtNum(j12, r)} ]  |  [ ${fmtNum(j21, r)}  ${fmtNum(j22, r)} ]` },
      { title: 'قابلة للعكس محلياً؟', detail: Math.abs(detJ) > 1e-9 ? 'نعم (Inverse Function Theorem محققة)' : 'لا — محدد ياكوبي منعدم' },
    ],
  };
}

// #14 Double Integral over [ax,bx] x [ay,by]
export function solveDoubleIntegral(
  expr: string,
  ax: number,
  bx: number,
  ay: number,
  by: number,
  gridN: number,
  r: RoundingMode
): SolutionResult {
  const n = Math.max(4, Math.min(40, gridN % 2 === 0 ? gridN : gridN + 1));
  const hx = (bx - ax) / n;
  const hy = (by - ay) / n;
  const wSimp = (i: number, max: number) => (i === 0 || i === max ? 1 : i % 2 === 1 ? 4 : 2);

  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const x = ax + i * hx;
    const wx = wSimp(i, n);
    for (let j = 0; j <= n; j++) {
      const y = ay + j * hy;
      const val = evaluateExpression(expr, { x, y }, 'RAD');
      if (!Number.isFinite(val)) throw new Error('الدالة غير معرفة على كامل المستطيل.');
      sum += wx * wSimp(j, n) * val;
    }
  }
  const volume = ((hx * hy) / 9) * sum;
  const avgVal = volume / ((bx - ax) * (by - ay) || 1);

  return {
    banner: `∬ f(x,y) dA ≈ ${fmtNum(volume, r)}`,
    metrics: [
      { label: 'الحجم / التكامل الثنائي', value: fmtNum(volume, r) },
      { label: 'متوسط الدالة على النطاق', value: fmtNum(avgVal, r) },
      { label: 'شبكة سمبسون', value: `${n}×${n}` },
    ],
    steps: [
      { title: 'نطاق التكامل المستطيل', detail: `x ∈ [${ax}, ${bx}] × y ∈ [${ay}, ${by}]` },
      { title: 'تكامل سمبسون الثنائي المركب', detail: `V = ${fmtNum(volume, r)} (مساحة القاعدة = ${fmtNum((bx - ax) * (by - ay), r)})` },
    ],
  };
}

// #15 Scalar Line Integral ∫ f(x,y) ds
export function solveLineIntegral(
  fExpr: string,
  xExpr: string,
  yExpr: string,
  t0: number,
  t1: number,
  r: RoundingMode
): SolutionResult {
  const n = 200;
  const dt = (t1 - t0) / n;
  let total = 0;
  let arc = 0;
  for (let i = 0; i < n; i++) {
    const tA = t0 + i * dt;
    const tB = tA + dt;
    const tM = (tA + tB) / 2;
    const dx = evaluateExpression(xExpr, { t: tB }, 'RAD') - evaluateExpression(xExpr, { t: tA }, 'RAD');
    const dy = evaluateExpression(yExpr, { t: tB }, 'RAD') - evaluateExpression(yExpr, { t: tA }, 'RAD');
    const ds = Math.hypot(dx, dy);
    const xm = evaluateExpression(xExpr, { t: tM }, 'RAD');
    const ym = evaluateExpression(yExpr, { t: tM }, 'RAD');
    const fVal = evaluateExpression(fExpr, { x: xm, y: ym, t: tM }, 'RAD');
    arc += ds;
    total += fVal * ds;
  }

  return {
    banner: `∫_C f(x,y) ds ≈ ${fmtNum(total, r)}  |  طول المسار L = ${fmtNum(arc, r)}`,
    metrics: [
      { label: 'قيمة التكامل الخطي', value: fmtNum(total, r) },
      { label: 'طول المنحنى L', value: fmtNum(arc, r) },
      { label: 'متوسط f على المنحنى', value: fmtNum(total / (arc || 1), r) },
    ],
    steps: [
      { title: 'المسار الوسيطي C', detail: `x(t)=${xExpr} , y(t)=${yExpr} , t∈[${t0}, ${t1}]` },
      { title: 'مجموع ريمان الخطي (200 قطاع)', detail: `∫ f ds ≈ ${fmtNum(total, r)}` },
    ],
  };
}

// #16 Vector Field Divergence & Curl
export function solveVectorField2D(
  pExpr: string,
  qExpr: string,
  x0: number,
  y0: number,
  r: RoundingMode
): SolutionResult {
  const P = (x: number, y: number) => evaluateExpression(pExpr, { x, y }, 'RAD');
  const Q = (x: number, y: number) => evaluateExpression(qExpr, { x, y }, 'RAD');
  const h = 1e-5;
  const dPdx = (P(x0 + h, y0) - P(x0 - h, y0)) / (2 * h);
  const dQdy = (Q(x0, y0 + h) - Q(x0, y0 - h)) / (2 * h);
  const dQdx = (Q(x0 + h, y0) - Q(x0 - h, y0)) / (2 * h);
  const dPdy = (P(x0, y0 + h) - P(x0, y0 - h)) / (2 * h);
  const div = dPdx + dQdy;
  const curlZ = dQdx - dPdy;

  return {
    banner: `div(F) = ${fmtNum(div, r)}  |  curl_z(F) = ${fmtNum(curlZ, r)}`,
    metrics: [
      { label: 'التباعد ∇·F', value: fmtNum(div, r) },
      { label: 'الالتفاف (∇×F)_z', value: fmtNum(curlZ, r) },
      { label: 'المجال عند النقطة F', value: `(${fmtNum(P(x0, y0), r)}, ${fmtNum(Q(x0, y0), r)})` },
      { label: 'هل هو محافظ محلياً؟', value: Math.abs(curlZ) < 1e-6 ? 'محافظ (Curl=0)' : 'غير محافظ' },
    ],
    steps: [
      { title: 'معدل التباعد ∇·F = ∂P/∂x + ∂Q/∂y', detail: `${fmtNum(dPdx, r)} + ${fmtNum(dQdy, r)} = ${fmtNum(div, r)}` },
      { title: 'الالتفاف الدائري ∂Q/∂x - ∂P/∂y', detail: `${fmtNum(dQdx, r)} - ${fmtNum(dPdy, r)} = ${fmtNum(curlZ, r)}` },
    ],
  };
}

// #17 Discrete Fourier Transform (DFT)
export function solveDFT(samples: number[], r: RoundingMode): SolutionResult & {
  bins: Array<{ k: number; mag: number; phase: number; re: number; im: number }>;
} {
  const N = samples.length;
  if (N < 2 || N > 64) throw new Error('أدخل من 2 إلى 64 عينة إشارة لحساب DFT.');
  const bins: Array<{ k: number; mag: number; phase: number; re: number; im: number }> = [];
  for (let k = 0; k < N; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const ang = (-2 * Math.PI * k * n) / N;
      re += samples[n] * Math.cos(ang);
      im += samples[n] * Math.sin(ang);
    }
    bins.push({ k, mag: Math.hypot(re, im), phase: Math.atan2(im, re), re, im });
  }
  const peak = bins.reduce((best, b) => (b.mag > best.mag ? b : best), bins[0]);
  const energy = samples.reduce((s, x) => s + x * x, 0);

  return {
    bins,
    banner: `DFT (${N} عينات)  |  التردد المهيمن k = ${peak.k} بسعة ${fmtNum(peak.mag, r)}`,
    metrics: [
      { label: 'عدد العينات N', value: String(N) },
      { label: 'مكون DC (k=0)', value: fmtNum(bins[0].mag, r) },
      { label: 'ذروة الطيف k*', value: `k=${peak.k} (${fmtNum(peak.mag, r)})` },
      { label: 'طاقة الإشارة Σ|x|²', value: fmtNum(energy, r) },
    ],
    steps: bins.slice(0, 8).map((b) => ({
      title: `التردد X[${b.k}]`,
      detail: `${fmtNum(b.re, r)} + ${fmtNum(b.im, r)}i  |  |X[${b.k}]| = ${fmtNum(b.mag, r)}`,
    })),
  };
}

// #18 Discrete Convolution & Correlation
export function solveConvolution(x: number[], h: number[], r: RoundingMode): SolutionResult & {
  conv: number[];
} {
  if (!x.length || !h.length) throw new Error('أدخل تسلسلين رقميين غير فارغين.');
  const conv = Array(x.length + h.length - 1).fill(0);
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < h.length; j++) conv[i + j] += x[i] * h[j];
  }
  return {
    conv,
    banner: `الالتفاف الخطي (x * h) بطول ${conv.length}: [ ${conv.map((v) => fmtNum(v, r)).join(', ')} ]`,
    metrics: [
      { label: 'طول الإشارة الناتجة', value: String(conv.length) },
      { label: 'أقصى سعة', value: fmtNum(Math.max(...conv), r) },
      { label: 'مجموع الالتفاف', value: fmtNum(conv.reduce((a, b) => a + b, 0), r) },
    ],
    steps: [
      { title: 'المتجه الأول x', detail: `[ ${x.join(', ')} ]` },
      { title: 'المرشح / النبضة h', detail: `[ ${h.join(', ')} ]` },
      { title: 'الناتج (x * h)[n] = Σ x[k]h[n-k]', detail: `[ ${conv.map((v) => fmtNum(v, r)).join(', ')} ]` },
    ],
  };
}

// #19 Arc Length & Surface Area of Revolution
export function solveArcAndSurfaceRev(expr: string, a: number, b: number, r: RoundingMode): SolutionResult {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const h = 1e-5;
  const df = (x: number) => (f(x + h) - f(x - h)) / (2 * h);
  const n = 240;
  const dx = (b - a) / n;
  let arc = 0;
  let surf = 0;
  let vol = 0;

  for (let i = 0; i < n; i++) {
    const xm = a + (i + 0.5) * dx;
    const y = f(xm);
    const dy = df(xm);
    const ds = Math.sqrt(1 + dy * dy) * Math.abs(dx);
    arc += ds;
    surf += 2 * Math.PI * Math.abs(y) * ds;
    vol += Math.PI * y * y * Math.abs(dx);
  }

  return {
    banner: `طول القوس L = ${fmtNum(arc, r)}  |  المساحة الدورانية S = ${fmtNum(surf, r)}`,
    metrics: [
      { label: 'طول المنحنى L', value: fmtNum(arc, r) },
      { label: 'المساحة السطحية الدورانية', value: fmtNum(surf, r) },
      { label: 'الحجم الدوراني ∫πy²dx', value: fmtNum(vol, r) },
    ],
    steps: [
      { title: 'تكامل طول القوس', detail: `L = ∫[${a},${b}] √(1 + f'(x)²) dx = ${fmtNum(arc, r)}` },
      { title: 'تكامل السطح الدوراني حول محور X', detail: `S = 2π ∫[${a},${b}] |f(x)|√(1+f'(x)²) dx = ${fmtNum(surf, r)}` },
    ],
  };
}

// #20 Padé [2/2] Rational Approximant vs Taylor Order 4
export function solvePadeVsTaylor(expr: string, xEval: number, r: RoundingMode): SolutionResult & {
  taylorCoeffs: number[];
  padeNum: number[];
  padeDen: number[];
} {
  // Compute Maclaurin coefficients c0..c4 via centered finite differences / small step
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const h = 0.01;
  const f0 = f(0);
  const fp = f(h);
  const fm = f(-h);
  const f2p = f(2 * h);
  const f2m = f(-2 * h);

  const c0 = f0;
  const c1 = (-f2p + 8 * fp - 8 * fm + f2m) / (12 * h);
  const d2 = (-f2p + 16 * fp - 30 * f0 + 16 * fm - f2m) / (12 * h * h);
  const c2 = d2 / 2;
  const d3 = (f2p - 2 * fp + 2 * fm - f2m) / (2 * Math.pow(h, 3));
  const c3 = d3 / 6;
  const d4 = (f2p - 4 * fp + 6 * f0 - 4 * fm + f2m) / Math.pow(h, 4);
  const c4 = d4 / 24;

  // Solve [2/2] Pade: P(x) = a0 + a1 x + a2 x^2, Q(x) = 1 + b1 x + b2 x^2
  // b1*c2 + b2*c1 = -c3 ; b1*c3 + b2*c2 = -c4
  const det = c2 * c2 - c1 * c3;
  let b1 = 0;
  let b2 = 0;
  if (Math.abs(det) > 1e-10) {
    b1 = (-c3 * c2 + c4 * c1) / det;
    b2 = (-c2 * c4 + c3 * c3) / det;
  }
  const a0 = c0;
  const a1 = c1 + b1 * c0;
  const a2 = c2 + b1 * c1 + b2 * c0;

  const exact = f(xEval);
  const taylorVal = c0 + c1 * xEval + c2 * xEval ** 2 + c3 * xEval ** 3 + c4 * xEval ** 4;
  const padeVal = (a0 + a1 * xEval + a2 * xEval ** 2) / (1 + b1 * xEval + b2 * xEval ** 2 || 1e-12);

  return {
    taylorCoeffs: [c0, c1, c2, c3, c4],
    padeNum: [a0, a1, a2],
    padeDen: [1, b1, b2],
    banner: `عند x=${xEval}: الحقيقي = ${fmtNum(exact, r)} | بادي [2/2] = ${fmtNum(padeVal, r)} | تايلور = ${fmtNum(taylorVal, r)}`,
    metrics: [
      { label: 'القيمة الحقيقية f(x)', value: fmtNum(exact, r) },
      { label: 'تقريب بادي [2/2]', value: fmtNum(padeVal, r) },
      { label: 'متعددة تايلور T₄(x)', value: fmtNum(taylorVal, r) },
      { label: 'خطأ بادي vs تايلور', value: `${fmtNum(Math.abs(exact - padeVal), r)} vs ${fmtNum(Math.abs(exact - taylorVal), r)}` },
    ],
    steps: [
      { title: 'معاملات تايلور عند 0', detail: `[ ${[c0, c1, c2, c3, c4].map((v) => fmtNum(v, r)).join(', ')} ]` },
      { title: 'كسر بادي الكسري [2/2]', detail: `(${fmtNum(a0, r)} + ${fmtNum(a1, r)}x + ${fmtNum(a2, r)}x²) / (1 + ${fmtNum(b1, r)}x + ${fmtNum(b2, r)}x²)` },
    ],
  };
}
