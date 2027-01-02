export interface StudioSlide {
  slideNumber: number;
  heading: string;
  tag: string;
  accent: string;
  bullets: string[];
  highlight?: string;
  narration: string;
  durationSec: number;
  quickCheck?: {
    question: string;
    answer: string;
  };
}

export interface StudioVideoLesson {
  lessonTitle: string;
  subtitle: string;
  estimatedMinutes: number;
  keyTakeaways: string[];
  slides: StudioSlide[];
}

export interface StudioQuizQuestion {
  id: string;
  question: string;
  topicTag: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StudioFlashcard {
  id: string;
  category: string;
  front: string;
  back: string;
  tip?: string;
}

function escHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printViaIsolatedIframe(htmlDoc: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  const doc = iframe.contentDocument || win?.document;
  if (!doc || !win) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(htmlDoc);
  doc.close();

  const triggerPrint = () => {
    try {
      win.focus();
      win.print();
    } finally {
      window.setTimeout(() => iframe.remove(), 1200);
    }
  };

  if (doc.readyState === 'complete') {
    window.setTimeout(triggerPrint, 250);
  } else {
    iframe.onload = () => window.setTimeout(triggerPrint, 250);
  }
}

const BASE_PRINT_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px 28px;
    font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif;
    color: #0f172a;
    background: #ffffff;
    line-height: 1.65;
    font-size: 13px;
  }
  .header {
    border-bottom: 2px solid #0284c7;
    padding-bottom: 12px;
    margin-bottom: 18px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
  }
  .brand { font-size: 11px; color: #0284c7; font-weight: 700; margin-bottom: 4px; }
  h1 { margin: 0; font-size: 20px; color: #0f172a; }
  .meta { font-size: 11px; color: #475569; white-space: nowrap; }
  .student-bar {
    display: flex;
    gap: 16px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 8px 12px;
    margin-bottom: 18px;
    font-size: 12px;
    background: #f8fafc;
  }
  .student-bar span { flex: 1; }
  .q-card {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 11px 14px;
    margin-bottom: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .q-head { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
  .q-num { font-weight: 800; color: #0369a1; }
  .q-tag { font-size: 10px; color: #475569; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 1px 7px; border-radius: 6px; }
  .q-text { font-weight: 700; color: #0f172a; margin: 0 0 8px; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 12.5px; }
  .opt { padding: 4px 8px; border: 1px solid #e2e8f0; border-radius: 6px; background: #ffffff; }
  .page-break { page-break-before: always; break-before: page; }
  .key-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .key-item {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 6px 9px;
    font-size: 11.5px;
    background: #f8fafc;
    break-inside: avoid;
  }
  .key-item strong { color: #047857; }
  .card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .flashcard {
    border: 1.5px dashed #64748b;
    border-radius: 12px;
    padding: 12px 14px;
    break-inside: avoid;
    page-break-inside: avoid;
    background: #ffffff;
  }
  .fc-cat { font-size: 10px; font-weight: 700; color: #4f46e5; margin-bottom: 4px; }
  .fc-front { font-weight: 800; font-size: 13px; color: #0f172a; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; margin-bottom: 6px; }
  .fc-back { font-size: 12px; color: #1e293b; }
  .fc-tip { font-size: 11px; color: #0369a1; margin-top: 6px; background: #f0f9ff; padding: 4px 8px; border-radius: 6px; }
  .slide-box {
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    padding: 12px 16px;
    margin-bottom: 14px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .slide-title { font-size: 15px; font-weight: 800; color: #0f172a; margin: 0 0 6px; }
  .slide-tag { font-size: 10px; font-weight: 700; color: #0284c7; background: #e0f2fe; padding: 1px 8px; border-radius: 99px; display: inline-block; margin-bottom: 4px; }
  .slide-box ul { margin: 6px 0; padding-inline-start: 18px; }
  .slide-hi { background: #fef3c7; border-inline-start: 3px solid #d97706; padding: 6px 10px; border-radius: 6px; font-weight: 700; margin: 6px 0; }
  .slide-nar { font-size: 12px; color: #334155; background: #f8fafc; padding: 7px 10px; border-radius: 6px; margin-top: 6px; }
  @media print {
    body { padding: 12px 14px; }
  }
`;

const OPT_LABELS_AR = ['أ', 'ب', 'ج', 'د'];
const OPT_LABELS_EN = ['A', 'B', 'C', 'D'];

export function printStudioQuiz(
  title: string,
  questions: StudioQuizQuestion[],
  isAr: boolean,
  includeAnswerKey = true
): void {
  const dir = isAr ? 'rtl' : 'ltr';
  const labels = isAr ? OPT_LABELS_AR : OPT_LABELS_EN;
  const dateStr = new Date().toLocaleDateString(isAr ? 'ar-SA' : 'en-US');

  const questionsHtml = questions
    .map(
      (q, i) => `
      <div class="q-card">
        <div class="q-head">
          <span class="q-num">${isAr ? `السؤال ${i + 1}` : `Question ${i + 1}`}</span>
          <span class="q-tag">${escHtml(q.topicTag)}</span>
        </div>
        <p class="q-text">${escHtml(q.question)}</p>
        <div class="opts">
          ${q.options
            .map((opt, oi) => `<div class="opt"><strong>(${labels[oi]})</strong> ${escHtml(opt)}</div>`)
            .join('')}
        </div>
      </div>`
    )
    .join('');

  const keyHtml = includeAnswerKey
    ? `
    <div class="page-break">
      <div class="header">
        <div>
          <div class="brand">${isAr ? 'دروس-تجهزي • مفتاح الإجابة النموذجية' : 'Duroos Tajheez • Answer Key'}</div>
          <h1>${escHtml(title)}</h1>
        </div>
        <div class="meta">${escHtml(String(questions.length))} ${isAr ? 'سؤال' : 'Questions'}</div>
      </div>
      <div class="key-grid">
        ${questions
          .map(
            (q, i) => `
          <div class="key-item">
            <div><strong>${i + 1}) ${labels[q.correctIndex] ?? ''}</strong> — ${escHtml(q.options[q.correctIndex] || '')}</div>
            ${q.explanation ? `<div style="color:#475569;margin-top:2px;">${escHtml(q.explanation)}</div>` : ''}
          </div>`
          )
          .join('')}
      </div>
    </div>`
    : '';

  const html = `<!doctype html>
  <html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
    <head>
      <meta charset="utf-8" />
      <title>${escHtml(title)}</title>
      <style>${BASE_PRINT_CSS}</style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">${isAr ? 'دروس-تجهزي • استوديو المذاكرة الذكي' : 'Duroos Tajheez • Smart Study Studio'}</div>
          <h1>${escHtml(title)}</h1>
        </div>
        <div class="meta">${escHtml(dateStr)} • ${questions.length} ${isAr ? 'سؤال' : 'Qs'}</div>
      </div>
      <div class="student-bar">
        <span>${isAr ? 'اسم الطالب/ـة: ______________________' : 'Student Name: ______________________'}</span>
        <span>${isAr ? 'الصف/الشعبة: ____________' : 'Class: ____________'}</span>
        <span>${isAr ? `الدرجة: ______ / ${questions.length}` : `Score: ______ / ${questions.length}`}</span>
      </div>
      ${questionsHtml}
      ${keyHtml}
    </body>
  </html>`;

  printViaIsolatedIframe(html);
}

export function printStudioFlashcards(title: string, cards: StudioFlashcard[], isAr: boolean): void {
  const dir = isAr ? 'rtl' : 'ltr';
  const cardsHtml = cards
    .map(
      (c, i) => `
      <div class="flashcard">
        <div class="fc-cat">#${i + 1} • ${escHtml(c.category)}</div>
        <div class="fc-front">${escHtml(c.front)}</div>
        <div class="fc-back">${escHtml(c.back)}</div>
        ${c.tip ? `<div class="fc-tip">💡 ${escHtml(c.tip)}</div>` : ''}
      </div>`
    )
    .join('');

  const html = `<!doctype html>
  <html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
    <head>
      <meta charset="utf-8" />
      <title>${escHtml(title)}</title>
      <style>${BASE_PRINT_CSS}</style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">${isAr ? 'دروس-تجهزي • بطاقات المراجعة القابلة للقص' : 'Duroos Tajheez • Printable Flashcards'}</div>
          <h1>${escHtml(title)}</h1>
        </div>
        <div class="meta">${cards.length} ${isAr ? 'بطاقة' : 'Cards'}</div>
      </div>
      <div class="card-grid">${cardsHtml}</div>
    </body>
  </html>`;

  printViaIsolatedIframe(html);
}

export function printStudioVideoHandout(lesson: StudioVideoLesson, isAr: boolean): void {
  const dir = isAr ? 'rtl' : 'ltr';
  const slidesHtml = lesson.slides
    .map(
      (s) => `
      <div class="slide-box">
        <span class="slide-tag">${isAr ? `شريحة ${s.slideNumber}` : `Slide ${s.slideNumber}`} • ${escHtml(s.tag)}</span>
        <h2 class="slide-title">${escHtml(s.heading)}</h2>
        <ul>${s.bullets.map((b) => `<li>${escHtml(b)}</li>`).join('')}</ul>
        ${s.highlight ? `<div class="slide-hi">${escHtml(s.highlight)}</div>` : ''}
        <div class="slide-nar"><strong>${isAr ? 'نص الشرح:' : 'Narration:'}</strong> ${escHtml(s.narration)}</div>
      </div>`
    )
    .join('');

  const html = `<!doctype html>
  <html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
    <head>
      <meta charset="utf-8" />
      <title>${escHtml(lesson.lessonTitle)}</title>
      <style>${BASE_PRINT_CSS}</style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">${isAr ? 'دروس-تجهزي • ملخص شرح الفيديو' : 'Duroos Tajheez • Video Lesson Handout'}</div>
          <h1>${escHtml(lesson.lessonTitle)}</h1>
        </div>
        <div class="meta">${lesson.slides.length} ${isAr ? 'شرائح' : 'Slides'} • ~${lesson.estimatedMinutes} ${isAr ? 'دقائق' : 'min'}</div>
      </div>
      ${slidesHtml}
    </body>
  </html>`;

  printViaIsolatedIframe(html);
}
