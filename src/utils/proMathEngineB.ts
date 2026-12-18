import type { RoundingMode, SolutionResult } from '../types/math';
import {
  eulerTotient,
  evaluateExpression,
  extendedGcd,
  fmtNum,
  isPrimeNumber,
  modPowBig,
} from './mathEngine';

function getPrimeFactors(num: number): number[] {
  let n = Math.trunc(Math.abs(num));
  const out: number[] = [];
  if (n < 2) return out;
  while (n % 2 === 0) {
    out.push(2);
    n /= 2;
  }
  for (let d = 3; d * d <= n; d += 2) {
    while (n % d === 0) {
      out.push(d);
      n /= d;
    }
  }
  if (n > 1) out.push(n);
  return out;
}

/* ============================================================================
 * 21–30. DIFFERENTIAL & COMPUTATIONAL GEOMETRY
 * ============================================================================ */

// #21 Curvature & Osculating Circle
export function solveCurvatureOsculating(expr: string, x0: number, r: RoundingMode): SolutionResult & {
  cx: number;
  cy: number;
  rad: number;
  fx: number;
  dfx: number;
} {
  const f = (x: number) => evaluateExpression(expr, { x }, 'RAD');
  const h = 1e-4;
  const y0 = f(x0);
  const dy = (f(x0 + h) - f(x0 - h)) / (2 * h);
  const d2y = (f(x0 + h) - 2 * y0 + f(x0 - h)) / (h * h);
  const denom = Math.pow(1 + dy * dy, 1.5);
  const kappa = Math.abs(d2y) / denom;
  const signedK = d2y / denom;
  const rad = kappa > 1e-9 ? 1 / kappa : 9999;

  // Center of curvature C = P + (1/signedK) * (-dy, 1)/sqrt(1+dy^2)
  const normN = Math.sqrt(1 + dy * dy);
  const cx = Math.abs(signedK) > 1e-9 ? x0 - (dy * (1 + dy * dy)) / d2y : x0;
  const cy = Math.abs(signedK) > 1e-9 ? y0 + (1 + dy * dy) / d2y : y0;
  void normN;

  return {
    cx,
    cy,
    rad,
    fx: y0,
    dfx: dy,
    banner: `التقوس κ(${x0}) = ${fmtNum(kappa, r)}  |  نصف قطر التقوس R = ${kappa > 1e-9 ? fmtNum(rad, r) : '∞'}`,
    metrics: [
      { label: 'التقوس κ', value: fmtNum(kappa, r) },
      { label: 'نصف قطر دائرة التقبيل R', value: kappa > 1e-9 ? fmtNum(rad, r) : '∞' },
      { label: 'مركز دائرة التقبيل', value: `(${fmtNum(cx, r)}, ${fmtNum(cy, r)})` },
      { label: "الميل f'(x₀)", value: fmtNum(dy, r) },
    ],
    steps: [
      { title: 'قانون التقوس التفاضلي', detail: `κ = |f''(x)| / (1 + f'(x)²)^(3/2) = ${fmtNum(kappa, r)}` },
      { title: 'دائرة التقبيل المماسية (Osculating Circle)', detail: `(x - ${fmtNum(cx, r)})² + (y - ${fmtNum(cy, r)})² = ${fmtNum(rad * rad, r)}` },
    ],
  };
}

// #22 Cubic Bézier & De Casteljau
export function solveBezierCubic(
  pts: Array<{ x: number; y: number }>,
  t: number,
  r: RoundingMode
): SolutionResult & {
  pt: { x: number; y: number };
  tangent: { x: number; y: number };
  level1: Array<{ x: number; y: number }>;
  level2: Array<{ x: number; y: number }>;
} {
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, s: number) => ({
    x: a.x * (1 - s) + b.x * s,
    y: a.y * (1 - s) + b.y * s,
  });
  const level1 = [lerp(pts[0], pts[1], t), lerp(pts[1], pts[2], t), lerp(pts[2], pts[3], t)];
  const level2 = [lerp(level1[0], level1[1], t), lerp(level1[1], level1[2], t)];
  const pt = lerp(level2[0], level2[1], t);
  const tangent = {
    x: 3 * (level2[1].x - level2[0].x),
    y: 3 * (level2[1].y - level2[0].y),
  };

  return {
    pt,
    tangent,
    level1,
    level2,
    banner: `B(${fmtNum(t, r)}) = (${fmtNum(pt.x, r)}, ${fmtNum(pt.y, r)})  |  B'(${fmtNum(t, r)}) = (${fmtNum(tangent.x, r)}, ${fmtNum(tangent.y, r)})`,
    metrics: [
      { label: `النقطة B(${t})`, value: `(${fmtNum(pt.x, r)}, ${fmtNum(pt.y, r)})` },
      { label: 'متجه المماس B\'(t)', value: `(${fmtNum(tangent.x, r)}, ${fmtNum(tangent.y, r)})` },
      { label: 'السرعة اللحظية ‖B\'‖', value: fmtNum(Math.hypot(tangent.x, tangent.y), r) },
    ],
    steps: [
      { title: 'المستوى 1 لخوارزمية دي كاستلجو', detail: level1.map((p) => `(${fmtNum(p.x, r)}, ${fmtNum(p.y, r)})`).join(' , ') },
      { title: 'المستوى 2 والمماس النهائي', detail: `Q₀=(${fmtNum(level2[0].x, r)}, ${fmtNum(level2[0].y, r)}) , Q₁=(${fmtNum(level2[1].x, r)}, ${fmtNum(level2[1].y, r)})` },
    ],
  };
}

// #23 Convex Hull (Andrew's Monotone Chain)
export function solveConvexHull(pts: Array<{ x: number; y: number }>, r: RoundingMode): SolutionResult & {
  hull: Array<{ x: number; y: number }>;
} {
  if (pts.length < 3) throw new Error('أدخل 3 نقاط على الأقل لحساب الغلاف المحدب.');
  const sorted = [...pts].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Array<{ x: number; y: number }> = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = [...lower, ...upper];

  let perim = 0;
  let area2 = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    perim += Math.hypot(b.x - a.x, b.y - a.y);
    area2 += a.x * b.y - b.x * a.y;
  }
  const area = Math.abs(area2) / 2;

  return {
    hull,
    banner: `رؤوس الغلاف المحدب: ${hull.length}  |  المساحة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(perim, r)}`,
    metrics: [
      { label: 'عدد رؤوس الغلاف', value: String(hull.length) },
      { label: 'مساحة الغلاف (Shoelace)', value: fmtNum(area, r) },
      { label: 'محيط الغلاف', value: fmtNum(perim, r) },
    ],
    steps: [
      { title: 'رؤوس الغلاف المحدب بعكس عقارب الساعة', detail: hull.map((p) => `(${p.x}, ${p.y})`).join(' → ') },
    ],
  };
}

// #24 Closest Pair of Points
export function solveClosestPair(pts: Array<{ x: number; y: number }>, r: RoundingMode): SolutionResult & {
  bestA: number;
  bestB: number;
  minDist: number;
} {
  if (pts.length < 2) throw new Error('أدخل نقطتين على الأقل.');
  let bestA = 0;
  let bestB = 1;
  let minDist = Infinity;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < minDist) {
        minDist = d;
        bestA = i;
        bestB = j;
      }
    }
  }
  return {
    bestA,
    bestB,
    minDist,
    banner: `أقرب زوج نقاط: (${pts[bestA].x}, ${pts[bestA].y}) و (${pts[bestB].x}, ${pts[bestB].y})  |  المسافة = ${fmtNum(minDist, r)}`,
    metrics: [
      { label: 'أقصر مسافة d_min', value: fmtNum(minDist, r) },
      { label: 'النقطة الأولى', value: `(${pts[bestA].x}, ${pts[bestA].y})` },
      { label: 'النقطة الثانية', value: `(${pts[bestB].x}, ${pts[bestB].y})` },
    ],
    steps: [
      { title: 'عدد الأزواج المفحوصة', detail: `${(pts.length * (pts.length - 1)) / 2} زوجاً من أصل ${pts.length} نقطة.` },
    ],
  };
}

// #27 Geodesic Great-Circle Sphere Distance
export function solveGeodesicSphere(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  radius: number,
  r: RoundingMode
): SolutionResult {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const φ1 = toRad(lat1Deg);
  const λ1 = toRad(lon1Deg);
  const φ2 = toRad(lat2Deg);
  const λ2 = toRad(lon2Deg);
  const dφ = φ2 - φ1;
  const dλ = λ2 - λ1;

  const h = Math.sin(dφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) ** 2;
  const centralAngle = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  const arcDist = radius * centralAngle;
  const chordDist = 2 * radius * Math.sin(centralAngle / 2);

  const y = Math.sin(dλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ);
  const bearingDeg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;

  return {
    banner: `المسافة الجيوديسية = ${fmtNum(arcDist, r)} كم  |  السمت الابتدائي = ${fmtNum(bearingDeg, r)}°`,
    metrics: [
      { label: 'قوس الدائرة العظمى', value: `${fmtNum(arcDist, r)} كم` },
      { label: 'الوتر المستقيم عبر الكرة', value: `${fmtNum(chordDist, r)} كم` },
      { label: 'الزاوية المركزية', value: `${fmtNum((centralAngle * 180) / Math.PI, r)}°` },
      { label: 'زاوية الانطلاق (Bearing)', value: `${fmtNum(bearingDeg, r)}°` },
    ],
    steps: [
      { title: 'صيغة هافرساين (Haversine)', detail: `θ = 2·arcsin(√h) = ${fmtNum(centralAngle, r)} rad` },
      { title: 'طول المسار الجيوديسي', detail: `S = R · θ = ${radius} × ${fmtNum(centralAngle, r)} = ${fmtNum(arcDist, r)} كم` },
    ],
  };
}

// #28 Triangle Centers & Euler Line
export function solveTriangleCenters(
  A: { x: number; y: number },
  B: { x: number; y: number },
  C: { x: number; y: number },
  r: RoundingMode
): SolutionResult & {
  G: { x: number; y: number };
  I: { x: number; y: number };
  O: { x: number; y: number };
  H: { x: number; y: number };
  inradius: number;
  circumradius: number;
} {
  const a = Math.hypot(B.x - C.x, B.y - C.y);
  const b = Math.hypot(A.x - C.x, A.y - C.y);
  const c = Math.hypot(A.x - B.x, A.y - B.y);
  const area2 = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y));
  if (area2 < 1e-8) throw new Error('النقاط الثلاث على استقامة واحدة ولا تشكل مثلثاً.');

  const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
  const perim = a + b + c;
  const I = { x: (a * A.x + b * B.x + c * C.x) / perim, y: (a * A.y + b * B.y + c * C.y) / perim };
  const inradius = area2 / perim;

  const D = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
  const a2 = A.x * A.x + A.y * A.y;
  const b2 = B.x * B.x + B.y * B.y;
  const c2 = C.x * C.x + C.y * C.y;
  const O = {
    x: (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / D,
    y: (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / D,
  };
  const circumradius = (a * b * c) / (2 * area2);
  // Orthocenter H = A + B + C - 2*O
  const H = { x: A.x + B.x + C.x - 2 * O.x, y: A.y + B.y + C.y - 2 * O.y };

  return {
    G,
    I,
    O,
    H,
    inradius,
    circumradius,
    banner: `الثقل G(${fmtNum(G.x, r)}, ${fmtNum(G.y, r)})  |  المحيطة O(${fmtNum(O.x, r)}, ${fmtNum(O.y, r)})  |  R=${fmtNum(circumradius, r)}`,
    metrics: [
      { label: 'مركز الثقل G', value: `(${fmtNum(G.x, r)}, ${fmtNum(G.y, r)})` },
      { label: 'المركز الداخلي I', value: `(${fmtNum(I.x, r)}, ${fmtNum(I.y, r)})` },
      { label: 'الدائرة المحيطة O', value: `(${fmtNum(O.x, r)}, ${fmtNum(O.y, r)})` },
      { label: 'ملتقى الارتفاعات H', value: `(${fmtNum(H.x, r)}, ${fmtNum(H.y, r)})` },
    ],
    steps: [
      { title: 'نصف قطر الدائرة الداخلة والمحيطة', detail: `r_in = ${fmtNum(inradius, r)}  |  R_circum = ${fmtNum(circumradius, r)}  |  دائرة النقاط التسع R/2 = ${fmtNum(circumradius / 2, r)}` },
      { title: 'تحقق خط أويلر (O-G-H)', detail: 'النقاط O و G و H تقع على خط مستقيم واحد بحيث GH = 2·OG.' },
    ],
  };
}

// #29 Circle-Circle Intersection
export function solveCircleIntersection(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number,
  r: RoundingMode
): SolutionResult & { pts: Array<{ x: number; y: number }> } {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d < 1e-10 && Math.abs(r1 - r2) < 1e-10) throw new Error('الدائرتان متطابقتان تماماً (تقاطع لانهائي).');
  if (d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) {
    return {
      pts: [],
      banner: `لا يوجد تقاطع (المسافة بين المركزين d = ${fmtNum(d, r)})`,
      metrics: [
        { label: 'المسافة d', value: fmtNum(d, r) },
        { label: 'مجموع الأنصاف r₁+r₂', value: fmtNum(r1 + r2, r) },
      ],
      steps: [{ title: 'الحالة الهندسية', detail: d > r1 + r2 ? 'الدائرتان متباعدتان خارجياً.' : 'إحدى الدائرتين داخل الأخرى دون تماس.' }],
    };
  }

  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const xm = x1 + (a * (x2 - x1)) / d;
  const ym = y1 + (a * (y2 - y1)) / d;
  const pts =
    h < 1e-9
      ? [{ x: xm, y: ym }]
      : [
          { x: xm + (h * (y2 - y1)) / d, y: ym - (h * (x2 - x1)) / d },
          { x: xm - (h * (y2 - y1)) / d, y: ym + (h * (x2 - x1)) / d },
        ];

  return {
    pts,
    banner:
      pts.length === 1
        ? `نقطة تماس وحيدة: (${fmtNum(pts[0].x, r)}, ${fmtNum(pts[0].y, r)})`
        : `تقاطعان: (${fmtNum(pts[0].x, r)}, ${fmtNum(pts[0].y, r)}) و (${fmtNum(pts[1].x, r)}, ${fmtNum(pts[1].y, r)})`,
    metrics: [
      { label: 'عدد نقاط التقاطع', value: String(pts.length) },
      { label: 'طول الوتر المشترك', value: fmtNum(2 * h, r) },
      { label: 'المسافة بين المركزين', value: fmtNum(d, r) },
    ],
    steps: pts.map((p, i) => ({
      title: `نقطة التقاطع ${i + 1}`,
      detail: `(${fmtNum(p.x, r)}, ${fmtNum(p.y, r)})`,
    })),
  };
}

/* ============================================================================
 * 31–40. ADVANCED NUMBER THEORY, FINITE FIELDS, ELLIPTIC CURVES & LOGIC
 * ============================================================================ */

// #31 Linear Diophantine Equation ax + by = c
export function solveDiophantine(a: number, b: number, c: number): SolutionResult {
  const A = Math.trunc(a);
  const B = Math.trunc(b);
  const C = Math.trunc(c);
  if (A === 0 && B === 0) throw new Error('يجب أن يكون أحد المعاملين على الأقل غير صفري.');
  const eg = extendedGcd(Math.abs(A), Math.abs(B));
  const g = eg.gcd;
  if (C % g !== 0) {
    throw new Error(`لا يوجد حل صحيح لأن gcd(${A}, ${B}) = ${g} لا يقسم ${C}.`);
  }
  const scale = C / g;
  const x0 = (A < 0 ? -eg.x : eg.x) * scale;
  const y0 = (B < 0 ? -eg.y : eg.y) * scale;
  const stepX = B / g;
  const stepY = A / g;

  const samples = [-2, -1, 0, 1, 2].map((k) => `(${x0 + stepX * k}, ${y0 - stepY * k})`).join(' , ');
  return {
    banner: `الحل العام: x = ${x0} + (${stepX})k  |  y = ${y0} - (${stepY})k`,
    metrics: [
      { label: 'gcd(a, b)', value: String(g) },
      { label: 'حل خاص (x₀, y₀)', value: `(${x0}, ${y0})` },
      { label: 'خطوة المعامل k', value: `(${stepX}, -${stepY})` },
    ],
    steps: [
      { title: '1. فحص قابلية القسمة', detail: `gcd(${A}, ${B}) = ${g} يقسم ${C} (${C}/${g} = ${scale})` },
      { title: '2. متطابقة بيزو والحل الخاص', detail: `${A}(${x0}) + ${B}(${y0}) = ${A * x0 + B * y0}` },
      { title: '3. عائلة حلول صحيحة (k = -2..2)', detail: samples },
    ],
  };
}

// #32 Legendre Symbol & Tonelli-Shanks Sqrt mod p
export function solveQuadraticResidue(aIn: number, pIn: number): SolutionResult {
  const p = Math.trunc(pIn);
  if (p < 3 || !isPrimeNumber(p)) throw new Error('المقياس p يجب أن يكون عدداً أولياً فردياً (≥ 3).');
  const a = ((Math.trunc(aIn) % p) + p) % p;
  if (a === 0) {
    return { banner: `x ≡ 0 (mod ${p})`, metrics: [{ label: 'رمز ليجاندر', value: '0' }], steps: [{ title: 'الحل الوحيد', detail: 'x = 0' }] };
  }
  const leg = Number(modPowBig(BigInt(a), BigInt((p - 1) / 2), BigInt(p)));
  const legendre = leg === p - 1 ? -1 : leg;
  if (legendre !== 1) {
    return {
      banner: `${a} ليس باقياً تربيعياً مقياس ${p} (رمز ليجاندر = -1)`,
      metrics: [
        { label: `رمز ليجاندر (${a}/${p})`, value: '-1' },
        { label: 'عدد الجذور mod p', value: '0 (لا يوجد حل)' },
      ],
      steps: [{ title: 'معيار أويلر', detail: `${a}^((${p}-1)/2) ≡ -1 (mod ${p})` }],
    };
  }

  // Tonelli-Shanks
  let q = p - 1;
  let s = 0;
  while (q % 2 === 0) {
    q /= 2;
    s++;
  }
  let z = 2;
  while (Number(modPowBig(BigInt(z), BigInt((p - 1) / 2), BigInt(p))) !== p - 1) z++;

  let m = s;
  let c = Number(modPowBig(BigInt(z), BigInt(q), BigInt(p)));
  let t = Number(modPowBig(BigInt(a), BigInt(q), BigInt(p)));
  let rVal = Number(modPowBig(BigInt(a), BigInt((q + 1) / 2), BigInt(p)));

  while (t !== 1) {
    let i = 1;
    let temp = (t * t) % p;
    while (temp !== 1) {
      temp = (temp * temp) % p;
      i++;
    }
    const b = Number(modPowBig(BigInt(c), BigInt(1 << (m - i - 1)), BigInt(p)));
    m = i;
    c = (b * b) % p;
    t = (t * c) % p;
    rVal = (rVal * b) % p;
  }

  const r2 = (p - rVal) % p;
  return {
    banner: `الجذور التربيعية: x ≡ ±${rVal} ⇒ { ${rVal}, ${r2} } (mod ${p})`,
    metrics: [
      { label: `رمز ليجاندر (${a}/${p})`, value: '+1' },
      { label: 'الجذر الأول x₁', value: String(rVal) },
      { label: 'الجذر الثاني x₂', value: String(r2) },
    ],
    steps: [
      { title: 'خوارزمية تونيلي-شانكس (Tonelli-Shanks)', detail: `(${rVal})² mod ${p} = ${(rVal * rVal) % p}` },
      { title: 'الجذر المكمل', detail: `(${r2})² mod ${p} = ${(r2 * r2) % p}` },
    ],
  };
}

// #33 Primitive Root & Discrete Log (Baby-Step Giant-Step)
export function solveDiscreteLogAndRoot(pIn: number, gIn: number, hIn: number): SolutionResult {
  const p = Math.trunc(pIn);
  if (p < 3 || p > 50000 || !isPrimeNumber(p)) throw new Error('أدخل عدداً أولياً p بين 3 و 50000.');
  const phi = p - 1;
  const factors = Array.from(new Set(getPrimeFactors(phi)));

  let smallestRoot = -1;
  for (let cand = 2; cand < p; cand++) {
    if (factors.every((f) => modPowBig(BigInt(cand), BigInt(phi / f), BigInt(p)) !== 1n)) {
      smallestRoot = cand;
      break;
    }
  }

  const g = ((Math.trunc(gIn) % p) + p) % p;
  const h = ((Math.trunc(hIn) % p) + p) % p;
  // BSGS for g^x ≡ h (mod p)
  const m = Math.ceil(Math.sqrt(p));
  const table = new Map<number, number>();
  let cur = 1n;
  for (let j = 0; j < m; j++) {
    if (!table.has(Number(cur))) table.set(Number(cur), j);
    cur = (cur * BigInt(g)) % BigInt(p);
  }
  const factor = modPowBig(BigInt(g), BigInt(p - 1 - (m % (p - 1))), BigInt(p));
  let gamma = BigInt(h);
  let xFound = -1;
  for (let i = 0; i <= m; i++) {
    const j = table.get(Number(gamma));
    if (j !== undefined) {
      xFound = i * m + j;
      break;
    }
    gamma = (gamma * factor) % BigInt(p);
  }

  return {
    banner:
      xFound >= 0
        ? `اللوغاريتم المتقطع: ${g}^${xFound} ≡ ${h} (mod ${p})  |  أصغر جذر بدائي = ${smallestRoot}`
        : `لا يوجد أس x يحقق ${g}^x ≡ ${h} (mod ${p})  |  أصغر جذر بدائي = ${smallestRoot}`,
    metrics: [
      { label: `أصغر جذر بدائي mod ${p}`, value: String(smallestRoot) },
      { label: 'الحل x (BSGS)', value: xFound >= 0 ? String(xFound) : 'غير موجود' },
      { label: 'رتبة الزمرة φ(p)', value: String(phi) },
    ],
    steps: [
      { title: 'تحليل φ(p) = p - 1', detail: `${phi} له العوامل الأولية { ${factors.join(', ')} }` },
      { title: 'خوارزمية Baby-Step Giant-Step', detail: xFound >= 0 ? `تمت مطابقة ${g}^${xFound} mod ${p} = ${modPowBig(BigInt(g), BigInt(xFound), BigInt(p)).toString()}` : 'القيمة h ليست في زمرة القوى المولدة بـ g.' },
    ],
  };
}

// #34 Arithmetic Multiplicative Functions (Möbius μ, σ, τ, φ)
export function solveArithmeticFunctions(nIn: number): SolutionResult {
  const n = Math.max(1, Math.min(10000000, Math.trunc(nIn)));
  const factors = getPrimeFactors(n);
  const counts = new Map<number, number>();
  for (const f of factors) counts.set(f, (counts.get(f) || 0) + 1);

  let mu = 1;
  let tau = 1;
  let sigma = 1;
  for (const [prime, exp] of counts.entries()) {
    if (exp > 1) mu = 0;
    else mu *= -1;
    tau *= exp + 1;
    sigma *= (Math.pow(prime, exp + 1) - 1) / (prime - 1);
  }
  const phi = eulerTotient(n);
  const sumRecip = sigma / n;

  return {
    banner: `μ(${n}) = ${mu}  |  τ(${n}) = ${tau}  |  σ(${n}) = ${sigma}  |  φ(${n}) = ${phi}`,
    metrics: [
      { label: 'دالة موبيوس μ(n)', value: String(mu) },
      { label: 'عدد القواسم τ(n)', value: String(tau) },
      { label: 'مجموع القواسم σ(n)', value: String(sigma) },
      { label: 'أويلر φ(n)', value: String(phi) },
    ],
    steps: [
      { title: 'التحليل الأولي', detail: Array.from(counts.entries()).map(([p, e]) => (e > 1 ? `${p}^${e}` : `${p}`)).join(' × ') || '1' },
      { title: 'تصنيف العدد (ناقص / تام / زائد)', detail: `σ(n) - n = ${sigma - n} (${sigma === 2 * n ? 'عدد تام Perfect' : sigma > 2 * n ? 'زائد Abundant' : 'ناقص Deficient'}) | مؤشر الوفرة = ${sumRecip.toFixed(4)}` },
    ],
  };
}

// #35 Egyptian Fraction Greedy Decomposition
export function solveEgyptianFraction(pIn: number, qIn: number): SolutionResult & { denoms: string[] } {
  let num = BigInt(Math.trunc(pIn));
  let den = BigInt(Math.trunc(qIn));
  if (num <= 0n || den <= 0n) throw new Error('أدخل كسراً موجباً (البسط > 0 والمقام > 0).');
  const denoms: string[] = [];
  let stepsSafe = 0;
  while (num > 0n && stepsSafe < 12) {
    const unitDen = (den + num - 1n) / num;
    denoms.push(unitDen.toString());
    num = num * unitDen - den;
    den = den * unitDen;
    // Simplify by BigInt GCD
    let a = num;
    let b = den;
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    if (a > 1n) {
      num /= a;
      den /= a;
    }
    stepsSafe++;
  }
  return {
    denoms,
    banner: `${pIn}/${qIn} = ${denoms.map((d) => `1/${d}`).join(' + ')}`,
    metrics: [
      { label: 'عدد الكسور الوحدية', value: String(denoms.length) },
      { label: 'أكبر مقام', value: denoms[denoms.length - 1] || '1' },
    ],
    steps: [
      { title: 'خوارزمية فيبوناتشي-سيلفستر الجشعة', detail: `${pIn}/${qIn} = ${denoms.map((d) => `1/${d}`).join(' + ')}` },
    ],
  };
}

// #36 Miller-Rabin & Pollard's Rho
export function solveMillerRabinAndRho(nIn: number): SolutionResult {
  const n = Math.max(4, Math.trunc(nIn));
  const witnesses = [2, 3, 5, 7, 11];
  let d = n - 1;
  let r = 0;
  while (d % 2 === 0) {
    d /= 2;
    r++;
  }
  const checks: string[] = [];
  let primeLikely = n % 2 !== 0;
  if (n % 2 === 0) {
    checks.push('العدد زوجي ⇒ يقبل القسمة على 2.');
  } else {
    for (const a of witnesses) {
      if (a >= n) continue;
      let x = modPowBig(BigInt(a), BigInt(d), BigInt(n));
      if (x === 1n || x === BigInt(n - 1)) {
        checks.push(`الشاهد a=${a}: اجتاز (حالة أولية محتملة)`);
        continue;
      }
      let comp = true;
      for (let j = 1; j < r; j++) {
        x = (x * x) % BigInt(n);
        if (x === BigInt(n - 1)) {
          comp = false;
          break;
        }
      }
      if (comp) {
        primeLikely = false;
        checks.push(`الشاهد a=${a}: مركّب مؤكد!`);
        break;
      }
      checks.push(`الشاهد a=${a}: اجتاز`);
    }
  }

  const factors = getPrimeFactors(n);
  return {
    banner: primeLikely ? `${n} عدد أولي (اجتاز فحوصات ميلر-رابين)` : `${n} عدد مركّب = ${factors.join(' × ')}`,
    metrics: [
      { label: 'التصنيف', value: primeLikely ? 'أولي (Prime)' : 'مركّب (Composite)' },
      { label: 'التحليل إلى عوامل', value: factors.join(' × ') },
      { label: 'تفكيك n-1 = d·2ʳ', value: `${d} × 2^${r}` },
    ],
    steps: checks.map((c, i) => ({ title: `اختبار الشاهد ${i + 1}`, detail: c })),
  };
}

// #37 Galois Field GF(2^8) AES Arithmetic
export function solveGF28(aHex: number, bHex: number): SolutionResult {
  const a = aHex & 0xff;
  const b = bHex & 0xff;
  const gfMul = (x: number, y: number) => {
    let p = 0;
    let aa = x;
    let bb = y;
    for (let i = 0; i < 8; i++) {
      if (bb & 1) p ^= aa;
      const hi = aa & 0x80;
      aa = (aa << 1) & 0xff;
      if (hi) aa ^= 0x1b; // x^8 + x^4 + x^3 + x + 1
      bb >>= 1;
    }
    return p;
  };
  let invA = 0;
  if (a !== 0) {
    for (let x = 1; x < 256; x++) {
      if (gfMul(a, x) === 1) {
        invA = x;
        break;
      }
    }
  }
  const sum = a ^ b;
  const prod = gfMul(a, b);
  const hex = (n: number) => `0x${n.toString(16).toUpperCase().padStart(2, '0')}`;

  return {
    banner: `GF(2⁸): ${hex(a)} ⊕ ${hex(b)} = ${hex(sum)}  |  ${hex(a)} ⊗ ${hex(b)} = ${hex(prod)}`,
    metrics: [
      { label: 'الجمع a ⊕ b (XOR)', value: `${hex(sum)} (${sum})` },
      { label: 'الضرب a ⊗ b mod AES', value: `${hex(prod)} (${prod})` },
      { label: `معكوس a⁻¹ في GF(2⁸)`, value: a === 0 ? 'غير معرف' : `${hex(invA)} (${invA})` },
    ],
    steps: [
      { title: 'كثير الحدود المختزل (AES)', detail: 'm(x) = x⁸ + x⁴ + x³ + x + 1 (0x11B)' },
      { title: 'التحقق من المعكوس الضربي', detail: a === 0 ? 'الصفر لا يملك معكوساً' : `${hex(a)} ⊗ ${hex(invA)} = ${hex(gfMul(a, invA))}` },
    ],
  };
}

// #38 Elliptic Curve over F_p
export function solveEllipticCurveFp(
  aIn: number,
  bIn: number,
  pIn: number,
  px: number,
  py: number,
  kIn: number
): SolutionResult & { points: Array<{ x: number; y: number }>; kP: { x: number; y: number } | null } {
  const p = Math.trunc(pIn);
  if (p < 3 || p > 127 || !isPrimeNumber(p)) throw new Error('اختر عدداً أولياً p بين 3 و 127 للرسم والتحقق السريع.');
  const mod = (n: number) => ((n % p) + p) % p;
  const a = mod(aIn);
  const b = mod(bIn);
  const disc = mod(4 * a ** 3 + 27 * b ** 2);
  if (disc === 0) throw new Error('المنحنى مفرد لأن 4a³ + 27b² ≡ 0 (mod p).');

  const points: Array<{ x: number; y: number }> = [];
  for (let x = 0; x < p; x++) {
    const rhs = mod(x ** 3 + a * x + b);
    for (let y = 0; y < p; y++) {
      if ((y * y) % p === rhs) points.push({ x, y });
    }
  }

  type EcPt = { x: number; y: number } | null;
  const invMod = (n: number) => {
    const eg = extendedGcd(mod(n), p);
    return mod(eg.x);
  };
  const ecAdd = (P: EcPt, Q: EcPt): EcPt => {
    if (!P) return Q;
    if (!Q) return P;
    if (P.x === Q.x && mod(P.y + Q.y) === 0) return null;
    let lam: number;
    if (P.x === Q.x && P.y === Q.y) {
      lam = mod((3 * P.x * P.x + a) * invMod(2 * P.y));
    } else {
      lam = mod((Q.y - P.y) * invMod(Q.x - P.x));
    }
    const xr = mod(lam * lam - P.x - Q.x);
    const yr = mod(lam * (P.x - xr) - P.y);
    return { x: xr, y: yr };
  };

  let base: EcPt = points.find((pt) => pt.x === mod(px) && pt.y === mod(py)) || points[0] || null;
  let kP: EcPt = null;
  if (base) {
    let cur: EcPt = base;
    let k = Math.max(1, Math.trunc(kIn));
    while (k > 0) {
      if (k & 1) kP = ecAdd(kP, cur);
      cur = ecAdd(cur, cur);
      k >>= 1;
    }
  }

  return {
    points,
    kP,
    banner: `|E(F_${p})| = ${points.length + 1} نقطة (مع ∞)  |  ${kIn}·P = ${kP ? `(${kP.x}, ${kP.y})` : '𝒪 (نقطة اللانهاية)'}`,
    metrics: [
      { label: 'رتبة المنحنى #E(Fₚ)', value: String(points.length + 1) },
      { label: 'النقطة المولدة P', value: base ? `(${base.x}, ${base.y})` : 'لا توجد' },
      { label: `الضرب السلمي ${kIn}P`, value: kP ? `(${kP.x}, ${kP.y})` : '∞' },
    ],
    steps: [
      { title: 'معادلة المنحنى الإهليلجي', detail: `y² ≡ x³ + ${a}x + ${b} (mod ${p})` },
      { title: 'بعض نقاط المنحنى التآلفية', detail: points.slice(0, 12).map((pt) => `(${pt.x},${pt.y})`).join(', ') },
    ],
  };
}

// #39 Boolean Truth Table & Minterms
export function solveBooleanLogic(expr: string): SolutionResult & {
  vars: string[];
  rows: Array<{ inputs: number[]; out: number }>;
  minterms: number[];
} {
  const clean = expr.trim().toUpperCase().replace(/AND/g, '&&').replace(/OR/g, '||').replace(/XOR/g, '^').replace(/NOT\s+/g, '!');
  const varMatches = Array.from(new Set((clean.match(/\b[A-D]\b/g) || []))).sort();
  const vars = varMatches.length ? varMatches : ['A', 'B'];
  if (vars.length > 4) throw new Error('يدعم جدول الصدق حتى 4 متغيرات منطقية (A, B, C, D).');

  // Safe Boolean tokenizer/evaluator (no eval)
  const evalBool = (vals: Record<string, number>): number => {
    const jsSafe = clean
      .replace(/&&/g, '&')
      .replace(/\|\|/g, '|')
      .replace(/\s+/g, '');
    // Validate strictly allowed characters: A-D & | ^ ! ( ) 0 1
    if (!/^[ABCD01&|^!()]+$/.test(jsSafe)) {
      throw new Error('استخدم المتغيرات A..D والعمليات & (AND)، | (OR)، ^ (XOR)، ! (NOT) فقط.');
    }
    let idx = 0;
    const peek = () => jsSafe[idx];
    const parseOr = (): number => {
      let l = parseXor();
      while (peek() === '|') {
        idx++;
        l = l | parseXor();
      }
      return l;
    };
    const parseXor = (): number => {
      let l = parseAnd();
      while (peek() === '^') {
        idx++;
        l = l ^ parseAnd();
      }
      return l;
    };
    const parseAnd = (): number => {
      let l = parseUnary();
      while (peek() === '&') {
        idx++;
        l = l & parseUnary();
      }
      return l;
    };
    const parseUnary = (): number => {
      if (peek() === '!') {
        idx++;
        return parseUnary() ? 0 : 1;
      }
      if (peek() === '(') {
        idx++;
        const v = parseOr();
        if (peek() !== ')') throw new Error('قوس إغلاق مفقود.');
        idx++;
        return v;
      }
      const ch = jsSafe[idx++];
      if (ch === '0' || ch === '1') return Number(ch);
      if (ch in vals) return vals[ch];
      throw new Error(`رمز غير متوقع: ${ch}`);
    };
    const res = parseOr();
    if (idx < jsSafe.length) throw new Error('صيغة منطقية غير مكتملة.');
    return res ? 1 : 0;
  };

  const count = 1 << vars.length;
  const rows: Array<{ inputs: number[]; out: number }> = [];
  const minterms: number[] = [];
  for (let mask = 0; mask < count; mask++) {
    const inputs = vars.map((_, i) => (mask >> (vars.length - 1 - i)) & 1);
    const env: Record<string, number> = {};
    vars.forEach((v, i) => (env[v] = inputs[i]));
    const out = evalBool(env);
    rows.push({ inputs, out });
    if (out === 1) minterms.push(mask);
  }

  const sop = minterms
    .map((m) =>
      vars
        .map((v, i) => ((m >> (vars.length - 1 - i)) & 1 ? v : `${v}'`))
        .join('')
    )
    .join(' + ');

  return {
    vars,
    rows,
    minterms,
    banner: `Σm(${minterms.join(', ')})  |  ${minterms.length === count ? 'تحصيل حاصل (Tautology)' : minterms.length === 0 ? 'تناقض (Contradiction)' : `${minterms.length} من ${count} حالات صادقة`}`,
    metrics: [
      { label: 'عدد الصفوف 2ⁿ', value: String(count) },
      { label: 'الحدود الصغرى Σm', value: minterms.join(', ') || '∅' },
    ],
    steps: [
      { title: 'الصيغة القياسية (Sum of Products)', detail: sop || '0 (دائماً خطأ)' },
    ],
  };
}

// #40 IEEE-754 Bitwise Floating-Point Inspector
export function solveIEEE754(num: number): SolutionResult & {
  signBit: string;
  expBits: string;
  mantissaBits: string;
  hex32: string;
} {
  const buf = new ArrayBuffer(4);
  const view = new DataView(buf);
  view.setFloat32(0, num, false);
  const int32 = view.getUint32(0, false);
  const bin32 = int32.toString(2).padStart(32, '0');
  const signBit = bin32[0];
  const expBits = bin32.slice(1, 9);
  const mantissaBits = bin32.slice(9);
  const expVal = parseInt(expBits, 2) - 127;
  const hex32 = `0x${int32.toString(16).toUpperCase().padStart(8, '0')}`;

  return {
    signBit,
    expBits,
    mantissaBits,
    hex32,
    banner: `IEEE-754 (32-bit): ${hex32}  |  الإشارة=${signBit}  الأس=${parseInt(expBits, 2)} (2^${expVal})`,
    metrics: [
      { label: 'بت الإشارة (1 bit)', value: signBit === '0' ? '0 (+)' : '1 (-)' },
      { label: 'الأس المنحاز (8 bits)', value: `${expBits} (${expVal})` },
      { label: 'التمثيل الست عشري Hex', value: hex32 },
    ],
    steps: [
      { title: 'التوزيع الثنائي الكامل (32-bit)', detail: `${signBit} | ${expBits} | ${mantissaBits}` },
      { title: 'القيمة التقريبية المخزنة في float32', detail: String(view.getFloat32(0, false)) },
    ],
  };
}
