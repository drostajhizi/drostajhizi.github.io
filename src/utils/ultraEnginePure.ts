import type { RoundingMode, SolutionResult } from '../types/math';
import { fmtNum } from './mathEngine';

/* ============================================================================
 * 61–70. DEEP PURE MATH, SYMMETRIES, CELLULAR AUTOMATA & CLASSIC PARADOXES
 * ============================================================================ */

// #61 Finite Group Cayley Table (Cyclic Z_n or Dihedral D_n)
export function solveCayleyGroup(type: 'Z' | 'D', nIn: number, r: RoundingMode): SolutionResult & {
  labels: string[];
  table: string[][];
} {
  if (type === 'Z') {
    const n = Math.max(2, Math.min(8, Math.round(nIn)));
    const labels = Array.from({ length: n }, (_, i) => String(i));
    const table: string[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => String((i + j) % n)),
    );
    return {
      labels,
      table,
      banner: `جدول كايلي للزمرة الدائرية (Z_${n}, +): الرتبة = ${n} (زمرة إبدالية)`,
      metrics: [
        { label: 'رتبة الزمرة |G|', value: String(n) },
        { label: 'إبدالية (Abelian)؟', value: 'نعم دائماً' },
        { label: 'عنصر المحايد', value: '0' },
      ],
      steps: [{ title: 'زمرة البواقي الجمعية', detail: `العملية (a + b) mod ${n}.` }],
    };
  }
  const n = Math.max(3, Math.min(5, Math.round(nIn)));
  const labels = [
    ...Array.from({ length: n }, (_, k) => `r${k}`),
    ...Array.from({ length: n }, (_, k) => `s${k}`),
  ];
  // Element encoding: r_k -> (0, k), s_k = r_k * s -> (1, k)
  // (0,a)*(0,b) = (0, (a+b)%n)
  // (0,a)*(1,b) = (1, (a+b)%n)
  // (1,a)*(0,b) = (1, (a-b+n)%n)
  // (1,a)*(1,b) = (0, (a-b+n)%n)
  const size = 2 * n;
  const labelOf = (flip: number, k: number) => `${flip === 0 ? 'r' : 's'}${((k % n) + n) % n}`;
  const table: string[][] = Array.from({ length: size }, (_, row) => {
    const f1 = row < n ? 0 : 1;
    const k1 = row % n;
    return Array.from({ length: size }, (__, col) => {
      const f2 = col < n ? 0 : 1;
      const k2 = col % n;
      const nf = f1 ^ f2;
      const nk = f1 === 0 ? (k1 + k2) % n : (((k1 - k2) % n) + n) % n;
      return labelOf(nf, nk);
    });
  });

  return {
    labels,
    table,
    banner: `زمرة التناظر الثنائي D_${n} (تناظر مضلع من ${n} أضلاع): الرتبة |D_${n}| = ${fmtNum(size, r)}`,
    metrics: [
      { label: 'الرتبة الكلية 2n', value: String(size) },
      { label: 'إبدالية؟', value: 'لا (لـ n ≥ 3)' },
      { label: 'العناصر', value: 'r (دورانات) و s (انعكاسات)' },
    ],
    steps: [{ title: 'توليد جدول كايلي الكامل', detail: 'تركيب الدورانات r_k والانعكاسات s_k يحكم تناظر المضلعات المنتظمة.' }],
  };
}

// #62 Modular Multiplication Cardioid & Nephroid Envelope Geometry
export function solveModularEnvelope(modulusN: number, multM: number): SolutionResult & {
  N: number;
  M: number;
  chords: Array<{ i: number; j: number }>;
} {
  const N = Math.max(12, Math.min(240, Math.round(modulusN)));
  const M = multM;
  const chords: Array<{ i: number; j: number }> = [];
  for (let i = 0; i < N; i++) {
    const j = (i * M) % N;
    chords.push({ i, j });
  }
  const cusps = Math.max(0, Math.abs(M - 1));
  const shapeName =
    Math.abs(M - 2) < 0.05 ? 'منحنى قلبي (Cardioid)' : Math.abs(M - 3) < 0.05 ? 'منحنى كُلوي (Nephroid)' : `غلاف من ${cusps.toFixed(1)} شرفات`;
  return {
    N,
    M,
    chords,
    banner: `جداول الضرب النمطية mod ${N} بمعامل M=${M}: ${shapeName}`,
    metrics: [
      { label: 'عدد النقاط N', value: String(N) },
      { label: 'المضاعف M', value: String(M) },
      { label: 'عدد القمم (Cusps)', value: `|M - 1| ≈ ${cusps.toFixed(1)}` },
    ],
    steps: [{ title: 'وصل كل نقطة i بـ (i × M) mod N', detail: 'تتجمع الأوتار تلقائياً لتشكّل أغلفة منحنيات كاوستيك الضوئية.' }],
  };
}

// #63 Wolfram Elementary 1D Cellular Automata (Rules 0..255)
export function solveWolframCA(ruleIn: number, steps: number, width: number): SolutionResult & {
  grid: number[][];
  density: number;
} {
  const rule = Math.max(0, Math.min(255, Math.round(ruleIn)));
  const W = Math.max(21, Math.min(81, Math.round(width)));
  const T = Math.max(10, Math.min(45, Math.round(steps)));
  const grid: number[][] = [];
  let row = Array<number>(W).fill(0);
  row[Math.floor(W / 2)] = 1;
  grid.push(row);

  let active = 1;
  for (let t = 1; t < T; t++) {
    const next = Array<number>(W).fill(0);
    for (let x = 0; x < W; x++) {
      const l = row[(x - 1 + W) % W];
      const c = row[x];
      const rg = row[(x + 1) % W];
      const idx = (l << 2) | (c << 1) | rg;
      next[x] = (rule >> idx) & 1;
      active += next[x];
    }
    grid.push(next);
    row = next;
  }
  const density = (active / (W * T)) * 100;
  const specialNote =
    rule === 30
      ? 'القاعدة 30 (فوضى عالية ومولّد أرقام عشوائية)'
      : rule === 90
        ? 'القاعدة 90 (مثلث سيربينسكي الكسيري)'
        : rule === 110
          ? 'القاعدة 110 (تامة تورينغ Turing-complete)'
          : `القاعدة #${rule}`;

  return {
    grid,
    density,
    banner: `الأتمت الخلوي أحادي البعد — ${specialNote} | كثافة الخلايا الحية: ${density.toFixed(1)}%`,
    metrics: [
      { label: 'رقم القاعدة', value: `${rule} (${rule.toString(2).padStart(8, '0')})` },
      { label: 'الأجيال المحاكاة', value: String(T) },
      { label: 'كثافة الخلايا الفعالة', value: `${density.toFixed(1)}%` },
    ],
    steps: [{ title: 'تطبيق جدول البحث الثنائي للجار الثلاثي', detail: 'كل خلية تتحدد من حالتها وحالة جاريها الأيمن والأيسر.' }],
  };
}

// #64 Conway's Game of Life Stepper
export function stepConwayLife(board: number[][]): number[][] {
  const rows = board.length;
  const cols = board[0].length;
  const next: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let neighbors = 0;
      for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
          if (di === 0 && dj === 0) continue;
          const ni = (i + di + rows) % rows;
          const nj = (j + dj + cols) % cols;
          neighbors += board[ni][nj];
        }
      }
      if (board[i][j] === 1) {
        next[i][j] = neighbors === 2 || neighbors === 3 ? 1 : 0;
      } else {
        next[i][j] = neighbors === 3 ? 1 : 0;
      }
    }
  }
  return next;
}

export function getLifePreset(name: 'glider' | 'pulsar' | 'rpentomino', size = 20): number[][] {
  const g: number[][] = Array.from({ length: size }, () => Array<number>(size).fill(0));
  const mid = Math.floor(size / 2);
  if (name === 'glider') {
    const pts = [[1, 2], [2, 3], [3, 1], [3, 2], [3, 3]];
    pts.forEach(([r, c]) => {
      if (r < size && c < size) g[r][c] = 1;
    });
  } else if (name === 'rpentomino') {
    const pts = [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]];
    pts.forEach(([r, c]) => {
      g[mid - 1 + r][mid - 1 + c] = 1;
    });
  } else {
    // Lightweight spaceship / blinker cluster
    const pts = [[-2, -2], [-2, -1], [-2, 0], [0, 2], [1, 2], [2, 2], [-1, 3], [0, -3], [1, -3]];
    pts.forEach(([r, c]) => {
      g[mid + r][mid + c] = 1;
    });
  }
  return g;
}

// #65 Sudoku Backtracking Solver (4x4 & 9x9)
export function solveSudokuGrid(gridIn: number[][]): SolutionResult & { solved: number[][]; backtracks: number } {
  const N = gridIn.length;
  const box = Math.round(Math.sqrt(N));
  if (box * box !== N) throw new Error('حجم الشبكة يجب أن يكون 4×4 أو 9×9.');
  const grid = gridIn.map((row) => [...row]);
  let backtracks = 0;

  const isValid = (r: number, c: number, val: number) => {
    for (let k = 0; k < N; k++) {
      if (grid[r][k] === val || grid[k][c] === val) return false;
    }
    const br = Math.floor(r / box) * box;
    const bc = Math.floor(c / box) * box;
    for (let i = 0; i < box; i++) {
      for (let j = 0; j < box; j++) {
        if (grid[br + i][bc + j] === val) return false;
      }
    }
    return true;
  };

  // Validate initial board has no conflicts
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const v = grid[i][j];
      if (v !== 0) {
        grid[i][j] = 0;
        if (!isValid(i, j, v)) {
          grid[i][j] = v;
          throw new Error(`تعارض في الرقم ${v} عند الصف ${i + 1} العمود ${j + 1}.`);
        }
        grid[i][j] = v;
      }
    }
  }

  const bt = (): boolean => {
    let bestR = -1;
    let bestC = -1;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (grid[i][j] === 0) {
          bestR = i;
          bestC = j;
          break;
        }
      }
      if (bestR !== -1) break;
    }
    if (bestR === -1) return true;
    for (let val = 1; val <= N; val++) {
      if (isValid(bestR, bestC, val)) {
        grid[bestR][bestC] = val;
        if (bt()) return true;
        grid[bestR][bestC] = 0;
        backtracks++;
      }
    }
    return false;
  };

  const ok = bt();
  if (!ok) throw new Error('هذه اللوحة مستحيلة الحل.');
  return {
    solved: grid,
    backtracks,
    banner: `تم حل سودوكو ${N}×${N} بالكامل (${backtracks} تراجعاً في البحث Backtracking)`,
    metrics: [
      { label: 'الأبعاد', value: `${N}×${N}` },
      { label: 'عمليات التراجع (Backtracks)', value: String(backtracks) },
    ],
    steps: [{ title: 'خوارزمية التراجع المنطقي (Constraint Satisfaction)', detail: 'تجريب القيم الممكنة مع فحص الصف والعمود والمربع الفرعي.' }],
  };
}

// #66 Nim & Sprague-Grundy Nimber Analyzer
export function solveNimGame(piles: number[]): SolutionResult {
  if (piles.length === 0) throw new Error('أدخل أكوام لعبة نيم.');
  let xorSum = 0;
  for (const p of piles) xorSum ^= Math.max(0, Math.round(p));
  const winningMove =
    xorSum === 0
      ? 'الوضع خاسر (P-position): أي نقلة تتيح للخصم الفوز مع اللعب المثالي'
      : (() => {
          for (let i = 0; i < piles.length; i++) {
            const target = piles[i] ^ xorSum;
            if (target < piles[i]) {
              return `انزع ${piles[i] - target} من الكومة #${i + 1} (لتصبح ${target})`;
            }
          }
          return '';
        })();

  return {
    banner: `مجموع نيم (Nim-Sum XOR) = ${xorSum}  |  ${xorSum > 0 ? 'موضع رابح للاعب الأول' : 'موضع خاسر للاعب الأول'}`,
    metrics: [
      { label: 'مجموع XOR (⊕)', value: `${xorSum} (${xorSum.toString(2)})` },
      { label: 'النقلة المثالية', value: winningMove },
    ],
    steps: [
      { title: 'مبرهنة بوتون / سبراغ-غروندي', detail: 'اللاعب الأول يملك استراتيجية فوز حتمية إذا وفقط إذا كان XOR الأكوام لا يساوي 0.' },
    ],
  };
}

// #67 Farey Sequence F_n & Ford Circles
export function solveFareyAndFord(nIn: number): SolutionResult & {
  seq: Array<{ p: number; q: number; val: number; radius: number }>;
} {
  const n = Math.max(1, Math.min(18, Math.round(nIn)));
  const seq: Array<{ p: number; q: number; val: number; radius: number }> = [];
  let a = 0;
  let b = 1;
  let c = 1;
  let d = n;
  seq.push({ p: a, q: b, val: 0, radius: 0.5 });
  while (c <= n) {
    const k = Math.floor((n + b) / d);
    const nextC = k * c - a;
    const nextD = k * d - b;
    seq.push({ p: c, q: d, val: c / d, radius: 1 / (2 * d * d) });
    a = c;
    b = d;
    c = nextC;
    d = nextD;
  }

  return {
    seq,
    banner: `متتالية فاري F_${n}: تحتوي على ${seq.length} كسراً غير قابل للاختزال (دوائر فورد متماسة)`,
    metrics: [
      { label: 'عدد الكسور |F_n|', value: String(seq.length) },
      { label: 'نصف قطر دائرة فورد عند 1/2', value: '1/8 = 0.125' },
    ],
    steps: [
      {
        title: 'الكسور المرتبة في F_n',
        detail: seq.slice(0, 22).map((s) => `${s.p}/${s.q}`).join(' , ') + (seq.length > 22 ? ' ...' : ''),
      },
    ],
  };
}

// #68 Magic Square Builder (Odd n=3,5,7,9 & Doubly-Even n=4,8)
export function buildMagicSquare(nIn: number): SolutionResult & { square: number[][]; magicSum: number } {
  const n = Math.max(3, Math.min(9, Math.round(nIn)));
  if (n % 2 === 0 && n % 4 !== 0) throw new Error('النسخة تدعم المربعات الفردية (3,5,7,9) ومضاعفات الأربعة (4,8).');
  const sq: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));

  if (n % 2 === 1) {
    // Siamese method
    let r = 0;
    let c = Math.floor(n / 2);
    for (let num = 1; num <= n * n; num++) {
      sq[r][c] = num;
      const nr = (r - 1 + n) % n;
      const nc = (c + 1) % n;
      if (sq[nr][nc] !== 0) r = (r + 1) % n;
      else {
        r = nr;
        c = nc;
      }
    }
  } else {
    // Doubly even n=4 or 8
    let num = 1;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const bi = i % 4;
        const bj = j % 4;
        const diag = bi === bj || bi + bj === 3;
        sq[i][j] = diag ? n * n + 1 - num : num;
        num++;
      }
    }
  }
  const magicSum = (n * (n * n + 1)) / 2;

  return {
    square: sq,
    magicSum,
    banner: `مربع سحري ${n}×${n}: الثابت السحري (مجموع كل صف وعمود وقطر) = ${magicSum}`,
    metrics: [
      { label: 'الرتبة n×n', value: `${n}×${n}` },
      { label: 'الثابت السحري M', value: String(magicSum) },
    ],
    steps: [{ title: 'صيغة الثابت السحري', detail: `M = n(n² + 1)/2 = ${magicSum}.` }],
  };
}

// #69 Probability Paradoxes: Birthday Paradox, Monty Hall & St. Petersburg
export function solveProbabilityParadox(
  mode: 'birthday' | 'monty' | 'stpetersburg',
  param: number,
  r: RoundingMode,
): SolutionResult {
  if (mode === 'birthday') {
    const n = Math.max(1, Math.min(100, Math.round(param)));
    let pDistinct = 1;
    for (let i = 0; i < n; i++) pDistinct *= (365 - i) / 365;
    const pMatch = 1 - pDistinct;
    return {
      banner: `مفارقة عيد الميلاد (n=${n} شخصاً): احتمال تطابق شخصين على الأقل = ${fmtNum(pMatch * 100, r)}%`,
      metrics: [
        { label: 'احتمال التطابق P(match)', value: `${fmtNum(pMatch * 100, r)}%` },
        { label: 'عدد الأزواج الممكنة', value: String((n * (n - 1)) / 2) },
        { label: 'عتبة الـ 50%', value: 'n = 23 شخصاً فقط' },
      ],
      steps: [{ title: 'المتمم الرياضي', detail: 'P = 1 - ∏(365-k)/365 ينمو سريعاً لأن عدد الأزواج ينمو تربيعياً n(n-1)/2.' }],
    };
  }
  if (mode === 'monty') {
    const doors = Math.max(3, Math.min(100, Math.round(param)));
    const pStay = 1 / doors;
    // Host opens all but 1 other door => switching wins whenever initial choice was wrong
    const pSwitch = (doors - 1) / doors;
    return {
      banner: `مشكلة مونتي هول (${doors} أبواب): الفوز عند التبديل = ${fmtNum(pSwitch * 100, r)}% مقابل ${fmtNum(pStay * 100, r)}% عند البقاء`,
      metrics: [
        { label: 'احتمال الفوز عند التبديل', value: `${fmtNum(pSwitch * 100, r)}%` },
        { label: 'احتمال الفوز عند البقاء', value: `${fmtNum(pStay * 100, r)}%` },
      ],
      steps: [{ title: 'قاعدة بايز للمعلومات الشرطية', detail: 'فتح المذيع للأبواب الفارغة يركّز كل احتمال (N-1)/N في الباب المتبقي.' }],
    };
  }
  const trials = Math.max(100, Math.min(20000, Math.round(param)));
  let sum = 0;
  let maxWin = 0;
  for (let i = 0; i < trials; i++) {
    let k = 1;
    while (Math.random() < 0.5) k++;
    const win = Math.pow(2, k);
    sum += win;
    if (win > maxWin) maxWin = win;
  }
  const avg = sum / trials;
  return {
    banner: `مفارقة سانت بطرسبرغ (${trials} محاولة): متوسط الربح العيّني = ${fmtNum(avg, r)} (التوقع النظري = ∞)`,
    metrics: [
      { label: 'المتوسط التجريبي للربح', value: fmtNum(avg, r) },
      { label: 'أكبر جائزة ظهرت', value: String(maxWin) },
      { label: 'القيمة المتوقعة النظرية', value: '∑ 2^k · (1/2)^k = ∞' },
    ],
    steps: [{ title: 'لعبة التوقع اللانهائي', detail: 'رغم أن التوقع النظري لا نهائي، يفضل الناس دفع رسوم محدودة فقط (المنفعة اللوغاريتمية لبرنولي).' }],
  };
}

// #70 Benford's Law First-Digit Anomaly Analyzer
export function solveBenfordLaw(numbers: number[], r: RoundingMode): SolutionResult & {
  observed: number[];
  expected: number[];
  chi2: number;
} {
  const counts = Array<number>(9).fill(0);
  let total = 0;
  for (const val of numbers) {
    const abs = Math.abs(val);
    if (abs <= 0 || !Number.isFinite(abs)) continue;
    const str = abs.toExponential(8);
    const first = Number(str[0]);
    if (first >= 1 && first <= 9) {
      counts[first - 1]++;
      total++;
    }
  }
  if (total < 5) throw new Error('أدخل 5 أرقام غير صفرية على الأقل لفحص قانون بنفورد.');
  const expected = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)));
  const observed = counts.map((c) => c / total);
  let chi2 = 0;
  for (let i = 0; i < 9; i++) {
    const eCount = expected[i] * total;
    chi2 += ((counts[i] - eCount) ** 2) / eCount;
  }
  // Critical value df=8 at alpha=0.05 is 15.507
  const conforms = chi2 < 15.507;

  return {
    observed,
    expected,
    chi2,
    banner: `قانون بنفورد (${total} رقماً): إحصائية مربع كاي χ² = ${fmtNum(chi2, r)} — ${conforms ? 'البيانات طبيعية ومتوافقة' : 'انحراف شاذ محتمل (χ² > 15.51)'}`,
    metrics: [
      { label: 'إحصائية χ² (df=8)', value: fmtNum(chi2, r) },
      { label: 'التوافق مع بنفورد (α=0.05)', value: conforms ? 'متوافق (طبيعي)' : 'غير متوافق (شذوذ)' },
      { label: 'نسبة الرقم 1 الملحوظة / النظرية', value: `${fmtNum(observed[0] * 100, r)}% / 30.1%` },
    ],
    steps: [
      { title: 'توزيع الرقم الأول P(d) = log₁₀(1 + 1/d)', detail: 'يُستخدم في التدقيق المالي وكشف التزوير الإحصائي في الفواتير والبيانات الطبيعية.' },
    ],
  };
}
