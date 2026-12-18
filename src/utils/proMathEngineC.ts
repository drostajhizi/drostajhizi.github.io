import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from './mathEngine';

/* ============================================================================
 * 41–50. STOCHASTIC PROCESSES, GAME THEORY, INFO THEORY & STATISTICS PRO
 * ============================================================================ */

function erfApprox(x: number): number {
  const s = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-a * a);
  return s * y;
}

export const normCDF = (x: number) => 0.5 * (1 + erfApprox(x / Math.SQRT2));
export const normPDF = (x: number) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

// Gamma via Lanczos approximation
function gammaLn(z: number): number {
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - gammaLn(1 - z);
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) x += p[i] / (z + i + 1);
  const t = z + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// #41 Continuous Distributions Explorer
export function solveContinuousDistribution(
  dist: 'normal' | 'student_t' | 'exponential' | 'gamma' | 'weibull',
  p1: number,
  p2: number,
  xVal: number,
  r: RoundingMode
): SolutionResult & { pdfAt: (x: number) => number; range: [number, number] } {
  let pdfAt: (x: number) => number;
  let range: [number, number];
  let mean = 0;
  let variance = 1;

  if (dist === 'normal') {
    const mu = p1;
    const sig = Math.max(0.05, p2);
    pdfAt = (x) => normPDF((x - mu) / sig) / sig;
    range = [mu - 4 * sig, mu + 4 * sig];
    mean = mu;
    variance = sig * sig;
  } else if (dist === 'student_t') {
    const df = Math.max(1, p1);
    const coeff = Math.exp(gammaLn((df + 1) / 2) - gammaLn(df / 2)) / Math.sqrt(df * Math.PI);
    pdfAt = (x) => coeff * Math.pow(1 + (x * x) / df, -(df + 1) / 2);
    range = [-5, 5];
    mean = 0;
    variance = df > 2 ? df / (df - 2) : Infinity;
  } else if (dist === 'exponential') {
    const lam = Math.max(0.05, p1);
    pdfAt = (x) => (x < 0 ? 0 : lam * Math.exp(-lam * x));
    range = [0, 6 / lam];
    mean = 1 / lam;
    variance = 1 / (lam * lam);
  } else if (dist === 'gamma') {
    const k = Math.max(0.2, p1);
    const theta = Math.max(0.1, p2);
    const invG = Math.exp(-gammaLn(k) - k * Math.log(theta));
    pdfAt = (x) => (x <= 0 ? 0 : invG * Math.pow(x, k - 1) * Math.exp(-x / theta));
    range = [0, k * theta + 4 * Math.sqrt(k) * theta];
    mean = k * theta;
    variance = k * theta * theta;
  } else {
    const k = Math.max(0.3, p1);
    const lam = Math.max(0.1, p2);
    pdfAt = (x) => (x < 0 ? 0 : (k / lam) * Math.pow(x / lam, k - 1) * Math.exp(-Math.pow(x / lam, k)));
    range = [0, lam * 3];
    mean = lam * Math.exp(gammaLn(1 + 1 / k));
    variance = lam * lam * (Math.exp(gammaLn(1 + 2 / k)) - (mean / lam) ** 2);
  }

  const pdf = pdfAt(xVal);
  // Numerical CDF from range[0] to xVal
  let cdf = 0;
  const lo = Math.min(range[0], xVal - 10);
  if (xVal > lo) {
    const steps = 200;
    const dx = (xVal - lo) / steps;
    for (let i = 0; i < steps; i++) cdf += pdfAt(lo + (i + 0.5) * dx) * dx;
  }
  cdf = Math.max(0, Math.min(1, cdf));

  return {
    pdfAt,
    range,
    banner: `f(${fmtNum(xVal, r)}) = ${fmtNum(pdf, r)}  |  التراكمي P(X ≤ ${fmtNum(xVal, r)}) ≈ ${fmtNum(cdf, r)}`,
    metrics: [
      { label: 'كثافة الاحتمال f(x)', value: fmtNum(pdf, r) },
      { label: 'الاحتمال التراكمي F(x)', value: `${fmtNum(cdf * 100, r)}%` },
      { label: 'المتوسط المتوقع μ', value: fmtNum(mean, r) },
      { label: 'التباين σ²', value: Number.isFinite(variance) ? fmtNum(variance, r) : '∞' },
    ],
    steps: [
      { title: 'المعالم المختارة', detail: `Param 1 = ${p1} , Param 2 = ${p2}` },
      { title: 'احتمال الذيل الأيمن P(X > x)', detail: `${fmtNum((1 - cdf) * 100, r)}%` },
    ],
  };
}

// #42 Bayes' Theorem Multi-Hypothesis Network Updater
export function solveBayesNetwork(
  hypotheses: Array<{ name: string; prior: number; likelihood: number }>,
  r: RoundingMode
): SolutionResult & { posteriors: number[] } {
  const sumPrior = hypotheses.reduce((s, h) => s + h.prior, 0);
  if (Math.abs(sumPrior - 1) > 0.05) throw new Error('مجموع الاحتمالات القبلية P(Hᵢ) يجب أن يساوي 1.');
  const joints = hypotheses.map((h) => h.prior * h.likelihood);
  const evidence = joints.reduce((a, b) => a + b, 0);
  if (evidence <= 0) throw new Error('احتمال الدليل الكلي P(E) يساوي صفراً.');
  const posteriors = joints.map((j) => j / evidence);

  return {
    posteriors,
    banner: `احتمال الدليل P(E) = ${fmtNum(evidence, r)}  |  أعلى احتمال بعدي: ${hypotheses[posteriors.indexOf(Math.max(...posteriors))].name}`,
    metrics: hypotheses.map((h, i) => ({
      label: `P(${h.name} | E)`,
      value: `${fmtNum(posteriors[i] * 100, r)}%`,
    })),
    steps: hypotheses.map((h, i) => ({
      title: `تحديث بايز للفرضية ${h.name}`,
      detail: `(${h.prior} × ${h.likelihood}) / ${fmtNum(evidence, r)} = ${fmtNum(posteriors[i], r)} (${fmtNum(posteriors[i] * 100, r)}%)`,
    })),
  };
}

// #43 2x2 Game Theory (Zero-Sum Saddle Point & Mixed Nash)
export function solveGameTheory2x2(M: number[][], r: RoundingMode): SolutionResult & { pStar: number; qStar: number; value: number } {
  const a = M[0][0];
  const b = M[0][1];
  const c = M[1][0];
  const d = M[1][1];

  const rowMins = [Math.min(a, b), Math.min(c, d)];
  const colMaxs = [Math.max(a, c), Math.max(b, d)];
  const maximin = Math.max(...rowMins);
  const minimax = Math.min(...colMaxs);

  if (Math.abs(maximin - minimax) < 1e-11) {
    const pStar = rowMins[0] === maximin ? 1 : 0;
    const qStar = colMaxs[0] === minimax ? 1 : 0;
    return {
      pStar,
      qStar,
      value: maximin,
      banner: `نقطة سرج نقية! قيمة اللعبة V = ${fmtNum(maximin, r)}  (p₁=${pStar}, q₁=${qStar})`,
      metrics: [
        { label: 'نوع التوازن', value: 'نقي (Pure Saddle)' },
        { label: 'قيمة اللعبة V', value: fmtNum(maximin, r) },
        { label: 'استراتيجية اللاعب 1', value: `[${pStar}, ${1 - pStar}]` },
        { label: 'استراتيجية اللاعب 2', value: `[${qStar}, ${1 - qStar}]` },
      ],
      steps: [{ title: 'تطابق Maximin = Minimax', detail: `${fmtNum(maximin, r)} = ${fmtNum(minimax, r)}` }],
    };
  }

  const denom = a - b - c + d;
  const pStar = (d - c) / denom;
  const qStar = (d - b) / denom;
  const value = (a * d - b * c) / denom;

  return {
    pStar,
    qStar,
    value,
    banner: `توازن ناش المختلط: قيمة اللعبة V = ${fmtNum(value, r)}  |  p₁ = ${fmtNum(pStar * 100, r)}% , q₁ = ${fmtNum(qStar * 100, r)}%`,
    metrics: [
      { label: 'قيمة اللعبة المتوقعة V', value: fmtNum(value, r) },
      { label: 'احتمال صف 1 (p₁)', value: `${fmtNum(pStar * 100, r)}%` },
      { label: 'احتمال عمود 1 (q₁)', value: `${fmtNum(qStar * 100, r)}%` },
    ],
    steps: [
      { title: 'قانون الاحتمال المختلط للاعب الصفوف', detail: `p₁ = (d - c) / (a - b - c + d) = ${fmtNum(pStar, r)}` },
      { title: 'قانون الاحتمال المختلط للاعب الأعمدة', detail: `q₁ = (d - b) / (a - b - c + d) = ${fmtNum(qStar, r)}` },
    ],
  };
}

// #44 M/M/1 & M/M/c Queueing Theory
export function solveQueueingMMc(lambda: number, mu: number, servers: number, r: RoundingMode): SolutionResult & {
  probs: number[];
} {
  const c = Math.max(1, Math.min(10, Math.trunc(servers)));
  if (lambda <= 0 || mu <= 0) throw new Error('معدل الوصول λ ومعدل الخدمة μ يجب أن يكونا موجبين.');
  const rho = lambda / (c * mu);
  if (rho >= 1) throw new Error(`الطابور غير مستقر (ρ = ${rho.toFixed(3)} ≥ 1): معدل الوصول يساوي أو يفوق طاقة الخدمة.`);

  const a = lambda / mu;
  let factC = 1;
  let sumTerms = 0;
  let factI = 1;
  for (let i = 0; i < c; i++) {
    if (i > 0) factI *= i;
    sumTerms += Math.pow(a, i) / factI;
  }
  factC = factI * c;
  const p0 = 1 / (sumTerms + Math.pow(a, c) / (factC * (1 - rho)));
  const pWait = (Math.pow(a, c) * p0) / (factC * (1 - rho));
  const Lq = (pWait * rho) / (1 - rho);
  const L = Lq + a;
  const Wq = Lq / lambda;
  const W = Wq + 1 / mu;

  const probs: number[] = [];
  let fn = 1;
  for (let n = 0; n <= 12; n++) {
    if (n > 0) fn *= n;
    if (n < c) probs.push((Math.pow(a, n) / fn) * p0);
    else probs.push((Math.pow(a, n) / (factC * Math.pow(c, n - c))) * p0);
  }

  return {
    probs,
    banner: `إشغال النظام ρ = ${fmtNum(rho * 100, r)}%  |  متوسط الطابور L_q = ${fmtNum(Lq, r)}  |  زمن الانتظار W = ${fmtNum(W, r)}`,
    metrics: [
      { label: 'معامل الإشغال ρ', value: `${fmtNum(rho * 100, r)}%` },
      { label: 'احتمال الخلو P₀', value: `${fmtNum(p0 * 100, r)}%` },
      { label: 'طول الطابور المتوقع L_q', value: fmtNum(Lq, r) },
      { label: 'زمن النظام الكلي W', value: fmtNum(W, r) },
    ],
    steps: [
      { title: 'احتمال انتظار العميل (Erlang-C)', detail: `P(Wait) = ${fmtNum(pWait * 100, r)}%` },
      { title: 'قانون ليتل (Little\'s Law)', detail: `L = λ·W = ${fmtNum(L, r)}  |  W_q = ${fmtNum(Wq, r)}` },
    ],
  };
}

// #45 Information Theory: Shannon Entropy, KL Divergence & Huffman Codes
export function solveInfoTheoryAndHuffman(
  symbols: Array<{ sym: string; p: number; q: number }>,
  r: RoundingMode
): SolutionResult & { huffman: Array<{ sym: string; code: string; prob: number }> } {
  const sumP = symbols.reduce((s, x) => s + x.p, 0);
  if (Math.abs(sumP - 1) > 0.05 || symbols.some((x) => x.p <= 0)) {
    throw new Error('مجموع احتمالات P يجب أن يساوي 1 وكل احتمال > 0.');
  }
  const H = -symbols.reduce((s, x) => s + x.p * Math.log2(x.p), 0);
  const kl = symbols.reduce((s, x) => s + (x.q > 0 ? x.p * Math.log2(x.p / x.q) : 0), 0);

  // Build Huffman tree
  interface HNode {
    prob: number;
    sym?: string;
    left?: HNode;
    right?: HNode;
  }
  const pq: HNode[] = symbols.map((s) => ({ prob: s.p, sym: s.sym }));
  while (pq.length > 1) {
    pq.sort((a, b) => a.prob - b.prob);
    const left = pq.shift()!;
    const right = pq.shift()!;
    pq.push({ prob: left.prob + right.prob, left, right });
  }
  const huffman: Array<{ sym: string; code: string; prob: number }> = [];
  const traverse = (node: HNode, prefix: string) => {
    if (node.sym !== undefined) {
      huffman.push({ sym: node.sym, code: prefix || '0', prob: node.prob });
      return;
    }
    if (node.left) traverse(node.left, `${prefix}0`);
    if (node.right) traverse(node.right, `${prefix}1`);
  };
  if (pq[0]) traverse(pq[0], '');
  const avgLen = huffman.reduce((s, h) => s + h.prob * h.code.length, 0);

  return {
    huffman,
    banner: `إنتروبيا شانون H(P) = ${fmtNum(H, r)} bits  |  متوسط طول هوفمان L = ${fmtNum(avgLen, r)} bits`,
    metrics: [
      { label: 'الإنتروبيا H(P)', value: `${fmtNum(H, r)} bits` },
      { label: 'متوسط طول هوفمان', value: `${fmtNum(avgLen, r)} bits` },
      { label: 'كفاءة الترميز H/L', value: `${fmtNum((H / (avgLen || 1)) * 100, r)}%` },
      { label: 'تباعد KL D_KL(P‖Q)', value: `${fmtNum(kl, r)} bits` },
    ],
    steps: huffman.map((h) => ({
      title: `الرمز "${h.sym}" (p=${h.prob})`,
      detail: `كود هوفمان الأمثل: ${h.code} (${h.code.length} bits)`,
    })),
  };
}

// #47 Black-Scholes Option Pricer & Greeks
export function solveBlackScholes(S: number, K: number, T: number, rf: number, vol: number, r: RoundingMode): SolutionResult {
  if (S <= 0 || K <= 0 || T <= 0 || vol <= 0) throw new Error('جميع المدخلات S, K, T, σ يجب أن تكون موجبة.');
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (rf + 0.5 * vol * vol) * T) / (vol * sqrtT);
  const d2 = d1 - vol * sqrtT;
  const call = S * normCDF(d1) - K * Math.exp(-rf * T) * normCDF(d2);
  const put = K * Math.exp(-rf * T) * normCDF(-d2) - S * normCDF(-d1);
  const deltaCall = normCDF(d1);
  const gamma = normPDF(d1) / (S * vol * sqrtT);
  const vega = S * normPDF(d1) * sqrtT * 0.01;

  return {
    banner: `سعر خيار الشراء Call = ${fmtNum(call, r)}  |  خيار البيع Put = ${fmtNum(put, r)}`,
    metrics: [
      { label: 'سعر Call الأوروبي', value: fmtNum(call, r) },
      { label: 'سعر Put الأوروبي', value: fmtNum(put, r) },
      { label: 'دلتا Δ(Call) / جاما Γ', value: `${fmtNum(deltaCall, r)} / ${fmtNum(gamma, r)}` },
      { label: 'فيجا Vega (لكل 1% σ)', value: fmtNum(vega, r) },
    ],
    steps: [
      { title: 'معاملا بلاك-شولز d₁ و d₂', detail: `d₁ = ${fmtNum(d1, r)}  |  d₂ = ${fmtNum(d2, r)}` },
      { title: 'تكافؤ البيع والشراء (Put-Call Parity)', detail: `C - P = ${fmtNum(call - put, r)} = S - K·e^{-rT}` },
    ],
  };
}

// #48 2D PCA & Covariance Matrix
export function solvePCA2D(pts: Array<{ x: number; y: number }>, r: RoundingMode): SolutionResult & {
  meanX: number;
  meanY: number;
  l1: number;
  l2: number;
  v1: [number, number];
  v2: [number, number];
} {
  const n = pts.length;
  if (n < 3) throw new Error('أدخل 3 نقاط على الأقل لتحليل المكونات الرئيسية PCA.');
  const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
  const meanY = pts.reduce((s, p) => s + p.y, 0) / n;
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const p of pts) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  cxx /= n - 1;
  cyy /= n - 1;
  cxy /= n - 1;
  const corr = cxy / (Math.sqrt(cxx * cyy) || 1);

  const tr = cxx + cyy;
  const det = cxx * cyy - cxy * cxy;
  const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
  const l1 = (tr + disc) / 2;
  const l2 = (tr - disc) / 2;

  const angle = Math.abs(cxy) > 1e-10 ? Math.atan2(l1 - cxx, cxy) : cxx >= cyy ? 0 : Math.PI / 2;
  const v1: [number, number] = [Math.cos(angle), Math.sin(angle)];
  const v2: [number, number] = [-Math.sin(angle), Math.cos(angle)];
  const varExplained = (l1 / (l1 + l2 || 1)) * 100;

  return {
    meanX,
    meanY,
    l1,
    l2,
    v1,
    v2,
    banner: `PCA: المحور الأول PC1 يفسر ${fmtNum(varExplained, r)}% من التباين  |  الارتباط r = ${fmtNum(corr, r)}`,
    metrics: [
      { label: 'التباين الرئيسي λ₁ (PC1)', value: fmtNum(l1, r) },
      { label: 'التباين الثانوي λ₂ (PC2)', value: fmtNum(l2, r) },
      { label: 'نسبة تفسير PC1', value: `${fmtNum(varExplained, r)}%` },
      { label: 'معامل ارتباط بيرسون r', value: fmtNum(corr, r) },
    ],
    steps: [
      { title: 'مصفوفة التغاير (Covariance)', detail: `[ ${fmtNum(cxx, r)}  ${fmtNum(cxy, r)} ]  |  [ ${fmtNum(cxy, r)}  ${fmtNum(cyy, r)} ]` },
      { title: 'اتجاه المكون الرئيسي الأول v₁', detail: `(${fmtNum(v1[0], r)}, ${fmtNum(v1[1], r)})` },
    ],
  };
}

// #49 Hypothesis Testing (1-Sample Z & 2-Sample Welch t)
export function solveHypothesisTest(
  mode: 'z_one' | 'welch_two',
  m1: number,
  s1: number,
  n1: number,
  m2: number,
  s2: number,
  n2: number,
  r: RoundingMode
): SolutionResult & { stat: number; pVal: number } {
  let stat: number;
  let dfTxt = '∞ (توزيع طبيعي Z)';
  if (mode === 'z_one') {
    if (s1 <= 0 || n1 < 1) throw new Error('الانحراف المعياري وحجم العينة يجب أن يكونا موجبين.');
    stat = (m1 - m2) / (s1 / Math.sqrt(n1));
  } else {
    if (s1 <= 0 || s2 <= 0 || n1 < 2 || n2 < 2) throw new Error('أحجام العينات ≥ 2 والانحرافات موجبة.');
    const v1 = (s1 * s1) / n1;
    const v2 = (s2 * s2) / n2;
    stat = (m1 - m2) / Math.sqrt(v1 + v2);
    const df = Math.pow(v1 + v2, 2) / (v1 * v1 / (n1 - 1) + v2 * v2 / (n2 - 1));
    dfTxt = fmtNum(df, r);
  }
  const pVal = 2 * (1 - normCDF(Math.abs(stat)));
  const reject = pVal < 0.05;

  return {
    stat,
    pVal,
    banner: `${mode === 'z_one' ? 'Z' : 't'} = ${fmtNum(stat, r)}  |  p-value = ${fmtNum(pVal, r)}  |  ${reject ? 'رفض H₀ (دلالة إحصائية)' : 'لا يُرفض H₀'}`,
    metrics: [
      { label: mode === 'z_one' ? 'إحصاء Z' : 'إحصاء Welch t', value: fmtNum(stat, r) },
      { label: 'القيمة الاحتمالية p-value', value: fmtNum(pVal, r) },
      { label: 'درجات الحرية df', value: dfTxt },
      { label: 'القرار عند α = 0.05', value: reject ? 'دال إحصائياً ✓' : 'غير دال' },
    ],
    steps: [
      { title: 'الفرضية الصفرية H₀ والبديلة H₁', detail: `الفرق المرصود = ${fmtNum(m1 - m2, r)}  ⇒  إحصاء الاختبار = ${fmtNum(stat, r)}` },
      { title: 'التفسير الإحصائي لـ p-value', detail: `p = ${fmtNum(pVal, r)} (${reject ? 'أقل من 0.05 ← فرق معنوي' : 'أكبر من 0.05'})` },
    ],
  };
}

// #50 Kaplan-Meier Survival Estimator
export function solveKaplanMeier(
  events: Array<{ t: number; event: 0 | 1 }>,
  r: RoundingMode
): SolutionResult & { curve: Array<{ t: number; s: number }> } {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  let atRisk = sorted.length;
  let surv = 1;
  const curve: Array<{ t: number; s: number }> = [{ t: 0, s: 1 }];
  let idx = 0;

  while (idx < sorted.length) {
    const tCur = sorted[idx].t;
    let dCount = 0;
    let cCount = 0;
    while (idx < sorted.length && sorted[idx].t === tCur) {
      if (sorted[idx].event === 1) dCount++;
      else cCount++;
      idx++;
    }
    if (dCount > 0) {
      surv *= (atRisk - dCount) / atRisk;
      curve.push({ t: tCur, s: surv });
    }
    atRisk -= dCount + cCount;
  }

  const medianPt = curve.find((c) => c.s <= 0.5);
  return {
    curve,
    banner: `البقاء النهائي S(t_max) = ${fmtNum(surv * 100, r)}%  |  ${medianPt ? `الزمن الوسيط = ${medianPt.t}` : 'لم ينخفض البقاء عن 50%'}`,
    metrics: [
      { label: 'إجمالي العينة N', value: String(sorted.length) },
      { label: 'معدل البقاء النهائي', value: `${fmtNum(surv * 100, r)}%` },
      { label: 'زمن البقاء الوسيط', value: medianPt ? String(medianPt.t) : '> الحد الأقصى' },
    ],
    steps: curve.map((c) => ({
      title: `الزمن t = ${c.t}`,
      detail: `احتمال البقاء التراكمي S(${c.t}) = ${fmtNum(c.s, r)} (${fmtNum(c.s * 100, r)}%)`,
    })),
  };
}
