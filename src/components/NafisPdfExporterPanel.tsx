import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileDown,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { GeneratedExamQuestion, LangCode } from '../types/math';
import {
  drawNafisG9Batch,
  NAFIS_DOMAIN_LABELS,
  type NafisDomainFilter,
} from '../data/nafisG9Bank50k';
import {
  drawQuduratBatch,
  QUDURAT_TOPIC_LABELS,
  type QuduratTopicFilter,
} from '../data/quduratBank50k';
import { renderQuestionFigureSvgString } from './QuestionFigureSvg';

interface NafisPdfExporterPanelProps {
  lang: LangCode;
  examTrack?: 'nafis_g9' | 'qudurat';
  defaultDomain?: NafisDomainFilter;
  defaultQuduratTopic?: QuduratTopicFilter;
  onRecordHistory?: (category: string, query: string, result: string) => void;
}

const AR_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function svgStringToPngDataUrl(svgString: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      const vbMatch = svgString.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
      const w = vbMatch ? Math.ceil(Number(vbMatch[1])) : 340;
      const h = vbMatch ? Math.ceil(Number(vbMatch[2])) : 190;
      const scale = 2;
      const img = new Image();
      const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w * scale;
          canvas.height = h * scale;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(encoded);
            return;
          }
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(encoded);
        }
      };
      img.onerror = () => resolve(encoded);
      img.src = encoded;
    } catch {
      resolve('');
    }
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function buildQuestionCardHtml(
  q: GeneratedExamQuestion,
  num: number,
  imgDataUrl?: string
): string {
  const passageHtml = q.passage
    ? `<div style="margin:6px 0;padding:8px 10px;background:#f1f5f9;border-right:3px solid #0284c7;border-radius:6px;font-size:11px;line-height:1.65;color:#1e293b;">${escHtml(q.passage)}</div>`
    : '';
  const figureHtml = imgDataUrl
    ? `<div style="margin:8px 0;text-align:center;"><img src="${imgDataUrl}" alt="" style="display:inline-block;max-width:295px;max-height:165px;width:auto;height:auto;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;" /></div>`
    : '';
  const comparisonHtml =
    q.comparisonA && q.comparisonB
      ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0;">
          <div style="border:1px solid #bae6fd;background:#f0f9ff;border-radius:7px;padding:6px 8px;text-align:center;">
            <div style="font-size:9.5px;font-weight:700;color:#0369a1;">القيمة الأولى</div>
            <div style="font-size:12px;font-weight:800;color:#0f172a;margin-top:2px;">${escHtml(q.comparisonA)}</div>
          </div>
          <div style="border:1px solid #a7f3d0;background:#ecfdf5;border-radius:7px;padding:6px 8px;text-align:center;">
            <div style="font-size:9.5px;font-weight:700;color:#047857;">القيمة الثانية</div>
            <div style="font-size:12px;font-weight:800;color:#0f172a;margin-top:2px;">${escHtml(q.comparisonB)}</div>
          </div>
        </div>`
      : '';
  const optionsHtml = q.options
    .map(
      (opt, idx) =>
        `<div style="display:flex;align-items:center;gap:6px;padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;font-size:11.5px;color:#0f172a;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:4px;background:#e0f2fe;color:#0369a1;font-weight:700;font-size:10.5px;flex-shrink:0;">${AR_LETTERS[idx]}</span>
          <span style="line-height:1.45;">${escHtml(opt)}</span>
        </div>`
    )
    .join('');

  return `
    <div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;margin-bottom:9px;background:#ffffff;page-break-inside:avoid;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:10px;color:#475569;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">
        <span style="font-weight:700;color:#0369a1;">سؤال ${num} · ${escHtml(q.section)}</span>
        <span style="background:#f1f5f9;color:#334155;padding:1px 6px;border-radius:4px;font-weight:600;">${escHtml(q.skillTag)}</span>
      </div>
      ${passageHtml}
      <div style="font-size:12.5px;font-weight:700;color:#0f172a;line-height:1.6;margin-bottom:6px;">${escHtml(q.prompt)}</div>
      ${comparisonHtml}
      ${figureHtml}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px;">
        ${optionsHtml}
      </div>
    </div>
  `;
}

function paginateQuestions(qs: GeneratedExamQuestion[]): GeneratedExamQuestion[][] {
  const pages: GeneratedExamQuestion[][] = [];
  let current: GeneratedExamQuestion[] = [];
  let weight = 0;
  const maxWeight = 100;

  for (const q of qs) {
    const w = q.figure ? 33 : q.passage ? 30 : q.comparisonA ? 25 : 19;
    if (current.length > 0 && weight + w > maxWeight) {
      pages.push(current);
      current = [];
      weight = 0;
    }
    current.push(q);
    weight += w;
  }
  if (current.length > 0) pages.push(current);
  return pages;
}

export const NafisPdfExporterPanel: React.FC<NafisPdfExporterPanelProps> = ({
  lang,
  examTrack = 'nafis_g9',
  defaultDomain = 'all',
  defaultQuduratTopic = 'all',
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const isQudurat = examTrack === 'qudurat';
  const [questionCount, setQuestionCount] = useState<50 | 100 | 150>(100);
  const [domain, setDomain] = useState<NafisDomainFilter>(defaultDomain);
  const [qudTopic, setQudTopic] = useState<QuduratTopicFilter>(defaultQuduratTopic);
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(true);
  const [includeExplanations, setIncludeExplanations] = useState<boolean>(true);
  const [seedOffset, setSeedOffset] = useState<number>(() => Math.floor(Math.random() * 50000));
  const [generating, setGenerating] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ label: string; pct: number }>({ label: '', pct: 0 });
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [lastCount, setLastCount] = useState<number>(0);
  const [lastPageTotal, setLastPageTotal] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const lastQuestionsRef = useRef<GeneratedExamQuestion[]>([]);

  useEffect(() => {
    setDomain(defaultDomain);
  }, [defaultDomain]);

  useEffect(() => {
    setQudTopic(defaultQuduratTopic);
  }, [defaultQuduratTopic]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const activeTopicKey = isQudurat ? qudTopic : domain;
  const domainLabel = isQudurat
    ? QUDURAT_TOPIC_LABELS.find((d) => d.id === qudTopic)?.ar || 'شامل كمي + لفظي'
    : NAFIS_DOMAIN_LABELS.find((d) => d.id === domain)?.ar || 'شامل كل مواضيع نافس ثالث متوسط';
  const trackTitleAr = isQudurat ? 'القدرات العامة (كمي ولفظي)' : 'نافس — ثالث متوسط';

  const handleGeneratePdf = async () => {
    setGenerating(true);
    setError(null);
    setProgress({
      label: isAr ? `جاري تجميع ${questionCount} سؤال مع الأشكال الهندسية...` : `Collecting ${questionCount} questions...`,
      pct: 5,
    });

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.left = '-99999px';
    iframe.style.top = '0';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = '0';
    iframe.style.background = '#ffffff';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      iframe.remove();
      setGenerating(false);
      setError(
        isAr
          ? 'تعذّر تجهيز بيئة إنشاء ملف PDF في هذا المتصفح.'
          : 'Could not initialize PDF renderer in this browser.'
      );
      return;
    }
    iframeDoc.open();
    iframeDoc.write(
      `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>*{box-sizing:border-box;}html,body{margin:0;padding:0;background:#ffffff;color:#0f172a;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;}</style></head><body></body></html>`
    );
    iframeDoc.close();

    try {
      const batch = isQudurat
        ? drawQuduratBatch(seedOffset, (seedOffset % 997) + 17, questionCount, qudTopic)
        : drawNafisG9Batch(seedOffset, (seedOffset % 997) + 17, questionCount, domain);
      const questions = batch.questions;
      lastQuestionsRef.current = questions;

      // Pre-render all SVG diagrams to crisp 2x PNG data URLs
      const figUrls = new Map<string, string>();
      const withFigs = questions.filter((q) => Boolean(q.figure));
      for (let i = 0; i < withFigs.length; i++) {
        const q = withFigs[i];
        if (!q.figure) continue;
        const svgStr = renderQuestionFigureSvgString(q.figure, true);
        const pngUrl = await svgStringToPngDataUrl(svgStr);
        figUrls.set(q.id, pngUrl);
        if (i % 6 === 0) {
          setProgress({
            label: isAr
              ? `جاري رسم الأشكال الهندسية والبيانية (${i + 1}/${withFigs.length})...`
              : `Rendering diagrams (${i + 1}/${withFigs.length})...`,
            pct: 8 + Math.round(((i + 1) / Math.max(1, withFigs.length)) * 18),
          });
        }
      }

      const qPages = paginateQuestions(questions);
      const answerPages: GeneratedExamQuestion[][] = [];
      if (includeAnswers) {
        const perAnsPage = includeExplanations ? 16 : 50;
        for (let i = 0; i < questions.length; i += perAnsPage) {
          answerPages.push(questions.slice(i, i + perAnsPage));
        }
      }

      const totalPages = 1 + qPages.length + answerPages.length;
      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
      const dateStr = new Date().toLocaleDateString('ar-SA');

      const renderHtmlPage = async (html: string, pageIndex: number, isFirst: boolean) => {
        iframeDoc.body.innerHTML = `<div dir="rtl" style="width:794px;height:1123px;box-sizing:border-box;padding:28px 30px;background:#ffffff;color:#0f172a;font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">${html}</div>`;
        const target = iframeDoc.body.firstElementChild as HTMLElement;
        const canvas = await html2canvas(target, {
          scale: 1.5,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: 794,
          height: 1123,
          windowWidth: 794,
          windowHeight: 1123,
          onclone: (clonedDoc) => {
            clonedDoc.querySelectorAll('link[rel="stylesheet"]').forEach((node) => node.remove());
            clonedDoc.querySelectorAll('style').forEach((node) => {
              if (node.textContent && /oklch|oklab|color-mix|lch\(|lab\(/i.test(node.textContent)) {
                node.remove();
              }
            });
          },
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.84);
        if (!isFirst) pdf.addPage('a4', 'p');
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
        setProgress({
          label: isAr
            ? `جاري إنشاء صفحة ${pageIndex} من ${totalPages}...`
            : `Building page ${pageIndex} of ${totalPages}...`,
          pct: 28 + Math.round((pageIndex / totalPages) * 68),
        });
      };

      // Page 1: Cover page
      const figCount = withFigs.length;
      const coverHtml = `
        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;border:3px solid #0284c7;border-radius:18px;padding:40px;background:linear-gradient(180deg,#f0f9ff 0%,#ffffff 60%,#ecfdf5 100%);">
          <div style="display:inline-block;padding:6px 18px;background:#0284c7;color:#ffffff;border-radius:999px;font-size:13px;font-weight:700;margin-bottom:22px;">منصة دروس-تجهزي التعليمية</div>
          <h1 style="font-size:32px;font-weight:800;color:#0f172a;margin:0 0 12px;line-height:1.4;">ملزمة اختبارات ${escHtml(trackTitleAr)}</h1>
          <h2 style="font-size:20px;font-weight:700;color:#0369a1;margin:0 0 28px;">${escHtml(domainLabel)}</h2>
          <div style="display:grid;grid-template-columns:repeat(${figCount > 0 ? 3 : 2},1fr);gap:14px;width:100%;max-width:560px;margin:10px 0 32px;">
            <div style="background:#ffffff;border:1px solid #bae6fd;border-radius:12px;padding:16px;">
              <div style="font-size:26px;font-weight:800;color:#0284c7;">${questions.length}</div>
              <div style="font-size:12px;color:#475569;margin-top:4px;">سؤالاً متنوعاً</div>
            </div>
            ${
              figCount > 0
                ? `<div style="background:#ffffff;border:1px solid #a7f3d0;border-radius:12px;padding:16px;">
                    <div style="font-size:26px;font-weight:800;color:#059669;">${figCount}</div>
                    <div style="font-size:12px;color:#475569;margin-top:4px;">شكلاً ورسمة بيانية</div>
                  </div>`
                : ''
            }
            <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:16px;">
              <div style="font-size:26px;font-weight:800;color:#0f172a;">${totalPages}</div>
              <div style="font-size:12px;color:#475569;margin-top:4px;">صفحة A4 جاهزة</div>
            </div>
          </div>
          <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:18px 24px;max-width:560px;text-align:right;font-size:13px;line-height:1.9;color:#334155;">
            ${
              isQudurat
                ? `<div style="font-weight:700;color:#0f172a;margin-bottom:6px;">تشمل الملزمة أقسام اختبار القدرات العامة:</div>
                  <div>• <strong>القسم الكمي:</strong> النسب والمئوية، السرعة والمسافة، الهندسة، الجبر والمعادلات، الإحصاء والاحتمالات، ومقارنات القيمة الأولى والثانية.</div>
                  <div>• <strong>القسم اللفظي:</strong> التناظر اللفظي، إكمال الجمل، الخطأ السياقي، استيعاب المقروء، والارتباط والاختلاف.</div>`
                : `<div style="font-weight:700;color:#0f172a;margin-bottom:6px;">تشمل الملزمة وفق الإطار المعتمد لنافس ثالث متوسط:</div>
                  <div>• <strong>العلوم:</strong> علوم الحياة (خلية، وراثة، أجهزة، بيئة)، العلوم الفيزيائية، علوم الأرض والفضاء.</div>
                  <div>• <strong>الرياضيات:</strong> الأعداد والعمليات، الجبر والتحليل، الهندسة والقياس والمجسمات (بأشكال مرسومة)، الإحصاء والاحتمالات (برسوم بيانية).</div>
                  <div>• <strong>القراءة (لغتي):</strong> المفردات، الفهم القرائي المباشر والضمني، النقد والتذوق الأدبي، والرسوم المعلوماتية.</div>`
            }
            ${includeAnswers ? '<div style="margin-top:6px;color:#059669;font-weight:700;">✔ تتضمن نموذج الإجابة الكامل في نهاية الملزمة.</div>' : ''}
          </div>
          <div style="margin-top:34px;font-size:12px;color:#64748b;">تاريخ الإصدار: ${escHtml(dateStr)} · drostajhizi.github.io</div>
        </div>
      `;
      await renderHtmlPage(coverHtml, 1, true);

      // Question Pages
      let globalQNum = 1;
      for (let pIdx = 0; pIdx < qPages.length; pIdx++) {
        const chunk = qPages[pIdx];
        const cardsHtml = chunk
          .map((q) => buildQuestionCardHtml(q, globalQNum++, figUrls.get(q.id)))
          .join('');
        const pageHtml = `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0284c7;padding-bottom:6px;margin-bottom:10px;font-size:11px;color:#334155;">
              <span style="font-weight:800;color:#0369a1;">دروس-تجهزي | ملزمة ${escHtml(trackTitleAr)} (${escHtml(domainLabel)})</span>
              <span style="font-weight:600;">${questions.length} سؤال</span>
            </div>
            ${cardsHtml}
          </div>
          <div style="border-top:1px solid #cbd5e1;padding-top:6px;display:flex;justify-content:space-between;font-size:10px;color:#64748b;">
            <span>drostajhizi.github.io — منصة دروس-تجهزي</span>
            <span>صفحة ${pIdx + 2} من ${totalPages}</span>
          </div>
        `;
        await renderHtmlPage(pageHtml, pIdx + 2, false);
      }

      // Answer Key Pages
      let ansGlobalIdx = 1;
      for (let aIdx = 0; aIdx < answerPages.length; aIdx++) {
        const chunk = answerPages[aIdx];
        const bodyHtml = includeExplanations
          ? chunk
              .map((q) => {
                const n = ansGlobalIdx++;
                return `
                  <div style="border:1px solid #cbd5e1;border-radius:7px;padding:6px 10px;margin-bottom:5px;background:#f8fafc;font-size:10.5px;line-height:1.5;">
                    <span style="font-weight:800;color:#0369a1;">س${n}:</span>
                    <span style="font-weight:800;color:#047857;margin:0 6px;">${AR_LETTERS[q.correctIndex]} (${escHtml(q.options[q.correctIndex])})</span>
                    <span style="color:#334155;">— ${escHtml(q.explanation)}</span>
                  </div>
                `;
              })
              .join('')
          : `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;">${chunk
              .map((q) => {
                const n = ansGlobalIdx++;
                return `<div style="border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;text-align:center;background:#f8fafc;font-size:11.5px;"><strong style="color:#0369a1;">${n}:</strong> <strong style="color:#047857;">${AR_LETTERS[q.correctIndex]}</strong></div>`;
              })
              .join('')}</div>`;

        const pageNo = 1 + qPages.length + aIdx + 1;
        const ansHtml = `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #059669;padding-bottom:6px;margin-bottom:10px;">
              <span style="font-size:14px;font-weight:800;color:#047857;">نموذج الإجابة ${includeExplanations ? 'والشرح المختصر ' : ''}(${aIdx + 1}/${answerPages.length})</span>
              <span style="font-size:11px;color:#475569;">${escHtml(trackTitleAr)}</span>
            </div>
            ${bodyHtml}
          </div>
          <div style="border-top:1px solid #cbd5e1;padding-top:6px;display:flex;justify-content:space-between;font-size:10px;color:#64748b;">
            <span>drostajhizi.github.io — منصة دروس-تجهزي</span>
            <span>صفحة ${pageNo} من ${totalPages}</span>
          </div>
        `;
        await renderHtmlPage(ansHtml, pageNo, false);
      }

      const blob = pdf.output('blob');
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      const url = URL.createObjectURL(blob);
      const prefix = isQudurat ? 'qudurat' : 'nafis_g9';
      const safeName = `${prefix}_${activeTopicKey}_${questions.length}_questions.pdf`;

      setDownloadUrl(url);
      setFileName(safeName);
      setFileSize(formatBytes(blob.size));
      setLastCount(questions.length);
      setLastPageTotal(totalPages);
      setProgress({
        label: isAr ? 'تم تجهيز ملف PDF بنجاح!' : 'PDF booklet ready!',
        pct: 100,
      });

      onRecordHistory?.(
        isAr ? (isQudurat ? 'ملزمة PDF القدرات' : 'ملزمة PDF نافس') : isQudurat ? 'Qudurat PDF Booklet' : 'Nafis PDF Booklet',
        `${domainLabel} (${questions.length})`,
        `${totalPages} صفحة · ${formatBytes(blob.size)}`
      );
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isAr
            ? 'تعذّر إنشاء ملف PDF حالياً. جرّب تقليل العدد أو إعادة المحاولة.'
            : 'Failed to generate PDF booklet. Please try again.'
      );
    } finally {
      iframe.remove();
      setGenerating(false);
    }
  };

  const handleVectorPrintFallback = () => {
    const questions =
      lastQuestionsRef.current.length > 0
        ? lastQuestionsRef.current
        : isQudurat
          ? drawQuduratBatch(seedOffset, (seedOffset % 997) + 17, questionCount, qudTopic).questions
          : drawNafisG9Batch(seedOffset, (seedOffset % 997) + 17, questionCount, domain).questions;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const cards = questions
      .map((q, idx) =>
        buildQuestionCardHtml(
          q,
          idx + 1,
          q.figure ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderQuestionFigureSvgString(q.figure, true))}` : undefined
        )
      )
      .join('');

    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>ملزمة ${escHtml(trackTitleAr)} (${questions.length} سؤال)</title><style>body{font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;padding:18px;color:#0f172a;}@media print{body{padding:0;}}</style></head><body><h2 style="text-align:center;color:#0369a1;margin-bottom:14px;">ملزمة اختبارات ${escHtml(trackTitleAr)} (${questions.length} سؤال)</h2>${cards}</body></html>`);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 2000);
    }, 350);
  };

  return (
    <div className="mb-6 rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-gradient-to-l from-sky-50/70 via-white to-emerald-50/40 dark:from-sky-950/30 dark:via-[#111827] dark:to-emerald-950/20 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            <FileDown className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <span>
              {isAr
                ? `إنشاء وتحميل ملزمة PDF (50 / 100 / 150 سؤال) لـ ${trackTitleAr}`
                : `Export Printable PDF Booklet (50 / 100 / 150 Qs)`}
            </span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {isAr
              ? isQudurat
                ? 'ينشئ لك النظام ملف PDF جاهز للطباعة لأسئلة القدرات العامة (كمي ولفظي ومقارنات القيمة الأولى والثانية) مع نموذج الإجابة والشرح المختصر، ويعطيك رابط تحميل مباشر فوراً.'
                : 'ينشئ لك النظام ملف PDF جاهز للطباعة مع الأشكال الهندسية والرسوم البيانية المرسومة (مدرج تكراري، صندوق وطرفاه، قطاعات دائرية، مجسمات، مثلثات وإحداثيات) ونموذج الإجابة، ويعطيك رابط تحميل مباشر فوراً.'
              : 'Generates a real downloadable A4 PDF booklet with an optional answer key and direct download link.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSeedOffset(Math.floor(Math.random() * 500000))}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{isAr ? 'توليد نسخة أسئلة جديدة' : 'New Random Set'}</span>
        </button>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {isAr ? 'عدد أسئلة الملزمة' : 'Number of Questions'}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {([50, 100, 150] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuestionCount(n)}
                className={`h-9 rounded-lg border font-math text-xs sm:text-sm font-bold transition ${
                  questionCount === n
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-400'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {isAr ? (isQudurat ? 'قسم / موضوع القدرات' : 'المادة / المجال') : 'Subject / Domain'}
          </span>
          {isQudurat ? (
            <select
              value={qudTopic}
              onChange={(e) => setQudTopic(e.target.value as QuduratTopicFilter)}
              className="h-9 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {QUDURAT_TOPIC_LABELS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr ? d.ar : d.en}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as NafisDomainFilter)}
              className="h-9 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {NAFIS_DOMAIN_LABELS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr ? d.ar : d.en}
                </option>
              ))}
            </select>
          )}
        </label>

        <div className="flex flex-col justify-end gap-1.5 text-xs text-slate-700 dark:text-slate-200">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(e) => setIncludeAnswers(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span className="font-semibold">
              {isAr ? 'إرفاق نموذج الإجابة في آخر الملزمة' : 'Include Answer Key'}
            </span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              disabled={!includeAnswers}
              checked={includeExplanations && includeAnswers}
              onChange={(e) => setIncludeExplanations(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-40"
            />
            <span className={!includeAnswers ? 'opacity-50' : ''}>
              {isAr ? 'مع شرح مختصر لكل سؤال' : 'Include short explanations'}
            </span>
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={generating}
          onClick={() => void handleGeneratePdf()}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-sky-700 disabled:opacity-60 transition"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
          <span>
            {generating
              ? isAr
                ? 'جاري إنشاء ملف PDF...'
                : 'Building PDF...'
              : isAr
                ? `إنشاء ملف PDF (${questionCount} سؤال)`
                : `Generate PDF (${questionCount} Qs)`}
          </span>
        </button>

        <button
          type="button"
          disabled={generating}
          onClick={handleVectorPrintFallback}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
        >
          <Printer className="h-4 w-4" />
          <span>{isAr ? 'طباعة مباشرة / حفظ كـ PDF' : 'Print / Save PDF'}</span>
        </button>
      </div>

      {/* Progress Bar */}
      {generating && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-sky-700 dark:text-sky-300">
            <span>{progress.label}</span>
            <span className="font-math tabular-nums">{progress.pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${Math.max(5, progress.pct)}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Download Link Card */}
      {downloadUrl && !generating && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/35 p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                {isAr
                  ? `ملف PDF جاهز للتحميل (${lastCount} سؤال · ${lastPageTotal} صفحة)`
                  : `PDF Ready (${lastCount} Qs · ${lastPageTotal} pages)`}
              </div>
              <div dir="ltr" className="text-[11px] font-mono text-emerald-800/80 dark:text-emerald-300/80">
                {fileName} · {fileSize}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={downloadUrl}
              download={fileName}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <Download className="h-4 w-4" />
              <span>{isAr ? 'رابط تحميل ملف PDF' : 'Download PDF Link'}</span>
            </a>
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isAr ? 'معاينة' : 'Preview'}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
