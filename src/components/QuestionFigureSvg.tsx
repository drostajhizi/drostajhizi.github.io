import React from 'react';
import type { QuestionFigure } from '../types/math';

function esc(val: string | number): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface Palette {
  bg: string;
  stroke: string;
  accent: string;
  accentFill: string;
  accent2: string;
  accent2Fill: string;
  text: string;
  muted: string;
  grid: string;
  axis: string;
}

const LIGHT_PALETTE: Palette = {
  bg: '#f8fafc',
  stroke: '#334155',
  accent: '#0284c7',
  accentFill: 'rgba(2, 132, 199, 0.14)',
  accent2: '#059669',
  accent2Fill: 'rgba(5, 150, 105, 0.14)',
  text: '#0f172a',
  muted: '#475569',
  grid: '#e2e8f0',
  axis: '#64748b',
};

const DARK_PALETTE: Palette = {
  bg: '#0f172a',
  stroke: '#cbd5e1',
  accent: '#38bdf8',
  accentFill: 'rgba(56, 189, 248, 0.16)',
  accent2: '#34d399',
  accent2Fill: 'rgba(52, 211, 153, 0.16)',
  text: '#f8fafc',
  muted: '#cbd5e1',
  grid: '#1e293b',
  axis: '#94a3b8',
};

const FONT = "system-ui, -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif";

/**
 * Pure SVG XML string generator so diagrams render identically in both
 * interactive React views AND exported downloadable PDF booklets.
 */
export function renderQuestionFigureSvgString(figure: QuestionFigure, printLight = true): string {
  const p = printLight ? LIGHT_PALETTE : DARK_PALETTE;
  const wrap = (w: number, h: number, body: string, caption?: string) => {
    const capSvg = caption
      ? `<text x="${w / 2}" y="${h - 8}" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="600" fill="${p.muted}">${esc(caption)}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" style="display:block;max-width:100%;height:auto;background:${p.bg};border:1px solid ${p.grid};border-radius:10px;">${body}${capSvg}</svg>`;
  };

  if (figure.kind === 'right_triangle') {
    const body = `
      <polygon points="75,145 245,145 75,38" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.5" stroke-linejoin="round"/>
      <polyline points="75,130 90,130 90,145" fill="none" stroke="${p.accent}" stroke-width="2"/>
      <text x="64" y="96" text-anchor="end" font-family="${FONT}" font-size="13" font-weight="700" fill="${p.text}" direction="ltr">${esc(figure.aLabel)}</text>
      <text x="160" y="166" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="700" fill="${p.text}" direction="ltr">${esc(figure.bLabel)}</text>
      <text x="172" y="82" text-anchor="start" font-family="${FONT}" font-size="13.5" font-weight="800" fill="${p.accent}" direction="ltr">${esc(figure.cLabel)}</text>
    `;
    return wrap(320, figure.caption ? 196 : 182, body, figure.caption);
  }

  if (figure.kind === 'angle_pair') {
    if (figure.mode === 'complementary') {
      const rad = (figure.givenDeg * Math.PI) / 180;
      const ox = 95;
      const oy = 148;
      const r = 98;
      const mx = ox + Math.cos(rad) * r;
      const my = oy - Math.sin(rad) * r;
      const body = `
        <line x1="${ox}" y1="${oy}" x2="${ox + 120}" y2="${oy}" stroke="${p.stroke}" stroke-width="2.5"/>
        <line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 118}" stroke="${p.stroke}" stroke-width="2.5"/>
        <line x1="${ox}" y1="${oy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="${p.accent}" stroke-width="2.5"/>
        <polyline points="${ox},${oy - 16} ${ox + 16},${oy - 16} ${ox + 16},${oy}" fill="none" stroke="${p.muted}" stroke-width="1.8"/>
        <path d="M ${ox + 42} ${oy} A 42 42 0 0 0 ${(ox + Math.cos(rad) * 42).toFixed(1)} ${(oy - Math.sin(rad) * 42).toFixed(1)}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="1.8"/>
        <text x="${(ox + Math.cos(rad / 2) * 64).toFixed(1)}" y="${(oy - Math.sin(rad / 2) * 64 + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="700" fill="${p.accent}" direction="ltr">${figure.givenDeg}°</text>
        <text x="${(ox + Math.cos((rad + Math.PI / 2) / 2) * 64).toFixed(1)}" y="${(oy - Math.sin((rad + Math.PI / 2) / 2) * 64 + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="14" font-weight="800" fill="#e11d48">؟</text>
      `;
      return wrap(320, figure.caption ? 190 : 172, body, figure.caption);
    }
    if (figure.mode === 'supplementary') {
      const ox = 160;
      const oy = 132;
      const rad = ((180 - figure.givenDeg) * Math.PI) / 180;
      const rx = ox + Math.cos(rad) * 102;
      const ry = oy - Math.sin(rad) * 102;
      const body = `
        <line x1="42" y1="${oy}" x2="278" y2="${oy}" stroke="${p.stroke}" stroke-width="2.5"/>
        <line x1="${ox}" y1="${oy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="${p.accent}" stroke-width="2.5"/>
        <circle cx="${ox}" cy="${oy}" r="3.5" fill="${p.stroke}"/>
        <path d="M ${ox + 38} ${oy} A 38 38 0 0 0 ${(ox + Math.cos(rad) * 38).toFixed(1)} ${(oy - Math.sin(rad) * 38).toFixed(1)}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="1.8"/>
        <text x="${(ox + Math.cos(rad / 2) * 60).toFixed(1)}" y="${(oy - Math.sin(rad / 2) * 60 + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="700" fill="${p.accent}" direction="ltr">${figure.givenDeg}°</text>
        <text x="${(ox + Math.cos((rad + Math.PI) / 2) * 58).toFixed(1)}" y="${(oy - Math.sin((rad + Math.PI) / 2) * 58 + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="14" font-weight="800" fill="#e11d48">؟</text>
      `;
      return wrap(320, figure.caption ? 176 : 158, body, figure.caption);
    }
    // Parallel lines cut by a transversal
    const altInt = figure.anglePos === 'alt_interior';
    const body = `
      <line x1="45" y1="56" x2="275" y2="56" stroke="${p.stroke}" stroke-width="2.5"/>
      <line x1="45" y1="126" x2="275" y2="126" stroke="${p.stroke}" stroke-width="2.5"/>
      <polygon points="108,52 117,56 108,60" fill="${p.stroke}"/>
      <polygon points="108,122 117,126 108,130" fill="${p.stroke}"/>
      <line x1="115" y1="158" x2="225" y2="20" stroke="${p.accent}" stroke-width="2.5"/>
      <text x="218" y="47" font-family="${FONT}" font-size="12.5" font-weight="800" fill="${p.accent}" direction="ltr">${figure.givenDeg}°</text>
      <circle cx="196" cy="56" r="14" fill="${p.accentFill}" opacity="0.7"/>
      ${
        altInt
          ? `<text x="150" y="118" text-anchor="end" font-family="${FONT}" font-size="13.5" font-weight="800" fill="#e11d48">؟</text>
             <circle cx="141" cy="126" r="14" fill="rgba(225,29,72,0.12)"/>`
          : `<text x="163" y="118" font-family="${FONT}" font-size="13.5" font-weight="800" fill="#e11d48">؟</text>
             <circle cx="141" cy="126" r="14" fill="rgba(225,29,72,0.12)"/>`
      }
      <text x="284" y="60" font-family="${FONT}" font-size="11" fill="${p.muted}">م₁</text>
      <text x="284" y="130" font-family="${FONT}" font-size="11" fill="${p.muted}">م₂</text>
    `;
    return wrap(320, figure.caption ? 188 : 170, body, figure.caption);
  }

  if (figure.kind === 'polygon') {
    const n = Math.max(3, Math.min(12, Math.round(figure.sides)));
    const cx = 160;
    const cy = 84;
    const r = 56;
    const pts = Array.from({ length: n }, (_, i) => {
      const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
    }).join(' ');
    const body = `
      <polygon points="${pts}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="${FONT}" font-size="13" font-weight="700" fill="${p.text}">${esc(figure.label)}</text>
    `;
    return wrap(320, figure.caption ? 184 : 164, body, figure.caption);
  }

  if (figure.kind === 'similar_triangles') {
    const body = `
      <polygon points="48,136 112,136 68,86" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.2" stroke-linejoin="round"/>
      <text x="80" y="124" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${p.text}">${esc(figure.smallLabel)}</text>
      <text x="135" y="112" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="700" fill="${p.muted}">~</text>
      <polygon points="162,138 282,138 200,36" fill="${p.accent2Fill}" stroke="${p.accent2}" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="218" y="112" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}">${esc(figure.bigLabel)}</text>
      <text x="135" y="92" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="700" fill="${p.accent}" direction="ltr">k=${figure.scale}</text>
    `;
    return wrap(320, figure.caption ? 178 : 160, body, figure.caption);
  }

  if (figure.kind === 'coordinate_grid') {
    const w = 290;
    const h = 230;
    const pad = 26;
    const plot = w - pad * 2;
    const maxAbs = Math.max(
      5,
      ...figure.points.flatMap((pt) => [Math.abs(pt.x), Math.abs(pt.y)])
    );
    const range = Math.ceil(maxAbs) + 1;
    const toX = (x: number) => pad + ((x + range) / (2 * range)) * (w - pad * 2);
    const toY = (y: number) => pad + ((range - y) / (2 * range)) * (h - pad * 2 - (figure.caption ? 14 : 0));
    const plotBottom = h - pad - (figure.caption ? 14 : 0);
    const originX = toX(0);
    const originY = toY(0);

    let grid = '';
    const step = range > 8 ? 2 : 1;
    for (let v = -range; v <= range; v += step) {
      const gx = toX(v).toFixed(1);
      const gy = toY(v).toFixed(1);
      grid += `<line x1="${gx}" y1="${pad}" x2="${gx}" y2="${plotBottom}" stroke="${p.grid}" stroke-width="1"/>`;
      grid += `<line x1="${pad}" y1="${gy}" x2="${w - pad}" y2="${gy}" stroke="${p.grid}" stroke-width="1"/>`;
    }
    const axes = `
      <line x1="${pad - 6}" y1="${originY.toFixed(1)}" x2="${w - pad + 8}" y2="${originY.toFixed(1)}" stroke="${p.axis}" stroke-width="1.8"/>
      <line x1="${originX.toFixed(1)}" y1="${plotBottom + 6}" x2="${originX.toFixed(1)}" y2="${pad - 8}" stroke="${p.axis}" stroke-width="1.8"/>
      <text x="${w - pad + 12}" y="${(originY + 4).toFixed(1)}" font-family="${FONT}" font-size="11" font-weight="700" fill="${p.muted}">x</text>
      <text x="${(originX - 3).toFixed(1)}" y="${pad - 11}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${p.muted}">y</text>
    `;
    const connector =
      figure.connect && figure.points.length >= 2
        ? `<line x1="${toX(figure.points[0].x).toFixed(1)}" y1="${toY(figure.points[0].y).toFixed(1)}" x2="${toX(figure.points[1].x).toFixed(1)}" y2="${toY(figure.points[1].y).toFixed(1)}" stroke="${p.accent}" stroke-width="2.4" ${figure.dashedTransform ? 'stroke-dasharray="5,4"' : ''}/>`
        : '';
    const dots = figure.points
      .map((pt, i) => {
        const cx = toX(pt.x);
        const cy = toY(pt.y);
        const col = pt.color || (i === 0 ? p.accent : p.accent2);
        const dy = pt.y >= 0 ? -10 : 16;
        return `
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.8" fill="${col}" stroke="${p.bg}" stroke-width="1.5"/>
          <text x="${cx.toFixed(1)}" y="${(cy + dy).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="700" fill="${col}" direction="ltr">${esc(pt.label)}</text>
        `;
      })
      .join('');
    void plot;
    return wrap(w, h, grid + axes + connector + dots, figure.caption);
  }

  if (figure.kind === 'circle') {
    const cx = 160;
    const cy = 84;
    const r = 56;
    const body =
      figure.mode === 'diameter'
        ? `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.5"/>
          <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#e11d48" stroke-width="2.4"/>
          <circle cx="${cx}" cy="${cy}" r="3.5" fill="${p.stroke}"/>
          <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-family="${FONT}" font-size="12.5" font-weight="800" fill="#e11d48" direction="ltr">${esc(figure.radiusLabel)}</text>
        `
        : `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.5"/>
          <line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#e11d48" stroke-width="2.4"/>
          <circle cx="${cx}" cy="${cy}" r="3.5" fill="${p.stroke}"/>
          <text x="${cx + r / 2}" y="${cy - 8}" text-anchor="middle" font-family="${FONT}" font-size="12.5" font-weight="800" fill="#e11d48" direction="ltr">${esc(figure.radiusLabel)}</text>
        `;
    return wrap(320, figure.caption ? 182 : 162, body, figure.caption);
  }

  if (figure.kind === 'solid_3d') {
    let body = '';
    if (figure.shape === 'prism') {
      body = `
        <polygon points="88,68 202,68 202,140 88,140" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.2"/>
        <polygon points="122,40 236,40 236,112 202,140 202,68 122,40" fill="rgba(2,132,199,0.06)" stroke="none"/>
        <polyline points="88,68 122,40 236,40 236,112 202,140" fill="none" stroke="${p.accent}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="202" y1="68" x2="236" y2="40" stroke="${p.accent}" stroke-width="2"/>
        <line x1="88" y1="140" x2="122" y2="112" stroke="${p.muted}" stroke-width="1.5" stroke-dasharray="4,3"/>
        <line x1="122" y1="112" x2="236" y2="112" stroke="${p.muted}" stroke-width="1.5" stroke-dasharray="4,3"/>
        <line x1="122" y1="40" x2="122" y2="112" stroke="${p.muted}" stroke-width="1.5" stroke-dasharray="4,3"/>
        <text x="145" y="158" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}" direction="ltr">${esc(figure.labels.a || '')}</text>
        <text x="230" y="136" text-anchor="start" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}" direction="ltr">${esc(figure.labels.b || '')}</text>
        <text x="76" y="108" text-anchor="end" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.accent}" direction="ltr">${esc(figure.labels.h || '')}</text>
      `;
    } else if (figure.shape === 'cylinder') {
      body = `
        <path d="M 105,54 L 105,134 A 55,16 0 0 0 215,134 L 215,54 Z" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.2"/>
        <ellipse cx="160" cy="54" rx="55" ry="16" fill="rgba(2,132,199,0.2)" stroke="${p.accent}" stroke-width="2.2"/>
        <path d="M 105,134 A 55,16 0 0 1 215,134" fill="none" stroke="${p.muted}" stroke-width="1.4" stroke-dasharray="4,3"/>
        <line x1="160" y1="54" x2="215" y2="54" stroke="#e11d48" stroke-width="2"/>
        <circle cx="160" cy="54" r="3" fill="${p.stroke}"/>
        <text x="187" y="46" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="800" fill="#e11d48" direction="ltr">${esc(figure.labels.r || '')}</text>
        <text x="226" y="98" text-anchor="start" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.accent}" direction="ltr">${esc(figure.labels.h || '')}</text>
      `;
    } else if (figure.shape === 'cone') {
      body = `
        <path d="M 160,30 L 105,136 A 55,16 0 0 0 215,136 Z" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M 105,136 A 55,16 0 0 1 215,136" fill="none" stroke="${p.muted}" stroke-width="1.4" stroke-dasharray="4,3"/>
        <line x1="160" y1="30" x2="160" y2="136" stroke="${p.accent2}" stroke-width="1.8" stroke-dasharray="4,3"/>
        <line x1="160" y1="136" x2="215" y2="136" stroke="#e11d48" stroke-width="2"/>
        <text x="150" y="95" text-anchor="end" font-family="${FONT}" font-size="11.5" font-weight="800" fill="${p.accent2}" direction="ltr">${esc(figure.labels.h || '')}</text>
        <text x="187" y="154" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="800" fill="#e11d48" direction="ltr">${esc(figure.labels.r || '')}</text>
      `;
    } else if (figure.shape === 'pyramid') {
      body = `
        <polygon points="160,30 92,138 190,146" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="160,30 190,146 232,120" fill="rgba(2,132,199,0.2)" stroke="${p.accent}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="160" y1="30" x2="162" y2="128" stroke="${p.accent2}" stroke-width="1.8" stroke-dasharray="4,3"/>
        <line x1="92" y1="138" x2="134" y2="112" stroke="${p.muted}" stroke-width="1.4" stroke-dasharray="4,3"/>
        <line x1="134" y1="112" x2="232" y2="120" stroke="${p.muted}" stroke-width="1.4" stroke-dasharray="4,3"/>
        <text x="142" y="160" text-anchor="middle" font-family="${FONT}" font-size="11.5" font-weight="700" fill="${p.text}" direction="ltr">${esc(figure.labels.a || '')}</text>
        <text x="154" y="88" text-anchor="end" font-family="${FONT}" font-size="11.5" font-weight="800" fill="${p.accent2}" direction="ltr">${esc(figure.labels.h || '')}</text>
      `;
    } else {
      // Sphere
      body = `
        <circle cx="160" cy="90" r="56" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.4"/>
        <ellipse cx="160" cy="90" rx="56" ry="16" fill="none" stroke="${p.accent}" stroke-width="1.5" stroke-dasharray="4,3"/>
        <line x1="160" y1="90" x2="216" y2="90" stroke="#e11d48" stroke-width="2.2"/>
        <circle cx="160" cy="90" r="3.2" fill="${p.stroke}"/>
        <text x="188" y="82" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="800" fill="#e11d48" direction="ltr">${esc(figure.labels.r || '')}</text>
      `;
    }
    return wrap(320, figure.caption ? 186 : 168, body, figure.caption);
  }

  if (figure.kind === 'histogram') {
    const w = 360;
    const h = 210;
    const padL = 40;
    const padR = 18;
    const padT = 32;
    const padB = 40;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxV = Math.max(4, ...figure.bins.map((b) => b.value));
    const stepY = Math.ceil(maxV / 4);
    const topV = stepY * 4;
    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const val = i * stepY;
      const y = padT + ph - (val / topV) * ph;
      grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="${p.grid}" stroke-width="1"/>`;
      grid += `<text x="${padL - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-family="${FONT}" font-size="10.5" fill="${p.muted}" direction="ltr">${val}</text>`;
    }
    const barW = pw / Math.max(1, figure.bins.length);
    const bars = figure.bins
      .map((b, i) => {
        const bh = (b.value / topV) * ph;
        const x = padL + i * barW + 1;
        const y = padT + ph - bh;
        return `
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(4, barW - 2).toFixed(1)}" height="${bh.toFixed(1)}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="1.8"/>
          <text x="${(x + (barW - 2) / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="800" fill="${p.accent}" direction="ltr">${b.value}</text>
          <text x="${(x + (barW - 2) / 2).toFixed(1)}" y="${(padT + ph + 16).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="10" font-weight="600" fill="${p.text}" direction="ltr">${esc(b.label)}</text>
        `;
      })
      .join('');
    const title = `<text x="${w / 2}" y="19" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}">${esc(figure.title)}</text>`;
    const axes = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + ph}" stroke="${p.axis}" stroke-width="1.8"/><line x1="${padL}" y1="${padT + ph}" x2="${w - padR}" y2="${padT + ph}" stroke="${p.axis}" stroke-width="1.8"/>`;
    return wrap(w, h, title + grid + bars + axes);
  }

  if (figure.kind === 'box_plot') {
    const w = 360;
    const h = 152;
    const padL = 28;
    const padR = 28;
    const axisY = 114;
    const boxY = 66;
    const boxH = 30;
    const spanMin = Math.floor(figure.min - 2);
    const spanMax = Math.ceil(figure.max + 2);
    const toX = (v: number) => padL + ((v - spanMin) / Math.max(1, spanMax - spanMin)) * (w - padL - padR);
    const xMin = toX(figure.min);
    const xQ1 = toX(figure.q1);
    const xMed = toX(figure.median);
    const xQ3 = toX(figure.q3);
    const xMax = toX(figure.max);

    const marks = [figure.min, figure.q1, figure.median, figure.q3, figure.max];
    const ticks = marks
      .map((v) => {
        const tx = toX(v);
        return `
          <line x1="${tx.toFixed(1)}" y1="${axisY - 4}" x2="${tx.toFixed(1)}" y2="${axisY + 4}" stroke="${p.axis}" stroke-width="1.5"/>
          <text x="${tx.toFixed(1)}" y="${axisY + 19}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="700" fill="${p.text}" direction="ltr">${v}</text>
        `;
      })
      .join('');

    const body = `
      <text x="${w / 2}" y="22" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}">${esc(figure.title)}</text>
      <line x1="${padL - 8}" y1="${axisY}" x2="${w - padR + 8}" y2="${axisY}" stroke="${p.axis}" stroke-width="1.8"/>
      ${ticks}
      <line x1="${xMin.toFixed(1)}" y1="${boxY + boxH / 2}" x2="${xQ1.toFixed(1)}" y2="${boxY + boxH / 2}" stroke="${p.accent}" stroke-width="2.4"/>
      <line x1="${xQ3.toFixed(1)}" y1="${boxY + boxH / 2}" x2="${xMax.toFixed(1)}" y2="${boxY + boxH / 2}" stroke="${p.accent}" stroke-width="2.4"/>
      <line x1="${xMin.toFixed(1)}" y1="${boxY + 6}" x2="${xMin.toFixed(1)}" y2="${boxY + boxH - 6}" stroke="${p.accent}" stroke-width="2.4"/>
      <line x1="${xMax.toFixed(1)}" y1="${boxY + 6}" x2="${xMax.toFixed(1)}" y2="${boxY + boxH - 6}" stroke="${p.accent}" stroke-width="2.4"/>
      <rect x="${xQ1.toFixed(1)}" y="${boxY}" width="${Math.max(4, xQ3 - xQ1).toFixed(1)}" height="${boxH}" fill="${p.accentFill}" stroke="${p.accent}" stroke-width="2.4" rx="2"/>
      <line x1="${xMed.toFixed(1)}" y1="${boxY}" x2="${xMed.toFixed(1)}" y2="${boxY + boxH}" stroke="#e11d48" stroke-width="3"/>
      <text x="${xMed.toFixed(1)}" y="${boxY - 8}" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="700" fill="#e11d48">الوسيط</text>
    `;
    return wrap(w, h, body);
  }

  if (figure.kind === 'pie_chart') {
    const w = 360;
    const h = 192;
    const cx = 102;
    const cy = 104;
    const r = 64;
    let cum = -Math.PI / 2;
    const paths = figure.slices
      .map((s) => {
        const ang = (s.pct / 100) * Math.PI * 2;
        const x1 = cx + Math.cos(cum) * r;
        const y1 = cy + Math.sin(cum) * r;
        const x2 = cx + Math.cos(cum + ang) * r;
        const y2 = cy + Math.sin(cum + ang) * r;
        const large = ang > Math.PI ? 1 : 0;
        const mid = cum + ang / 2;
        const lx = cx + Math.cos(mid) * (r * 0.6);
        const ly = cy + Math.sin(mid) * (r * 0.6);
        cum += ang;
        return `
          <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${s.color}" stroke="${p.bg}" stroke-width="2"/>
          ${s.pct >= 10 ? `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="800" fill="#ffffff" direction="ltr">${s.pct}%</text>` : ''}
        `;
      })
      .join('');
    const legend = figure.slices
      .map((s, i) => {
        const ly = 64 + i * 26;
        return `
          <rect x="200" y="${ly - 10}" width="13" height="13" rx="3" fill="${s.color}"/>
          <text x="220" y="${ly}" font-family="${FONT}" font-size="11.5" font-weight="600" fill="${p.text}">${esc(s.label)} (${s.pct}%)</text>
        `;
      })
      .join('');
    const title = `<text x="${w / 2}" y="22" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}">${esc(figure.title)}</text>`;
    return wrap(w, h, title + paths + legend);
  }

  // bar_chart
  const w = 360;
  const h = 205;
  const padL = 42;
  const padR = 16;
  const padT = 32;
  const padB = 40;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const maxV = Math.max(4, ...figure.bars.map((b) => b.value));
  const stepY = Math.ceil(maxV / 4);
  const topV = stepY * 4;
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const val = i * stepY;
    const y = padT + ph - (val / topV) * ph;
    grid += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="${p.grid}" stroke-width="1"/>`;
    grid += `<text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-family="${FONT}" font-size="10.5" fill="${p.muted}" direction="ltr">${val}</text>`;
  }
  const slotW = pw / Math.max(1, figure.bars.length);
  const bw = Math.min(44, slotW * 0.62);
  const palette = ['#0284c7', '#059669', '#d97706', '#7c3aed', '#e11d48'];
  const bars = figure.bars
    .map((b, i) => {
      const bh = (b.value / topV) * ph;
      const x = padL + i * slotW + (slotW - bw) / 2;
      const y = padT + ph - bh;
      const col = b.color || palette[i % palette.length];
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${col}" fill-opacity="0.88"/>
        <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="800" fill="${p.text}" direction="ltr">${b.value}${b.unit ? ` ${esc(b.unit)}` : ''}</text>
        <text x="${(x + bw / 2).toFixed(1)}" y="${(padT + ph + 16).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-size="10.5" font-weight="600" fill="${p.text}">${esc(b.label)}</text>
      `;
    })
    .join('');
  const title = `<text x="${w / 2}" y="19" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="700" fill="${p.text}">${esc(figure.title)}</text>`;
  const axes = `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + ph}" stroke="${p.axis}" stroke-width="1.8"/><line x1="${padL}" y1="${padT + ph}" x2="${w - padR}" y2="${padT + ph}" stroke="${p.axis}" stroke-width="1.8"/>`;
  return wrap(w, h, title + grid + bars + axes);
}

interface QuestionFigureSvgProps {
  figure: QuestionFigure;
  className?: string;
}

export const QuestionFigureSvg: React.FC<QuestionFigureSvgProps> = ({ figure, className }) => {
  const lightSvg = renderQuestionFigureSvgString(figure, true);
  const darkSvg = renderQuestionFigureSvgString(figure, false);
  return (
    <div className={`my-3 flex justify-center ${className || ''}`}>
      <div
        className="w-full max-w-[380px] dark:hidden"
        // Safe: renderQuestionFigureSvgString escapes all dynamic strings and builds pure static SVG
        dangerouslySetInnerHTML={{ __html: lightSvg }}
      />
      <div
        className="w-full max-w-[380px] hidden dark:block"
        dangerouslySetInnerHTML={{ __html: darkSvg }}
      />
    </div>
  );
};
