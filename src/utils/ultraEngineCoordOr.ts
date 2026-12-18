import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from './mathEngine';

/* ============================================================================
 * 41–50. 3D COORDINATES, QUATERNIONS, TENSORS & KEPLER ASTRONOMY
 * ============================================================================ */

// #41 3D Coordinate System Converter (Cartesian / Spherical / Cylindrical)
export function solveCoord3D(
  mode: 'cart' | 'sph' | 'cyl',
  v1: number,
  v2: number,
  v3: number,
  r: RoundingMode,
): SolutionResult & {
  x: number;
  y: number;
  z: number;
  rhoSph: number;
  theta: number;
  phi: number;
  rCyl: number;
} {
  let x = 0;
  let y = 0;
  let z = 0;
  if (mode === 'cart') {
    x = v1;
    y = v2;
    z = v3;
  } else if (mode === 'sph') {
    const rho = Math.max(0, v1);
    const theta = (v2 * Math.PI) / 180;
    const phi = (v3 * Math.PI) / 180;
    x = rho * Math.sin(phi) * Math.cos(theta);
    y = rho * Math.sin(phi) * Math.sin(theta);
    z = rho * Math.cos(phi);
  } else {
    const rc = Math.max(0, v1);
    const theta = (v2 * Math.PI) / 180;
    x = rc * Math.cos(theta);
    y = rc * Math.sin(theta);
    z = v3;
  }

  const rCyl = Math.hypot(x, y);
  const rhoSph = Math.hypot(rCyl, z);
  const theta = (Math.atan2(y, x) * 180) / Math.PI;
  const phi = rhoSph > 1e-12 ? (Math.acos(Math.max(-1, Math.min(1, z / rhoSph))) * 180) / Math.PI : 0;

  return {
    x,
    y,
    z,
    rhoSph,
    theta,
    phi,
    rCyl,
    banner: `الديكارتي (${fmtNum(x, r)}, ${fmtNum(y, r)}, ${fmtNum(z, r)}) | الكروي (ρ=${fmtNum(rhoSph, r)}, θ=${fmtNum(theta, r)}°, φ=${fmtNum(phi, r)}°)`,
    metrics: [
      { label: 'ديكارتي (x,y,z)', value: `(${fmtNum(x, r)}, ${fmtNum(y, r)}, ${fmtNum(z, r)})` },
      { label: 'كروي (ρ,θ°,φ°)', value: `(${fmtNum(rhoSph, r)}, ${fmtNum(theta, r)}°, ${fmtNum(phi, r)}°)` },
      { label: 'أسطواني (r,θ°,z)', value: `(${fmtNum(rCyl, r)}, ${fmtNum(theta, r)}°, ${fmtNum(z, r)})` },
    ],
    steps: [
      { title: 'معادلات التحويل ثلاثي الأبعاد', detail: 'x = ρ sinφ cosθ, y = ρ sinφ sinθ, z = ρ cosφ  |  r_cyl = √(x²+y²).' },
    ],
  };
}

// #42 Quaternion Algebra & 3D Rotation
export function solveQuaternionRotation(
  vx: number,
  vy: number,
  vz: number,
  ax: number,
  ay: number,
  az: number,
  angleDeg: number,
  r: RoundingMode,
): SolutionResult & {
  q: [number, number, number, number];
  rotated: [number, number, number];
} {
  const n = Math.hypot(ax, ay, az);
  if (n < 1e-12) throw new Error('محور الدوران يجب ألا يكون متجهاً صفرياً.');
  const ux = ax / n;
  const uy = ay / n;
  const uz = az / n;
  const half = ((angleDeg * Math.PI) / 180) / 2;
  const s = Math.sin(half);
  const qw = Math.cos(half);
  const qx = ux * s;
  const qy = uy * s;
  const qz = uz * s;

  // q * (0, v) * q^-1
  const qMul = (a: [number, number, number, number], b: [number, number, number, number]): [number, number, number, number] => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
  const q: [number, number, number, number] = [qw, qx, qy, qz];
  const qInv: [number, number, number, number] = [qw, -qx, -qy, -qz];
  const res = qMul(qMul(q, [0, vx, vy, vz]), qInv);
  const rotated: [number, number, number] = [res[1], res[2], res[3]];

  return {
    q,
    rotated,
    banner: `المتجه المُدار qvq⁻¹ = (${fmtNum(rotated[0], r)}, ${fmtNum(rotated[1], r)}, ${fmtNum(rotated[2], r)})`,
    metrics: [
      { label: 'الكواتيرنيون q', value: `${fmtNum(qw, r)} + ${fmtNum(qx, r)}i + ${fmtNum(qy, r)}j + ${fmtNum(qz, r)}k` },
      { label: 'المتجه الناتج v′', value: `(${fmtNum(rotated[0], r)}, ${fmtNum(rotated[1], r)}, ${fmtNum(rotated[2], r)})` },
      { label: 'طول المتجه المحفوظ ||v′||', value: fmtNum(Math.hypot(rotated[0], rotated[1], rotated[2]), r) },
    ],
    steps: [
      { title: 'كواتيرنيون الوحدة للدوران', detail: 'q = cos(θ/2) + û sin(θ/2) خالٍ من مشكلة Gimbal Lock.' },
    ],
  };
}

// #43 2D Stress Tensor & Mohr's Circle
export function solveMohrCircle(sxx: number, syy: number, txy: number, r: RoundingMode): SolutionResult & {
  center: number;
  radius: number;
  s1: number;
  s2: number;
  thetaP: number;
} {
  const center = (sxx + syy) / 2;
  const halfDiff = (sxx - syy) / 2;
  const radius = Math.hypot(halfDiff, txy);
  const s1 = center + radius;
  const s2 = center - radius;
  const thetaP = (0.5 * Math.atan2(2 * txy, sxx - syy) * 180) / Math.PI;

  return {
    center,
    radius,
    s1,
    s2,
    thetaP,
    banner: `الإجهادات الرئيسية: σ₁ = ${fmtNum(s1, r)}, σ₂ = ${fmtNum(s2, r)}  |  τ_max = ${fmtNum(radius, r)}`,
    metrics: [
      { label: 'σ₁ الأقصى', value: fmtNum(s1, r) },
      { label: 'σ₂ الأدنى', value: fmtNum(s2, r) },
      { label: 'أقصى إجهاد قص τ_max', value: fmtNum(radius, r) },
      { label: 'الزاوية الرئيسية θp', value: `${fmtNum(thetaP, r)}°` },
    ],
    steps: [
      { title: 'دائرة مور للإجهادات', detail: `المركز C = (σx+σy)/2 = ${fmtNum(center, r)} ونصف القطر R = √[((σx-σy)/2)² + τxy²] = ${fmtNum(radius, r)}.` },
    ],
  };
}

// #44 Christoffel Symbols & Gaussian Curvature for Polar / Sphere Metrics
export function solveChristoffelSurface(
  surface: 'polar' | 'sphere',
  coord1: number,
  coord2: number,
  radiusR: number,
  r: RoundingMode,
): SolutionResult {
  const R = Math.max(0.1, radiusR);
  if (surface === 'polar') {
    const rad = Math.max(0.05, Math.abs(coord1));
    const g11 = 1;
    const g22 = rad * rad;
    const gammaRThetaTheta = -rad;
    const gammaThetaRTheta = 1 / rad;
    return {
      banner: `الإحداثيات القطبية (r=${fmtNum(rad, r)}): الانحناء الغاوسي K = 0  |  Γ^r_{θθ} = ${fmtNum(gammaRThetaTheta, r)}`,
      metrics: [
        { label: 'المتري g_rr , g_θθ', value: `${fmtNum(g11, r)} , ${fmtNum(g22, r)}` },
        { label: 'Γ^r_{θθ}', value: fmtNum(gammaRThetaTheta, r) },
        { label: 'Γ^θ_{rθ} = Γ^θ_{θr}', value: fmtNum(gammaThetaRTheta, r) },
        { label: 'انحناء غاوس K', value: '0 (مستوى مسطح)' },
      ],
      steps: [
        { title: 'رموز كريستوفيل للمستوى القطبي', detail: 'باقي مركبات Γ صفري، وانحناء ريمان متلاشٍ لأن السطح إقليدي.' },
      ],
    };
  }
  const theta = Math.max(0.05, Math.min(Math.PI - 0.05, coord1));
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const gammaThetaPhiPhi = -sinT * cosT;
  const gammaPhiThetaPhi = cosT / sinT;
  const K = 1 / (R * R);
  return {
    banner: `سطح كرة نصف قطرها R=${fmtNum(R, r)} عند θ=${fmtNum(theta, r)}: الانحناء الغاوسي K = ${fmtNum(K, r)}`,
    metrics: [
      { label: 'المتري g_θθ , g_φφ', value: `${fmtNum(R * R, r)} , ${fmtNum(R * R * sinT * sinT, r)}` },
      { label: 'Γ^θ_{φφ}', value: fmtNum(gammaThetaPhiPhi, r) },
      { label: 'Γ^φ_{θφ}', value: fmtNum(gammaPhiThetaPhi, r) },
      { label: 'انحناء غاوس K = 1/R²', value: fmtNum(K, r) },
    ],
    steps: [
      { title: 'هندسة ريمان للسطح الكروي S²(R)', detail: `عند φ=${fmtNum(coord2, r)} rad، المساحة والمحيط ينحرفان بانحناء موجب ثابت K = 1/R².` },
    ],
  };
}

// #45 Kepler Orbit Equation M = E - e sin(E)
export function solveKeplerOrbit(Mdeg: number, ecc: number, semiMajorA: number, r: RoundingMode): SolutionResult & {
  E: number;
  trueAnomaly: number;
  radius: number;
  ecc: number;
  a: number;
} {
  const e = Math.max(0, Math.min(0.98, ecc));
  const a = Math.max(0.1, semiMajorA);
  const M = ((Mdeg % 360) * Math.PI) / 180;
  let E = M;
  for (let i = 0; i < 25; i++) {
    const f = E - e * Math.sin(E) - M;
    const fp = 1 - e * Math.cos(E);
    const step = f / fp;
    E -= step;
    if (Math.abs(step) < 1e-12) break;
  }
  const trueAnomaly = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const radius = a * (1 - e * Math.cos(E));
  const Edeg = (E * 180) / Math.PI;
  const nuDeg = (trueAnomaly * 180) / Math.PI;

  return {
    E,
    trueAnomaly,
    radius,
    ecc: e,
    a,
    banner: `الشذوذ اللامركزي E = ${fmtNum(Edeg, r)}°  |  الشذوذ الحقيقي ν = ${fmtNum(nuDeg, r)}°  |  r = ${fmtNum(radius, r)} AU`,
    metrics: [
      { label: 'E (الشذوذ اللامركزي)', value: `${fmtNum(Edeg, r)}°` },
      { label: 'ν (الشذوذ الحقيقي)', value: `${fmtNum(nuDeg, r)}°` },
      { label: 'البعد المداري r', value: `${fmtNum(radius, r)} AU` },
      { label: 'الحضيض / الأوج', value: `${fmtNum(a * (1 - e), r)} / ${fmtNum(a * (1 + e), r)}` },
    ],
    steps: [
      { title: 'حل معادلة كبلر بطريقة نيوتن-رافسون', detail: `E_{n+1} = E_n - (E_n - e sin E_n - M) / (1 - e cos E_n) بدقة 1e-12.` },
    ],
  };
}

// #46 Relativistic Lorentz Boost Calculator
export function solveLorentzBoost(betaIn: number, xMeters: number, ctMeters: number, r: RoundingMode): SolutionResult {
  const beta = Math.max(-0.9999, Math.min(0.9999, betaIn));
  const gamma = 1 / Math.sqrt(1 - beta * beta);
  const xp = gamma * (xMeters - beta * ctMeters);
  const ctp = gamma * (ctMeters - beta * xMeters);
  const rapidity = Math.atanh(beta);
  const invariantS2 = ctMeters * ctMeters - xMeters * xMeters;

  return {
    banner: `عامل لورنتز γ = ${fmtNum(gamma, r)}  |  (x′, ct′) = (${fmtNum(xp, r)}, ${fmtNum(ctp, r)})`,
    metrics: [
      { label: 'عامل تمدد الزمن γ', value: fmtNum(gamma, r) },
      { label: 'السرعة النسبية β = v/c', value: fmtNum(beta, r) },
      { label: 'الإحداثيات الجديدة (x′, ct′)', value: `(${fmtNum(xp, r)}, ${fmtNum(ctp, r)})` },
      { label: 'ثابت الزمكان (ct)² - x²', value: fmtNum(invariantS2, r) },
      { label: 'السرعة الزائدية (Rapidity φ)', value: fmtNum(rapidity, r) },
    ],
    steps: [
      { title: 'تحويلات لورنتز النسبية الخاصة', detail: 'تُحفظ الفترة الزمكانية s² = (ct)² - x² تماماً بين الراصدين.' },
    ],
  };
}

// #47 3D Skew Lines Distance & Angle
export function solveSkewLines3D(
  p1: [number, number, number],
  d1: [number, number, number],
  p2: [number, number, number],
  d2: [number, number, number],
  r: RoundingMode,
): SolutionResult {
  const cross: [number, number, number] = [
    d1[1] * d2[2] - d1[2] * d2[1],
    d1[2] * d2[0] - d1[0] * d2[2],
    d1[0] * d2[1] - d1[1] * d2[0],
  ];
  const nCross = Math.hypot(cross[0], cross[1], cross[2]);
  const n1 = Math.hypot(d1[0], d1[1], d1[2]);
  const n2 = Math.hypot(d2[0], d2[1], d2[2]);
  if (n1 < 1e-12 || n2 < 1e-12) throw new Error('متجهات الاتجاه يجب أن تكون غير صفرية.');
  const diff: [number, number, number] = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
  let dist = 0;
  let status = 'متخالفان (Skew)';
  if (nCross < 1e-9) {
    status = 'متوازيان';
    const c2: [number, number, number] = [
      diff[1] * d1[2] - diff[2] * d1[1],
      diff[2] * d1[0] - diff[0] * d1[2],
      diff[0] * d1[1] - diff[1] * d1[0],
    ];
    dist = Math.hypot(c2[0], c2[1], c2[2]) / n1;
  } else {
    dist = Math.abs(diff[0] * cross[0] + diff[1] * cross[1] + diff[2] * cross[2]) / nCross;
    if (dist < 1e-9) status = 'متقاطعان في نقطة';
  }
  const cosAng = Math.max(-1, Math.min(1, (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / (n1 * n2)));
  const angleDeg = (Math.acos(Math.abs(cosAng)) * 180) / Math.PI;

  return {
    banner: `الحالة: ${status}  |  أقصر مسافة = ${fmtNum(dist, r)}  |  الزاوية = ${fmtNum(angleDeg, r)}°`,
    metrics: [
      { label: 'الوضع الهندسي', value: status },
      { label: 'أقصر مسافة بين المستقيمين', value: fmtNum(dist, r) },
      { label: 'الزاوية الحادة', value: `${fmtNum(angleDeg, r)}°` },
      { label: 'العمودي المشترك d₁×d₂', value: `(${fmtNum(cross[0], r)}, ${fmtNum(cross[1], r)}, ${fmtNum(cross[2], r)})` },
    ],
    steps: [
      { title: 'قانون المسافة بالضرب الاتجاهي والقياسي', detail: 'D = |(P₂ - P₁) · (d₁ × d₂)| / ||d₁ × d₂||.' },
    ],
  };
}

// #48 3D Plane-Plane Intersection Line
export function solvePlaneIntersection(
  n1: [number, number, number],
  d1: number,
  n2: [number, number, number],
  d2: number,
  r: RoundingMode,
): SolutionResult {
  // n1·X = d1, n2·X = d2
  const dir: [number, number, number] = [
    n1[1] * n2[2] - n1[2] * n2[1],
    n1[2] * n2[0] - n1[0] * n2[2],
    n1[0] * n2[1] - n1[1] * n2[0],
  ];
  const nd = Math.hypot(dir[0], dir[1], dir[2]);
  if (nd < 1e-9) {
    return {
      banner: 'المستويان متوازيان أو منطبقان — لا يوجد خط تقاطع فريد.',
      metrics: [{ label: 'خط التقاطع', value: 'غير موجود (متوازيان)' }],
      steps: [{ title: 'اختبار التوازي n₁ × n₂ = 0', detail: 'المتجهان العموديان مرتبطان خطياً.' }],
    };
  }
  const m1 = Math.hypot(...n1);
  const m2 = Math.hypot(...n2);
  const angleDeg = (Math.acos(Math.min(1, Math.abs((n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]) / (m1 * m2)))) * 180) / Math.PI;

  // Find a point on line by setting the coordinate with largest |dir[i]| to 0
  let p0: [number, number, number] = [0, 0, 0];
  const absDir = dir.map(Math.abs);
  if (absDir[2] >= absDir[0] && absDir[2] >= absDir[1]) {
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    p0 = [(d1 * n2[1] - d2 * n1[1]) / det, (n1[0] * d2 - n2[0] * d1) / det, 0];
  } else if (absDir[1] >= absDir[0]) {
    const det = n1[0] * n2[2] - n1[2] * n2[0];
    p0 = [(d1 * n2[2] - d2 * n1[2]) / det, 0, (n1[0] * d2 - n2[0] * d1) / det];
  } else {
    const det = n1[1] * n2[2] - n1[2] * n2[1];
    p0 = [0, (d1 * n2[2] - d2 * n1[2]) / det, (n1[1] * d2 - n2[1] * d1) / det];
  }

  return {
    banner: `خط التقاطع: P(t) = (${fmtNum(p0[0], r)}, ${fmtNum(p0[1], r)}, ${fmtNum(p0[2], r)}) + t(${fmtNum(dir[0], r)}, ${fmtNum(dir[1], r)}, ${fmtNum(dir[2], r)})`,
    metrics: [
      { label: 'نقطة على خط التقاطع P₀', value: `(${fmtNum(p0[0], r)}, ${fmtNum(p0[1], r)}, ${fmtNum(p0[2], r)})` },
      { label: 'متجه الاتجاه v = n₁×n₂', value: `(${fmtNum(dir[0], r)}, ${fmtNum(dir[1], r)}, ${fmtNum(dir[2], r)})` },
      { label: 'الزاوية الزوجية بين المستويين', value: `${fmtNum(angleDeg, r)}°` },
    ],
    steps: [
      { title: 'المعادلة البارامترية لخط التقاطع', detail: 'اتجاه التقاطع عمودي على كل من n₁ و n₂ في آن واحد.' },
    ],
  };
}

// #49 Rodrigues Vector Rotation Formula
export function solveRodriguesRotation(
  v: [number, number, number],
  k: [number, number, number],
  thetaDeg: number,
  r: RoundingMode,
): SolutionResult & { rotated: [number, number, number] } {
  const nk = Math.hypot(k[0], k[1], k[2]);
  if (nk < 1e-12) throw new Error('محور الدوران يجب أن يكون غير صفري.');
  const u: [number, number, number] = [k[0] / nk, k[1] / nk, k[2] / nk];
  const th = (thetaDeg * Math.PI) / 180;
  const c = Math.cos(th);
  const s = Math.sin(th);
  const kCrossV: [number, number, number] = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const kDotV = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const rotated: [number, number, number] = [
    v[0] * c + kCrossV[0] * s + u[0] * kDotV * (1 - c),
    v[1] * c + kCrossV[1] * s + u[1] * kDotV * (1 - c),
    v[2] * c + kCrossV[2] * s + u[2] * kDotV * (1 - c),
  ];

  return {
    rotated,
    banner: `دوران رودريغز: v_rot = (${fmtNum(rotated[0], r)}, ${fmtNum(rotated[1], r)}, ${fmtNum(rotated[2], r)})`,
    metrics: [
      { label: 'v_rot الناتج', value: `(${fmtNum(rotated[0], r)}, ${fmtNum(rotated[1], r)}, ${fmtNum(rotated[2], r)})` },
      { label: 'المحور الموحّد û', value: `(${fmtNum(u[0], r)}, ${fmtNum(u[1], r)}, ${fmtNum(u[2], r)})` },
    ],
    steps: [
      { title: 'صيغة رودريغز', detail: 'v_rot = v cosθ + (û × v) sinθ + û (û · v)(1 - cosθ).' },
    ],
  };
}

// #50 Stereographic Projection S2 <-> R2
export function solveStereographic(
  mode: 's2_to_r2' | 'r2_to_s2',
  a: number,
  b: number,
  c: number,
  r: RoundingMode,
): SolutionResult & { X: number; Y: number; x: number; y: number; z: number } {
  if (mode === 's2_to_r2') {
    const n = Math.hypot(a, b, c);
    if (n < 1e-12) throw new Error('النقطة لا تقع على الكرة.');
    const x = a / n;
    const y = b / n;
    const z = c / n;
    if (Math.abs(1 - z) < 1e-9) throw new Error('القطب الشمالي (0,0,1) يُسقط إلى اللانهاية ∞.');
    const X = x / (1 - z);
    const Y = y / (1 - z);
    return {
      X,
      Y,
      x,
      y,
      z,
      banner: `الإسقاط من S² إلى المستوى: (X, Y) = (${fmtNum(X, r)}, ${fmtNum(Y, r)})`,
      metrics: [
        { label: 'المستوى (X, Y)', value: `(${fmtNum(X, r)}, ${fmtNum(Y, r)})` },
        { label: 'الكرة المُطبّعة (x,y,z)', value: `(${fmtNum(x, r)}, ${fmtNum(y, r)}, ${fmtNum(z, r)})` },
      ],
      steps: [{ title: 'الإسقاط المجسامي (حافظ للزوايا)', detail: '(X, Y) = (x/(1-z), y/(1-z)) يحوّل دوائر الكرة إلى دوائر ومستقيمات.' }],
    };
  }
  const X = a;
  const Y = b;
  const den = 1 + X * X + Y * Y;
  const x = (2 * X) / den;
  const y = (2 * Y) / den;
  const z = (X * X + Y * Y - 1) / den;
  return {
    X,
    Y,
    x,
    y,
    z,
    banner: `الرفع العكسي إلى S²: (x, y, z) = (${fmtNum(x, r)}, ${fmtNum(y, r)}, ${fmtNum(z, r)})`,
    metrics: [
      { label: 'نقطة الكرة (x, y, z)', value: `(${fmtNum(x, r)}, ${fmtNum(y, r)}, ${fmtNum(z, r)})` },
      { label: 'التحقق x²+y²+z²', value: fmtNum(x * x + y * y + z * z, r) },
    ],
    steps: [{ title: 'التطبيق العكسي من ℝ² إلى S²', detail: 'x=2X/(1+R²), y=2Y/(1+R²), z=(R²-1)/(1+R²).' }],
  };
}

/* ============================================================================
 * 51–60. OPERATIONS RESEARCH, ECONOMICS & ACTUARIAL MATH
 * ============================================================================ */

// #51 Markowitz Mean-Variance Efficient Frontier (2-asset & 3-asset analytical/grid)
export function solveMarkowitzFrontier(
  mu1: number,
  mu2: number,
  sig1: number,
  sig2: number,
  rhoIn: number,
  r: RoundingMode,
): SolutionResult & {
  frontier: Array<{ w1: number; mu: number; sig: number }>;
  minVarW1: number;
  minVarSig: number;
  minVarMu: number;
} {
  const rho = Math.max(-0.99, Math.min(0.99, rhoIn));
  const v1 = sig1 * sig1;
  const v2 = sig2 * sig2;
  const cov = rho * sig1 * sig2;
  const denom = v1 + v2 - 2 * cov;
  const minVarW1 = denom > 1e-12 ? Math.max(0, Math.min(1, (v2 - cov) / denom)) : 0.5;
  const minVarMu = minVarW1 * mu1 + (1 - minVarW1) * mu2;
  const minVarSig = Math.sqrt(Math.max(0, minVarW1 * minVarW1 * v1 + (1 - minVarW1) ** 2 * v2 + 2 * minVarW1 * (1 - minVarW1) * cov));

  const frontier: Array<{ w1: number; mu: number; sig: number }> = [];
  for (let i = 0; i <= 40; i++) {
    const w1 = i / 40;
    const w2 = 1 - w1;
    const mu = w1 * mu1 + w2 * mu2;
    const sig = Math.sqrt(Math.max(0, w1 * w1 * v1 + w2 * w2 * v2 + 2 * w1 * w2 * cov));
    frontier.push({ w1, mu, sig });
  }

  return {
    frontier,
    minVarW1,
    minVarSig,
    minVarMu,
    banner: `محفظة أدنى تباين: وزن الأوّل w₁ = ${fmtNum(minVarW1 * 100, r)}%  |  مخاطرة σ = ${fmtNum(minVarSig * 100, r)}%  |  عائد = ${fmtNum(minVarMu * 100, r)}%`,
    metrics: [
      { label: 'أوزان أدنى مخاطرة (w₁, w₂)', value: `${fmtNum(minVarW1 * 100, r)}% / ${fmtNum((1 - minVarW1) * 100, r)}%` },
      { label: 'أدنى تذبذب σ_min', value: `${fmtNum(minVarSig * 100, r)}%` },
      { label: 'العائد المتوقع μ', value: `${fmtNum(minVarMu * 100, r)}%` },
    ],
    steps: [
      { title: 'نظرية ماركويتز للمحفظة الفعالة', detail: 'تنويع الأصول بارتباط ρ < 1 يقلل المخاطرة الكلية دون التضحية بالعائد.' },
    ],
  };
}

// #52 Transportation Problem Optimizer (Least-Cost Method)
export function solveTransportation(
  costs: number[][],
  supplyIn: number[],
  demandIn: number[],
  r: RoundingMode,
): SolutionResult & { alloc: number[][]; totalCost: number } {
  const m = supplyIn.length;
  const n = demandIn.length;
  const supply = [...supplyIn];
  const demand = [...demandIn];
  const alloc: number[][] = Array.from({ length: m }, () => Array<number>(n).fill(0));
  let totalCost = 0;

  while (true) {
    let bestI = -1;
    let bestJ = -1;
    let bestC = Infinity;
    for (let i = 0; i < m; i++) {
      if (supply[i] <= 1e-9) continue;
      for (let j = 0; j < n; j++) {
        if (demand[j] <= 1e-9) continue;
        if (costs[i][j] < bestC) {
          bestC = costs[i][j];
          bestI = i;
          bestJ = j;
        }
      }
    }
    if (bestI === -1) break;
    const qty = Math.min(supply[bestI], demand[bestJ]);
    alloc[bestI][bestJ] = qty;
    totalCost += qty * costs[bestI][bestJ];
    supply[bestI] -= qty;
    demand[bestJ] -= qty;
  }

  return {
    alloc,
    totalCost,
    banner: `أدنى تكلفة نقل مبدئية (Least-Cost) = ${fmtNum(totalCost, r)}`,
    metrics: [
      { label: 'التكلفة الإجمالية', value: fmtNum(totalCost, r) },
      { label: 'إجمالي المعروض المُوزّع', value: fmtNum(supplyIn.reduce((a, b) => a + b, 0) - supply.reduce((a, b) => a + b, 0), r) },
    ],
    steps: alloc.map((row, idx) => ({
      title: `المصدر S${idx + 1}`,
      detail: row.map((v, j) => `إلى D${j + 1}: ${fmtNum(v, r)}`).join(' | '),
    })),
  };
}

// #53 Hungarian Optimal Assignment Solver (Exact Min-Cost Permutation for 3x3 & 4x4)
export function solveAssignmentExact(mat: number[][], r: RoundingMode): SolutionResult & {
  assign: number[];
  minCost: number;
} {
  const n = mat.length;
  let bestCost = Infinity;
  let bestAssign: number[] = [];

  const used = Array<boolean>(n).fill(false);
  const cur = Array<number>(n).fill(0);
  const dfs = (row: number, acc: number) => {
    if (acc >= bestCost) return;
    if (row === n) {
      bestCost = acc;
      bestAssign = [...cur];
      return;
    }
    for (let col = 0; col < n; col++) {
      if (!used[col]) {
        used[col] = true;
        cur[row] = col;
        dfs(row + 1, acc + mat[row][col]);
        used[col] = false;
      }
    }
  };
  dfs(0, 0);

  return {
    assign: bestAssign,
    minCost: bestCost,
    banner: `التخصيص الأمثل = ${fmtNum(bestCost, r)}  |  التوزيع: ${bestAssign.map((c, i) => `C${i + 1}→T${c + 1}`).join(' ، ')}`,
    metrics: [
      { label: 'أقل تكلفة كلية', value: fmtNum(bestCost, r) },
      { label: 'التطابق الأمثل', value: bestAssign.map((c, i) => `(${i + 1}→${c + 1})`).join(' ') },
    ],
    steps: bestAssign.map((c, i) => ({
      title: `العامل ${i + 1} ← المهمة ${c + 1}`,
      detail: `التكلفة = ${fmtNum(mat[i][c], r)}`,
    })),
  };
}

// #54 EOQ Inventory & Newsvendor Critical Fractile
export function solveEOQAndNewsvendor(
  demandD: number,
  orderCostK: number,
  holdCostH: number,
  unitPriceP: number,
  unitCostC: number,
  salvageS: number,
  r: RoundingMode,
): SolutionResult {
  const D = Math.max(1, demandD);
  const K = Math.max(0.01, orderCostK);
  const H = Math.max(0.01, holdCostH);
  const eoq = Math.sqrt((2 * D * K) / H);
  const totalInvCost = Math.sqrt(2 * D * K * H);
  const ordersPerYear = D / eoq;
  const cu = Math.max(0.01, unitPriceP - unitCostC);
  const co = Math.max(0.01, unitCostC - salvageS);
  const criticalRatio = cu / (cu + co);

  return {
    banner: `كمية الطلب الاقتصادية Q* = ${fmtNum(eoq, r)} وحدة  |  نسبة بائع الصحف الحرجة = ${fmtNum(criticalRatio * 100, r)}%`,
    metrics: [
      { label: 'EOQ المثلى Q*', value: fmtNum(eoq, r) },
      { label: 'التكلفة السنوية الدنيا', value: fmtNum(totalInvCost, r) },
      { label: 'عدد الطلبيات سنوياً', value: fmtNum(ordersPerYear, r) },
      { label: 'الكسر الحرج Newsvendor', value: fmtNum(criticalRatio, r) },
    ],
    steps: [
      { title: 'معادلة ويلسون (EOQ) ونموذج بائع الصحف', detail: `Q* = √(2DK/H) = ${fmtNum(eoq, r)}  |  F(Q*) = Cu/(Cu+Co) = ${fmtNum(criticalRatio, r)}.` },
    ],
  };
}

// #55 IS-LM Macroeconomic Equilibrium
export function solveISLM(C0: number, mpc: number, I0: number, b: number, G: number, M_P: number, k: number, h: number, r: RoundingMode): SolutionResult {
  // IS: Y = (C0 + I0 + G - b*i) / (1 - mpc)
  // LM: M/P = k*Y - h*i  => i = (k*Y - M_P)/h
  const inv1m = 1 / Math.max(0.05, 1 - mpc);
  const A = C0 + I0 + G;
  // Y = inv1m*(A - b*(k*Y - M_P)/h)  => Y*(1 + inv1m*b*k/h) = inv1m*(A + b*M_P/h)
  const Y = (inv1m * (A + (b * M_P) / Math.max(0.1, h))) / (1 + (inv1m * b * k) / Math.max(0.1, h));
  const iRate = (k * Y - M_P) / Math.max(0.1, h);

  return {
    banner: `توازن الاقتصاد الكلي: الدخل Y* = ${fmtNum(Y, r)}  |  سعر الفائدة التوازني r* = ${fmtNum(iRate, r)}%`,
    metrics: [
      { label: 'الناتج التوازني Y*', value: fmtNum(Y, r) },
      { label: 'سعر الفائدة r*', value: `${fmtNum(iRate, r)}%` },
      { label: 'مضاعف الإنفاق الحكومي', value: fmtNum(inv1m, r) },
    ],
    steps: [
      { title: 'تقاطع منحنيي IS و LM', detail: 'يتوازن سوق السلع (الادخار=الاستثمار) مع سوق النقود (عرض النقود=الطلب).' },
    ],
  };
}

// #56 Cobb-Douglas Utility / Production Optimizer
export function solveCobbDouglas(alphaIn: number, budgetM: number, p1: number, p2: number, r: RoundingMode): SolutionResult {
  const alpha = Math.max(0.05, Math.min(0.95, alphaIn));
  const x1 = (alpha * budgetM) / Math.max(0.01, p1);
  const x2 = ((1 - alpha) * budgetM) / Math.max(0.01, p2);
  const U = Math.pow(x1, alpha) * Math.pow(x2, 1 - alpha);
  return {
    banner: `السلة المثلى: x₁* = ${fmtNum(x1, r)}, x₂* = ${fmtNum(x2, r)}  |  أقصى منفعة U* = ${fmtNum(U, r)}`,
    metrics: [
      { label: 'الكمية الأولى x₁*', value: fmtNum(x1, r) },
      { label: 'الكمية الثانية x₂*', value: fmtNum(x2, r) },
      { label: 'المنفعة القصوى U*', value: fmtNum(U, r) },
      { label: 'حصة الإنفاق على x₁', value: `${fmtNum(alpha * 100, r)}%` },
    ],
    steps: [
      { title: 'شرط تساوي المنفعة الحدية للريال', detail: 'x₁* = αM/p₁  و  x₂* = (1-α)M/p₂.' },
    ],
  };
}

// #57 Cournot vs Bertrand Duopoly Nash Equilibrium
export function solveCournotBertrand(a: number, b: number, c1: number, c2: number, r: RoundingMode): SolutionResult {
  // P = a - b*(q1 + q2)
  const B = Math.max(0.01, b);
  const q1 = Math.max(0, (a - 2 * c1 + c2) / (3 * B));
  const q2 = Math.max(0, (a - 2 * c2 + c1) / (3 * B));
  const pCournot = Math.max(0, a - B * (q1 + q2));
  const pi1 = (pCournot - c1) * q1;
  const pi2 = (pCournot - c2) * q2;
  const pBertrand = Math.max(c1, c2);

  return {
    banner: `توازن كورنو: q₁*=${fmtNum(q1, r)}, q₂*=${fmtNum(q2, r)}, P*=${fmtNum(pCournot, r)}  |  سعر برتراند = ${fmtNum(pBertrand, r)}`,
    metrics: [
      { label: 'كميات كورنو (q₁*, q₂*)', value: `(${fmtNum(q1, r)}, ${fmtNum(q2, r)})` },
      { label: 'سعر كورنو P*', value: fmtNum(pCournot, r) },
      { label: 'أرباح الشركات (π₁, π₂)', value: `(${fmtNum(pi1, r)}, ${fmtNum(pi2, r)})` },
      { label: 'مفارقة برتراند السعرية', value: `P = ${fmtNum(pBertrand, r)}` },
    ],
    steps: [
      { title: 'تقاطع دوال رد الفعل في المنافسة الثنائية', detail: 'المنافسة بالكمية (كورنو) تُبقي هامش ربح موجباً، بينما المنافسة بالسعر تدفع السعر نحو التكلفة الحدية.' },
    ],
  };
}

// #58 Holt Double Exponential Smoothing Forecast
export function solveHoltForecast(series: number[], alpha: number, beta: number, horizon: number, r: RoundingMode): SolutionResult & {
  fitted: number[];
  forecast: number[];
} {
  if (series.length < 3) throw new Error('أدخل 3 قيم زمنية على الأقل.');
  let L = series[0];
  let T = series[1] - series[0];
  const fitted: number[] = [series[0]];
  let sse = 0;

  for (let i = 1; i < series.length; i++) {
    const f = L + T;
    fitted.push(f);
    sse += (series[i] - f) ** 2;
    const prevL = L;
    L = alpha * series[i] + (1 - alpha) * (L + T);
    T = beta * (L - prevL) + (1 - beta) * T;
  }
  const forecast: number[] = [];
  for (let h = 1; h <= horizon; h++) forecast.push(L + h * T);
  const rmse = Math.sqrt(sse / (series.length - 1));

  return {
    fitted,
    forecast,
    banner: `تنبؤ هولت للخطوة القادمة = ${fmtNum(forecast[0], r)}  |  الاتجاه الحالي T = ${fmtNum(T, r)}  |  RMSE = ${fmtNum(rmse, r)}`,
    metrics: [
      { label: 'المستوى الأخير L', value: fmtNum(L, r) },
      { label: 'الميل التنبؤي T', value: fmtNum(T, r) },
      { label: 'التنبؤات المستقبلية', value: forecast.map((v) => fmtNum(v, r)).join(' ، ') },
      { label: 'خطأ RMSE', value: fmtNum(rmse, r) },
    ],
    steps: [
      { title: 'التمهيد الأسي المزدوج (هولت)', detail: `تحديث المستوى والاتجاه بمعاملات α=${alpha}, β=${beta}.` },
    ],
  };
}

// #59 Bond Pricing, YTM & Macaulay Duration / Convexity
export function solveBondMetrics(face: number, couponRatePct: number, ytmPct: number, years: number, r: RoundingMode): SolutionResult {
  const N = Math.max(1, Math.round(years));
  const c = (couponRatePct / 100) * face;
  const y = Math.max(0.0001, ytmPct / 100);
  let price = 0;
  let wTime = 0;
  let wConv = 0;
  for (let t = 1; t <= N; t++) {
    const cf = t === N ? c + face : c;
    const pv = cf / Math.pow(1 + y, t);
    price += pv;
    wTime += t * pv;
    wConv += t * (t + 1) * pv;
  }
  const macDur = wTime / price;
  const modDur = macDur / (1 + y);
  const convexity = wConv / (price * (1 + y) * (1 + y));

  return {
    banner: `سعر السند العادل = ${fmtNum(price, r)}  |  مدة ماكولي = ${fmtNum(macDur, r)} سنة  |  التحدّب = ${fmtNum(convexity, r)}`,
    metrics: [
      { label: 'السعر النظري للسند', value: fmtNum(price, r) },
      { label: 'مدة ماكولي (Macaulay)', value: `${fmtNum(macDur, r)} سنة` },
      { label: 'المدة المعدّلة (Modified)', value: fmtNum(modDur, r) },
      { label: 'التحدّب (Convexity)', value: fmtNum(convexity, r) },
    ],
    steps: [
      { title: 'حساسية سعر السند لأسعار الفائدة', detail: 'المدة المعدّلة تقيس التغير الخطي التقريبي للسعر لكل تغير بمقدار 1% في العائد.' },
    ],
  };
}

// #60 Actuarial Life Table & Whole-Life Annuity (Gompertz-Makeham Survival)
export function solveActuarialAnnuity(age: number, interestPct: number, benefit: number, r: RoundingMode): SolutionResult {
  const x0 = Math.max(20, Math.min(85, Math.round(age)));
  const i = Math.max(0.001, interestPct / 100);
  const v = 1 / (1 + i);
  // Standard Gompertz hazard mu(x) = 0.0001 + 0.00004 * exp(0.088 * x)
  const surv = (x: number) => Math.exp(-0.0001 * x - (0.00004 / 0.088) * (Math.exp(0.088 * x) - 1));
  const sx0 = surv(x0);
  let ax = 0; // annuity-due a_x
  let Ax = 0; // whole life insurance A_x
  let ex = 0; // curtate expectation
  for (let k = 0; k <= 105 - x0; k++) {
    const pK = surv(x0 + k) / sx0;
    const pNext = surv(x0 + k + 1) / sx0;
    const qK = Math.max(0, pK - pNext);
    ax += Math.pow(v, k) * pK;
    Ax += Math.pow(v, k + 1) * qK;
    if (k >= 1) ex += pK;
  }
  const annualPrem = (benefit * Ax) / ax;

  return {
    banner: `العمر ${x0}: متوسط العمر المتبقي = ${fmtNum(ex, r)} سنة  |  القيمة الحالية للتأمين A_x = ${fmtNum(Ax, r)}`,
    metrics: [
      { label: 'متوسط السنوات المتبقية e_x', value: `${fmtNum(ex, r)} سنة` },
      { label: 'دفعة حياة دائمة ä_x', value: fmtNum(ax, r) },
      { label: 'معامل تأمين الحياة A_x', value: fmtNum(Ax, r) },
      { label: `القسط السنوي الصافي لـ ${benefit}`, value: fmtNum(annualPrem, r) },
    ],
    steps: [
      { title: 'نموذج جومبيرتز للبقاء الاكتواري', detail: 'ربط احتمالات الوفاة مع معامل الخصم المالي v = 1/(1+i) لتسعير المعاشات والتأمين.' },
    ],
  };
}
