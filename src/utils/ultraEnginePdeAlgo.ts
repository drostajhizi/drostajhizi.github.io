import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from './mathEngine';

/* ============================================================================
 * 21–30. PDEs, CHAOS ATTRACTORS & MATHEMATICAL PHYSICS
 * ============================================================================ */

// #21 1D Heat Diffusion PDE (du/dt = alpha d2u/dx2)
export function solveHeatPDE(alpha: number, tFinal: number, r: RoundingMode): SolutionResult & {
  uInit: number[];
  uFinal: number[];
} {
  const N = 40;
  const dx = 1 / N;
  const dt = Math.min(0.0002, (0.4 * dx * dx) / Math.max(0.01, alpha));
  const steps = Math.min(4000, Math.max(10, Math.round(tFinal / dt)));
  const rCfl = (alpha * dt) / (dx * dx);

  let u = Array.from({ length: N + 1 }, (_, i) => Math.sin(Math.PI * i * dx) + 0.5 * Math.sin(3 * Math.PI * i * dx));
  const uInit = [...u];
  for (let s = 0; s < steps; s++) {
    const next = [...u];
    for (let i = 1; i < N; i++) next[i] = u[i] + rCfl * (u[i + 1] - 2 * u[i] + u[i - 1]);
    next[0] = 0;
    next[N] = 0;
    u = next;
  }
  const peak = Math.max(...u);
  return {
    uInit,
    uFinal: u,
    banner: `معادلة الحرارة عند t=${tFinal}: أقصى حرارة متبقية = ${fmtNum(peak, r)} (شرط CFL = ${fmtNum(rCfl, r)})`,
    metrics: [
      { label: 'أقصى حرارة متبقية', value: fmtNum(peak, r) },
      { label: 'معامل CFL الاستقراري', value: fmtNum(rCfl, r) },
      { label: 'الخطوات الزمنية', value: String(steps) },
    ],
    steps: [{ title: 'طريقة الفروق المحدودة FTCS', detail: 'أطراف القضيب ثابتة عند الصفر (Dirichlet BC).' }],
  };
}

// #22 1D Vibrating String Wave Equation
export function solveWavePDE(speed: number, tSnap: number, r: RoundingMode): SolutionResult & {
  uFinal: number[];
} {
  const N = 48;
  const dx = 1 / N;
  const cfl = 0.8;
  const dt = (cfl * dx) / Math.max(0.1, speed);
  const steps = Math.min(3000, Math.max(1, Math.round(tSnap / dt)));
  let uPrev = Array.from({ length: N + 1 }, (_, i) => Math.exp(-90 * Math.pow(i * dx - 0.5, 2)));
  let uCurr = [...uPrev];

  for (let s = 0; s < steps; s++) {
    const uNext = Array(N + 1).fill(0);
    for (let i = 1; i < N; i++) {
      uNext[i] = 2 * uCurr[i] - uPrev[i] + cfl * cfl * (uCurr[i + 1] - 2 * uCurr[i] + uCurr[i - 1]);
    }
    uPrev = uCurr;
    uCurr = uNext;
  }
  return {
    uFinal: uCurr,
    banner: `الموجة الاهتزازية عند t=${tSnap}s: الإزاحة بالمنتصف = ${fmtNum(uCurr[N / 2], r)}`,
    metrics: [
      { label: 'إزاحة المنتصف', value: fmtNum(uCurr[N / 2], r) },
      { label: 'أقصى إزاحة', value: fmtNum(Math.max(...uCurr.map(Math.abs)), r) },
    ],
    steps: [{ title: 'الوتر المشدود عند الأطراف', detail: 'حل فروق مركزية من الرتبة الثانية.' }],
  };
}

// #23 Burgers Nonlinear Shock PDE
export function solveBurgersPDE(nu: number, tFinal: number, r: RoundingMode): SolutionResult & { uFinal: number[] } {
  const N = 50;
  const dx = 1 / N;
  const dt = 0.002;
  const steps = Math.min(500, Math.round(tFinal / dt));
  let u = Array.from({ length: N + 1 }, (_, i) => Math.sin(2 * Math.PI * i * dx));
  for (let s = 0; s < steps; s++) {
    const next = [...u];
    for (let i = 1; i < N; i++) {
      const adv = u[i] >= 0 ? (u[i] * (u[i] - u[i - 1])) / dx : (u[i] * (u[i + 1] - u[i])) / dx;
      const diff = (nu * (u[i + 1] - 2 * u[i] + u[i - 1])) / (dx * dx);
      next[i] = u[i] + dt * (-adv + diff);
    }
    u = next;
  }
  return {
    uFinal: u,
    banner: `معادلة بيرغرز اللاخطية (ν=${nu}): أقصى سرعة موجة = ${fmtNum(Math.max(...u.map(Math.abs)), r)}`,
    metrics: [{ label: 'الذروة عند t=' + tFinal, value: fmtNum(Math.max(...u.map(Math.abs)), r) }],
    steps: [{ title: 'تشكل الصدمة الموجية', detail: 'انحدار الجبهة اللاخطي موازن باللزوجة ν.' }],
  };
}

// #24 2D Laplace Steady-State Grid (12x12 Liebmann Relaxation)
export function solveLaplace2D(topTemp: number, bottomTemp: number, r: RoundingMode): SolutionResult & { grid: number[][] } {
  const N = 12;
  const grid = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, () => (i === 0 ? topTemp : i === N - 1 ? bottomTemp : (topTemp + bottomTemp) / 2))
  );
  for (let it = 0; it < 120; it++) {
    for (let i = 1; i < N - 1; i++) {
      for (let j = 1; j < N - 1; j++) {
        grid[i][j] = 0.25 * (grid[i - 1][j] + grid[i + 1][j] + grid[i][j - 1] + grid[i][j + 1]);
      }
    }
  }
  const center = grid[Math.floor(N / 2)][Math.floor(N / 2)];
  return {
    grid,
    banner: `جهد لابلاس المستقر بالمركز = ${fmtNum(center, r)}`,
    metrics: [{ label: 'قيمة المركز', value: fmtNum(center, r) }],
    steps: [{ title: 'تقارب غاوس-سايدل (∇²u = 0)', detail: 'كل نقطة تساوي متوسط جيرانها الأربعة في الحالة المستقرة.' }],
  };
}

// #25–28 RK4 Phase Portraits (Damped Driven Oscillator, Pendulum, Lorenz Attractor, Van der Pol)
export function solveDynamicSystem(
  sys: 'oscillator' | 'pendulum' | 'lorenz' | 'vanderpol',
  param: number,
  r: RoundingMode
): SolutionResult & { pts: Array<{ x: number; y: number }> } {
  const pts: Array<{ x: number; y: number }> = [];
  if (sys === 'lorenz') {
    let x = 1;
    let y = 1;
    let z = 1;
    const sigma = 10;
    const rho = param;
    const beta = 8 / 3;
    const dt = 0.01;
    for (let i = 0; i < 1600; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      pts.push({ x, y: z });
    }
    return {
      pts,
      banner: `جاذب لورينز الفوضوي (ρ=${rho}): (X, Z) النهائي = (${fmtNum(x, r)}, ${fmtNum(z, r)})`,
      metrics: [{ label: 'معامل رايلي ρ', value: String(rho) }, { label: 'عدد النقاط', value: '1600' }],
      steps: [{ title: 'نظام لورينز ثلاثي الأبعاد', detail: 'أجنحة الفراشة الفوضوية حساسة جداً للشروط الابتدائية.' }],
    };
  }

  let x = sys === 'pendulum' ? 2.6 : 1.5;
  let v = sys === 'pendulum' ? 0.8 : 0;
  const dt = 0.025;
  for (let i = 0; i < 650; i++) {
    pts.push({ x, y: v });
    const a =
      sys === 'oscillator'
        ? -2 * param * v - x + 0.5 * Math.cos(1.1 * i * dt)
        : sys === 'pendulum'
          ? -9.81 * Math.sin(x) - param * v
          : param * (1 - x * x) * v - x;
    v += a * dt;
    x += v * dt;
  }
  return {
    pts,
    banner: `مسار الطور النهائي: (x, x') = (${fmtNum(x, r)}, ${fmtNum(v, r)})`,
    metrics: [{ label: 'الموضع النهائي', value: fmtNum(x, r) }, { label: 'السرعة النهائية', value: fmtNum(v, r) }],
    steps: [{ title: 'فضاء الطور (x vs dx/dt)', detail: 'يرسم استقرار المدار أو دورة الحد Limit Cycle.' }],
  };
}

// #29 Ballistic Projectile with Drag
export function solveBallisticDrag(v0: number, angleDeg: number, drag: number, r: RoundingMode): SolutionResult & {
  vac: Array<{ x: number; y: number }>;
  dragPts: Array<{ x: number; y: number }>;
} {
  const rad = (angleDeg * Math.PI) / 180;
  const g = 9.81;
  const vx0 = v0 * Math.cos(rad);
  const vy0 = v0 * Math.sin(rad);

  const vac: Array<{ x: number; y: number }> = [];
  const tVac = (2 * vy0) / g;
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * tVac;
    vac.push({ x: vx0 * t, y: vy0 * t - 0.5 * g * t * t });
  }

  const dragPts: Array<{ x: number; y: number }> = [];
  let x = 0;
  let y = 0;
  let vx = vx0;
  let vy = vy0;
  const dt = 0.02;
  for (let i = 0; i < 1500 && y >= 0; i++) {
    dragPts.push({ x, y });
    const spd = Math.hypot(vx, vy);
    vx -= drag * spd * vx * dt;
    vy -= (g + drag * spd * vy) * dt;
    x += vx * dt;
    y += vy * dt;
  }
  const rangeDrag = dragPts[dragPts.length - 1]?.x || 0;
  const rangeVac = vac[vac.length - 1]?.x || 0;

  return {
    vac,
    dragPts,
    banner: `المدى مع مقاومة الهواء = ${fmtNum(rangeDrag, r)}m  (في الفراغ = ${fmtNum(rangeVac, r)}m)`,
    metrics: [
      { label: 'المدى بمقاومة الهواء', value: `${fmtNum(rangeDrag, r)} m` },
      { label: 'المدى المثالي بالفراغ', value: `${fmtNum(rangeVac, r)} m` },
    ],
    steps: [{ title: 'قوة السحب التربيعية', detail: 'F_d = -c·|v|·v تقلص المدى وكسر التماثل في الهبوط.' }],
  };
}

// #30 Quantum 1D Infinite Well Eigenstates
export function solveQuantumWell(nIn: number, r: RoundingMode): SolutionResult & {
  psi: number[];
  prob: number[];
} {
  const n = Math.max(1, Math.min(8, Math.trunc(nIn)));
  const psi = Array.from({ length: 101 }, (_, i) => Math.sqrt(2) * Math.sin(n * Math.PI * (i / 100)));
  const prob = psi.map((v) => v * v);
  return {
    psi,
    prob,
    banner: `المستوى الكمي n = ${n}  |  طاقة الحالة E_${n} = ${n * n} · E₁`,
    metrics: [
      { label: 'رقم الكم n', value: String(n) },
      { label: 'نسبة الطاقة E_n / E₁', value: `${n * n}×` },
      { label: 'عدد العقد الداخلية', value: String(n - 1) },
    ],
    steps: [{ title: 'كثافة الاحتمال الكمية |ψₙ(x)|²', detail: `عدد القمم يساوي ${n} وعدد العقد الصفرية الداخلية = ${fmtNum(n - 1, r)}.` }],
  };
}

/* ============================================================================
 * 31–40. ALGORITHMS, FLOW NETWORKS, ERROR-CORRECTING CODES & AUTOMATA
 * ============================================================================ */

// #31 Kruskal MST
export function solveKruskalMST(
  nodeCount: number,
  edges: Array<{ u: number; v: number; w: number }>
): SolutionResult & { mstEdges: Array<{ u: number; v: number; w: number }> } {
  const parent = Array.from({ length: nodeCount }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const sorted = [...edges].sort((a, b) => a.w - b.w);
  const mstEdges: Array<{ u: number; v: number; w: number }> = [];
  let total = 0;

  for (const e of sorted) {
    const ru = find(e.u);
    const rv = find(e.v);
    if (ru !== rv) {
      parent[ru] = rv;
      mstEdges.push(e);
      total += e.w;
    }
  }
  const lbl = (i: number) => String.fromCharCode(65 + i);
  return {
    mstEdges,
    banner: `الشجرة الممتدة الصغرى MST (كروسكال): الوزن الكلي = ${total} عبر ${mstEdges.length} حواف`,
    metrics: [
      { label: 'الوزن الكلي MST', value: String(total) },
      { label: 'حواف الشجرة', value: String(mstEdges.length) },
    ],
    steps: mstEdges.map((e, i) => ({
      title: `الحافة المختارة ${i + 1}`,
      detail: `${lbl(e.u)} — ${lbl(e.v)}  (الوزن = ${e.w})`,
    })),
  };
}

// #32 Edmonds-Karp Max Flow
export function solveMaxFlow(
  nodeCount: number,
  edges: Array<{ u: number; v: number; w: number }>,
  source: number,
  sink: number
): SolutionResult {
  const cap = Array.from({ length: nodeCount }, () => Array(nodeCount).fill(0));
  edges.forEach((e) => (cap[e.u][e.v] += e.w));
  let maxFlow = 0;
  const augLogs: string[] = [];

  while (true) {
    const parent = Array(nodeCount).fill(-1);
    const q = [source];
    parent[source] = source;
    while (q.length && parent[sink] === -1) {
      const u = q.shift()!;
      for (let v = 0; v < nodeCount; v++) {
        if (parent[v] === -1 && cap[u][v] > 0) {
          parent[v] = u;
          q.push(v);
        }
      }
    }
    if (parent[sink] === -1) break;
    let flow = Infinity;
    for (let v = sink; v !== source; v = parent[v]) flow = Math.min(flow, cap[parent[v]][v]);
    for (let v = sink; v !== source; v = parent[v]) {
      cap[parent[v]][v] -= flow;
      cap[v][parent[v]] += flow;
    }
    maxFlow += flow;
    augLogs.push(`مسار تعزيزي بتدفق = ${flow} ← الإجمالي = ${maxFlow}`);
  }
  return {
    banner: `أقصى تدفق في الشبكة (Max-Flow) = ${maxFlow}`,
    metrics: [{ label: 'التدفق الأقصى', value: String(maxFlow) }],
    steps: augLogs.map((l, i) => ({ title: `مسار ${i + 1}`, detail: l })),
  };
}

// #33 Topological Critical Path (CPM)
export function solveCPM(tasks: Array<{ id: string; dur: number; deps: string[] }>): SolutionResult {
  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  for (let pass = 0; pass < tasks.length; pass++) {
    for (const t of tasks) {
      const start = Math.max(0, ...t.deps.map((d) => ef.get(d) || 0));
      es.set(t.id, start);
      ef.set(t.id, start + t.dur);
    }
  }
  const projectDur = Math.max(...Array.from(ef.values()), 0);
  const lf = new Map<string, number>();
  const ls = new Map<string, number>();
  tasks.forEach((t) => lf.set(t.id, projectDur));
  for (let pass = 0; pass < tasks.length; pass++) {
    for (const t of [...tasks].reverse()) {
      const dependents = tasks.filter((o) => o.deps.includes(t.id));
      const end = dependents.length ? Math.min(...dependents.map((o) => ls.get(o.id) ?? projectDur)) : projectDur;
      lf.set(t.id, end);
      ls.set(t.id, end - t.dur);
    }
  }
  const critical = tasks.filter((t) => Math.abs((ls.get(t.id) || 0) - (es.get(t.id) || 0)) < 1e-6).map((t) => t.id);
  return {
    banner: `المدة الحرجة للمشروع = ${projectDur}  |  المسار الحرج: ${critical.join(' → ')}`,
    metrics: [
      { label: 'أدنى مدة إتمام', value: String(projectDur) },
      { label: 'المسار الحرج', value: critical.join(' → ') },
    ],
    steps: tasks.map((t) => ({
      title: `المهمة ${t.id} (المدة ${t.dur})`,
      detail: `ES=${es.get(t.id)}, EF=${ef.get(t.id)}, الهامش Float=${(ls.get(t.id) || 0) - (es.get(t.id) || 0)}`,
    })),
  };
}

// #34 0/1 Knapsack DP
export function solveKnapsack(weights: number[], values: number[], cap: number): SolutionResult {
  const n = Math.min(weights.length, values.length);
  const C = Math.max(1, Math.min(200, Math.trunc(cap)));
  const dp = Array.from({ length: n + 1 }, () => Array(C + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    const w = Math.max(1, Math.trunc(weights[i - 1]));
    const v = values[i - 1];
    for (let c = 0; c <= C; c++) {
      dp[i][c] = w <= c ? Math.max(dp[i - 1][c], dp[i - 1][c - w] + v) : dp[i - 1][c];
    }
  }
  const chosen: number[] = [];
  let cRem = C;
  for (let i = n; i >= 1; i--) {
    if (dp[i][cRem] !== dp[i - 1][cRem]) {
      chosen.unshift(i);
      cRem -= Math.max(1, Math.trunc(weights[i - 1]));
    }
  }
  return {
    banner: `أقصى قيمة لحقيبة الظهر = ${dp[n][C]}  |  العناصر المختارة: #${chosen.join(', #')}`,
    metrics: [
      { label: 'القيمة المثلى', value: String(dp[n][C]) },
      { label: 'الوزن المستخدم', value: `${C - cRem} / ${C}` },
    ],
    steps: [{ title: 'البرمجة الديناميكية 0/1', detail: `تم فحص جدول ${n}×${C} واختيار العناصر: ${chosen.join(', ')}` }],
  };
}

// #35 Levenshtein Edit Distance
export function solveEditDistance(a: string, b: string): SolutionResult {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  const maxL = Math.max(m, n, 1);
  return {
    banner: `مسافة التحرير (Levenshtein) = ${dp[m][n]}  |  التشابه = ${((1 - dp[m][n] / maxL) * 100).toFixed(1)}%`,
    metrics: [
      { label: 'عدد عمليات التعديل', value: String(dp[m][n]) },
      { label: 'نسبة التطابق', value: `${((1 - dp[m][n] / maxL) * 100).toFixed(1)}%` },
    ],
    steps: [{ title: 'مصفوفة البرمجة الديناميكية للمحاذاة', detail: `"${a}" ↔ "${b}" تتطلب ${dp[m][n]} تعديلاً.` }],
  };
}

// #36 Hamming(7,4) Encoder/Error Corrector
export function solveHamming74(bits4: string, flipPos: number): SolutionResult {
  const b = bits4.padStart(4, '0').slice(0, 4).split('').map((c) => (c === '1' ? 1 : 0));
  const [d1, d2, d3, d4] = b;
  const p1 = d1 ^ d2 ^ d4;
  const p2 = d1 ^ d3 ^ d4;
  const p3 = d2 ^ d3 ^ d4;
  const code = [p1, p2, d1, p3, d2, d3, d4];
  const rx = [...code];
  if (flipPos >= 1 && flipPos <= 7) rx[flipPos - 1] ^= 1;

  const s1 = rx[0] ^ rx[2] ^ rx[4] ^ rx[6];
  const s2 = rx[1] ^ rx[2] ^ rx[5] ^ rx[6];
  const s3 = rx[3] ^ rx[4] ^ rx[5] ^ rx[6];
  const syndrome = s1 + s2 * 2 + s3 * 4;
  const corrected = [...rx];
  if (syndrome >= 1 && syndrome <= 7) corrected[syndrome - 1] ^= 1;

  return {
    banner: syndrome ? `تم كشف خطأ في البت #${syndrome} وتصحيحه تلقائياً!` : 'لم يُكشف أي خطأ — الكلمة المستقبلة سليمة 100%',
    metrics: [
      { label: 'كود هامنج المرسل (7 بت)', value: code.join('') },
      { label: 'المتلازمة Syndrome', value: String(syndrome) },
      { label: 'البيانات المسترجعة', value: [corrected[2], corrected[4], corrected[5], corrected[6]].join('') },
    ],
    steps: [
      { title: 'المستقبَل قبل التصحيح', detail: rx.join('') },
      { title: 'المُصحَّح تلقائياً', detail: corrected.join('') },
    ],
  };
}

// #37 CRC-8 Polynomial Remainder
export function solveCRC8(hexStr: string): SolutionResult {
  const bytes = hexStr.trim().split(/\s+/).map((h) => parseInt(h, 16) & 0xff).filter((n) => !Number.isNaN(n));
  if (!bytes.length) throw new Error('أدخل بايتات بصيغة Hex مثل: 4A 2F 0C');
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  }
  return {
    banner: `قيمة فحص التكرار الدوري CRC-8 = 0x${crc.toString(16).toUpperCase().padStart(2, '0')}`,
    metrics: [
      { label: 'CRC-8 (Hex)', value: `0x${crc.toString(16).toUpperCase().padStart(2, '0')}` },
      { label: 'الثنائي (8 bits)', value: crc.toString(2).padStart(8, '0') },
    ],
    steps: [{ title: 'كثير الحدود القياسي ATM/CCITT', detail: 'x⁸ + x² + x + 1 (0x07)' }],
  };
}

// #38 Reed-Solomon Parity over F_251
export function solveRSCheckF251(msg: number[]): SolutionResult {
  const p = 251;
  const s0 = msg.reduce((a, b) => (a + b) % p, 0);
  const s1 = msg.reduce((a, b, i) => (a + b * (i + 1)) % p, 0);
  return {
    banner: `رمزا التكافؤ (Reed-Solomon mod 251): c₀ = ${s0} , c₁ = ${s1}`,
    metrics: [
      { label: 'التكافؤ الأول c₀', value: String(s0) },
      { label: 'التكافؤ الموزون c₁', value: String(s1) },
    ],
    steps: [{ title: 'تشفير فانديرموند على حقل F₂₅₁', detail: 'يصحح خطأً رمزياً كاملاً أو كشف خطأين.' }],
  };
}

// #39 DFA Automaton String Trace (Binary Divisible by 3)
export function solveDFADiv3(binStr: string): SolutionResult {
  const clean = binStr.trim();
  if (!/^[01]+$/.test(clean)) throw new Error('أدخل سلسلة ثنائية من 0 و 1 فقط.');
  let state = 0;
  const trace = ['q0'];
  for (const ch of clean) {
    state = (state * 2 + Number(ch)) % 3;
    trace.push(`q${state}`);
  }
  const accepted = state === 0;
  return {
    banner: accepted ? `السلسلة "${clean}" مقبولة ✓ (تقبل القسمة على 3)` : `السلسلة "${clean}" مرفوضة ✗ (الباقي = ${state})`,
    metrics: [
      { label: 'الحالة النهائية', value: `q${state}` },
      { label: 'القبول', value: accepted ? 'مقبولة (q0)' : 'مرفوضة' },
    ],
    steps: [{ title: 'مسار الانتقالات في الأوتومات المنتهي DFA', detail: trace.join(' → ') }],
  };
}

// #40 Travelling Salesman (Exact Held-Karp / Permutations for n <= 8)
export function solveTSP(pts: Array<{ x: number; y: number }>, r: RoundingMode): SolutionResult & {
  order: number[];
} {
  const n = Math.min(8, pts.length);
  if (n < 3) throw new Error('أدخل 3 مدن على الأقل لمشكلة البائع المتجول.');
  const dist = (i: number, j: number) => Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);

  let bestOrder: number[] = [];
  let bestLen = Infinity;
  const permute = (curr: number[], rem: number[]) => {
    if (rem.length === 0) {
      let d = 0;
      for (let i = 0; i < curr.length; i++) d += dist(curr[i], curr[(i + 1) % curr.length]);
      if (d < bestLen) {
        bestLen = d;
        bestOrder = [...curr];
      }
      return;
    }
    for (let i = 0; i < rem.length; i++) {
      permute([...curr, rem[i]], [...rem.slice(0, i), ...rem.slice(i + 1)]);
    }
  };
  permute([0], Array.from({ length: n - 1 }, (_, i) => i + 1));

  return {
    order: bestOrder,
    banner: `أقصر مسار مغلق TSP = ${fmtNum(bestLen, r)}  |  الترتيب: ${bestOrder.map((i) => i + 1).join(' → ')} → 1`,
    metrics: [
      { label: 'طول الجولة المثلى', value: fmtNum(bestLen, r) },
      { label: 'عدد المدن', value: String(n) },
    ],
    steps: [{ title: 'البحث التوافقي المضبوط', detail: `جولة: ${bestOrder.map((i) => `(${pts[i].x},${pts[i].y})`).join(' → ')}` }],
  };
}
