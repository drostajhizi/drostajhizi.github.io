import type { AngleMode, RoundingMode, Shape2DType, Solid3DType, SolutionResult, TrigMode } from '../types/math';
import { fmtNum, trigCos, trigCot, trigCsc, trigSec, trigSin, trigTan } from './mathEngine';

/* ============================================================================
 * 2D SHAPES ENGINE (ALL 10 SHAPES)
 * ============================================================================ */

export interface Shape2DInputs {
  a: number;
  b: number;
  c: number;
  n: number;
  angle: number;
}

export function calculate2DShapeResult(
  type: Shape2DType,
  inp: Shape2DInputs,
  r: RoundingMode
): SolutionResult {
  const { a, b, c, n, angle } = inp;

  switch (type) {
    case 'triangle_sss': {
      if (a + b <= c || a + c <= b || b + c <= a || a <= 0 || b <= 0 || c <= 0) {
        throw new Error('أطوال الأضلاع لا تحقق متباينة المثلث (مجموع أي ضلعين يجب أن يكون أكبر من الثالث).');
      }
      const p = a + b + c;
      const s = p / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const A = (Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))) * 180) / Math.PI;
      const B = (Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)))) * 180) / Math.PI;
      const C = 180 - A - B;
      const inRadius = area / s;
      const circumRadius = (a * b * c) / (4 * area);
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(p, r)}  |  الزوايا: ${fmtNum(A, r)}°, ${fmtNum(B, r)}°, ${fmtNum(C, r)}°`,
        metrics: [
          { label: 'المساحة (هيرون)', value: fmtNum(area, r) },
          { label: 'المحيط', value: fmtNum(p, r) },
          { label: 'نصف القطر الداخلي r', value: fmtNum(inRadius, r) },
          { label: 'نصف القطر المحيط R', value: fmtNum(circumRadius, r) },
        ],
        steps: [
          { title: 'نصف المحيط (صيغة هيرون)', detail: `s = (a + b + c) / 2 = ${fmtNum(s, r)}` },
          { title: 'المساحة', detail: `Area = √[s(s-a)(s-b)(s-c)] = ${fmtNum(area, r)}` },
          { title: 'الزوايا الداخلية (قانون جيب التمام)', detail: `∠A = ${fmtNum(A, r)}° | ∠B = ${fmtNum(B, r)}° | ∠C = ${fmtNum(C, r)}° (المجموع = 180°)` },
        ],
      };
    }

    case 'triangle_bh': {
      const area = 0.5 * a * b;
      const hyp = Math.hypot(a, b);
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  الوتر (إذا كان قائماً) = ${fmtNum(hyp, r)}`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'القاعدة', value: fmtNum(a, r) },
          { label: 'الارتفاع', value: fmtNum(b, r) },
        ],
        steps: [
          { title: 'قانون مساحة المثلث', detail: `Area = ½ × القاعدة × الارتفاع = 0.5 × ${a} × ${b} = ${fmtNum(area, r)}` },
          { title: 'في حالة المثلث القائم', detail: `الوتر = √(${a}² + ${b}²) = ${fmtNum(hyp, r)} ، المحيط = ${fmtNum(a + b + hyp, r)}` },
        ],
      };
    }

    case 'circle': {
      const area = Math.PI * a * a;
      const circ = 2 * Math.PI * a;
      const sectorArea = (angle / 360) * area;
      const arcLen = (angle / 360) * circ;
      return {
        banner: `مساحة الدائرة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(circ, r)}  |  مساحة القطاع (${angle}°) = ${fmtNum(sectorArea, r)}`,
        metrics: [
          { label: 'مساحة الدائرة', value: fmtNum(area, r) },
          { label: 'المحيط (2πr)', value: fmtNum(circ, r) },
          { label: 'مساحة القطاع', value: fmtNum(sectorArea, r) },
          { label: 'طول القوس', value: fmtNum(arcLen, r) },
        ],
        steps: [
          { title: 'مساحة ومحيط الدائرة الكاملة', detail: `Area = πr² = ${fmtNum(area, r)} | C = 2πr = ${fmtNum(circ, r)}` },
          { title: `القطاع الدائري بزاوية ${angle}°`, detail: `مساحة القطاع = (${angle}/360) × πr² = ${fmtNum(sectorArea, r)} | طول القوس = ${fmtNum(arcLen, r)}` },
        ],
      };
    }

    case 'rectangle': {
      const area = a * b;
      const peri = 2 * (a + b);
      const diag = Math.hypot(a, b);
      const diagAngle = (Math.atan2(b, a) * 180) / Math.PI;
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(peri, r)}  |  القطر = ${fmtNum(diag, r)}`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'المحيط', value: fmtNum(peri, r) },
          { label: 'طول القطر', value: fmtNum(diag, r) },
          { label: 'زاوية القطر', value: `${fmtNum(diagAngle, r)}°` },
        ],
        steps: [
          { title: 'المساحة والمحيط', detail: `Area = ${a} × ${b} = ${fmtNum(area, r)} | P = 2(${a} + ${b}) = ${fmtNum(peri, r)}` },
          { title: 'القطر والزوايا', detail: `d = √(a² + b²) = ${fmtNum(diag, r)} | جميع الزوايا الداخلية = 90°` },
        ],
      };
    }

    case 'square': {
      const area = a * a;
      const peri = 4 * a;
      const diag = a * Math.SQRT2;
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(peri, r)}  |  القطر = ${fmtNum(diag, r)}`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'المحيط', value: fmtNum(peri, r) },
          { label: 'القطر (a√2)', value: fmtNum(diag, r) },
        ],
        steps: [
          { title: 'المساحة والمحيط', detail: `Area = a² = ${fmtNum(area, r)} | P = 4a = ${fmtNum(peri, r)}` },
          { title: 'القطر والزوايا', detail: `d = a√2 = ${fmtNum(diag, r)} | الزاوية الداخلية = 90°` },
        ],
      };
    }

    case 'trapezoid': {
      const area = 0.5 * (a + b) * c;
      const midBase = 0.5 * (a + b);
      const leg = Math.hypot((b - a) / 2, c);
      const isoPeri = a + b + 2 * leg;
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  القاعدة المتوسطة = ${fmtNum(midBase, r)}`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'القاعدة المتوسطة', value: fmtNum(midBase, r) },
          { label: 'المحيط (متساوي الساقين)', value: fmtNum(isoPeri, r) },
        ],
        steps: [
          { title: 'مساحة شبه المنحرف', detail: `Area = ½(a + b) × h = 0.5 × (${a} + ${b}) × ${c} = ${fmtNum(area, r)}` },
          { title: 'القاعدة المتوسطة ومجموع الزوايا', detail: `القاعدة المتوسطة = ${fmtNum(midBase, r)} | مجموع الزوايا الداخلية = 360°` },
        ],
      };
    }

    case 'rhombus': {
      // a = d1, b = d2
      const area = 0.5 * a * b;
      const side = Math.hypot(a / 2, b / 2);
      const peri = 4 * side;
      const alpha = (2 * Math.atan2(a, b) * 180) / Math.PI;
      const beta = 180 - alpha;
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  طول الضلع = ${fmtNum(side, r)}  |  المحيط = ${fmtNum(peri, r)}`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'طول الضلع', value: fmtNum(side, r) },
          { label: 'المحيط', value: fmtNum(peri, r) },
          { label: 'الزاويتان', value: `${fmtNum(alpha, r)}° / ${fmtNum(beta, r)}°` },
        ],
        steps: [
          { title: 'مساحة المعين بدلالة القطرين', detail: `Area = ½ × d₁ × d₂ = 0.5 × ${a} × ${b} = ${fmtNum(area, r)}` },
          { title: 'طول الضلع والمحيط', detail: `s = √((d₁/2)² + (d₂/2)²) = ${fmtNum(side, r)} | P = 4s = ${fmtNum(peri, r)}` },
          { title: 'الزوايا الداخلية', detail: `α = ${fmtNum(alpha, r)}° ، β = ${fmtNum(beta, r)}°` },
        ],
      };
    }

    case 'parallelogram': {
      if (a <= 0 || b <= 0 || angle <= 0 || angle >= 180) {
        throw new Error('الأضلاع يجب أن تكون موجبة والزاوية المحصورة بين 0° و 180°.');
      }
      const sinA = trigSin(angle, 'DEG');
      const cosA = trigCos(angle, 'DEG');
      const area = a * b * sinA;
      const peri = 2 * (a + b);
      const d1 = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * cosA));
      const d2 = Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * cosA));
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  المحيط = ${fmtNum(peri, r)}  |  الزاوية المكملة = ${fmtNum(180 - angle, r)}°`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'المحيط', value: fmtNum(peri, r) },
          { label: 'القطر الأصغر', value: fmtNum(d1, r) },
          { label: 'القطر الأكبر', value: fmtNum(d2, r) },
        ],
        steps: [
          { title: 'المساحة بالضلعين والزاوية المحصورة', detail: `Area = a × b × sin(${angle}°) = ${fmtNum(area, r)}` },
          { title: 'طولا القطرين والمحيط', detail: `d₁ = ${fmtNum(d1, r)} ، d₂ = ${fmtNum(d2, r)} | المحيط = ${fmtNum(peri, r)}` },
        ],
      };
    }

    case 'polygon': {
      const sides = Math.max(3, Math.round(n));
      const peri = sides * a;
      const tanHalf = trigTan(180 / sides, 'DEG');
      const apothem = a / (2 * tanHalf);
      const area = 0.5 * peri * apothem;
      const sumInterior = (sides - 2) * 180;
      const interiorAngle = sumInterior / sides;
      const exteriorAngle = 360 / sides;
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  الزاوية الداخلية = ${fmtNum(interiorAngle, r)}°  |  الخارجية = ${fmtNum(exteriorAngle, r)}°`,
        metrics: [
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: 'المحيط', value: fmtNum(peri, r) },
          { label: 'العامد (Apothem)', value: fmtNum(apothem, r) },
          { label: 'مجموع الزوايا', value: `${sumInterior}°` },
        ],
        steps: [
          { title: `حساب العامد لمضلع منتظم ذي ${sides} أضلاع`, detail: `r = a / (2·tan(π/${sides})) = ${fmtNum(apothem, r)}` },
          { title: 'المساحة والمحيط', detail: `P = ${sides} × ${a} = ${fmtNum(peri, r)} | Area = ½ × P × r = ${fmtNum(area, r)}` },
          { title: 'الزوايا الداخلية والخارجية', detail: `الداخلية = ${fmtNum(interiorAngle, r)}° | الخارجية = ${fmtNum(exteriorAngle, r)}° | المجموع = ${sumInterior}°` },
        ],
      };
    }

    case 'ellipse': {
      const area = Math.PI * a * b;
      // Ramanujan approximation for ellipse perimeter
      const h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
      const peri = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
      const major = Math.max(a, b);
      const minor = Math.min(a, b);
      const ecc = Math.sqrt(1 - (minor * minor) / (major * major));
      return {
        banner: `المساحة = ${fmtNum(area, r)}  |  المحيط (رامانوجان) ≈ ${fmtNum(peri, r)}  |  الاختلاف المركزي e = ${fmtNum(ecc, r)}`,
        metrics: [
          { label: 'المساحة (πab)', value: fmtNum(area, r) },
          { label: 'المحيط التقريبي', value: fmtNum(peri, r) },
          { label: 'الاختلاف المركزي e', value: fmtNum(ecc, r) },
        ],
        steps: [
          { title: 'مساحة القطع الناقص', detail: `Area = π × a × b = π × ${a} × ${b} = ${fmtNum(area, r)}` },
          { title: 'محيط رامانوجان والاختلاف المركزي', detail: `C ≈ ${fmtNum(peri, r)} | e = √(1 - b²/a²) = ${fmtNum(ecc, r)}` },
        ],
      };
    }
  }
}

export function draw2DShapeCanvas(
  canvas: HTMLCanvasElement,
  type: Shape2DType,
  inp: Shape2DInputs,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 440;
  const h = canvas.clientHeight || 340;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = isDark ? '#080E1C' : '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  // Blueprint grid
  ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const cx = w / 2;
  const cy = h / 2;
  const stroke = isDark ? '#38BDF8' : '#0284C7';
  const fill = isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)';
  const labelColor = isDark ? '#E2E8F0' : '#0F172A';

  ctx.strokeStyle = stroke;
  ctx.fillStyle = fill;
  ctx.lineWidth = 2.5;
  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';

  const drawLabel = (text: string, x: number, y: number) => {
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.9)';
    const metrics = ctx.measureText(text);
    ctx.fillRect(x - metrics.width / 2 - 5, y - 10, metrics.width + 10, 18);
    ctx.fillStyle = labelColor;
    ctx.fillText(text, x, y + 3);
    ctx.restore();
  };

  if (type === 'circle') {
    const r = Math.min(w, h) * 0.34;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sector highlight
    const angRad = (Math.min(360, Math.max(0, inp.angle)) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, 0, -angRad, true);
    ctx.closePath();
    ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(5, 150, 105, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#10B981';
    ctx.stroke();

    // Radius line
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r, cy);
    ctx.strokeStyle = stroke;
    ctx.stroke();
    drawLabel(`r = ${inp.a}`, cx + r / 2, cy + 16);
    drawLabel(`θ = ${inp.angle}°`, cx + 38, cy - 16);
  } else if (type === 'ellipse') {
    const maxV = Math.max(inp.a, inp.b, 1);
    const rx = (inp.a / maxV) * Math.min(w, h) * 0.38;
    const ry = (inp.b / maxV) * Math.min(w, h) * 0.38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawLabel(`a = ${inp.a}`, cx + rx / 2, cy + 16);
    drawLabel(`b = ${inp.b}`, cx, cy - ry / 2);
  } else if (type === 'rectangle' || type === 'square') {
    const bw = type === 'square' ? inp.a : inp.a;
    const bh = type === 'square' ? inp.a : inp.b;
    const maxDim = Math.max(bw, bh, 1);
    const rw = (bw / maxDim) * Math.min(w * 0.62, 240);
    const rh = (bh / maxDim) * Math.min(h * 0.62, 200);
    ctx.beginPath();
    ctx.rect(cx - rw / 2, cy - rh / 2, rw, rh);
    ctx.fill();
    ctx.stroke();
    // Diagonal dashed
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(cx - rw / 2, cy + rh / 2);
    ctx.lineTo(cx + rw / 2, cy - rh / 2);
    ctx.stroke();
    ctx.restore();
    drawLabel(`a = ${bw}`, cx, cy + rh / 2 + 18);
    drawLabel(`b = ${bh}`, cx - rw / 2 - 28, cy);
  } else if (type === 'triangle_sss' || type === 'triangle_bh') {
    const pts = [
      [cx - 105, cy + 75],
      [cx + 105, cy + 75],
      [cx - 15, cy - 85],
    ];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (type === 'triangle_bh') {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(pts[2][0], pts[2][1]);
      ctx.lineTo(pts[2][0], pts[0][1]);
      ctx.stroke();
      ctx.restore();
      drawLabel(`b = ${inp.a}`, cx, cy + 94);
      drawLabel(`h = ${inp.b}`, pts[2][0] + 28, cy);
    } else {
      drawLabel(`c = ${inp.c}`, cx, cy + 94);
      drawLabel(`a = ${inp.a}`, cx + 62, cy - 8);
      drawLabel(`b = ${inp.b}`, cx - 72, cy - 8);
    }
  } else if (type === 'trapezoid') {
    const maxB = Math.max(inp.a, inp.b, 1);
    const topW = (inp.a / maxB) * 190;
    const botW = (inp.b / maxB) * 190;
    const hh = 130;
    ctx.beginPath();
    ctx.moveTo(cx - topW / 2, cy - hh / 2);
    ctx.lineTo(cx + topW / 2, cy - hh / 2);
    ctx.lineTo(cx + botW / 2, cy + hh / 2);
    ctx.lineTo(cx - botW / 2, cy + hh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawLabel(`a = ${inp.a}`, cx, cy - hh / 2 - 14);
    drawLabel(`b = ${inp.b}`, cx, cy + hh / 2 + 18);
    drawLabel(`h = ${inp.c}`, cx, cy);
  } else if (type === 'rhombus') {
    const maxD = Math.max(inp.a, inp.b, 1);
    const rx = (inp.a / maxD) * 115;
    const ry = (inp.b / maxD) * 105;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy);
    ctx.lineTo(cx + rx, cy);
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx, cy + ry);
    ctx.stroke();
    ctx.restore();
    drawLabel(`d₁ = ${inp.a}`, cx + rx / 2, cy + 16);
    drawLabel(`d₂ = ${inp.b}`, cx + 28, cy - ry / 2);
  } else if (type === 'parallelogram') {
    const skew = Math.cos((inp.angle * Math.PI) / 180) * 65;
    const rw = 150;
    const rh = 110;
    ctx.beginPath();
    ctx.moveTo(cx - rw / 2 + skew, cy - rh / 2);
    ctx.lineTo(cx + rw / 2 + skew, cy - rh / 2);
    ctx.lineTo(cx + rw / 2 - skew, cy + rh / 2);
    ctx.lineTo(cx - rw / 2 - skew, cy + rh / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawLabel(`a = ${inp.a}`, cx, cy + rh / 2 + 18);
    drawLabel(`θ = ${inp.angle}°`, cx - rw / 2 - skew + 30, cy + rh / 2 - 14);
  } else if (type === 'polygon') {
    const sides = Math.max(3, Math.min(20, Math.round(inp.n)));
    const rad = Math.min(w, h) * 0.34;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const th = (2 * Math.PI * i) / sides - Math.PI / 2;
      const px = cx + rad * Math.cos(th);
      const py = cy + rad * Math.sin(th);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawLabel(`n = ${sides} | a = ${inp.a}`, cx, cy + rad + 22);
  }
}

/* ============================================================================
 * TRIGONOMETRY & UNIT CIRCLE ENGINE (ALL 5 MODES)
 * ============================================================================ */

export function solveTrigMode(
  mode: TrigMode,
  v1: number,
  v2: number,
  v3: number,
  r: RoundingMode,
  angleMode: AngleMode = 'DEG'
): SolutionResult {
  const fmtTrig = (val: number) => (Number.isFinite(val) ? fmtNum(val, r) : 'غير معرف');

  switch (mode) {
    case 'ratios': {
      if (!Number.isFinite(v1)) {
        throw new Error('أدخل قيمة صالحة للزاوية.');
      }
      const deg = angleMode === 'DEG' ? v1 : (v1 * 180) / Math.PI;
      const rad = angleMode === 'RAD' ? v1 : (v1 * Math.PI) / 180;
      const s = trigSin(v1, angleMode);
      const c = trigCos(v1, angleMode);
      const t = trigTan(v1, angleMode);
      const csc = trigCsc(v1, angleMode);
      const sec = trigSec(v1, angleMode);
      const cot = trigCot(v1, angleMode);

      let normDeg = ((deg % 360) + 360) % 360;
      if (Math.abs(normDeg - 360) < 1e-9 || Math.abs(normDeg) < 1e-9) normDeg = 0;

      let quadrant: string;
      if (Math.abs(normDeg) < 1e-9) {
        quadrant = 'زاوية ربعية على محور +X (0°)';
      } else if (Math.abs(normDeg - 90) < 1e-9) {
        quadrant = 'زاوية ربعية على محور +Y (90°)';
      } else if (Math.abs(normDeg - 180) < 1e-9) {
        quadrant = 'زاوية ربعية على محور -X (180°)';
      } else if (Math.abs(normDeg - 270) < 1e-9) {
        quadrant = 'زاوية ربعية على محور -Y (270°)';
      } else if (normDeg < 90) {
        quadrant = 'الربع الأول (+, +)';
      } else if (normDeg < 180) {
        quadrant = 'الربع الثاني (-, +)';
      } else if (normDeg < 270) {
        quadrant = 'الربع الثالث (-, -)';
      } else {
        quadrant = 'الربع الرابع (+, -)';
      }

      const angleLabel = angleMode === 'DEG' ? `${fmtNum(v1, r)}°` : `${fmtNum(v1, r)} rad`;

      return {
        banner: `sin(${angleLabel})=${fmtTrig(s)} | cos=${fmtTrig(c)} | tan=${fmtTrig(t)}`,
        metrics: [
          { label: 'sin(θ)', value: fmtTrig(s) },
          { label: 'cos(θ)', value: fmtTrig(c) },
          { label: 'tan(θ) = sin/cos', value: fmtTrig(t) },
          { label: 'csc(θ) = 1/sin', value: fmtTrig(csc) },
          { label: 'sec(θ) = 1/cos', value: fmtTrig(sec) },
          { label: 'cot(θ) = cos/sin', value: fmtTrig(cot) },
        ],
        steps: [
          {
            title: 'تحويل الزاوية وتحديد الربع',
            detail: `${fmtNum(deg, r)}° = ${fmtNum(rad, r)} rad (${fmtNum(deg / 180, r)}π) — ${quadrant}`,
          },
          {
            title: 'الدوال المثلثية الأساسية',
            detail: `sin = ${fmtTrig(s)} ، cos = ${fmtTrig(c)} ، tan = ${fmtTrig(t)}`,
          },
          {
            title: 'الدوال المثلثية المقلوبة',
            detail: `csc = ${fmtTrig(csc)} ، sec = ${fmtTrig(sec)} ، cot = ${fmtTrig(cot)}`,
          },
          {
            title: 'تحقق المتطابقة الفيثاغورية',
            detail: `sin²(θ) + cos²(θ) = ${fmtNum(s * s + c * c, r)}`,
          },
        ],
      };
    }

    case 'inverse': {
      if (!Number.isFinite(v1)) {
        throw new Error('أدخل قيمة عددية صالحة.');
      }
      const formatRadExact = (radVal: number) => {
        const cleanRad = Math.abs(radVal) < 1e-12 ? 0 : radVal;
        if (cleanRad === 0) return '0 rad';
        for (const denom of [1, 2, 3, 4, 6]) {
          const mult = Math.round((cleanRad * denom) / Math.PI);
          if (mult !== 0 && Math.abs(cleanRad - (mult * Math.PI) / denom) < 1e-10) {
            const numPart = mult === 1 ? 'π' : mult === -1 ? '-π' : `${mult}π`;
            const piStr = denom === 1 ? numPart : `${numPart}/${denom}`;
            return `${fmtNum(cleanRad, r)} rad (${piStr})`;
          }
        }
        return `${fmtNum(cleanRad, r)} rad`;
      };
      const snapAngle = (radVal: number) => {
        if (!Number.isFinite(radVal)) return null;
        const degVal = (radVal * 180) / Math.PI;
        const nearest = Math.round(degVal);
        const cleanDeg = Math.abs(degVal - nearest) < 1e-12 ? nearest : Math.abs(degVal) < 1e-12 ? 0 : degVal;
        return angleMode === 'DEG' ? `${fmtNum(cleanDeg, r)}°` : formatRadExact(radVal);
      };

      const clampedUnit =
        Math.abs(v1) <= 1 ? v1 : Math.abs(v1) <= 1 + 1e-12 ? Math.sign(v1) : NaN;
      const asinStr = Number.isFinite(clampedUnit) ? snapAngle(Math.asin(clampedUnit))! : 'خارج المجال (|x| ≤ 1)';
      const acosStr = Number.isFinite(clampedUnit) ? snapAngle(Math.acos(clampedUnit))! : 'خارج المجال (|x| ≤ 1)';
      const atanStr = snapAngle(Math.atan(v1))!;
      const acscStr =
        Math.abs(v1) >= 1 - 1e-12
          ? snapAngle(Math.asin(Math.max(-1, Math.min(1, 1 / v1))))!
          : 'خارج المجال (|x| ≥ 1)';
      const asecStr =
        Math.abs(v1) >= 1 - 1e-12
          ? snapAngle(Math.acos(Math.max(-1, Math.min(1, 1 / v1))))!
          : 'خارج المجال (|x| ≥ 1)';
      const acotRad = Math.abs(v1) < 1e-12 ? Math.PI / 2 : v1 > 0 ? Math.atan(1 / v1) : Math.atan(1 / v1) + Math.PI;
      const acotStr = snapAngle(acotRad)!;

      const banner = Number.isFinite(clampedUnit)
        ? `sin⁻¹(${fmtNum(v1, r)}) = ${asinStr} | cos⁻¹(${fmtNum(v1, r)}) = ${acosStr} | tan⁻¹(${fmtNum(v1, r)}) = ${atanStr}`
        : `tan⁻¹(${fmtNum(v1, r)}) = ${atanStr} | csc⁻¹(${fmtNum(v1, r)}) = ${acscStr} | sec⁻¹(${fmtNum(v1, r)}) = ${asecStr}`;

      return {
        banner,
        metrics: [
          { label: 'sin⁻¹(x)', value: asinStr },
          { label: 'cos⁻¹(x)', value: acosStr },
          { label: 'tan⁻¹(x)', value: atanStr },
          { label: 'csc⁻¹(x)', value: acscStr },
          { label: 'sec⁻¹(x)', value: asecStr },
          { label: 'cot⁻¹(x)', value: acotStr },
        ],
        steps: [
          { title: 'الدوال العكسية الأساسية', detail: `sin⁻¹(${v1}) = ${asinStr} | cos⁻¹(${v1}) = ${acosStr} | tan⁻¹(${v1}) = ${atanStr}` },
          { title: 'الدوال العكسية المقلوبة', detail: `csc⁻¹(${v1}) = ${acscStr} | sec⁻¹(${v1}) = ${asecStr} | cot⁻¹(${v1}) = ${acotStr}` },
          { title: 'ملاحظة المجال', detail: 'sin⁻¹ و cos⁻¹ معرفتان على [-1, 1]، و csc⁻¹ و sec⁻¹ على |x| ≥ 1، بينما tan⁻¹ و cot⁻¹ معرفتان على ℝ.' },
        ],
      };
    }

    case 'law_cos': {
      // a = v1, b = v2, angle C = v3
      if (v1 <= 0 || v2 <= 0 || v3 <= 0 || v3 >= 180) {
        throw new Error('الأضلاع يجب أن تكون موجبة والزاوية C محصورة بين 0° و 180°.');
      }
      const cosC = trigCos(v3, 'DEG');
      const sinC = trigSin(v3, 'DEG');
      const c2 = v1 * v1 + v2 * v2 - 2 * v1 * v2 * cosC;
      if (c2 <= 0) throw new Error('المدخلات لا تكون مثلثاً صالحاً.');
      const sideC = Math.sqrt(c2);
      const angA = (Math.acos(Math.max(-1, Math.min(1, (v2 * v2 + sideC * sideC - v1 * v1) / (2 * v2 * sideC)))) * 180) / Math.PI;
      const angB = 180 - v3 - angA;
      const area = 0.5 * v1 * v2 * sinC;
      return {
        banner: `الضلع المقابل c = ${fmtNum(sideC, r)} | ∠A = ${fmtNum(angA, r)}° | ∠B = ${fmtNum(angB, r)}°`,
        metrics: [
          { label: 'الضلع c', value: fmtNum(sideC, r) },
          { label: 'المساحة', value: fmtNum(area, r) },
          { label: '∠A', value: `${fmtNum(angA, r)}°` },
          { label: '∠B', value: `${fmtNum(angB, r)}°` },
        ],
        steps: [
          { title: 'تطبيق قانون جيب التمام', detail: `c² = a² + b² - 2ab·cos(C) = ${v1}² + ${v2}² - 2(${v1})(${v2})cos(${v3}°) = ${fmtNum(c2, r)}` },
          { title: 'طول الضلع الثالث', detail: `c = √${fmtNum(c2, r)} = ${fmtNum(sideC, r)}` },
          { title: 'باقي الزوايا والمساحة', detail: `∠A = ${fmtNum(angA, r)}° ، ∠B = ${fmtNum(angB, r)}° ، المساحة = ${fmtNum(area, r)}` },
        ],
      };
    }

    case 'law_sin': {
      // side a = v1, angle A = v2, angle B = v3
      if (v1 <= 0) throw new Error('طول الضلع a يجب أن يكون موجباً أكبر من الصفر.');
      if (v2 + v3 >= 180 || v2 <= 0 || v3 <= 0) throw new Error('مجموع الزاويتين يجب أن يكون موجباً وأقل من 180°.');
      const angC = 180 - v2 - v3;
      const sinA = trigSin(v2, 'DEG');
      const sinB = trigSin(v3, 'DEG');
      const sinC = trigSin(angC, 'DEG');
      const ratio = v1 / sinA;
      const sideB = ratio * sinB;
      const sideC = ratio * sinC;
      const area = 0.5 * v1 * sideB * sinC;
      const circumR = ratio / 2;
      return {
        banner: `b = ${fmtNum(sideB, r)} | c = ${fmtNum(sideC, r)} | ∠C = ${fmtNum(angC, r)}°`,
        metrics: [
          { label: 'الضلع b', value: fmtNum(sideB, r) },
          { label: 'الضلع c', value: fmtNum(sideC, r) },
          { label: 'الزاوية C', value: `${fmtNum(angC, r)}°` },
          { label: 'المساحة / R', value: `${fmtNum(area, r)} (R=${fmtNum(circumR, r)})` },
        ],
        steps: [
          { title: 'إيجاد الزاوية الثالثة', detail: `∠C = 180° - (${v2}° + ${v3}°) = ${fmtNum(angC, r)}°` },
          { title: 'نسبة قانون الجيوب الثابتة', detail: `a / sin(A) = 2R = ${fmtNum(ratio, r)}` },
          { title: 'الضلعان المجهولان والمساحة', detail: `b = ${fmtNum(sideB, r)} ، c = ${fmtNum(sideC, r)} ، المساحة = ${fmtNum(area, r)}` },
        ],
      };
    }

    case 'pythagoras': {
      // leg a = v1, leg b = v2
      if (v1 <= 0 || v2 <= 0) throw new Error('طولا الضلعين القائمين يجب أن يكونا أكبر من الصفر.');
      const hyp = Math.hypot(v1, v2);
      const angA = (Math.atan2(v1, v2) * 180) / Math.PI;
      const angB = 90 - angA;
      return {
        banner: `الوتر c = ${fmtNum(hyp, r)} | ∠A = ${fmtNum(angA, r)}° | ∠B = ${fmtNum(angB, r)}°`,
        metrics: [
          { label: 'الوتر c', value: fmtNum(hyp, r) },
          { label: 'المساحة', value: fmtNum(0.5 * v1 * v2, r) },
          { label: 'المحيط', value: fmtNum(v1 + v2 + hyp, r) },
          { label: 'الزاويتان الحادتان', value: `${fmtNum(angA, r)}° / ${fmtNum(angB, r)}°` },
        ],
        steps: [
          { title: 'نظرية فيثاغورس', detail: `c = √(a² + b²) = √(${v1}² + ${v2}²) = ${fmtNum(hyp, r)}` },
          { title: 'الزاويتان الحادتان', detail: `∠A = arctan(${v1}/${v2}) = ${fmtNum(angA, r)}° ، ∠B = ${fmtNum(angB, r)}°` },
        ],
      };
    }

    case 'deg_rad': {
      // v1 = degrees -> rad, v2 = radians -> deg
      const toRad = (v1 * Math.PI) / 180;
      const toDeg = (v2 * 180) / Math.PI;
      const dmsSign = toDeg < 0 ? '-' : '';
      const absDeg = Math.abs(toDeg);
      let degInt = Math.floor(absDeg);
      const minFloat = (absDeg - degInt) * 60;
      let minInt = Math.floor(minFloat);
      let sec = Number(((minFloat - minInt) * 60).toFixed(2));
      if (sec >= 60) {
        sec = 0;
        minInt += 1;
      }
      if (minInt >= 60) {
        minInt = 0;
        degInt += 1;
      }
      return {
        banner: `${v1}° = ${fmtNum(toRad, r)} rad  |  ${v2} rad = ${fmtNum(toDeg, r)}°`,
        metrics: [
          { label: `${v1}° بالراديان`, value: `${fmtNum(toRad, r)} rad` },
          { label: `${v2} rad بالدرجات`, value: `${fmtNum(toDeg, r)}°` },
          { label: 'نسبة π', value: `${fmtNum(v1 / 180, r)}π` },
        ],
        steps: [
          { title: 'من الدرجات إلى الراديان', detail: `${v1}° × (π / 180) = ${fmtNum(toRad, r)} rad (${fmtNum(v1 / 180, r)}π)` },
          { title: 'من الراديان إلى الدرجات (DMS)', detail: `${v2} rad × (180 / π) = ${fmtNum(toDeg, r)}° (${dmsSign}${degInt}° ${minInt}' ${sec}")` },
        ],
      };
    }
  }
}

export function drawUnitCircleCanvas(
  canvas: HTMLCanvasElement,
  angleDeg: number,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 380;
  const h = canvas.clientHeight || 320;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = isDark ? '#080E1C' : '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.36;

  // Axes
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(20, cy);
  ctx.lineTo(w - 20, cy);
  ctx.moveTo(cx, 20);
  ctx.lineTo(cx, h - 20);
  ctx.stroke();

  // Unit circle
  ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.45)' : 'rgba(2,132,199,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  const cosVal = trigCos(angleDeg, 'DEG');
  const sinVal = trigSin(angleDeg, 'DEG');
  const px = cx + R * cosVal;
  const py = cy - R * sinVal;

  // Angle arc (clamped cleanly so 360° draws full wedge instead of vanishing)
  let normDeg = ((angleDeg % 360) + 360) % 360;
  if (angleDeg !== 0 && Math.abs(angleDeg % 360) < 1e-9) {
    normDeg = 360;
  }
  const arcRad = (normDeg * Math.PI) / 180;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  if (normDeg >= 360) {
    ctx.arc(cx, cy, R * 0.28, 0, Math.PI * 2);
  } else {
    ctx.arc(cx, cy, R * 0.28, 0, -arcRad, true);
  }
  ctx.closePath();
  ctx.fill();

  // cos projection (X)
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, cy);
  ctx.stroke();

  // sin projection (Y)
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  // Radius vector
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  // Point on unit circle
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(px, py, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const cLbl = Math.abs(cosVal) < 1e-6 ? 0 : cosVal;
  const sLbl = Math.abs(sinVal) < 1e-6 ? 0 : sinVal;
  ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  const labelText = `(${cLbl.toFixed(2)}, ${sLbl.toFixed(2)})`;
  const textX = Math.min(w - 108, Math.max(12, px + (cosVal >= 0 ? 8 : -96)));
  const textY = Math.min(h - 14, Math.max(22, py + (sinVal >= 0 ? -10 : 18)));
  ctx.fillText(labelText, textX, textY);
}

/* ============================================================================
 * 3D SOLIDS GEOMETRY ENGINE (ALL 6 SOLIDS WITH INTERACTIVE 3D PROJECTION)
 * ============================================================================ */

export function calculate3DSolidResult(
  type: Solid3DType,
  a: number,
  b: number,
  c: number,
  r: RoundingMode
): SolutionResult {
  switch (type) {
    case 'cube': {
      const vol = a * a * a;
      const lat = 4 * a * a;
      const tot = 6 * a * a;
      const diag = a * Math.sqrt(3);
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  المساحة الكلية = ${fmtNum(tot, r)}  |  القطر الفراغي = ${fmtNum(diag, r)}`,
        metrics: [
          { label: 'الحجم V = a³', value: fmtNum(vol, r) },
          { label: 'المساحة الجانبية', value: fmtNum(lat, r) },
          { label: 'المساحة الكلية', value: fmtNum(tot, r) },
          { label: 'القطر الفراغي', value: fmtNum(diag, r) },
        ],
        steps: [
          { title: 'الحجم', detail: `V = a³ = ${a}³ = ${fmtNum(vol, r)}` },
          { title: 'المساحة الجانبية والكلية', detail: `الجانبية = 4a² = ${fmtNum(lat, r)} | الكلية = 6a² = ${fmtNum(tot, r)}` },
          { title: 'القطر الفراغي للمكعب', detail: `D = a√3 = ${fmtNum(diag, r)}` },
        ],
      };
    }

    case 'box': {
      const vol = a * b * c;
      const lat = 2 * c * (a + b);
      const tot = 2 * (a * b + b * c + a * c);
      const diag = Math.sqrt(a * a + b * b + c * c);
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  المساحة الكلية = ${fmtNum(tot, r)}  |  القطر = ${fmtNum(diag, r)}`,
        metrics: [
          { label: 'الحجم (l×w×h)', value: fmtNum(vol, r) },
          { label: 'المساحة الجانبية', value: fmtNum(lat, r) },
          { label: 'المساحة الكلية', value: fmtNum(tot, r) },
          { label: 'القطر الفراغي', value: fmtNum(diag, r) },
        ],
        steps: [
          { title: 'الحجم', detail: `V = ${a} × ${b} × ${c} = ${fmtNum(vol, r)}` },
          { title: 'المساحة الجانبية والكلية', detail: `الجانبية = ${fmtNum(lat, r)} | الكلية = 2(lw + wh + lh) = ${fmtNum(tot, r)}` },
        ],
      };
    }

    case 'sphere': {
      const vol = (4 / 3) * Math.PI * a * a * a;
      const area = 4 * Math.PI * a * a;
      const greatCirc = 2 * Math.PI * a;
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  المساحة السطحية = ${fmtNum(area, r)}`,
        metrics: [
          { label: 'الحجم (4/3)πr³', value: fmtNum(vol, r) },
          { label: 'المساحة (4πr²)', value: fmtNum(area, r) },
          { label: 'محيط الدائرة العظمى', value: fmtNum(greatCirc, r) },
        ],
        steps: [
          { title: 'حجم الكرة', detail: `V = (4/3)πr³ = (4/3)π(${a})³ = ${fmtNum(vol, r)}` },
          { title: 'المساحة السطحية', detail: `A = 4πr² = 4π(${a})² = ${fmtNum(area, r)}` },
        ],
      };
    }

    case 'cylinder': {
      // a = radius, b = height
      const vol = Math.PI * a * a * b;
      const lat = 2 * Math.PI * a * b;
      const tot = lat + 2 * Math.PI * a * a;
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  المساحة الجانبية = ${fmtNum(lat, r)}  |  الكلية = ${fmtNum(tot, r)}`,
        metrics: [
          { label: 'الحجم (πr²h)', value: fmtNum(vol, r) },
          { label: 'المساحة الجانبية', value: fmtNum(lat, r) },
          { label: 'المساحة الكلية', value: fmtNum(tot, r) },
        ],
        steps: [
          { title: 'حجم الأسطوانة', detail: `V = πr²h = π(${a})²(${b}) = ${fmtNum(vol, r)}` },
          { title: 'المساحة الجانبية والكلية', detail: `الجانبية = 2πrh = ${fmtNum(lat, r)} | الكلية = 2πr(r + h) = ${fmtNum(tot, r)}` },
        ],
      };
    }

    case 'cone': {
      // a = radius, b = height
      const slant = Math.hypot(a, b);
      const vol = (1 / 3) * Math.PI * a * a * b;
      const lat = Math.PI * a * slant;
      const tot = lat + Math.PI * a * a;
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  الراسم l = ${fmtNum(slant, r)}  |  المساحة الكلية = ${fmtNum(tot, r)}`,
        metrics: [
          { label: 'الحجم (1/3)πr²h', value: fmtNum(vol, r) },
          { label: 'الراسم l', value: fmtNum(slant, r) },
          { label: 'المساحة الجانبية', value: fmtNum(lat, r) },
          { label: 'المساحة الكلية', value: fmtNum(tot, r) },
        ],
        steps: [
          { title: 'طول الراسم (Slant Height)', detail: `l = √(r² + h²) = √(${a}² + ${b}²) = ${fmtNum(slant, r)}` },
          { title: 'الحجم والمساحات', detail: `V = ${fmtNum(vol, r)} | الجانبية = πrl = ${fmtNum(lat, r)} | الكلية = ${fmtNum(tot, r)}` },
        ],
      };
    }

    case 'pyramid': {
      // Square pyramid: a = base side, b = height
      const baseArea = a * a;
      const slant = Math.hypot(a / 2, b);
      const vol = (1 / 3) * baseArea * b;
      const lat = 2 * a * slant;
      const tot = baseArea + lat;
      return {
        banner: `الحجم = ${fmtNum(vol, r)}  |  الارتفاع الجانبي = ${fmtNum(slant, r)}  |  المساحة الكلية = ${fmtNum(tot, r)}`,
        metrics: [
          { label: 'الحجم (1/3)a²h', value: fmtNum(vol, r) },
          { label: 'الارتفاع الجانبي', value: fmtNum(slant, r) },
          { label: 'المساحة الجانبية', value: fmtNum(lat, r) },
          { label: 'المساحة الكلية', value: fmtNum(tot, r) },
        ],
        steps: [
          { title: 'الارتفاع الجانبي للوجه المثلثي', detail: `l = √((a/2)² + h²) = ${fmtNum(slant, r)}` },
          { title: 'الحجم والمساحات', detail: `V = (1/3)a²h = ${fmtNum(vol, r)} | الجانبية = 2al = ${fmtNum(lat, r)} | الكلية = ${fmtNum(tot, r)}` },
        ],
      };
    }
  }
}

export function draw3DSolidCanvas(
  canvas: HTMLCanvasElement,
  type: Solid3DType,
  rotX: number,
  rotY: number,
  a: number,
  b: number,
  c: number,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 440;
  const h = canvas.clientHeight || 360;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = isDark ? '#070C18' : '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);

  const project = (x: number, y: number, z: number): [number, number, number] => {
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const fov = 420;
    const scale = fov / (fov + z2 + 120);
    return [cx + x1 * scale, cy + y2 * scale, z2];
  };

  const drawEdge = (p1: [number, number, number], p2: [number, number, number], color?: string) => {
    ctx.strokeStyle = color || (isDark ? '#38BDF8' : '#0284C7');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.stroke();
  };

  if (type === 'cube' || type === 'box') {
    const maxV = type === 'cube' ? Math.max(a, 1) : Math.max(a, b, c, 1);
    const sx = ((type === 'cube' ? a : a) / maxV) * 85;
    const sy = ((type === 'cube' ? a : c) / maxV) * 85;
    const sz = ((type === 'cube' ? a : b) / maxV) * 85;
    const verts = [
      [-sx, -sy, -sz], [sx, -sy, -sz], [sx, sy, -sz], [-sx, sy, -sz],
      [-sx, -sy, sz], [sx, -sy, sz], [sx, sy, sz], [-sx, sy, sz],
    ].map(([x, y, z]) => project(x, y, z));

    const faces = [
      [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
      [2, 3, 7, 6], [0, 3, 7, 4], [1, 2, 6, 5],
    ];
    const sortedFaces = faces
      .map((f) => ({ f, z: f.reduce((s, idx) => s + verts[idx][2], 0) / 4 }))
      .sort((u, v) => v.z - u.z);

    for (const { f } of sortedFaces) {
      ctx.beginPath();
      ctx.moveTo(verts[f[0]][0], verts[f[0]][1]);
      for (let i = 1; i < f.length; i++) ctx.lineTo(verts[f[i]][0], verts[f[i]][1]);
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#38BDF8' : '#0284C7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (type === 'sphere') {
    const R = 95;
    // Latitudes & longitudes wireframe sphere
    for (let lat = -60; lat <= 60; lat += 30) {
      const lr = (lat * Math.PI) / 180;
      const rRing = R * Math.cos(lr);
      const yRing = R * Math.sin(lr);
      ctx.beginPath();
      for (let lon = 0; lon <= 360; lon += 12) {
        const lnr = (lon * Math.PI) / 180;
        const p = project(rRing * Math.cos(lnr), yRing, rRing * Math.sin(lnr));
        if (lon === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(2, 132, 199, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (let lon = 0; lon < 180; lon += 30) {
      const lnr = (lon * Math.PI) / 180;
      ctx.beginPath();
      for (let lat = 0; lat <= 360; lat += 12) {
        const lr = (lat * Math.PI) / 180;
        const p = project(R * Math.cos(lr) * Math.cos(lnr), R * Math.sin(lr), R * Math.cos(lr) * Math.sin(lnr));
        if (lat === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.strokeStyle = isDark ? 'rgba(16, 185, 129, 0.45)' : 'rgba(5, 150, 105, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else if (type === 'cylinder') {
    const maxV = Math.max(a, b, 1);
    const R = Math.max(36, (a / maxV) * 80);
    const H = Math.max(45, (b / maxV) * 90);
    const steps = 28;
    const topPts: Array<[number, number, number]> = [];
    const botPts: Array<[number, number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const th = (2 * Math.PI * i) / steps;
      topPts.push(project(R * Math.cos(th), -H, R * Math.sin(th)));
      botPts.push(project(R * Math.cos(th), H, R * Math.sin(th)));
    }
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)';
    ctx.strokeStyle = isDark ? '#38BDF8' : '#0284C7';
    ctx.lineWidth = 2;

    for (const ring of [topPts, botPts]) {
      ctx.beginPath();
      ring.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i < steps; i += 4) {
      drawEdge(topPts[i], botPts[i]);
    }
  } else if (type === 'cone') {
    const maxV = Math.max(a, b, 1);
    const R = Math.max(38, (a / maxV) * 85);
    const H = Math.max(50, (b / maxV) * 95);
    const apex = project(0, -H, 0);
    const steps = 28;
    const basePts: Array<[number, number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const th = (2 * Math.PI * i) / steps;
      basePts.push(project(R * Math.cos(th), H, R * Math.sin(th)));
    }
    ctx.beginPath();
    basePts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.14)';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#38BDF8' : '#0284C7';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < steps; i += 4) {
      drawEdge(apex, basePts[i]);
    }
  } else if (type === 'pyramid') {
    const maxV = Math.max(a, b, 1);
    const S = Math.max(42, (a / maxV) * 85);
    const H = Math.max(50, (b / maxV) * 95);
    const apex = project(0, -H, 0);
    const base = [
      project(-S, H, -S),
      project(S, H, -S),
      project(S, H, S),
      project(-S, H, S),
    ];
    ctx.fillStyle = isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.13)';
    ctx.strokeStyle = isDark ? '#38BDF8' : '#0284C7';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      ctx.beginPath();
      ctx.moveTo(apex[0], apex[1]);
      ctx.lineTo(base[i][0], base[i][1]);
      ctx.lineTo(base[next][0], base[next][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}
