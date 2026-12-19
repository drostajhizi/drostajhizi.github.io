import { fmt, num, type StudyToolDef } from './studyToolsTypes';

function numberToArabicWords(nRaw: number): string {
  const n = Math.floor(Math.abs(nRaw));
  if (n === 0) return 'صفر';
  if (n > 999_999) return 'أدخل عدداً حتى 999,999';
  const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const hundreds = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  const under1000 = (x: number): string => {
    const parts: string[] = [];
    const h = Math.floor(x / 100);
    const rem = x % 100;
    if (h) parts.push(hundreds[h]);
    if (rem > 0) {
      if (rem < 20) parts.push(ones[rem]);
      else {
        const o = rem % 10;
        const t = Math.floor(rem / 10);
        if (o) parts.push(`${ones[o]} و${tens[t]}`);
        else parts.push(tens[t]);
      }
    }
    return parts.join(' و');
  };
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  const out: string[] = [];
  if (th === 1) out.push('ألف');
  else if (th === 2) out.push('ألفان');
  else if (th >= 3 && th <= 10) out.push(`${under1000(th)} آلاف`);
  else if (th > 10) out.push(`${under1000(th)} ألفاً`);
  if (rem > 0) out.push(under1000(rem));
  return (nRaw < 0 ? 'سالب ' : '') + out.join(' و');
}

function numberToEnglishWords(nRaw: number): string {
  const n = Math.floor(Math.abs(nRaw));
  if (n === 0) return 'zero';
  if (n > 999_999) return 'Enter a number up to 999,999';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const below1000 = (x: number): string => {
    const p: string[] = [];
    if (x >= 100) p.push(`${ones[Math.floor(x / 100)]} hundred`);
    const r = x % 100;
    if (r >= 20) p.push(tens[Math.floor(r / 10)] + (r % 10 ? '-' + ones[r % 10] : ''));
    else if (r > 0) p.push(ones[r]);
    return p.join(' ');
  };
  const th = Math.floor(n / 1000);
  const rem = n % 1000;
  const out: string[] = [];
  if (th) out.push(`${below1000(th)} thousand`);
  if (rem) out.push(below1000(rem));
  return (nRaw < 0 ? 'minus ' : '') + out.join(' ');
}

const makeTextTool = (
  id: string,
  subject: 'arabic' | 'english',
  categoryAr: string,
  categoryEn: string,
  titleAr: string,
  titleEn: string,
  descAr: string,
  descEn: string,
  defaultText: string,
  fn: (text: string) => { primaryAr: string; primaryEn: string; details?: Array<{ labelAr: string; labelEn: string; value: string }> }
): StudyToolDef => ({
  id,
  subject,
  categoryAr,
  categoryEn,
  titleAr,
  titleEn,
  descAr,
  descEn,
  kind: 'text',
  inputs: [
    {
      key: 'text',
      labelAr: subject === 'arabic' ? 'النص' : 'Input Text',
      labelEn: 'Input Text',
      type: 'textarea',
      defaultValue: defaultText,
    },
  ],
  compute: (v) => fn(v.text || ''),
});

const makeRefTool = (
  id: string,
  subject: 'arabic' | 'english',
  categoryAr: string,
  categoryEn: string,
  titleAr: string,
  titleEn: string,
  descAr: string,
  descEn: string,
  items: Array<[string, string, string, string]>
): StudyToolDef => ({
  id,
  subject,
  categoryAr,
  categoryEn,
  titleAr,
  titleEn,
  descAr,
  descEn,
  kind: 'reference',
  referenceItems: items.map(([headAr, headEn, bodyAr, bodyEn]) => ({ headAr, headEn, bodyAr, bodyEn })),
});

const DEFAULT_AR = 'العلمُ نورٌ يضيءُ طريقَ الإنسانِ، والاجتهادُ مفتاحُ النجاحِ في كلِّ ميدانٍ.';
const DEFAULT_EN = 'Education is the most powerful tool you can use to build a brighter future and achieve excellence.';

export const ARABIC_TOOLS: StudyToolDef[] = [
  makeTextTool('ar-words', 'arabic', 'تحليل النص', 'Text Analysis', 'عدّاد الكلمات', 'Arabic Word Counter', 'يحسب عدد الكلمات الدقيقة.', 'Counts exact words.', DEFAULT_AR, (t) => {
    const words = t.trim().split(/\s+/).filter(Boolean);
    return { primaryAr: `${words.length} كلمة`, primaryEn: `${words.length} words` };
  }),
  makeTextTool('ar-chars', 'arabic', 'تحليل النص', 'Text Analysis', 'عدّاد الحروف (مع/بدون مسافات)', 'Character Counter', 'حساب الحروف العربية والأحرف الكلية.', 'Counts characters with/without spaces.', DEFAULT_AR, (t) => ({
    primaryAr: `${t.replace(/\s/g, '').length} حرف بدون مسافات`,
    primaryEn: `${t.replace(/\s/g, '').length} chars (no spaces)`,
    details: [{ labelAr: 'مع المسافات', labelEn: 'With spaces', value: String(t.length) }],
  })),
  makeTextTool('ar-sentences', 'arabic', 'تحليل النص', 'Text Analysis', 'عدّاد الجمل والفقرات', 'Sentence & Paragraph Counter', 'تحليل بنية النص المقالي.', 'Counts sentences and paragraphs.', DEFAULT_AR, (t) => ({
    primaryAr: `${t.split(/[.!؟?]+/).filter((s) => s.trim()).length} جملة`,
    primaryEn: `${t.split(/[.!؟?]+/).filter((s) => s.trim()).length} sentences`,
    details: [{ labelAr: 'الفقرات', labelEn: 'Paragraphs', value: String(t.split(/\n+/).filter((p) => p.trim()).length) }],
  })),
  makeTextTool('ar-readtime', 'arabic', 'قراءة', 'Reading', 'حساب زمن القراءة العربية', 'Reading Time Estimator', 'بمعدل 180 كلمة/دقيقة.', 'Estimated at 180 wpm.', DEFAULT_AR, (t) => {
    const w = t.trim().split(/\s+/).filter(Boolean).length;
    return { primaryAr: `${Math.max(1, Math.ceil((w / 180) * 60))} ثانية قراءة`, primaryEn: `${Math.max(1, Math.ceil((w / 180) * 60))} sec read`, details: [{ labelAr: 'بالدقائق', labelEn: 'Minutes', value: fmt(w / 180, 2) }] };
  }),
  makeTextTool('ar-strip-tashkeel', 'arabic', 'تشكيل وإملاء', 'Diacritics', 'إزالة التشكيل (الحركات)', 'Remove Arabic Diacritics', 'ينظّف النص من الفتحة والضمة والكسرة والشدة.', 'Strips Arabic harakat cleanly.', DEFAULT_AR, (t) => {
    const clean = t.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    return { primaryAr: clean || '—', primaryEn: clean || '—' };
  }),
  makeTextTool('ar-count-tashkeel', 'arabic', 'تشكيل وإملاء', 'Diacritics', 'عدّاد الحركات والتنوين', 'Harakat Counter', 'يحسب عدد حركات التشكيل داخل النص.', 'Counts diacritic marks.', DEFAULT_AR, (t) => {
    const m = t.match(/[\u064B-\u065F\u0670]/g) || [];
    return { primaryAr: `${m.length} حركة تشكيل`, primaryEn: `${m.length} diacritic marks` };
  }),
  makeTextTool('ar-normalize', 'arabic', 'تشكيل وإملاء', 'Normalization', 'توحيد الهمزات والألف المقصورة', 'Normalize Arabic Letters', 'تحويل (أ إ آ → ا) و(ة → ه) و(ى → ي) للبحث.', 'Normalizes hamza, ta marbuta, alif maqsura.', DEFAULT_AR, (t) => {
    const n = t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    return { primaryAr: n || '—', primaryEn: n || '—' };
  }),
  makeTextTool('ar-freq', 'arabic', 'تحليل النص', 'Text Analysis', 'تكرار الكلمات الأكثر شيوعاً', 'Word Frequency', 'يستخرج أكثر الكلمات تكراراً في النص.', 'Top repeated words.', DEFAULT_AR, (t) => {
    const map = new Map<string, number>();
    for (const w of t.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean)) map.set(w, (map.get(w) || 0) + 1);
    const top = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => `${k} (${c})`).join(' · ');
    return { primaryAr: top || '—', primaryEn: top || '—' };
  }),
  makeTextTool('ar-longest', 'arabic', 'تحليل النص', 'Text Analysis', 'أطول وأقصر كلمة في النص', 'Longest & Shortest Word', 'مقارنة أطوال مفردات الفقرة.', 'Finds longest and shortest tokens.', DEFAULT_AR, (t) => {
    const ws = t.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean);
    if (!ws.length) return { primaryAr: '—', primaryEn: '—' };
    const sorted = [...ws].sort((a, b) => b.length - a.length);
    return { primaryAr: `الأطول: ${sorted[0]} (${sorted[0].length})`, primaryEn: `Longest: ${sorted[0]}`, details: [{ labelAr: 'الأقصر', labelEn: 'Shortest', value: sorted[sorted.length - 1] }] };
  }),
  makeTextTool('ar-unique', 'arabic', 'تحليل النص', 'Text Analysis', 'حذف الكلمات المكررة', 'Unique Words Filter', 'استخراج المفردات الفريدة فقط.', 'Extracts unique words.', DEFAULT_AR, (t) => {
    const u = Array.from(new Set(t.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean)));
    return { primaryAr: `${u.length} كلمة فريدة`, primaryEn: `${u.length} unique words`, details: [{ labelAr: 'القائمة', labelEn: 'List', value: u.slice(0, 20).join('، ') }] };
  }),
  makeTextTool('ar-sort', 'arabic', 'تحليل النص', 'Sorting', 'ترتيب الكلمات أبجدياً (أ–ي)', 'Sort Words Alphabetically', 'يرتب المفردات ترتيباً هجائياً عربياً.', 'Sorts Arabic words alphabetically.', DEFAULT_AR, (t) => {
    const s = t.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean).sort((a, b) => a.localeCompare(b, 'ar'));
    return { primaryAr: s.join(' · ') || '—', primaryEn: s.join(' · ') || '—' };
  }),
  makeTextTool('ar-reverse', 'arabic', 'ألعاب لغوية', 'Wordplay', 'عكس النص وفحص التناظر (Palindromes)', 'Reverse & Palindrome Check', 'يعكس الكلمة ويفحص هل تُقرأ من الجهتين.', 'Checks if text reads same backwards.', 'توت', (t) => {
    const clean = t.replace(/[\s\u064B-\u065F]/g, '');
    const rev = [...clean].reverse().join('');
    const isPal = clean.length > 0 && clean === rev;
    return { primaryAr: `العكس: ${rev || '—'}`, primaryEn: `Reversed: ${rev || '—'}`, details: [{ labelAr: 'متناظر؟', labelEn: 'Palindrome?', value: isPal ? 'نعم ✓' : 'لا' }] };
  }),
  makeTextTool('ar-extract-nums', 'arabic', 'تحليل النص', 'Extraction', 'استخراج الأرقام من النص', 'Extract Numbers', 'يعزل الأرقام الموجودة داخل الفقرة.', 'Extracts numbers from text.', 'سعر الكتاب 45 ريالاً وعدد الصفحات 320 صفحة.', (t) => {
    const nums = t.match(/\d+(?:\.\d+)?/g) || [];
    return { primaryAr: nums.join(' ، ') || 'لا توجد أرقام', primaryEn: nums.join(', ') || 'No numbers' };
  }),
  makeTextTool('ar-clean-spaces', 'arabic', 'تحرير', 'Editing', 'تنظيف المسافات والأسطر الزائدة', 'Trim Extra Spaces', 'يرتب النص لإرساله أو طباعته بشكل أنيق.', 'Cleans duplicate whitespace.', DEFAULT_AR, (t) => {
    const c = t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    return { primaryAr: c || '—', primaryEn: c || '—' };
  }),
  makeTextTool('ar-punct-count', 'arabic', 'إملاء', 'Punctuation', 'فحص علامات الترقيم', 'Punctuation Checker', 'يعد الفواصل والنقاط وعلامات الاستفهام والتعجب.', 'Counts Arabic punctuation marks.', 'هل قرأتَ الكتاب؟ نعم، إنه مفيد جداً!', (t) => {
    const marks = t.match(/[،؛:.!؟?]/g) || [];
    return { primaryAr: `${marks.length} علامة ترقيم`, primaryEn: `${marks.length} punctuation marks`, details: [{ labelAr: 'العلامات', labelEn: 'Marks', value: marks.join(' ') || '—' }] };
  }),
  makeTextTool('ar-hamza-scan', 'arabic', 'إملاء', 'Orthography', 'كاشف كلمات الهمزة في النص', 'Hamza Word Detector', 'يستخرج الكلمات التي تحوي (أ إ آ ء ئ ؤ).', 'Finds words with Arabic hamzas.', DEFAULT_AR, (t) => {
    const found = t.split(/\s+/).filter((w) => /[أإآءئؤ]/.test(w));
    return { primaryAr: found.join(' · ') || 'لا توجد همزات', primaryEn: found.join(' · ') || 'None' };
  }),
  makeTextTool('ar-ta-scan', 'arabic', 'إملاء', 'Orthography', 'كاشف التاء المربوطة والمفتوحة', 'Ta Marbuta / Maftuha Scanner', 'يميز الكلمات المنتهية بـ (ة) و(ت).', 'Lists words ending with ة or ت.', 'المدرسة جميلة والطالبات مجتهدات.', (t) => {
    const ws = t.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean);
    const marb = ws.filter((w) => w.endsWith('ة'));
    const maft = ws.filter((w) => w.endsWith('ت'));
    return { primaryAr: `ة: ${marb.length} | ت: ${maft.length}`, primaryEn: `ة: ${marb.length} | ت: ${maft.length}`, details: [{ labelAr: 'منتهية بـ ة', labelEn: 'Ending in ة', value: marb.join('، ') || '—' }] };
  }),
  makeTextTool('ar-al-sun-moon', 'arabic', 'إملاء', 'Orthography', 'تصنيف اللام الشمسية والقمرية', 'Sun & Moon Letters Classifier', 'أدخل كلمة تبدأ بـ «ال» مثل الشمس أو القمر.', 'Classifies Arabic definite article.', 'الشمس', (t) => {
    const w = t.replace(/[\u064B-\u065F]/g, '').trim().split(/\s+/)[0] || '';
    if (!w.startsWith('ال') || w.length < 3) return { primaryAr: 'أدخل كلمة تبدأ بـ «ال»', primaryEn: 'Enter a word starting with ال' };
    const c = w[2];
    const isMoon = 'ابجحخعغفقكمهويأإآ'.includes(c);
    return { primaryAr: isMoon ? `«${w}» — لام قمرية` : `«${w}» — لام شمسية`, primaryEn: isMoon ? `${w} — Moon letter` : `${w} — Sun letter` };
  }),
  {
    id: 'ar-tafqeet',
    subject: 'arabic',
    categoryAr: 'أعداد ولغتي',
    categoryEn: 'Numbers',
    titleAr: 'تفقيط الأعداد إلى كلمات عربية',
    titleEn: 'Number to Arabic Words (Tafqeet)',
    descAr: 'يحوّل أي عدد حتى 999,999 إلى كتابة عربية صحيحة.',
    descEn: 'Converts integers to Arabic words.',
    kind: 'converter',
    inputs: [{ key: 'n', labelAr: 'العدد', labelEn: 'Number', type: 'number', defaultValue: '1245' }],
    compute: (v) => {
      const txt = numberToArabicWords(num(v.n, 0));
      return { primaryAr: txt, primaryEn: txt };
    },
  },
  makeTextTool('ar-syllable-est', 'arabic', 'تلاوة وإلقاء', 'Speaking', 'حساب زمن الإلقاء والتقديم', 'Arabic Speech Duration', 'بمعدل 130 كلمة/دقيقة للخطب والعروض.', 'Estimated at 130 wpm for speeches.', DEFAULT_AR, (t) => {
    const w = t.trim().split(/\s+/).filter(Boolean).length;
    return { primaryAr: `${Math.max(1, Math.ceil((w / 130) * 60))} ثانية إلقاء`, primaryEn: `${Math.max(1, Math.ceil((w / 130) * 60))} sec speaking` };
  }),
  makeRefTool('ar-irab-core', 'arabic', 'نحو وإعراب', 'Grammar', 'مرجع الإعراب الأساسي السريع', 'Quick I’rab Reference', 'أهم علامات الرفع والنصب والجر.', 'Core nominative/accusative/genitive signs.', [
    ['المبتدأ والخبر', 'Subject & Predicate', 'مرفوعان دائماً (الضمة / الألف / الواو).', 'Always nominative.'],
    ['الفاعل', 'Doer (Fa’il)', 'مرفوع ويدل على من قام بالفعل.', 'Nominative doer of verb.'],
    ['المفعول به', 'Direct Object', 'منصوب ويدل على من وقع عليه الفعل.', 'Accusative receiver of action.'],
    ['المجرور بحرف الجر', 'Prepositional Object', 'مجرور بالكسرة أو الياء بعد (من، إلى، عن، على، في، بـ، كـ، لـ).', 'Genitive after prepositions.'],
    ['المضاف إليه', 'Genitive Construct', 'مجرور دائماً لتحديد الاسم النكرة قبله.', 'Always genitive.'],
  ]),
  makeRefTool('ar-kana', 'arabic', 'نحو', 'Grammar', 'كان وأخواتها (الأفعال الناسخة)', 'Kana & Its Sisters', 'ترفع المبتدأ وتنصب الخبر.', 'Raise subject, lower predicate.', [
    ['كان / أصبح / أضحى / ظل / أمسى / بات', 'Time Verbs', 'ترفع الاسم وتنصب الخبر (كان الجوُّ جميلاً).', 'Raise subject, accusative predicate.'],
    ['صار / ليس / ما زال / ما دام', 'State & Negation', 'تفيد التحويل أو النفي أو الاستمرار.', 'Transformation, negation, continuity.'],
  ]),
  makeRefTool('ar-inna', 'arabic', 'نحو', 'Grammar', 'إنَّ وأخواتها (الحروف الناسخة)', 'Inna & Its Sisters', 'تنصب المبتدأ وترفع الخبر.', 'Accusative subject, nominative predicate.', [
    ['إنَّ / أنَّ', 'Emphasis', 'للتوكيد (إنَّ العلمَ نورٌ).', 'For emphasis.'],
    ['كأنَّ / لكنَّ / ليت / لعل', 'Comparison / Wish / Hope', 'تشبيه، استدراك، تمنٍّ، ترجٍّ.', 'Simile, contrast, wish, hope.'],
  ]),
  makeRefTool('ar-five-nouns', 'arabic', 'نحو', 'Grammar', 'الأسماء الخمسة وإعرابها', 'The Five Nouns', 'أب، أخ، حم، فو، ذو.', 'Ab, Akh, Ham, Fu, Dhu.', [
    ['الرفع بالواو', 'Nominative (و)', 'جاء أبوكَ / حضر أخو محمدٍ.', 'Uses و.'],
    ['النصب بالألف', 'Accusative (ا)', 'رأيتُ أباكَ / احترمْ ذا العلمِ.', 'Uses ا.'],
    ['الجر بالياء', 'Genitive (ي)', 'سلّمتُ على أخيكَ.', 'Uses ي.'],
  ]),
  makeRefTool('ar-five-verbs', 'arabic', 'نحو', 'Grammar', 'الأفعال الخمسة', 'The Five Verbs', 'كل مضارع اتصلت به ألف الاثنين أو واو الجماعة أو ياء المخاطبة.', 'Present verbs with dual/plural/fem. endings.', [
    ['الرفع بثبوت النون', 'Nominative', 'يكتبان، يكتبون، تكتبين.', 'Keep noon.'],
    ['النصب والجزم بحذف النون', 'Accusative/Jussive', 'لن يكتبوا، لم تكتبا.', 'Drop noon.'],
  ]),
  makeRefTool('ar-hal-tamyeez', 'arabic', 'نحو', 'Grammar', 'الفرق بين الحال والتمييز', 'Hal vs Tamyeez', 'قاعدة ذهبية للتمييز في الاختبارات.', 'Quick distinction rule.', [
    ['الحال', 'Hal (Condition)', 'يُجيب عن «كيف؟» ومشتق يبيّن الهيئة (عاد الطالبُ مسروراً).', 'Answers How?'],
    ['التمييز', 'Tamyeez (Specification)', 'يُزيل غموض اسم/عدد قبله (اشتريتُ عشرين كتاباً).', 'Clarifies quantity/measure.'],
  ]),
  makeRefTool('ar-hamzat-wasl', 'arabic', 'إملاء', 'Orthography', 'همزة الوصل وهمزة القطع', 'Wasl vs Qat’ Hamza', 'القاعدة السريعة لاختبارها بوضع (و) قبل الكلمة.', 'Test with “و” before the word.', [
    ['اختبار الواو', 'The Waw Test', 'إن نُطقت الهمزة فهي قطع (وأحمد)، وإن اختفت فهي وصل (والعلم / واستغفر).', 'If heard = Qat’, silent = Wasl.'],
    ['مواضع الوصل', 'Wasl Positions', 'ال التعريف، الأسماء العشرة (ابن، اسم، امرؤ...)، أمر الثلاثي، الخماسي والسداسي.', 'Article ال, امرؤ, اسم, forms V/VI/X.'],
  ]),
  makeRefTool('ar-hamza-mid', 'arabic', 'إملاء', 'Orthography', 'ترتيب قوة الحركات (الهمزة المتوسطة)', 'Vowel Strength for Hamza', 'الأقوى يحدد الكرسي.', 'Strongest vowel determines seat.', [
    ['1. الكسرة (ئ)', 'Kasra (ئ)', 'أقوى الحركات — تُكتب على نبرة (بئر، سُئل).', 'Strongest → seat on ي.'],
    ['2. الضمة (ؤ)', 'Damma (ؤ)', 'أقوى من الفتحة والسكون (مؤمن، سؤال).', 'Seat on و.'],
    ['3. الفتحة (أ)', 'Fatha (أ)', 'أقوى من السكون (سأل، فأس).', 'Seat on ا.'],
    ['4. السكون', 'Sukun', 'أضعف الحالات (قراءة — على السطر بعد ألف).', 'Weakest.'],
  ]),
  makeRefTool('ar-badi', 'arabic', 'بلاغة', 'Rhetoric', 'علم البديع (الطباق، المقابلة، الجناس، السجع)', 'Rhetorical Devices', 'الأكثر تكراراً في القدرات ولغتي.', 'Frequent exam rhetoric figures.', [
    ['الطباق والمقابلة', 'Antithesis', 'جمع كلمتين متضادتين (الليل/النهار) أو جملتين متضادتين.', 'Opposite words or clauses.'],
    ['الجناس', 'Paronomasia', 'تشابه لفظين مع اختلاف المعنى (صليتُ المغربَ في المغربِ).', 'Similar sounding, different meaning.'],
    ['السجع', 'Rhymed Prose', 'اتفاق أواخر الجمل في الحرف الأخير.', 'Matching clause endings.'],
  ]),
  makeRefTool('ar-bayan', 'arabic', 'بلاغة', 'Rhetoric', 'علم البيان (التشبيه، الاستعارة، الكناية)', 'Figures of Speech', 'أركان التشبيه وأنواع الاستعارة.', 'Simile, metaphor, metonymy.', [
    ['التشبيه', 'Simile', 'مشبه + مشبه به + أداة + وجه شبه (الجندي كالأسد شجاعةً).', 'Explicit comparison.'],
    ['الاستعارة', 'Metaphor', 'تشبيه حُذف أحد طرفيه (ابتسم الصباح — مكنية).', 'Implicit comparison.'],
    ['الكناية', 'Metonymy', 'لفظ يُراد به لازم معناه (فلان كثير الرماد = كريم).', 'Indirect implied meaning.'],
  ]),
  makeRefTool('ar-arud', 'arabic', 'شعر وعروض', 'Prosody', 'أشهر البحور الشعرية العربية', 'Major Arabic Meters', 'مفاتيح البحور للتذكر السريع.', 'Classic meter keys.', [
    ['الطويل', 'Al-Tawil', 'فعولن مفاعيلن فعولن مفاعلن', 'Long classic meter.'],
    ['الكامل', 'Al-Kamil', 'متفاعلن متفاعلن متفاعلن', 'Balanced heroic meter.'],
    ['الوافر', 'Al-Wafir', 'مفاعلتن مفاعلتن فعولن', 'Flowing rhythmic meter.'],
    ['البسيط', 'Al-Basit', 'مستفعلن فاعلن مستفعلن فاعلن', 'Clear narrative meter.'],
  ]),
  makeRefTool('ar-qud-analogy', 'arabic', 'القدرات اللفظي', 'Qudurat Verbal', 'علاقات التناظر اللفظي الشائعة', 'Verbal Analogy Patterns', 'أهم العلاقات التي تتكرر في القدرات.', 'Most common GAT analogy types.', [
    ['ترادف / تضاد', 'Synonym / Antonym', 'سعادة : فرح  |  قوي : ضعيف', 'Same vs opposite meaning.'],
    ['جزء إلى كل', 'Part to Whole', 'غرفة : منزل  |  غصن : شجرة', 'Part inside whole.'],
    ['سبب ونتيجة', 'Cause & Effect', 'إهمال : رسوب  |  اجتهاد : تفوق', 'Action → outcome.'],
    ['آلة ووظيفة', 'Tool & Function', 'مقص : قص  |  ميزان : وزن', 'Tool → purpose.'],
    ['مكان وزمان', 'Place / Time', 'مطار : طائرة  |  ليل : نوم', 'Context relationship.'],
  ]),
  makeRefTool('ar-verb-types', 'arabic', 'صرف', 'Morphology', 'الفعل الصحيح والمعتل', 'Sound vs Weak Verbs', 'التصنيف الأساسي في الصرف.', 'Core verb classification.', [
    ['صحيح سالم / مهموز / مضاعف', 'Sound Verbs', 'كتب (سالم)، أكل (مهموز)، مدّ (مضاعف).', 'No weak letters (و ا ي).'],
    ['مثال / أجوف / ناقص', 'Weak Verbs', 'وعد (مثال)، قال (أجوف)، سعى (ناقص).', 'Weak letter initial/middle/end.'],
  ]),
  makeRefTool('ar-mizan', 'arabic', 'صرف', 'Morphology', 'الميزان الصرفي (ف ع ل)', 'Morphological Scale', 'وزن الكلمات العربية واستخراج جذرها.', 'Finding roots using ف ع ل.', [
    ['كاتب ← فاعل', 'Katib → Fa’il', 'الجذر: كتب', 'Root: k-t-b.'],
    ['مكتوب ← مفعول', 'Maktub → Maf’ul', 'الجذر: كتب', 'Root: k-t-b.'],
    ['استغفر ← استفعل', 'Istaghfara → Istaf’ala', 'الجذر: غفر', 'Root: gh-f-r.'],
  ]),
  makeRefTool('ar-majroor', 'arabic', 'نحو', 'Grammar', 'المشتقات (اسم الفاعل والمفعول والتفضيل)', 'Arabic Derivatives', 'أوزان المشتقات من الثلاثي.', 'Core derived noun patterns.', [
    ['اسم الفاعل (فاعل)', 'Active Participle', 'كاتب، قارئ، عالم.', 'Doer noun.'],
    ['اسم المفعول (مفعول)', 'Passive Participle', 'مكتوب، مفهوم، مسموع.', 'Receiver noun.'],
    ['اسم التفضيل (أفعل)', 'Superlative', 'أكبر، أجمل، أفضل.', 'Comparative/superlative.'],
  ]),
  makeRefTool('ar-essay-ar', 'arabic', 'تعبير', 'Writing', 'قالب كتابة مقال احترافي', 'Arabic Essay Structure', 'توزيع الأفكار للموضوعات الإنشائية.', 'Structured essay plan.', [
    ['المقدمة', 'Introduction', 'جملة جاذبة + تمهيد + الفكرة الرئيسية.', 'Hook + context + thesis.'],
    ['العرض (فقرتان أو 3)', 'Body Paragraphs', 'فكرة + دليل/مثال + شرح + ربط.', 'Point + evidence + explain.'],
    ['الخاتمة', 'Conclusion', 'تلخيص الفكرة + توصية أو حكمة.', 'Summary + takeaway.'],
  ]),
  makeRefTool('ar-formal-msg', 'arabic', 'تعبير', 'Writing', 'قالب رسالة رسمية / طلب مدرسي', 'Formal Letter Template', 'صيغة مرتبة لمخاطبة المعلم أو الإدارة.', 'Clean polite request format.', [
    ['التحية والافتتاح', 'Greeting', 'السلام عليكم ورحمة الله وبركاته، الأستاذ الفاضل...', 'Polite opening.'],
    ['الموضوع والمطلب', 'Body', 'أود التقدم بطلب (...) وذلك للأسباب التالية (...).', 'Clear concise purpose.'],
    ['الختام والتوقيع', 'Closing', 'ولكم جزيل الشكر والتقدير. الطالب/ـة: ...', 'Thanks & signature.'],
  ]),
  makeRefTool('ar-common-errors', 'arabic', 'إملاء', 'Spelling', 'أخطاء إملائية شائعة وتصحيحها', 'Common Spelling Fixes', 'تجنّبها في الكتابة والاختبارات.', 'Quick corrections.', [
    ['إن شاء الله (وليس إنشاء)', 'In sha Allah', 'الإنشاء يعني البناء والتأليف!', 'Separate إن and شاء.'],
    ['لكن (وليس لاكن)', 'Lakin', 'تُنطق بألف ولا تُكتب.', 'No alef written.'],
    ['هذا / هذه / ذلك (دون ألف)', 'Demonstratives', 'لا تُكتب ألف بعد الهاء أو الذال.', 'Omit spoken alef.'],
    ['مساءً (دون ألف تنوين)', 'Masa’an', 'الهمزة المسبوقة بألف لا يوضع بعدها ألف تنوين.', 'No trailing alef.'],
  ]),
  makeRefTool('ar-adawat-rabt', 'arabic', 'تعبير', 'Transitions', 'أدوات الربط بين الجمل', 'Arabic Transition Words', 'تُقوّي أسلوبك في التعبير والتلخيص.', 'Connective phrases.', [
    ['الإضافة', 'Addition', 'إضافةً إلى ذلك، علاوةً على، كما أنَّ، فضلاً عن.', 'Furthermore, moreover.'],
    ['الاستدراك والتقابل', 'Contrast', 'غير أنَّ، إلا أنَّ، على النقيض، في المقابل.', 'However, in contrast.'],
    ['النتيجة والتعليل', 'Cause & Result', 'لذلك، ومن ثمَّ، بناءً عليه، نظراً لأنَّ.', 'Therefore, because.'],
  ]),
  makeRefTool('ar-summary-steps', 'arabic', 'قراءة', 'Comprehension', 'خطوات تلخيص نص قرائي', 'Text Summarization Steps', 'كيف تحفظ الأفكار الأساسية بسرعة.', 'Distill key ideas fast.', [
    ['1. اقرأ العنوان والفكرة الأولى والأخيرة', 'Skim Structure', 'تمنحك الإطار العام للنص.', 'Find frame first.'],
    ['2. احذف الأمثلة والتفاصيل الزائدة', 'Trim Details', 'احتفظ بالأفكار المحورية فقط.', 'Keep core points.'],
    ['3. أعد الصياغة بأسلوبك المختصر', 'Paraphrase', 'في ثلث طول النص الأصلي تقريباً.', 'Aim for ~1/3 length.'],
  ]),
];

export const ENGLISH_TOOLS: StudyToolDef[] = [
  makeTextTool('en-words', 'english', 'Writing', 'Writing', 'عدّاد الكلمات الإنجليزية', 'Word Counter', 'Counts English words accurately.', 'Counts exact words.', DEFAULT_EN, (t) => {
    const w = t.trim().split(/\s+/).filter(Boolean).length;
    return { primaryAr: `${w} كلمة`, primaryEn: `${w} words` };
  }),
  makeTextTool('en-chars', 'english', 'Writing', 'Writing', 'عدّاد الحروف والمسافات', 'Character Counter', 'With and without spaces.', 'Counts characters.', DEFAULT_EN, (t) => ({
    primaryAr: `${t.replace(/\s/g, '').length} حرف`,
    primaryEn: `${t.replace(/\s/g, '').length} chars (no spaces)`,
    details: [{ labelAr: 'مع المسافات', labelEn: 'With spaces', value: String(t.length) }],
  })),
  makeTextTool('en-readability', 'english', 'Reading', 'Reading', 'مؤشر سهولة القراءة (Flesch)', 'Flesch Readability Score', 'تقييم مستوى صعوبة الفقرة الإنجليزية.', 'Estimates text readability level.', DEFAULT_EN, (t) => {
    const words = t.match(/[A-Za-z]+/g) || [];
    const sents = Math.max(1, t.split(/[.!?]+/).filter((s) => s.trim()).length);
    const syl = words.reduce((a, w) => a + Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length), 0);
    const score = words.length ? 206.835 - 1.015 * (words.length / sents) - 84.6 * (syl / words.length) : 0;
    const lvl = score >= 70 ? 'Easy / سهل' : score >= 50 ? 'Standard / متوسط' : 'Academic / متقدم';
    return { primaryAr: `${fmt(score, 1)} (${lvl})`, primaryEn: `${fmt(score, 1)} (${lvl})` };
  }),
  makeTextTool('en-upper', 'english', 'Formatting', 'Formatting', 'تحويل إلى أحرف كبيرة UPPERCASE', 'UPPERCASE Converter', 'Converts all text to uppercase.', 'Converts to uppercase.', DEFAULT_EN, (t) => ({ primaryAr: t.toUpperCase(), primaryEn: t.toUpperCase() })),
  makeTextTool('en-lower', 'english', 'Formatting', 'Formatting', 'تحويل إلى أحرف صغيرة lowercase', 'lowercase Converter', 'Converts all text to lowercase.', 'Converts to lowercase.', DEFAULT_EN, (t) => ({ primaryAr: t.toLowerCase(), primaryEn: t.toLowerCase() })),
  makeTextTool('en-title', 'english', 'Formatting', 'Formatting', 'تحويل إلى Title Case', 'Title Case Converter', 'Capitalizes the start of every word.', 'Capitalizes every word.', DEFAULT_EN, (t) => {
    const r = t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    return { primaryAr: r, primaryEn: r };
  }),
  makeTextTool('en-sentence', 'english', 'Formatting', 'Formatting', 'تحويل إلى Sentence case', 'Sentence Case Converter', 'Capitalizes start of sentences.', 'Sentence casing.', 'hello world. this is a test! learning is fun.', (t) => {
    const r = t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
    return { primaryAr: r, primaryEn: r };
  }),
  makeTextTool('en-camel', 'english', 'Formatting', 'Coding/Text', 'تحويل إلى camelCase و snake_case', 'camelCase / snake_case', 'مفيد للمشاريع والبرمجة والمصطلحات.', 'Converts phrase to variable cases.', 'study smart every day', (t) => {
    const ws = t.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    const camel = ws.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('');
    return { primaryAr: camel || '—', primaryEn: camel || '—', details: [{ labelAr: 'snake_case', labelEn: 'snake_case', value: ws.join('_') || '—' }] };
  }),
  makeTextTool('en-article', 'english', 'Grammar', 'Grammar', 'أداة التعريف (a / an)', 'a vs an Checker', 'أدخل اسماً إنجليزياً لمعرفة استخدام a أو an.', 'Suggests “a” or “an”.', 'umbrella', (t) => {
    const w = t.trim().split(/\s+/)[0]?.toLowerCase() || '';
    if (!w) return { primaryAr: '—', primaryEn: '—' };
    const useAn = (/^[aeiou]/.test(w) && !/^(uni|use|eur|one)/.test(w)) || /^(honest|hour|heir)/.test(w);
    return { primaryAr: `${useAn ? 'an' : 'a'} ${w}`, primaryEn: `${useAn ? 'an' : 'a'} ${w}` };
  }),
  makeTextTool('en-plural', 'english', 'Grammar', 'Grammar', 'جمع الكلمات الإنجليزية', 'English Pluralizer', 'يحوّل الاسم المفرد إلى صيغة الجمع.', 'Converts singular nouns to plural.', 'city', (t) => {
    const w = t.trim().split(/\s+/)[0]?.toLowerCase() || '';
    const irr: Record<string, string> = { child: 'children', man: 'men', woman: 'women', person: 'people', tooth: 'teeth', foot: 'feet', mouse: 'mice', goose: 'geese', leaf: 'leaves', knife: 'knives', life: 'lives', wife: 'wives' };
    let res = irr[w] || (/(s|x|z|ch|sh)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`);
    return { primaryAr: `${w} → ${res}`, primaryEn: `${w} → ${res}` };
  }),
  makeTextTool('en-expand', 'english', 'Grammar', 'Writing', 'فك الاختصارات (don’t → do not)', 'Contractions Expander', 'مفيد للكتابة الأكاديمية الرسمية.', 'Expands contractions for formal essays.', "I'm sure we don't want to fail, it's important.", (t) => {
    const map: Array<[RegExp, string]> = [
      [/\bdon't\b/gi, 'do not'], [/\bdoesn't\b/gi, 'does not'], [/\bdidn't\b/gi, 'did not'],
      [/\bcan't\b/gi, 'cannot'], [/\bwon't\b/gi, 'will not'], [/\bit's\b/gi, 'it is'],
      [/\bi'm\b/gi, 'I am'], [/\byou're\b/gi, 'you are'], [/\bwe're\b/gi, 'we are'],
      [/\bthey're\b/gi, 'they are'], [/\bisn't\b/gi, 'is not'], [/\baren't\b/gi, 'are not'],
    ];
    let out = t;
    for (const [re, rep] of map) out = out.replace(re, rep);
    return { primaryAr: out, primaryEn: out };
  }),
  makeTextTool('en-vowels', 'english', 'Phonetics', 'Phonetics', 'عدّاد الحروف المتحركة والساكنة', 'Vowel & Consonant Counter', 'تحليل صوتي سريع للنص الإنجليزي.', 'Counts vowels and consonants.', DEFAULT_EN, (t) => {
    const v = (t.match(/[aeiou]/gi) || []).length;
    const c = (t.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length;
    return { primaryAr: `متحركة: ${v} | ساكنة: ${c}`, primaryEn: `Vowels: ${v} | Consonants: ${c}` };
  }),
  makeTextTool('en-freq', 'english', 'Vocabulary', 'Vocabulary', 'تكرار الكلمات الإنجليزية', 'Word Frequency', 'Finds the most repeated words.', 'Top repeated words.', DEFAULT_EN, (t) => {
    const map = new Map<string, number>();
    for (const w of (t.toLowerCase().match(/[a-z]+/g) || [])) map.set(w, (map.get(w) || 0) + 1);
    const top = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => `${k} (${c})`).join(' · ');
    return { primaryAr: top || '—', primaryEn: top || '—' };
  }),
  makeTextTool('en-sort', 'english', 'Vocabulary', 'Vocabulary', 'ترتيب الكلمات أبجدياً (A–Z)', 'Alphabetical Sorter', 'Sorts words A to Z.', 'A-Z word sorter.', 'zebra apple mango banana', (t) => {
    const s = (t.match(/[A-Za-z]+/g) || []).sort((a, b) => a.localeCompare(b, 'en'));
    return { primaryAr: s.join(', '), primaryEn: s.join(', ') };
  }),
  makeTextTool('en-dedupe', 'english', 'Vocabulary', 'Editing', 'إزالة الكلمات المكررة', 'Duplicate Word Remover', 'Keeps each unique word once.', 'Removes duplicates.', 'study study smart and learn learn well', (t) => {
    const u = Array.from(new Set(t.trim().split(/\s+/).filter(Boolean)));
    return { primaryAr: u.join(' '), primaryEn: u.join(' ') };
  }),
  {
    id: 'en-num-words',
    subject: 'english',
    categoryAr: 'أرقام وكتابة',
    categoryEn: 'Numbers',
    titleAr: 'تحويل الأرقام إلى كلمات إنجليزية',
    titleEn: 'Number to English Words',
    descAr: 'تحويل الأعداد حتى 999,999 إلى كلمات.',
    descEn: 'Spell out numbers up to 999,999.',
    kind: 'converter',
    inputs: [{ key: 'n', labelAr: 'Number / العدد', labelEn: 'Number', type: 'number', defaultValue: '2026' }],
    compute: (v) => {
      const txt = numberToEnglishWords(num(v.n, 0));
      return { primaryAr: txt, primaryEn: txt };
    },
  },
  makeTextTool('en-speaktime', 'english', 'Speaking', 'Speaking', 'حساب زمن التحدث بالإنجليزية', 'Speaking Time Calculator', 'Based on 130 words/min presentation pace.', 'Estimates presentation duration.', DEFAULT_EN, (t) => {
    const w = t.trim().split(/\s+/).filter(Boolean).length;
    return { primaryAr: `${Math.max(1, Math.ceil((w / 130) * 60))} ثانية`, primaryEn: `${Math.max(1, Math.ceil((w / 130) * 60))} seconds` };
  }),
  makeTextTool('en-reverse', 'english', 'Wordplay', 'Wordplay', 'عكس النص الإنجليزي', 'Reverse Text', 'Reverses characters cleanly.', 'Reverses text.', 'level', (t) => {
    const r = [...t].reverse().join('');
    return { primaryAr: r, primaryEn: r };
  }),
  makeTextTool('en-longest', 'english', 'Vocabulary', 'Vocabulary', 'أطول كلمة في النص', 'Longest Word Finder', 'Useful for vocabulary building.', 'Finds longest word.', DEFAULT_EN, (t) => {
    const ws = t.match(/[A-Za-z]+/g) || [];
    const longest = ws.sort((a, b) => b.length - a.length)[0] || '—';
    return { primaryAr: `${longest} (${longest.length})`, primaryEn: `${longest} (${longest.length} letters)` };
  }),
  makeTextTool('en-clean', 'english', 'Editing', 'Editing', 'تنظيف النص والمسافات الزائدة', 'Whitespace Cleaner', 'Tidies paragraphs and spaces.', 'Cleans spaces.', DEFAULT_EN, (t) => {
    const c = t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    return { primaryAr: c, primaryEn: c };
  }),
  makeRefTool('en-tenses', 'english', 'Grammar', 'Grammar', 'جميع الأزمنة الـ 12 في الإنجليزية', 'All 12 English Tenses', 'القاعدة مع مثال لكل زمن.', 'Formulas & examples for every tense.', [
    ['Present Simple', 'Present Simple', 'S + V(s/es) — She studies daily.', 'Habits & facts.'],
    ['Present Continuous', 'Present Continuous', 'am/is/are + V-ing — I am reading now.', 'Happening now.'],
    ['Present Perfect', 'Present Perfect', 'have/has + V3 — They have finished.', 'Completed with present link.'],
    ['Past Simple', 'Past Simple', 'S + V2 — He solved it yesterday.', 'Finished past action.'],
    ['Past Continuous', 'Past Continuous', 'was/were + V-ing — I was studying at 8.', 'Ongoing past action.'],
    ['Future Simple', 'Future Simple', 'will + V1 — We will succeed.', 'Decisions/predictions.'],
  ]),
  makeRefTool('en-irregular', 'english', 'Vocabulary', 'Verbs', 'أهم الأفعال الشاذة (V1 / V2 / V3)', 'Top Irregular Verbs', 'جدول سريع للحفظ والمراجعة.', 'Essential irregular verb forms.', [
    ['go → went → gone', 'go', 'يذهب', 'To move/travel.'],
    ['write → wrote → written', 'write', 'يكتب', 'To compose text.'],
    ['take → took → taken', 'take', 'يأخذ', 'To grab/receive.'],
    ['see → saw → seen', 'see', 'يرى', 'To perceive visually.'],
    ['buy → bought → bought', 'buy', 'يشتري', 'To purchase.'],
    ['teach → taught → taught', 'teach', 'يعلّم', 'To instruct.'],
    ['think → thought → thought', 'think', 'يفكر', 'To reflect.'],
    ['speak → spoke → spoken', 'speak', 'يتحدث', 'To talk.'],
    ['know → knew → known', 'know', 'يعرف', 'To understand.'],
    ['begin → began → begun', 'begin', 'يبدأ', 'To start.'],
  ]),
  makeRefTool('en-prepositions', 'english', 'Grammar', 'Grammar', 'حروف الجر (in / on / at)', 'Prepositions (in/on/at)', 'القاعدة الذهبية للزمان والمكان.', 'Time & place triangle rule.', [
    ['IN (عام / كبير)', 'IN (General)', 'in 2026, in July, in Saudi Arabia, in the morning.', 'Months, years, cities, rooms.'],
    ['ON (محدد / سطح)', 'ON (Specific Day)', 'on Monday, on May 5, on the table, on the bus.', 'Days, dates, surfaces.'],
    ['AT (دقيق / نقطة)', 'AT (Exact Time/Point)', 'at 7:30, at noon, at school, at night.', 'Clock times, exact locations.'],
  ]),
  makeRefTool('en-conditionals', 'english', 'Grammar', 'Grammar', 'الجمل الشرطية (If Conditionals 0–3)', 'Conditionals (0–3)', 'جميع حالات If مع أمثلة.', 'All four conditional formulas.', [
    ['Zero (حقيقة)', 'Zero Conditional', 'If + Present, Present — If you heat ice, it melts.', 'Scientific facts.'],
    ['First (واقعي)', 'First Conditional', 'If + Present, will + V1 — If you study, you will pass.', 'Real future.'],
    ['Second (تخيّلي)', 'Second Conditional', 'If + Past, would + V1 — If I had time, I would travel.', 'Hypothetical.'],
    ['Third (ندم/ماضٍ)', 'Third Conditional', 'If + had V3, would have V3.', 'Imaginary past.'],
  ]),
  makeRefTool('en-passive', 'english', 'Grammar', 'Grammar', 'المبني للمجهول (Passive Voice)', 'Active to Passive Voice', 'be + V3 حسب الزمن.', 'Convert active sentences.', [
    ['Present Simple', 'Present Simple', 'The teacher explains the lesson → The lesson is explained.', 'am/is/are + V3.'],
    ['Past Simple', 'Past Simple', 'He wrote the book → The book was written.', 'was/were + V3.'],
    ['Future', 'Future', 'They will build a school → A school will be built.', 'will be + V3.'],
  ]),
  makeRefTool('en-modals', 'english', 'Grammar', 'Grammar', 'الأفعال الناقصة (Modal Verbs)', 'Modal Verbs Guide', 'can, could, must, should, may, might.', 'Usage summary.', [
    ['can / could', 'Ability / Request', 'I can swim. Could you help me?', 'Ability & polite request.'],
    ['must / have to', 'Obligation', 'You must wear a seatbelt.', 'Strong necessity.'],
    ['should / ought to', 'Advice', 'You should review daily.', 'Recommendation.'],
    ['may / might', 'Possibility', 'It might rain tonight.', 'Chance/permission.'],
  ]),
  makeRefTool('en-comparatives', 'english', 'Grammar', 'Grammar', 'المقارنة والتفضيل (Comparatives)', 'Comparatives & Superlatives', 'tall → taller → tallest.', 'Short vs long adjectives.', [
    ['Short (1 syllable)', 'Short Adjectives', 'fast → faster than → the fastest', 'Add -er / -est.'],
    ['Long (2+ syllables)', 'Long Adjectives', 'important → more important → the most important', 'Use more / most.'],
    ['Irregular', 'Irregular', 'good→better→best | bad→worse→worst', 'Memorize directly.'],
  ]),
  makeRefTool('en-phrasal', 'english', 'Vocabulary', 'Idioms', 'الأفعال المركبة الشائعة (Phrasal Verbs)', 'Essential Phrasal Verbs', 'مفيدة جداً في STEP وIELTS.', 'Frequently tested verbs.', [
    ['give up', 'give up', 'يستسلم / يتوقف عن المحاولة', 'Quit trying.'],
    ['look forward to', 'look forward to', 'يتطلع بشوق إلى', 'Anticipate eagerly.'],
    ['figure out', 'figure out', 'يكتشف / يفهم الحل', 'Solve or understand.'],
    ['carry on', 'carry on', 'يستمر / يواصل', 'Continue.'],
    ['turn down', 'turn down', 'يرفض / يخفض الصوت', 'Reject or lower.'],
  ]),
  makeRefTool('en-transitions', 'english', 'Writing', 'Academic', 'كلمات الربط الأكاديمية (Transitions)', 'Academic Transition Words', 'ترفع درجتك في كتابة المقال.', 'Boost essay coherence.', [
    ['Addition', 'Addition', 'Moreover, Furthermore, In addition, Also.', 'Add points.'],
    ['Contrast', 'Contrast', 'However, Nevertheless, On the other hand, Although.', 'Show difference.'],
    ['Result', 'Result', 'Therefore, Consequently, As a result, Thus.', 'Show effect.'],
    ['Example', 'Example', 'For instance, For example, Specifically.', 'Illustrate.'],
  ]),
  makeRefTool('en-ielts-step', 'english', 'Exams', 'Exams', 'جدول معادلة STEP و IELTS', 'STEP / IELTS Score Guide', 'تقدير تقريبي لمستوى اللغة CEFR.', 'Approximate CEFR mapping.', [
    ['A2 (Beginner)', 'A2', 'STEP ~40–55 | IELTS ~3.5–4.0', 'Basic daily phrases.'],
    ['B1 (Intermediate)', 'B1', 'STEP ~56–70 | IELTS ~4.5–5.5', 'Everyday independence.'],
    ['B2 (Upper-Int.)', 'B2', 'STEP ~71–85 | IELTS ~6.0–6.5', 'University readiness.'],
    ['C1 (Advanced)', 'C1', 'STEP ~86+ | IELTS ~7.0–8.0', 'Fluent academic mastery.'],
  ]),
  makeRefTool('en-homophones', 'english', 'Spelling', 'Spelling', 'كلمات متشابهة النطق مختلفة المعنى', 'Common Homophones', 'أكثر الأخطاء شيوعاً في الاختبارات.', 'Avoid common mix-ups.', [
    ['their / there / they’re', 'their/there/they’re', 'ملكهم / هناك / هم يكونون', 'Possessive / place / they are.'],
    ['its / it’s', 'its/it’s', 'ملكيته / إنه يكون', 'Possessive / it is.'],
    ['affect / effect', 'affect/effect', 'يؤثر (فعل) / أثر (اسم)', 'Verb vs noun.'],
    ['accept / except', 'accept/except', 'يقبل / ما عدا', 'Receive vs exclude.'],
  ]),
  makeRefTool('en-pronouns', 'english', 'Grammar', 'Grammar', 'جدول الضمائر الكامل', 'Pronouns Reference Table', 'Subject, Object, Possessive.', 'Full pronoun mapping.', [
    ['I / me / my / mine', '1st Sing.', 'أنا / لي / ملكي', 'First person.'],
    ['he / him / his', '3rd Masc.', 'هو / له / ملكه', 'Masculine singular.'],
    ['she / her / hers', '3rd Fem.', 'هي / لها / ملكها', 'Feminine singular.'],
    ['they / them / their', '3rd Pl.', 'هم / لهم / ملكهم', 'Plural.'],
  ]),
  makeRefTool('en-prefixes', 'english', 'Vocabulary', 'Word Roots', 'البادئات الشائعة (Prefixes)', 'Common Prefixes', 'تفكك معنى أي كلمة جديدة بسرعة.', 'Decode new vocabulary.', [
    ['un- / in- / dis-', 'Negation', 'happy → unhappy | correct → incorrect', 'Means NOT.'],
    ['re-', 'Again', 'write → rewrite | read → reread', 'Means AGAIN.'],
    ['pre- / post-', 'Before/After', 'preheat / postwar', 'Time order.'],
  ]),
  makeRefTool('en-suffixes', 'english', 'Vocabulary', 'Word Roots', 'اللواحق الشائعة (Suffixes)', 'Common Suffixes', 'تميّز الاسم من الصفة والظرف.', 'Identify parts of speech.', [
    ['-tion / -ment / -ness', 'Noun Endings', 'education, development, happiness', 'Forms nouns.'],
    ['-ful / -less / -ous', 'Adjective Endings', 'careful, careless, famous', 'Forms adjectives.'],
    ['-ly', 'Adverb Ending', 'quickly, carefully, clearly', 'Forms adverbs.'],
  ]),
  makeRefTool('en-email', 'english', 'Writing', 'Communication', 'قالب إيميل رسمي بالإنجليزية', 'Formal Email Template', 'للتواصل مع المعلمين والجامعات.', 'Clean academic email format.', [
    ['Subject Line', 'Subject', 'Question about Assignment #3 — [Your Name]', 'Clear & specific.'],
    ['Opening', 'Greeting', 'Dear Professor [Name], I hope this email finds you well.', 'Polite opening.'],
    ['Closing', 'Sign-off', 'Thank you for your time. Best regards, [Your Name].', 'Professional ending.'],
  ]),
  makeRefTool('en-essay-outline', 'english', 'Writing', 'Academic', 'مخطط مقال 5 فقرات', '5-Paragraph Essay Blueprint', 'الطريقة المعتمدة في TOEFL وIELTS.', 'Standard academic structure.', [
    ['Intro', 'Introduction', 'Hook + Background + Thesis Statement.', 'State your position.'],
    ['Body 1–3', 'Body Paragraphs', 'Topic Sentence + Evidence + Analysis.', 'One core idea each.'],
    ['Conclusion', 'Conclusion', 'Restate Thesis + Summarize + Final Thought.', 'No brand-new claims.'],
  ]),
  makeRefTool('en-qtags', 'english', 'Grammar', 'Grammar', 'الأسئلة الذيلية (Question Tags)', 'Question Tags Guide', 'You study hard, don’t you?', 'Positive ↔ negative tag.', [
    ['Positive → Negative', 'Rule 1', 'She is smart, isn’t she?', 'Flip polarity.'],
    ['Negative → Positive', 'Rule 2', 'They don’t like it, do they?', 'Match auxiliary.'],
  ]),
  makeRefTool('en-reported', 'english', 'Grammar', 'Grammar', 'الكلام المنقول (Reported Speech)', 'Direct → Reported Speech', 'تحويل الزمن عند نقل الكلام.', 'Backshift tense rules.', [
    ['Present → Past', 'Shift 1', '“I am happy” → He said he was happy.', 'Shift one tense back.'],
    ['will → would / can → could', 'Shift 2', '“I will help” → She said she would help.', 'Shift modals back.'],
  ]),
  makeRefTool('en-punctuation', 'english', 'Writing', 'Punctuation', 'علامات الترقيم الإنجليزية', 'Punctuation Rules', 'Comma, semicolon, apostrophe.', 'Quick grammar tips.', [
    ['Comma (,)', 'Comma', 'Lists, intro clauses, before FANBOYS joining sentences.', 'Pause & separate.'],
    ['Semicolon (;)', 'Semicolon', 'Joins two closely linked independent sentences.', 'Stronger than comma.'],
    ['Apostrophe (’)', 'Apostrophe', 'Possession (Ali’s book) & contractions (don’t).', 'Never for plurals.'],
  ]),
  makeRefTool('en-academic-vocab', 'english', 'Vocabulary', 'Academic', '20 كلمة أكاديمية عالية التكرار', 'High-Yield Academic Words', 'كلمات مفتاحية لاختبارات القراءة والكتابة.', 'Core academic glossary.', [
    ['analyze / evaluate', 'analyze / evaluate', 'يحلل / يقيّم', 'Critical thinking verbs.'],
    ['significant / crucial', 'significant / crucial', 'مهم جداً / حاسم', 'High importance.'],
    ['contrast / demonstrate', 'contrast / demonstrate', 'يقارن / يوضح بالدليل', 'Essay verbs.'],
    ['consequence / factor', 'consequence / factor', 'نتيجة / عامل', 'Cause/effect nouns.'],
  ]),
];
