import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  Pin,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { LangCode } from '../types/math';

export type RichSubjectTheme =
  | 'math'
  | 'arabic'
  | 'english'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'science'
  | 'nafis'
  | 'qudurat'
  | 'general';

interface AiRichResponseProps {
  text: string;
  subject?: RichSubjectTheme;
  lang?: LangCode;
  isStreaming?: boolean;
  showChrome?: boolean;
}

interface ThemeStyles {
  labelAr: string;
  labelEn: string;
  headerBg: string;
  headerBorder: string;
  badgeText: string;
  sectionBar: string;
  stepBadge: string;
  bulletDot: string;
  theadBg: string;
  theadText: string;
}

const SUBJECT_THEMES: Record<RichSubjectTheme, ThemeStyles> = {
  math: {
    labelAr: 'الرياضيات',
    labelEn: 'Mathematics',
    headerBg: 'bg-sky-50/90 dark:bg-sky-950/35',
    headerBorder: 'border-sky-200/80 dark:border-sky-900/60',
    badgeText: 'text-sky-700 dark:text-sky-300',
    sectionBar: 'bg-sky-500',
    stepBadge: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/50 dark:text-sky-200 dark:border-sky-800',
    bulletDot: 'bg-sky-500',
    theadBg: 'bg-sky-50 dark:bg-sky-950/50',
    theadText: 'text-sky-900 dark:text-sky-200',
  },
  arabic: {
    labelAr: 'لغتي',
    labelEn: 'Arabic',
    headerBg: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    headerBorder: 'border-emerald-200/80 dark:border-emerald-900/60',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    sectionBar: 'bg-emerald-500',
    stepBadge: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-800',
    bulletDot: 'bg-emerald-500',
    theadBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    theadText: 'text-emerald-900 dark:text-emerald-200',
  },
  english: {
    labelAr: 'الإنجليزية',
    labelEn: 'English',
    headerBg: 'bg-indigo-50/90 dark:bg-indigo-950/35',
    headerBorder: 'border-indigo-200/80 dark:border-indigo-900/60',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    sectionBar: 'bg-indigo-500',
    stepBadge: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-200 dark:border-indigo-800',
    bulletDot: 'bg-indigo-500',
    theadBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    theadText: 'text-indigo-900 dark:text-indigo-200',
  },
  physics: {
    labelAr: 'الفيزياء',
    labelEn: 'Physics',
    headerBg: 'bg-cyan-50/90 dark:bg-cyan-950/35',
    headerBorder: 'border-cyan-200/80 dark:border-cyan-900/60',
    badgeText: 'text-cyan-700 dark:text-cyan-300',
    sectionBar: 'bg-cyan-500',
    stepBadge: 'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-900/50 dark:text-cyan-200 dark:border-cyan-800',
    bulletDot: 'bg-cyan-500',
    theadBg: 'bg-cyan-50 dark:bg-cyan-950/50',
    theadText: 'text-cyan-900 dark:text-cyan-200',
  },
  chemistry: {
    labelAr: 'الكيمياء',
    labelEn: 'Chemistry',
    headerBg: 'bg-amber-50/90 dark:bg-amber-950/35',
    headerBorder: 'border-amber-200/80 dark:border-amber-900/60',
    badgeText: 'text-amber-700 dark:text-amber-300',
    sectionBar: 'bg-amber-500',
    stepBadge: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/50 dark:text-amber-200 dark:border-amber-800',
    bulletDot: 'bg-amber-500',
    theadBg: 'bg-amber-50 dark:bg-amber-950/50',
    theadText: 'text-amber-900 dark:text-amber-200',
  },
  biology: {
    labelAr: 'الأحياء',
    labelEn: 'Biology',
    headerBg: 'bg-green-50/90 dark:bg-green-950/35',
    headerBorder: 'border-green-200/80 dark:border-green-900/60',
    badgeText: 'text-green-700 dark:text-green-300',
    sectionBar: 'bg-green-500',
    stepBadge: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/50 dark:text-green-200 dark:border-green-800',
    bulletDot: 'bg-green-500',
    theadBg: 'bg-green-50 dark:bg-green-950/50',
    theadText: 'text-green-900 dark:text-green-200',
  },
  science: {
    labelAr: 'العلوم',
    labelEn: 'Science',
    headerBg: 'bg-teal-50/90 dark:bg-teal-950/35',
    headerBorder: 'border-teal-200/80 dark:border-teal-900/60',
    badgeText: 'text-teal-700 dark:text-teal-300',
    sectionBar: 'bg-teal-500',
    stepBadge: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/50 dark:text-teal-200 dark:border-teal-800',
    bulletDot: 'bg-teal-500',
    theadBg: 'bg-teal-50 dark:bg-teal-950/50',
    theadText: 'text-teal-900 dark:text-teal-200',
  },
  nafis: {
    labelAr: 'نافس',
    labelEn: 'Nafis',
    headerBg: 'bg-blue-50/90 dark:bg-blue-950/35',
    headerBorder: 'border-blue-200/80 dark:border-blue-900/60',
    badgeText: 'text-blue-700 dark:text-blue-300',
    sectionBar: 'bg-blue-500',
    stepBadge: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/50 dark:text-blue-200 dark:border-blue-800',
    bulletDot: 'bg-blue-500',
    theadBg: 'bg-blue-50 dark:bg-blue-950/50',
    theadText: 'text-blue-900 dark:text-blue-200',
  },
  qudurat: {
    labelAr: 'القدرات',
    labelEn: 'Qudurat',
    headerBg: 'bg-violet-50/90 dark:bg-violet-950/35',
    headerBorder: 'border-violet-200/80 dark:border-violet-900/60',
    badgeText: 'text-violet-700 dark:text-violet-300',
    sectionBar: 'bg-violet-500',
    stepBadge: 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-900/50 dark:text-violet-200 dark:border-violet-800',
    bulletDot: 'bg-violet-500',
    theadBg: 'bg-violet-50 dark:bg-violet-950/50',
    theadText: 'text-violet-900 dark:text-violet-200',
  },
  general: {
    labelAr: 'المساعد الذكي',
    labelEn: 'AI Tutor',
    headerBg: 'bg-slate-50 dark:bg-slate-900/70',
    headerBorder: 'border-slate-200 dark:border-slate-800',
    badgeText: 'text-slate-700 dark:text-slate-300',
    sectionBar: 'bg-sky-500',
    stepBadge: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/50 dark:text-sky-200 dark:border-sky-800',
    bulletDot: 'bg-sky-500',
    theadBg: 'bg-slate-100 dark:bg-slate-800/80',
    theadText: 'text-slate-800 dark:text-slate-100',
  },
};

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '٫': '.',
  '٬': ',',
};

function cleanMathAndTypography(raw: string): string {
  let s = raw.replace(/\r\n/g, '\n');

  // Normalize Arabic-Indic digits to clean uniform Western tabular numerals
  s = s.replace(/[٠-٩٫٬]/g, (ch) => ARABIC_INDIC_MAP[ch] ?? ch);

  // Convert stray LaTeX macros gracefully to clean Unicode
  s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
  s = s.replace(/\$([^$\n]{1,120})\$/g, '$1');
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1 ÷ $2)');
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');
  s = s.replace(/\\text\{([^{}]+)\}/g, '$1');
  s = s.replace(/\\times/g, '×');
  s = s.replace(/\\cdot/g, '·');
  s = s.replace(/\\div/g, '÷');
  s = s.replace(/\\pm/g, '±');
  s = s.replace(/\\leq|\\le/g, '≤');
  s = s.replace(/\\geq|\\ge/g, '≥');
  s = s.replace(/\\neq|\\ne/g, '≠');
  s = s.replace(/\\approx/g, '≈');
  s = s.replace(/\\pi/g, 'π');
  s = s.replace(/\\theta/g, 'θ');
  s = s.replace(/\\Delta/g, 'Δ');
  s = s.replace(/\\rightarrow|\\to/g, '→');
  s = s.replace(/\\Rightarrow/g, '⇒');
  s = s.replace(/\\quad|\\qquad/g, ' ');
  s = s.replace(/\\left|\\right/g, '');
  s = s.replace(/\^2\b/g, '²');
  s = s.replace(/\^3\b/g, '³');
  s = s.replace(/\^0\b/g, '⁰');

  return s;
}

type Align = 'left' | 'center' | 'right';

type Block =
  | { type: 'title'; level: 1 | 2 | 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ol'; items: Array<{ num: string; text: string }> }
  | { type: 'ul'; items: string[] }
  | { type: 'table'; headers: string[]; aligns: Align[]; rows: string[][] }
  | { type: 'callout'; kind: 'tip' | 'warn' | 'rule' | 'shortcut' | 'note'; title?: string; lines: string[] }
  | { type: 'code'; lang: string; content: string }
  | { type: 'hr' }
  | { type: 'footer'; text: string };

function isTableSeparator(line: string): boolean {
  const t = line.trim();
  if (!t.includes('-')) return false;
  const cells = t
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function parseTableAligns(line: string): Align[] {
  return parseTableRow(line).map((cell) => {
    if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
    if (cell.endsWith(':')) return 'right';
    return 'left';
  });
}

function detectCalloutKind(line: string): { kind: 'tip' | 'warn' | 'rule' | 'shortcut' | 'note'; stripped: string } | null {
  const t = line.trim();
  if (/^(?:⚠️|⛔|❌)\s*/.test(t) || /^(?:تنبيه|تحذير|خطأ شائع|فخ الاختبار)\s*[:：]/.test(t)) {
    return { kind: 'warn', stripped: t.replace(/^(?:⚠️|⛔|❌)\s*/, '') };
  }
  if (/^(?:💡|✨)\s*/.test(t) || /^(?:تلميح|نصيحة|فكرة سريعة)\s*[:：]/.test(t)) {
    return { kind: 'tip', stripped: t.replace(/^(?:💡|✨)\s*/, '') };
  }
  if (/^(?:⚡|🚀)\s*/.test(t) || /^(?:اختصار|اختصار سريع|طريقة سريعة)\s*[:：]/.test(t)) {
    return { kind: 'shortcut', stripped: t.replace(/^(?:⚡|🚀)\s*/, '') };
  }
  if (/^(?:📘|📐|📖)\s*/.test(t) || /^(?:القاعدة|القانون|قاعدة مهمة|قانون مهم)\s*[:：]/.test(t)) {
    return { kind: 'rule', stripped: t.replace(/^(?:📘|📐|📖)\s*/, '') };
  }
  if (/^(?:📌|📝)\s*/.test(t) || /^(?:ملاحظة|ملاحظة مهمة|نقطة مهمة|تذكر)\s*[:：]/.test(t)) {
    return { kind: 'note', stripped: t.replace(/^(?:📌|📝)\s*/, '') };
  }
  return null;
}

function isFooterLine(line: string): boolean {
  const t = line.trim();
  return (
    t.startsWith('✅') ||
    /^(?:\*\*)?(?:الإجابة النهائية|النتيجة النهائية|الجواب النهائي|الخلاصة النهائية|Final Answer|Summary)\s*[:：]/i.test(
      t
    )
  );
}

function parseBlocks(rawText: string): { headerTitle: string | null; blocks: Block[]; footerLines: string[] } {
  const cleaned = cleanMathAndTypography(rawText);
  const lines = cleaned.split('\n');
  const blocks: Block[] = [];
  const footerLines: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Fenced code or formula block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(line)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Footer final answer / summary line (pull into dedicated footer card)
    if (isFooterLine(line)) {
      footerLines.push(line.replace(/^✅\s*/, '').trim());
      i += 1;
      continue;
    }

    // Markdown heading (# .. ####)
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = Math.min(4, Math.max(1, hMatch[1].length)) as 1 | 2 | 3 | 4;
      blocks.push({ type: 'title', level, text: hMatch[2].replace(/\*\*/g, '').trim() });
      i += 1;
      continue;
    }

    // Standalone bold heading line like "**خطوات الحل:**" or "**المقارنة:**"
    const boldHeadingMatch = line.match(/^\*\*([^*]{2,60})\*\*\s*[:：]?$/);
    if (boldHeadingMatch) {
      blocks.push({ type: 'title', level: 3, text: boldHeadingMatch[1].replace(/[:：]$/, '').trim() });
      i += 1;
      continue;
    }

    // GFM Markdown Table (header + separator + rows)
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      const aligns = parseTableAligns(lines[i + 1]);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && !isTableSeparator(lines[i])) {
        const rowCells = parseTableRow(lines[i]);
        if (rowCells.some((c) => c.length > 0)) {
          // Pad or clamp row length to headers
          while (rowCells.length < headers.length) rowCells.push('');
          rows.push(rowCells.slice(0, headers.length));
        }
        i += 1;
      }
      if (headers.length >= 2) {
        blocks.push({ type: 'table', headers, aligns, rows });
        continue;
      }
    }

    // Blockquote callout (> ...)
    if (line.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const firstDetected = qLines.length > 0 ? detectCalloutKind(qLines[0]) : null;
      if (firstDetected) {
        qLines[0] = firstDetected.stripped;
      }
      blocks.push({
        type: 'callout',
        kind: firstDetected?.kind ?? 'tip',
        lines: qLines.filter(Boolean),
      });
      continue;
    }

    // Emoji / keyword standalone callout
    const calloutSingle = detectCalloutKind(line);
    if (calloutSingle && line.length > 4) {
      blocks.push({
        type: 'callout',
        kind: calloutSingle.kind,
        lines: [calloutSingle.stripped],
      });
      i += 1;
      continue;
    }

    // Ordered list (1. ..., 2. ...)
    if (/^\d+[.)]\s+/.test(line)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)[.)]\s+(.+)$/);
        if (m) {
          items.push({ num: m[1], text: m[2].trim() });
        }
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Unordered list (- ..., * ..., • ...)
    if (/^(?:[-*•–])\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^(?:[-*•–])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:[-*•–])\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Paragraph (merge consecutive plain lines, stop on structural token)
    const paraLines: string[] = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        next.startsWith('```') ||
        isFooterLine(next) ||
        /^(?:-{3,}|\*{3,}|_{3,})$/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        /^(?:[-*•–])\s+/.test(next) ||
        /^\*\*[^*]{2,60}\*\*\s*[:：]?$/.test(next) ||
        (next.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) ||
        detectCalloutKind(next) !== null
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  let headerTitle: string | null = null;
  if (blocks.length > 0 && blocks[0].type === 'title' && blocks[0].level <= 2) {
    headerTitle = blocks[0].text;
    blocks.shift();
  }

  return { headerTitle, blocks, footerLines };
}

/**
 * Wraps numeric values, equations, fractions, percentages, units, and math expressions
 * inside <bdi dir="ltr"> with tabular lining numerals so they render cleanly in RTL Arabic.
 */
const MATH_NUM_TOKEN_RE =
  /([+-−]?\d+(?:[.,]\d+)?(?:\s*[+\-−×÷*/=≈≠≤≥^%°√²³πθΔ⇌→]\s*[+-−]?[A-Za-z0-9πθΔ²³]+(?:\.[0-9]+)?)*%?(?:°)?(?:\s*(?:cm²|cm³|m\/s²|m\/s|km\/h|kg|g|mL|L|cm|mm|km|Hz|Pa|mol|eV|W|V|A|Ω|N|J|s))?)/g;

function renderWithCleanNumbers(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  MATH_NUM_TOKEN_RE.lastIndex = 0;

  while ((match = MATH_NUM_TOKEN_RE.exec(text)) !== null) {
    const token = match[0];
    const idx = match.index;
    if (idx > lastIndex) {
      parts.push(text.slice(lastIndex, idx));
    }
    // Check if preceded/followed immediately by word characters (avoid splitting identifiers like "x1" awkwardly)
    const prev = idx > 0 ? text[idx - 1] : '';
    const isFormulaPiece = /[A-Za-z]/.test(prev) && /^[0-9]/.test(token);
    if (isFormulaPiece) {
      parts.push(
        <span key={`${keyPrefix}-n-${idx}`} className="font-math tabular-nums">
          {token}
        </span>
      );
    } else {
      parts.push(
        <bdi
          key={`${keyPrefix}-n-${idx}`}
          dir="ltr"
          className="font-math tabular-nums font-medium text-slate-900 dark:text-slate-50 px-0.5"
        >
          {token}
        </bdi>
      );
    }
    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/**
 * Safely parses inline **bold**, *italic*, `code`, and clean numbers/formulas as pure React JSX.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRe = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(...renderWithCleanNumbers(text.slice(lastIndex, match.index), `${keyPrefix}-t${idx}`));
    }
    const raw = match[0];
    if (raw.startsWith('`') && raw.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c${idx}`}
          dir="ltr"
          className="font-math tabular-nums inline-block rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 px-1.5 py-0.5 text-[0.86em] font-semibold text-sky-800 dark:text-sky-300 mx-0.5"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      nodes.push(
        <strong
          key={`${keyPrefix}-b${idx}`}
          className="font-bold text-slate-950 dark:text-white"
        >
          {renderWithCleanNumbers(raw.slice(2, -2), `${keyPrefix}-bi${idx}`)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      nodes.push(
        <em key={`${keyPrefix}-i${idx}`} className="italic text-slate-700 dark:text-slate-200">
          {renderWithCleanNumbers(raw.slice(1, -1), `${keyPrefix}-ii${idx}`)}
        </em>
      );
    }
    idx += 1;
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < text.length) {
    nodes.push(...renderWithCleanNumbers(text.slice(lastIndex), `${keyPrefix}-tail`));
  }

  return nodes;
}

const CALLOUT_STYLES = {
  tip: {
    wrap: 'border-sky-300/80 dark:border-sky-800 bg-sky-50/75 dark:bg-sky-950/30 text-sky-950 dark:text-sky-100',
    icon: Lightbulb,
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  warn: {
    wrap: 'border-amber-300/80 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100',
    icon: AlertTriangle,
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  rule: {
    wrap: 'border-indigo-300/80 dark:border-indigo-800 bg-indigo-50/75 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-100',
    icon: BookOpen,
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  shortcut: {
    wrap: 'border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100',
    icon: Zap,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  note: {
    wrap: 'border-slate-300/90 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100',
    icon: Pin,
    iconColor: 'text-slate-600 dark:text-slate-300',
  },
};

export const AiRichResponse: React.FC<AiRichResponseProps> = ({
  text,
  subject = 'general',
  lang = 'ar',
  isStreaming = false,
  showChrome = true,
}) => {
  const isAr = lang === 'ar';
  const theme = SUBJECT_THEMES[subject] ?? SUBJECT_THEMES.general;
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseBlocks(text), [text]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanMathAndTypography(text));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const isMinimal = !showChrome || (parsed.blocks.length <= 1 && !parsed.headerTitle && parsed.footerLines.length === 0);

  return (
    <article
      className={`overflow-hidden text-[14.5px] leading-[1.85] text-slate-800 dark:text-slate-100 ${
        showChrome
          ? 'rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-sm'
          : ''
      }`}
    >
      {/* Semantic Card Header */}
      {showChrome && !isMinimal && (
        <header
          className={`flex items-center justify-between gap-3 border-b px-4 py-2.5 ${theme.headerBg} ${theme.headerBorder}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className={`h-3.5 w-3.5 shrink-0 ${theme.badgeText}`} />
            <span className="font-bold text-[13.5px] text-slate-900 dark:text-white truncate">
              {parsed.headerTitle || (isAr ? `شرح ${theme.labelAr}` : `${theme.labelEn} Explanation`)}
            </span>
          </div>
          {!isStreaming && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/80 dark:border-slate-700 bg-white/85 dark:bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              aria-label={isAr ? 'نسخ الإجابة' : 'Copy answer'}
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
            </button>
          )}
        </header>
      )}

      {/* Main Body Content */}
      <div className={`${showChrome ? 'px-4 py-3.5' : ''} space-y-3`}>
        {parsed.blocks.map((block, bIdx) => {
          switch (block.type) {
            case 'title':
              return (
                <section key={bIdx} className="pt-1.5 first:pt-0">
                  <div className="flex items-center gap-2">
                    <span className={`h-4 w-1 shrink-0 rounded-full ${theme.sectionBar}`} />
                    <h4
                      className={`font-extrabold tracking-tight text-slate-900 dark:text-white ${
                        block.level <= 2 ? 'text-[15.5px]' : 'text-[14.5px]'
                      }`}
                    >
                      {renderInline(block.text, `h-${bIdx}`)}
                    </h4>
                  </div>
                </section>
              );

            case 'paragraph':
              return (
                <p key={bIdx} className="text-slate-700 dark:text-slate-200 break-words">
                  {renderInline(block.text, `p-${bIdx}`)}
                </p>
              );

            case 'ol':
              return (
                <ol key={bIdx} className="space-y-2">
                  {block.items.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/75 dark:bg-slate-900/45 px-3 py-2"
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-math text-xs font-bold tabular-nums ${theme.stepBadge}`}
                      >
                        {item.num}
                      </span>
                      <div className="min-w-0 flex-1 text-slate-800 dark:text-slate-100 break-words">
                        {renderInline(item.text, `ol-${bIdx}-${idx}`)}
                      </div>
                    </li>
                  ))}
                </ol>
              );

            case 'ul':
              return (
                <ul key={bIdx} className="space-y-1.5 ps-1">
                  {block.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-slate-700 dark:text-slate-200">
                      <span className={`mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full ${theme.bulletDot}`} />
                      <span className="min-w-0 flex-1 break-words">
                        {renderInline(item, `ul-${bIdx}-${idx}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              );

            case 'table':
              return (
                <div
                  key={bIdx}
                  className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/60"
                >
                  <table className="w-full min-w-[360px] border-collapse text-[13.5px]">
                    <thead className={`${theme.theadBg} border-b border-slate-200 dark:border-slate-700`}>
                      <tr>
                        {block.headers.map((head, hIdx) => (
                          <th
                            key={hIdx}
                            className={`px-3.5 py-2.5 font-extrabold whitespace-nowrap border-e last:border-e-0 border-slate-200/70 dark:border-slate-700/70 ${theme.theadText} ${
                              block.aligns[hIdx] === 'center'
                                ? 'text-center'
                                : block.aligns[hIdx] === 'right'
                                  ? 'text-end'
                                  : 'text-start'
                            }`}
                          >
                            {renderInline(head, `th-${bIdx}-${hIdx}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {block.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="odd:bg-white even:bg-slate-50/70 dark:odd:bg-transparent dark:even:bg-slate-800/30 hover:bg-sky-50/40 dark:hover:bg-slate-800/60 transition-colors"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3.5 py-2.5 align-top border-e last:border-e-0 border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-200 ${
                                cIdx === 0 ? 'font-semibold text-slate-900 dark:text-white' : ''
                              } ${
                                block.aligns[cIdx] === 'center'
                                  ? 'text-center'
                                  : block.aligns[cIdx] === 'right'
                                    ? 'text-end'
                                    : 'text-start'
                              }`}
                            >
                              {renderInline(cell, `td-${bIdx}-${rIdx}-${cIdx}`)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );

            case 'callout': {
              const cs = CALLOUT_STYLES[block.kind];
              const Icon = cs.icon;
              return (
                <aside
                  key={bIdx}
                  className={`flex items-start gap-2.5 rounded-xl border-s-4 border px-3.5 py-2.5 text-[13.5px] leading-relaxed ${cs.wrap}`}
                >
                  <Icon className={`mt-1 h-4 w-4 shrink-0 ${cs.iconColor}`} />
                  <div className="min-w-0 flex-1 space-y-1 break-words">
                    {block.lines.map((ln, lIdx) => (
                      <p key={lIdx}>{renderInline(ln, `co-${bIdx}-${lIdx}`)}</p>
                    ))}
                  </div>
                </aside>
              );
            }

            case 'code':
              return (
                <div
                  key={bIdx}
                  dir="ltr"
                  className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 px-3.5 py-2.5 text-left"
                >
                  <pre className="font-math text-[13px] leading-relaxed text-sky-100 whitespace-pre">
                    {block.content}
                  </pre>
                </div>
              );

            case 'hr':
              return (
                <hr
                  key={bIdx}
                  className="border-0 h-px bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-700 to-transparent my-1"
                />
              );

            default:
              return null;
          }
        })}
      </div>

      {/* Semantic Final Answer / Summary Footer */}
      {parsed.footerLines.length > 0 && (
        <footer className="border-t border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/90 dark:bg-emerald-950/35 px-4 py-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="min-w-0 flex-1 space-y-1 text-[14px] font-semibold text-emerald-950 dark:text-emerald-100 break-words">
              {parsed.footerLines.map((fl, fIdx) => (
                <p key={fIdx}>{renderInline(fl, `ft-${fIdx}`)}</p>
              ))}
            </div>
          </div>
        </footer>
      )}
    </article>
  );
};
