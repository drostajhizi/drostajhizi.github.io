import type { DiagramColor, DiagramElement, DiagramPayload } from '../types/math';

const PALETTE: Record<DiagramColor, { stroke: string; fill: string; text: string }> = {
  sky: { stroke: '#38bdf8', fill: 'rgba(56, 189, 248, 0.16)', text: '#7dd3fc' },
  emerald: { stroke: '#34d399', fill: 'rgba(52, 211, 153, 0.16)', text: '#6ee7b7' },
  amber: { stroke: '#fbbf24', fill: 'rgba(251, 191, 36, 0.16)', text: '#fde68a' },
  rose: { stroke: '#fb7185', fill: 'rgba(251, 113, 133, 0.16)', text: '#fda4af' },
  violet: { stroke: '#a78bfa', fill: 'rgba(167, 139, 250, 0.16)', text: '#c4b5fd' },
  slate: { stroke: '#94a3b8', fill: 'rgba(148, 163, 184, 0.14)', text: '#e2e8f0' },
};

const VALID_COLORS = new Set<DiagramColor>(['sky', 'emerald', 'amber', 'rose', 'violet', 'slate']);
const VALID_TYPES = new Set<DiagramElement['type']>([
  'point',
  'segment',
  'polygon',
  'circle',
  'vector',
  'rect',
  'curve',
  'label',
  'bar',
]);

function finiteOr(v: unknown, fallback: number, min = -1e4, max = 1e4): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function safeText(v: unknown, maxLen: number): string {
  if (typeof v !== 'string') return '';
  let out = '';
  for (let i = 0; i < v.length; i += 1) {
    const code = v.charCodeAt(i);
    if (code >= 32 && code !== 127) out += v[i];
  }
  return out.trim().slice(0, maxLen);
}

export function isSafeDiagramPayload(raw: unknown): DiagramPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.elements)) return null;

  const xMin = finiteOr(r.xMin, -10);
  let xMax = finiteOr(r.xMax, 10);
  if (xMax <= xMin) xMax = xMin + 10;

  const yMin = finiteOr(r.yMin, -10);
  let yMax = finiteOr(r.yMax, 10);
  if (yMax <= yMin) yMax = yMin + 10;

  const elements: DiagramElement[] = [];
  for (const item of r.elements.slice(0, 40)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const e = item as Record<string, unknown>;
    if (typeof e.type !== 'string' || !VALID_TYPES.has(e.type as DiagramElement['type'])) continue;

    const color: DiagramColor =
      typeof e.color === 'string' && VALID_COLORS.has(e.color as DiagramColor)
        ? (e.color as DiagramColor)
        : 'sky';

    const cleanEl: DiagramElement = {
      type: e.type as DiagramElement['type'],
      x: typeof e.x === 'number' && Number.isFinite(e.x) ? finiteOr(e.x, 0) : undefined,
      y: typeof e.y === 'number' && Number.isFinite(e.y) ? finiteOr(e.y, 0) : undefined,
      x2: typeof e.x2 === 'number' && Number.isFinite(e.x2) ? finiteOr(e.x2, 0) : undefined,
      y2: typeof e.y2 === 'number' && Number.isFinite(e.y2) ? finiteOr(e.y2, 0) : undefined,
      r: typeof e.r === 'number' && Number.isFinite(e.r) ? finiteOr(e.r, 1, 0.01, 1e4) : undefined,
      w: typeof e.w === 'number' && Number.isFinite(e.w) ? finiteOr(e.w, 1, -1e4, 1e4) : undefined,
      h: typeof e.h === 'number' && Number.isFinite(e.h) ? finiteOr(e.h, 1, -1e4, 1e4) : undefined,
      label: safeText(e.label, 80) || undefined,
      color,
      dashed: Boolean(e.dashed),
      filled: Boolean(e.filled),
    };

    if (Array.isArray(e.points)) {
      cleanEl.points = e.points
        .slice(0, 24)
        .filter((p): p is { x: number; y: number } =>
          Boolean(p) &&
          typeof p === 'object' &&
          typeof (p as { x?: unknown }).x === 'number' &&
          typeof (p as { y?: unknown }).y === 'number' &&
          Number.isFinite((p as { x: number }).x) &&
          Number.isFinite((p as { y: number }).y)
        )
        .map((p) => ({ x: finiteOr(p.x, 0), y: finiteOr(p.y, 0) }));
    }

    if (Array.isArray(e.samples)) {
      cleanEl.samples = e.samples
        .slice(0, 80)
        .filter((p): p is { x: number; y: number } =>
          Boolean(p) &&
          typeof p === 'object' &&
          typeof (p as { x?: unknown }).x === 'number' &&
          typeof (p as { y?: unknown }).y === 'number' &&
          Number.isFinite((p as { x: number }).x) &&
          Number.isFinite((p as { y: number }).y)
        )
        .map((p) => ({ x: finiteOr(p.x, 0), y: finiteOr(p.y, 0) }));
    }

    elements.push(cleanEl);
  }

  if (elements.length === 0) return null;

  return {
    title: safeText(r.title, 100) || 'رسم توضيحي للمسألة',
    subtitle: safeText(r.subtitle, 140) || undefined,
    showGrid: r.showGrid !== false,
    showAxes: r.showAxes !== false,
    xMin,
    xMax,
    yMin,
    yMax,
    elements,
  };
}

function niceStep(range: number): number {
  const rough = range / 8;
  const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1e-6))));
  const norm = rough / pow10;
  if (norm < 1.5) return 1 * pow10;
  if (norm < 3) return 2 * pow10;
  if (norm < 7) return 5 * pow10;
  return 10 * pow10;
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  headLen = 11
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawLabelPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = 'center'
) {
  ctx.save();
  ctx.font = '600 13px "IBM Plex Mono", "Cairo", sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const metrics = ctx.measureText(text);
  const padX = 6;
  const boxW = metrics.width + padX * 2;
  const boxH = 22;
  const bx = align === 'center' ? x - boxW / 2 : align === 'left' ? x - padX : x - boxW + padX;
  const by = y - boxH / 2;

  ctx.fillStyle = 'rgba(7, 11, 20, 0.84)';
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

export function renderDiagramToPng(spec: DiagramPayload): string | null {
  try {
    const W = 760;
    const H = 480;
    const canvas = document.createElement('canvas');
    canvas.width = W * 2;
    canvas.height = H * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(2, 2);

    // Background
    ctx.fillStyle = '#070D19';
    ctx.fillRect(0, 0, W, H);

    // Subtle blueprint frame
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    // Header
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(spec.title, W - 28, 22);

    if (spec.subtitle) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 12px "Cairo", "IBM Plex Mono", sans-serif';
      ctx.fillText(spec.subtitle, W - 28, 48);
    }

    // Plot area with aspect-aware scaling when axes represent geometry
    const padLeft = 52;
    const padRight = 38;
    const padTop = spec.subtitle ? 78 : 60;
    const padBottom = 42;
    const plotW = W - padLeft - padRight;
    const plotH = H - padTop - padBottom;

    const xSpan = spec.xMax - spec.xMin;
    const ySpan = spec.yMax - spec.yMin;
    const hasCircle = spec.elements.some((el) => el.type === 'circle');

    let scaleX = plotW / xSpan;
    let scaleY = plotH / ySpan;
    let offsetX = padLeft;
    let offsetY = padTop;

    if (hasCircle) {
      const unified = Math.min(scaleX, scaleY);
      scaleX = unified;
      scaleY = unified;
      offsetX = padLeft + (plotW - xSpan * unified) / 2;
      offsetY = padTop + (plotH - ySpan * unified) / 2;
    }

    const toPxX = (x: number) => offsetX + (x - spec.xMin) * scaleX;
    const toPxY = (y: number) => offsetY + (spec.yMax - y) * scaleY;

    // Grid
    if (spec.showGrid) {
      const xStep = niceStep(xSpan);
      const yStep = niceStep(ySpan);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;

      for (let gx = Math.ceil(spec.xMin / xStep) * xStep; gx <= spec.xMax; gx += xStep) {
        const px = toPxX(gx);
        ctx.beginPath();
        ctx.moveTo(px, padTop);
        ctx.lineTo(px, padTop + plotH);
        ctx.stroke();
      }
      for (let gy = Math.ceil(spec.yMin / yStep) * yStep; gy <= spec.yMax; gy += yStep) {
        const py = toPxY(gy);
        ctx.beginPath();
        ctx.moveTo(padLeft, py);
        ctx.lineTo(padLeft + plotW, py);
        ctx.stroke();
      }
    }

    // Axes
    if (spec.showAxes) {
      const xStep = niceStep(xSpan);
      const yStep = niceStep(ySpan);
      const axisY = spec.yMin <= 0 && spec.yMax >= 0 ? toPxY(0) : padTop + plotH;
      const axisX = spec.xMin <= 0 && spec.xMax >= 0 ? toPxX(0) : padLeft;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padLeft, axisY);
      ctx.lineTo(padLeft + plotW, axisY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(axisX, padTop + plotH);
      ctx.lineTo(axisX, padTop);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let gx = Math.ceil(spec.xMin / xStep) * xStep; gx <= spec.xMax; gx += xStep) {
        if (Math.abs(gx) < 1e-6 && spec.yMin <= 0 && spec.yMax >= 0) continue;
        const px = toPxX(gx);
        ctx.fillText(Number(gx.toFixed(2)).toString(), px, Math.min(H - 22, axisY + 5));
      }

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let gy = Math.ceil(spec.yMin / yStep) * yStep; gy <= spec.yMax; gy += yStep) {
        if (Math.abs(gy) < 1e-6 && spec.xMin <= 0 && spec.xMax >= 0) continue;
        const py = toPxY(gy);
        ctx.fillText(Number(gy.toFixed(2)).toString(), Math.max(46, axisX - 6), py);
      }
    }

    // Clip shapes strictly inside plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft - 6, padTop - 6, plotW + 12, plotH + 12);
    ctx.clip();

    // Render filled/area elements first
    for (const el of spec.elements) {
      const col = PALETTE[el.color || 'sky'];
      ctx.setLineDash(el.dashed ? [6, 5] : []);
      ctx.lineWidth = 2.2;

      if (el.type === 'polygon' && el.points && el.points.length >= 3) {
        ctx.beginPath();
        el.points.forEach((pt, idx) => {
          const px = toPxX(pt.x);
          const py = toPxY(pt.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        if (el.filled !== false) {
          ctx.fillStyle = col.fill;
          ctx.fill();
        }
        ctx.strokeStyle = col.stroke;
        ctx.stroke();
      } else if (el.type === 'rect' && el.x !== undefined && el.y !== undefined && el.w !== undefined && el.h !== undefined) {
        const px = toPxX(el.x);
        const py = toPxY(el.y + el.h);
        const rw = el.w * scaleX;
        const rh = el.h * scaleY;
        if (el.filled !== false) {
          ctx.fillStyle = col.fill;
          ctx.fillRect(px, py, rw, rh);
        }
        ctx.strokeStyle = col.stroke;
        ctx.strokeRect(px, py, rw, rh);
      } else if (el.type === 'bar' && el.x !== undefined && el.h !== undefined) {
        const bw = (el.w ?? 0.6) * scaleX;
        const baseY = toPxY(0);
        const topY = toPxY(el.h);
        const bx = toPxX(el.x) - bw / 2;
        ctx.fillStyle = col.fill;
        ctx.fillRect(bx, Math.min(baseY, topY), bw, Math.abs(baseY - topY));
        ctx.strokeStyle = col.stroke;
        ctx.strokeRect(bx, Math.min(baseY, topY), bw, Math.abs(baseY - topY));
      } else if (el.type === 'circle' && el.x !== undefined && el.y !== undefined && el.r !== undefined) {
        const cx = toPxX(el.x);
        const cy = toPxY(el.y);
        const pr = Math.max(2, el.r * Math.min(scaleX, scaleY));
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        if (el.filled) {
          ctx.fillStyle = col.fill;
          ctx.fill();
        }
        ctx.strokeStyle = col.stroke;
        ctx.stroke();
      } else if (el.type === 'curve' && el.samples && el.samples.length >= 2) {
        ctx.beginPath();
        el.samples.forEach((pt, idx) => {
          const px = toPxX(pt.x);
          const py = toPxY(pt.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = col.stroke;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      } else if (el.type === 'segment' && el.x !== undefined && el.y !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        ctx.beginPath();
        ctx.moveTo(toPxX(el.x), toPxY(el.y));
        ctx.lineTo(toPxX(el.x2), toPxY(el.y2));
        ctx.strokeStyle = col.stroke;
        ctx.stroke();
      } else if (el.type === 'vector' && el.x !== undefined && el.y !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        ctx.lineWidth = 2.6;
        drawArrow(ctx, toPxX(el.x), toPxY(el.y), toPxX(el.x2), toPxY(el.y2), col.stroke);
      } else if (el.type === 'point' && el.x !== undefined && el.y !== undefined) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(toPxX(el.x), toPxY(el.y), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col.stroke;
        ctx.fill();
        ctx.strokeStyle = '#070D19';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.setLineDash([]);

    // Render crisp labels on top
    for (const el of spec.elements) {
      if (!el.label) continue;
      const col = PALETTE[el.color || 'sky'];

      if (el.type === 'point' && el.x !== undefined && el.y !== undefined) {
        drawLabelPill(ctx, el.label, toPxX(el.x), Math.max(padTop + 14, toPxY(el.y) - 18), col.text);
      } else if (el.type === 'label' && el.x !== undefined && el.y !== undefined) {
        drawLabelPill(ctx, el.label, toPxX(el.x), toPxY(el.y), col.text);
      } else if ((el.type === 'segment' || el.type === 'vector') && el.x !== undefined && el.y !== undefined && el.x2 !== undefined && el.y2 !== undefined) {
        const mx = (toPxX(el.x) + toPxX(el.x2)) / 2;
        const my = (toPxY(el.y) + toPxY(el.y2)) / 2;
        drawLabelPill(ctx, el.label, mx, my - 14, col.text);
      } else if (el.type === 'bar' && el.x !== undefined && el.h !== undefined) {
        drawLabelPill(ctx, el.label, toPxX(el.x), toPxY(el.h) - 15, col.text);
      } else if (el.type === 'circle' && el.x !== undefined && el.y !== undefined && el.r !== undefined) {
        drawLabelPill(ctx, el.label, toPxX(el.x), toPxY(el.y) - el.r * Math.min(scaleX, scaleY) - 16, col.text);
      } else if (el.type === 'polygon' && el.points && el.points.length >= 3) {
        const cx = el.points.reduce((a, p) => a + p.x, 0) / el.points.length;
        const cy = el.points.reduce((a, p) => a + p.y, 0) / el.points.length;
        drawLabelPill(ctx, el.label, toPxX(cx), toPxY(cy), col.text);
      } else if (el.type === 'rect' && el.x !== undefined && el.y !== undefined && el.w !== undefined && el.h !== undefined) {
        drawLabelPill(ctx, el.label, toPxX(el.x + el.w / 2), toPxY(el.y + el.h / 2), col.text);
      } else if (el.type === 'curve' && el.samples && el.samples.length > 0) {
        const mid = el.samples[Math.floor(el.samples.length * 0.65)];
        drawLabelPill(ctx, el.label, toPxX(mid.x), Math.max(padTop + 14, toPxY(mid.y) - 16), col.text);
      }
    }

    // Subtle footer watermark
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('MathPro Studio · Visual Diagram', 22, H - 15);

    const dataUrl = canvas.toDataURL('image/png');
    return /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl) ? dataUrl : null;
  } catch {
    return null;
  }
}
