import { fmt, num, type StudyToolDef } from './studyToolsTypes';

const makeCalc = (
  id: string,
  subject: 'social_tech' | 'logic_study',
  categoryAr: string,
  categoryEn: string,
  titleAr: string,
  titleEn: string,
  descAr: string,
  descEn: string,
  inputs: StudyToolDef['inputs'],
  compute: StudyToolDef['compute'],
  formula?: string,
  kind: StudyToolDef['kind'] = 'calc'
): StudyToolDef => ({
  id,
  subject,
  categoryAr,
  categoryEn,
  titleAr,
  titleEn,
  descAr,
  descEn,
  formula,
  kind,
  inputs,
  compute,
});

const makeRef = (
  id: string,
  subject: 'social_tech' | 'logic_study',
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

export const SOCIAL_TECH_TOOLS: StudyToolDef[] = [
  makeCalc('st-mawzoona', 'social_tech', 'القبول الجامعي', 'Admissions', 'حاسبة النسبة الموزونة (ثانوي + قدرات + تحصيلي)', 'Saudi Weighted Admission Score', 'احسب نسبتك الموزونة للقبول في الجامعات السعودية.', 'Compute composite university score.', [
    { key: 'hs', labelAr: 'معدل الثانوي (%)', labelEn: 'High School (%)', type: 'number', defaultValue: '98' },
    { key: 'q', labelAr: 'درجة القدرات (%)', labelEn: 'Qudurat (%)', type: 'number', defaultValue: '90' },
    { key: 't', labelAr: 'درجة التحصيلي (%)', labelEn: 'Tahsili (%)', type: 'number', defaultValue: '88' },
    { key: 'w1', labelAr: 'وزن الثانوي (%)', labelEn: 'HS Weight (%)', type: 'number', defaultValue: '30' },
    { key: 'w2', labelAr: 'وزن القدرات (%)', labelEn: 'Qudurat Weight (%)', type: 'number', defaultValue: '30' },
    { key: 'w3', labelAr: 'وزن التحصيلي (%)', labelEn: 'Tahsili Weight (%)', type: 'number', defaultValue: '40' },
  ], (v) => {
    const score = (num(v.hs) * num(v.w1) + num(v.q) * num(v.w2) + num(v.t) * num(v.w3)) / Math.max(1, num(v.w1) + num(v.w2) + num(v.w3));
    return { primaryAr: `النسبة الموزونة: ${fmt(score, 2)}%`, primaryEn: `Weighted Score: ${fmt(score, 2)}%` };
  }),
  makeCalc('st-gpa5', 'social_tech', 'معدل دراسي', 'GPA', 'تحويل النسبة إلى معدل (من 5 ومن 4)', 'Percentage to GPA (5.0 & 4.0)', 'يحوّل درجتك المئوية للمعدل الجامعي.', 'Converts percentage to GPA scales.', [
    { key: 'p', labelAr: 'النسبة المئوية (%)', labelEn: 'Percentage (%)', type: 'number', defaultValue: '92' },
  ], (v) => {
    const p = Math.max(0, Math.min(100, num(v.p)));
    const g5 = (p / 100) * 5;
    const g4 = (p / 100) * 4;
    const grade = p >= 95 ? 'A+' : p >= 90 ? 'A' : p >= 85 ? 'B+' : p >= 80 ? 'B' : p >= 75 ? 'C+' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
    return { primaryAr: `${fmt(g5, 2)} / 5.0  (${grade})`, primaryEn: `${fmt(g5, 2)} / 5.0  (${grade})`, details: [{ labelAr: 'من 4.0', labelEn: 'Out of 4.0', value: fmt(g4, 2) }] };
  }),
  makeCalc('st-final-needed', 'social_tech', 'تخطيط دراسي', 'Grades', 'الدرجة المطلوبة في الاختبار النهائي', 'Final Exam Score Needed', 'اعرف كم تحتاج في النهائي لتحقيق هدفك.', 'Find score needed on the final.', [
    { key: 'curr', labelAr: 'درجتك الحالية (%)', labelEn: 'Current Grade (%)', type: 'number', defaultValue: '84' },
    { key: 'target', labelAr: 'الدرجة المستهدفة (%)', labelEn: 'Target Grade (%)', type: 'number', defaultValue: '90' },
    { key: 'fw', labelAr: 'وزن النهائي (%)', labelEn: 'Final Weight (%)', type: 'number', defaultValue: '40' },
  ], (v) => {
    const w = num(v.fw, 40) / 100;
    const need = w > 0 ? (num(v.target) - num(v.curr) * (1 - w)) / w : NaN;
    return { primaryAr: `تحتاج ${fmt(need, 1)}% في النهائي`, primaryEn: `Need ${fmt(need, 1)}% on final` };
  }),
  makeCalc('st-hijri', 'social_tech', 'تاريخ وزمن', 'Calendar', 'تحويل التاريخ الميلادي إلى هجري', 'Gregorian → Hijri Date', 'تحويل دقيق باستخدام تقويم أم القرى.', 'Uses native Islamic calendar.', [
    { key: 'date', labelAr: 'التاريخ الميلادي (YYYY-MM-DD)', labelEn: 'Gregorian Date', type: 'text', defaultValue: '2026-12-19' },
  ], (v) => {
    const d = new Date(`${v.date}T12:00:00Z`);
    if (Number.isNaN(d.getTime())) return { primaryAr: 'تاريخ غير صالح', primaryEn: 'Invalid date' };
    const ar = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { dateStyle: 'full' }).format(d);
    const en = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { dateStyle: 'long' }).format(d);
    return { primaryAr: ar, primaryEn: en };
  }, undefined, 'converter'),
  makeCalc('st-mapscale', 'social_tech', 'جغرافيا', 'Geography', 'حاسبة مقياس رسم الخريطة', 'Map Scale Distance', 'تحويل المسافة على الخريطة إلى الواقع.', 'Convert map cm to real km.', [
    { key: 'cm', labelAr: 'المسافة على الخريطة (سم)', labelEn: 'Map Distance (cm)', type: 'number', defaultValue: '5' },
    { key: 'scale', labelAr: 'المقياس (1 : X)', labelEn: 'Scale Factor (1 : X)', type: 'number', defaultValue: '100000' },
  ], (v) => ({
    primaryAr: `${fmt((num(v.cm) * num(v.scale)) / 100_000, 2)} كم`,
    primaryEn: `${fmt((num(v.cm) * num(v.scale)) / 100_000, 2)} km`,
  })),
  makeCalc('st-popdensity', 'social_tech', 'جغرافيا', 'Geography', 'الكثافة السكانية', 'Population Density', 'عدد السكان لكل كيلومتر مربع.', 'People per square km.', [
    { key: 'pop', labelAr: 'عدد السكان', labelEn: 'Population', type: 'number', defaultValue: '7000000' },
    { key: 'area', labelAr: 'المساحة (كم²)', labelEn: 'Area (km²)', type: 'number', defaultValue: '1973' },
  ], (v) => ({
    primaryAr: `${fmt(num(v.area) > 0 ? num(v.pop) / num(v.area) : NaN, 1)} نسمة/كم²`,
    primaryEn: `${fmt(num(v.area) > 0 ? num(v.pop) / num(v.area) : NaN, 1)} / km²`,
  })),
  makeCalc('st-haversine', 'social_tech', 'جغرافيا', 'Geography', 'المسافة بين مدينتين بالإحداثيات', 'GPS Distance (Haversine)', 'احسب المسافة بين خطي عرض وطول.', 'Great-circle distance between coordinates.', [
    { key: 'lat1', labelAr: 'عرض 1', labelEn: 'Lat 1', type: 'number', defaultValue: '24.7136' },
    { key: 'lon1', labelAr: 'طول 1', labelEn: 'Lon 1', type: 'number', defaultValue: '46.6753' },
    { key: 'lat2', labelAr: 'عرض 2', labelEn: 'Lat 2', type: 'number', defaultValue: '21.3891' },
    { key: 'lon2', labelAr: 'طول 2', labelEn: 'Lon 2', type: 'number', defaultValue: '39.8579' },
  ], (v) => {
    const rad = Math.PI / 180;
    const dLat = (num(v.lat2) - num(v.lat1)) * rad;
    const dLon = (num(v.lon2) - num(v.lon1)) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(num(v.lat1) * rad) * Math.cos(num(v.lat2) * rad) * Math.sin(dLon / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return { primaryAr: `${fmt(km, 1)} كم`, primaryEn: `${fmt(km, 1)} km` };
  }),
  makeCalc('st-timezone', 'social_tech', 'جغرافيا', 'Time Zones', 'فرق التوقيت بين منطقتين (UTC)', 'Time Zone Difference', 'احسب الوقت المحلي حسب فرق GMT/UTC.', 'Convert hour between UTC offsets.', [
    { key: 'hr', labelAr: 'الساعة الحالية (0–23)', labelEn: 'Current Hour (0–23)', type: 'number', defaultValue: '15' },
    { key: 'z1', labelAr: 'منطقة المصدر (الرياض +3)', labelEn: 'Source UTC', type: 'number', defaultValue: '3' },
    { key: 'z2', labelAr: 'منطقة الهدف (لندن 0)', labelEn: 'Target UTC', type: 'number', defaultValue: '0' },
  ], (v) => {
    const h = ((num(v.hr) - num(v.z1) + num(v.z2)) % 24 + 24) % 24;
    return { primaryAr: `الساعة هناك: ${String(Math.floor(h)).padStart(2, '0')}:00`, primaryEn: `Target time: ${String(Math.floor(h)).padStart(2, '0')}:00` };
  }),
  makeCalc('st-gdp', 'social_tech', 'اقتصاد واجتماعيات', 'Economics', 'نصيب الفرد من الناتج المحلي', 'GDP Per Capita', 'قسمة الناتج المحلي على عدد السكان.', 'Economic output per person.', [
    { key: 'gdp', labelAr: 'الناتج (مليار $)', labelEn: 'GDP (Billion $)', type: 'number', defaultValue: '1100' },
    { key: 'pop', labelAr: 'السكان (مليون)', labelEn: 'Population (M)', type: 'number', defaultValue: '36' },
  ], (v) => ({
    primaryAr: `$${fmt(num(v.pop) > 0 ? (num(v.gdp) * 1000) / num(v.pop) : NaN, 0)} / فرد`,
    primaryEn: `$${fmt(num(v.pop) > 0 ? (num(v.gdp) * 1000) / num(v.pop) : NaN, 0)} / capita`,
  })),
  makeCalc('st-inflation', 'social_tech', 'اقتصاد', 'Economics', 'تأثير التضخم على القوة الشرائية', 'Inflation Value Impact', 'القيمة المستقبلية المكافئة لمبلغ حالي.', 'Real cost after annual inflation.', [
    { key: 'amt', labelAr: 'المبلغ الحالي', labelEn: 'Amount', type: 'number', defaultValue: '1000' },
    { key: 'r', labelAr: 'نسبة التضخم السنوية (%)', labelEn: 'Inflation (%)', type: 'number', defaultValue: '3' },
    { key: 'y', labelAr: 'عدد السنوات', labelEn: 'Years', type: 'number', defaultValue: '5' },
  ], (v) => {
    const f = num(v.amt) * Math.pow(1 + num(v.r) / 100, num(v.y));
    return { primaryAr: `${fmt(f, 2)} (تكلفته المستقبلية)`, primaryEn: `${fmt(f, 2)} future cost` };
  }),
  makeCalc('st-baseconv', 'social_tech', 'تقنية وحاسب', 'CS', 'محول الأنظمة العددية (عشري/ثنائي/سداسي عشر)', 'Decimal ↔ Binary / Hex', 'تحويل فوري لأنظمة الحاسب الأساسية.', 'Instant base converter.', [
    { key: 'n', labelAr: 'العدد العشري', labelEn: 'Decimal Integer', type: 'number', defaultValue: '255' },
  ], (v) => {
    const n = Math.floor(Math.max(0, num(v.n)));
    return { primaryAr: `ثنائي: ${n.toString(2)}`, primaryEn: `Binary: ${n.toString(2)}`, details: [{ labelAr: 'Hex', labelEn: 'Hex', value: `0x${n.toString(16).toUpperCase()}` }, { labelAr: 'Octal', labelEn: 'Octal', value: n.toString(8) }] };
  }, undefined, 'converter'),
  makeCalc('st-filesize', 'social_tech', 'تقنية وحاسب', 'CS', 'محول أحجام الملفات الرقمية', 'File Size Unit Converter', 'MB إلى KB و GB و Bytes.', 'Convert MB across units.', [
    { key: 'mb', labelAr: 'الحجم (MB)', labelEn: 'Size (MB)', type: 'number', defaultValue: '250' },
  ], (v) => {
    const mb = num(v.mb);
    return { primaryAr: `${fmt(mb / 1024, 3)} GB`, primaryEn: `${fmt(mb / 1024, 3)} GB`, details: [{ labelAr: 'KB', labelEn: 'KB', value: fmt(mb * 1024, 0) }, { labelAr: 'Bytes', labelEn: 'Bytes', value: fmt(mb * 1024 * 1024, 0) }] };
  }, undefined, 'converter'),
  makeCalc('st-download', 'social_tech', 'تقنية وحاسب', 'CS', 'حاسبة وقت تحميل الملفات', 'Download Time Estimator', 'بناءً على حجم الملف وسرعة الإنترنت.', 'Estimate transfer duration.', [
    { key: 'mb', labelAr: 'حجم الملف (MB)', labelEn: 'File Size (MB)', type: 'number', defaultValue: '500' },
    { key: 'mbps', labelAr: 'سرعة الإنترنت (Mbps)', labelEn: 'Speed (Mbps)', type: 'number', defaultValue: '50' },
  ], (v) => {
    const sec = num(v.mbps) > 0 ? (num(v.mb) * 8) / num(v.mbps) : NaN;
    return { primaryAr: `${fmt(sec, 1)} ثانية (${fmt(sec / 60, 2)} د)`, primaryEn: `${fmt(sec, 1)} s (${fmt(sec / 60, 2)} min)` };
  }),
  makeCalc('st-password', 'social_tech', 'أمن رقمي', 'Cybersecurity', 'فاحص قوة كلمة المرور (محلي 100%)', 'Password Strength Checker', 'يقيس القوة محلياً دون إرسال أي شيء للخادم.', 'Evaluates strength locally in browser.', [
    { key: 'pw', labelAr: 'كلمة مرور تجريبية', labelEn: 'Test Password', type: 'text', defaultValue: 'Study@2026!' },
  ], (v) => {
    const s = v.pw || '';
    let score = 0;
    if (s.length >= 8) score++;
    if (s.length >= 12) score++;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score++;
    if (/\d/.test(s)) score++;
    if (/[^A-Za-z0-9]/.test(s)) score++;
    const label = score >= 5 ? 'قوية جداً' : score >= 4 ? 'قوية' : score >= 3 ? 'متوسطة' : 'ضعيفة';
    return { primaryAr: `${label} (${score}/5)`, primaryEn: `${score}/5 strength` };
  }),
  makeCalc('st-rgbhex', 'social_tech', 'تصميم وتقنية', 'Design', 'محول ألوان HEX إلى RGB', 'HEX ↔ RGB Color Converter', 'تحويل رمز اللون للويب والعروض.', 'Convert hex color to RGB.', [
    { key: 'hex', labelAr: 'رمز HEX', labelEn: 'HEX Code', type: 'text', defaultValue: '#38BDF8' },
  ], (v) => {
    const m = (v.hex || '').trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return { primaryAr: 'أدخل لوناً مثل #38BDF8', primaryEn: 'Enter #RRGGBB' };
    const n = parseInt(m[1], 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return { primaryAr: `rgb(${r}, ${g}, ${b})`, primaryEn: `rgb(${r}, ${g}, ${b})` };
  }, undefined, 'converter'),
  makeCalc('st-aspect', 'social_tech', 'تقنية وتصميم', 'Tech', 'نسبة أبعاد الشاشة (Aspect Ratio)', 'Screen Aspect Ratio', 'أدخل العرض والارتفاع بالبكسل.', 'Simplify resolution ratio.', [
    { key: 'w', labelAr: 'العرض (px)', labelEn: 'Width', type: 'number', defaultValue: '1920' },
    { key: 'h', labelAr: 'الارتفاع (px)', labelEn: 'Height', type: 'number', defaultValue: '1080' },
  ], (v) => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const w = Math.max(1, Math.round(num(v.w, 1920))), h = Math.max(1, Math.round(num(v.h, 1080)));
    const g = gcd(w, h);
    return { primaryAr: `${w / g}:${h / g}`, primaryEn: `${w / g}:${h / g}` };
  }),
  makeCalc('st-studyplan', 'social_tech', 'تنظيم الدراسة', 'Planning', 'موزّع ساعات المذاكرة قبل الاختبار', 'Daily Study Hours Allocator', 'احسب كم صفحة/درس تحتاج يومياً.', 'Pages/lessons per day before exam.', [
    { key: 'pages', labelAr: 'إجمالي الصفحات / الدروس', labelEn: 'Total Pages / Lessons', type: 'number', defaultValue: '180' },
    { key: 'days', labelAr: 'الأيام المتبقية', labelEn: 'Days Left', type: 'number', defaultValue: '12' },
  ], (v) => ({
    primaryAr: `${Math.ceil(num(v.pages) / Math.max(1, num(v.days, 1)))} صفحة يومياً`,
    primaryEn: `${Math.ceil(num(v.pages) / Math.max(1, num(v.days, 1)))} pages/day`,
  })),
  makeCalc('st-pomodoro', 'social_tech', 'إنتاجية', 'Focus', 'حاسبة دورات بومودورو', 'Pomodoro Session Planner', 'كم جلسة تركيز (25د + 5د) تنجز وقتك.', 'Count focus cycles in your window.', [
    { key: 'mins', labelAr: 'الوقت المتاح (دقيقة)', labelEn: 'Available Time (min)', type: 'number', defaultValue: '120' },
  ], (v) => {
    const cycles = Math.floor(num(v.mins) / 30);
    return { primaryAr: `${cycles} جلسات تركيز (${cycles * 25} د مذاكرة)`, primaryEn: `${cycles} cycles (${cycles * 25} min focus)` };
  }),
  makeCalc('st-apa', 'social_tech', 'بحث علمي', 'Research', 'منسّق المراجع بنظام APA', 'APA Citation Builder', 'ولّد توثيق مرجع أكاديمي جاهز.', 'Instant APA citation formatter.', [
    { key: 'author', labelAr: 'المؤلف', labelEn: 'Author', type: 'text', defaultValue: 'Ahmed Al-Harbi' },
    { key: 'year', labelAr: 'السنة', labelEn: 'Year', type: 'text', defaultValue: '2025' },
    { key: 'title', labelAr: 'عنوان الكتاب/البحث', labelEn: 'Title', type: 'text', defaultValue: 'Modern Mathematics Guide' },
  ], (v) => {
    const cite = `${v.author} (${v.year}). ${v.title}.`;
    return { primaryAr: cite, primaryEn: cite };
  }, undefined, 'text'),
  makeCalc('st-ascii', 'social_tech', 'تقنية', 'CS', 'كاشف رموز Unicode للحرف', 'ASCII / Unicode Inspector', 'اعرف الرمز الرقمي لأي حرف أو رمز.', 'Shows character code point.', [
    { key: 'ch', labelAr: 'حرف واحد', labelEn: 'Character', type: 'text', defaultValue: 'A' },
  ], (v) => {
    const cp = (v.ch || 'A').codePointAt(0) ?? 0;
    return { primaryAr: `DEC: ${cp} | HEX: U+${cp.toString(16).toUpperCase()}`, primaryEn: `DEC: ${cp} | HEX: U+${cp.toString(16).toUpperCase()}` };
  }, undefined, 'text'),
  makeRef('st-saudi-regions', 'social_tech', 'جغرافيا المملكة', 'Saudi Atlas', 'أطلس مناطق المملكة العربية السعودية (13 منطقة)', '13 Saudi Regions Atlas', 'المنطقة وعاصمتها الإدارية.', 'Regions & administrative capitals.', [
    ['الرياض · مكة المكرمة · المدينة المنورة', 'Central & West', 'الرياض، مكة، المدينة المنورة', 'Riyadh, Makkah, Madinah.'],
    ['القصيم · الشرقية · عسير', 'Qassim, Eastern, Asir', 'بريدة، الدمام، أبها', 'Buraydah, Dammam, Abha.'],
    ['تبوك · حائل · الحدود الشمالية', 'Northern Regions', 'تبوك، حائل، عرعر', 'Tabuk, Hail, Arar.'],
    ['جازان · نجران · الباحة · الجوف', 'South & NW', 'جازان، نجران، الباحة، سكاكا', 'Jazan, Najran, Al-Baha, Sakaka.'],
  ]),
  makeRef('st-world-capitals', 'social_tech', 'جغرافيا عالمية', 'Geography', 'أهم عواصم العالم والقارات', 'Major World Capitals', 'مرجع سريع للمذاكرة والاختبارات.', 'Quick capitals lookup.', [
    ['الخليج والعالم العربي', 'Arab Capitals', 'الرياض، القاهرة، عمّان، أبوظبي، الدوحة، الكويت، مسقط، الرباط، بغداد.', 'Major Arab capitals.'],
    ['أوروبا', 'Europe', 'لندن، باريس، برلين، مدريد، روما، أمستردام، فيينا.', 'Major European capitals.'],
    ['آسيا وأمريكا', 'Asia & Americas', 'طوكيو، بكين، سيول، نيودلهي، واشنطن، أوتاوا، برازيليا.', 'Global capitals.'],
  ]),
  makeRef('st-islamic-timeline', 'social_tech', 'تاريخ', 'History', 'الخط الزمني للتاريخ الإسلامي', 'Islamic History Timeline', 'أبرز المحطات التاريخية بإيجاز.', 'Key milestones.', [
    ['1 هـ (622 م)', '1 AH', 'الهجرة النبوية وتأسيس الدولة في المدينة المنورة.', 'Hijrah & Madinah state.'],
    ['41 هـ (661 م)', '41 AH', 'بداية العصر الأموي واتساع الفتوحات.', 'Umayyad era begins.'],
    ['132 هـ (750 م)', '132 AH', 'بداية العصر العباسي وازدهار العلوم والترجمة.', 'Abbasid Golden Age.'],
    ['1351 هـ (1932 م)', '1932 CE', 'توحيد المملكة العربية السعودية.', 'Unification of Saudi Arabia.'],
  ]),
  makeRef('st-climate', 'social_tech', 'جغرافيا', 'Geography', 'الأقاليم المناخية الرئيسية', 'Major Climate Zones', 'خصائص كل إقليم مناخي.', 'Global climate belts.', [
    ['الاستوائي', 'Tropical', 'حار وممطر طوال العام — قرب خط الاستواء.', 'Hot & rainy year-round.'],
    ['الصحراوي', 'Desert / Arid', 'شديد الحرارة صيفاً، نادر الأمطار، مدى حراري كبير.', 'Dry, extreme temps.'],
    ['المتوسطي', 'Mediterranean', 'حار جاف صيفاً، دافئ ممطر شتاءً.', 'Dry summer, wet winter.'],
    ['القطبي', 'Polar', 'شديد البرودة وتغطيه الثلوج معظم العام.', 'Freezing year-round.'],
  ]),
  makeRef('st-digital-citizen', 'social_tech', 'مواطنة رقمية', 'Digital Safety', 'قواعد الأمان والمواطنة الرقمية', 'Digital Citizenship Rules', 'حماية الحسابات والخصوصية.', 'Stay safe online.', [
    ['حماية الخصوصية', 'Privacy', 'لا تشارك كلمات المرور أو رموز التحقق أو مفاتيح API مع أي شخص.', 'Never share OTPs or API keys.'],
    ['التحقق من الأخبار', 'Fact Check', 'اعتمد على المصادر الرسمية قبل مشاركة أي معلومة.', 'Verify official sources.'],
    ['حقوق الملكية', 'Ethics', 'اذكر المصدر عند الاقتباس في أبحاثك ومشاريعك.', 'Always credit sources.'],
  ]),
  makeRef('st-smart-goals', 'social_tech', 'مهارات حياتية', 'Skills', 'صياغة الأهداف الذكية (SMART)', 'SMART Goal Framework', 'محدد، قابل للقياس، واقعي، مرتبط بزمن.', 'Set achievable study goals.', [
    ['S — Specific', 'محدد', '«سأحل 20 سؤال قدرات كمي يومياً» بدل «سأذاكر».', 'Be exact.'],
    ['M — Measurable', 'قابل للقياس', 'تتبع نسبتك المئوية أسبوعياً.', 'Track progress.'],
    ['T — Time-bound', 'محدد بزمن', 'إنجاز الفصل الثالث قبل الخميس القادم.', 'Set deadline.'],
  ]),
  makeRef('st-cornell', 'social_tech', 'مهارات الدراسة', 'Note-Taking', 'طريقة كورنيل لتدوين الملاحظات', 'Cornell Notes Method', 'أفضل طريقة لتلخيص الدروس والمراجعة.', 'Proven active-recall layout.', [
    ['العمود الأيمن/الأوسع', 'Notes Area', 'دوّن النقاط الأساسية والقوانين أثناء الشرح.', 'Core lecture points.'],
    ['العمود الجانبي', 'Cue Column', 'اكتب أسئلة قصيرة وكلمات مفتاحية للمراجعة.', 'Self-quiz prompts.'],
    ['الأسفل', 'Summary', 'لخّص الصفحة كاملة في 3 أسطر بأسلوبك.', 'Brief bottom summary.'],
  ]),
  makeRef('st-fallacies', 'social_tech', 'تفكير ناقد', 'Logic', 'أشهر المغالطات المنطقية', 'Logical Fallacies Guide', 'تعرف على الأخطاء الشائعة في الحوار.', 'Spot weak arguments.', [
    ['التعميم المتسرع', 'Hasty Generalization', 'إطلاق حكم عام من تجربة واحدة أو اثنتين.', 'Broad claim from tiny sample.'],
    ['الشخصنة', 'Ad Hominem', 'مهاجمة قائل الفكرة بدلاً من مناقشة الفكرة نفسها.', 'Attacking the speaker.'],
    ['رجل القش', 'Straw Man', 'تحريف كلام الطرف الآخر ليسهل رفضه.', 'Misrepresenting a claim.'],
  ]),
  makeRef('st-continents', 'social_tech', 'جغرافيا', 'Geography', 'القارات السبع حسب المساحة', '7 Continents by Area', 'من الأكبر إلى الأصغر.', 'Ordered largest to smallest.', [
    ['1. آسيا · 2. إفريقيا', 'Asia & Africa', 'تضمان أكثر من ثلثي سكان العالم.', 'Largest two continents.'],
    ['3. أمريكا الشمالية · 4. أمريكا الجنوبية', 'Americas', 'تمتدان من القطب الشمالي إلى الجنوبي.', 'Western hemisphere.'],
    ['5. القارة القطبية · 6. أوروبا · 7. أستراليا', 'Antarctica, Europe, Oceania', 'أستراليا أصغر قارة مساحةً.', 'Smallest continents.'],
  ]),
  makeRef('st-world-history', 'social_tech', 'تاريخ', 'History', 'عصور التاريخ الإنساني', 'World History Eras', 'التسلسل الزمني العالمي.', 'Broad historical epochs.', [
    ['العصور القديمة', 'Ancient Era', 'الحضارات الأولى: بلاد الرافدين، مصر، اليونان، الرومان.', 'Early civilizations.'],
    ['العصور الوسطى', 'Middle Ages', 'ازدهار الحضارة الإسلامية والنهضة العلمية.', 'Islamic Golden Age & medieval era.'],
    ['العصر الحديث', 'Modern Era', 'الثورة الصناعية والفضاء والثورة الرقمية والذكاء الاصطناعي.', 'Industry to AI era.'],
  ]),
  makeRef('st-cs-basics', 'social_tech', 'حاسب', 'CS', 'أساسيات الخوارزميات وتعقيد الوقت (Big-O)', 'Big-O Complexity Guide', 'مقارنة سرعة الخوارزميات.', 'Algorithm scaling.', [
    ['O(1)', 'Constant', 'وصول مباشر لعنصر مصفوفة.', 'Instant lookup.'],
    ['O(log n)', 'Logarithmic', 'البحث الثنائي (Binary Search).', 'Halves problem each step.'],
    ['O(n) / O(n log n)', 'Linear / Log-Linear', 'المسح الخطي / Merge Sort.', 'Fast sorting & scans.'],
    ['O(n²)', 'Quadratic', 'حلقات متداخلة مثل Bubble Sort.', 'Slow on large inputs.'],
  ]),
  makeRef('st-network', 'social_tech', 'حاسب', 'Networking', 'طبقات الإنترنت والبروتوكولات الشائعة', 'Core Internet Protocols', 'HTTP, HTTPS, DNS, TCP, IP.', 'How the web talks.', [
    ['HTTPS / HTTP', 'Web Traffic', 'نقل صفحات الويب (HTTPS مشفّر وآمن).', 'Secure web protocol.'],
    ['DNS', 'Domain Lookup', 'يترجم اسم الموقع إلى عنوان IP رقمي.', 'Phonebook of the web.'],
    ['TCP / IP', 'Transport & Routing', 'يضمن وصول حزم البيانات كاملة وبترتيبها.', 'Packet delivery.'],
  ]),
  makeRef('st-html-tags', 'social_tech', 'برمجة', 'Web', 'مرجع وسوم HTML الأساسية', 'HTML5 Essentials', 'أهم الوسوم لبناء صفحات الويب.', 'Quick web building blocks.', [
    ['<h1>..<h6>, <p>', 'Text', 'العناوين والفقرات النصية.', 'Headings & paragraphs.'],
    ['<a href>, <img src>', 'Media & Links', 'الروابط التشعبية والصور.', 'Links & images.'],
    ['<div>, <section>, <nav>', 'Layout', 'هيكلة الصفحة وتقسيمها.', 'Semantic layout.'],
  ]),
  makeRef('st-shortcuts', 'social_tech', 'إنتاجية', 'Shortcuts', 'اختصارات لوحة المفاتيح للطلاب', 'Essential Keyboard Shortcuts', 'توفر وقتك في الكتابة والبحث.', 'Speed up computer work.', [
    ['Ctrl+C / V / X / Z', 'Edit', 'نسخ / لصق / قص / تراجع.', 'Core editing.'],
    ['Ctrl+F / Ctrl+K', 'Find', 'بحث داخل الصفحة / البحث السريع في المنصة.', 'Instant find.'],
    ['Ctrl+P', 'Print/PDF', 'طباعة الملخص أو حفظه كملف PDF.', 'Export to PDF.'],
  ]),
  makeRef('st-vision2030', 'social_tech', 'اجتماعيات', 'Saudi', 'ركائز رؤية المملكة 2030', 'Saudi Vision 2030 Pillars', 'مجتمع حيوي، اقتصاد مزدهر، وطن طموح.', 'Three strategic pillars.', [
    ['مجتمع حيوي', 'Vibrant Society', 'جودة الحياة، الهوية الوطنية، الثقافة والصحة.', 'Culture, health, living.'],
    ['اقتصاد مزدهر', 'Thriving Economy', 'التعليم والابتكار وتنويع مصادر الدخل.', 'Education & diversification.'],
    ['وطن طموح', 'Ambitious Nation', 'كفاءة حكومية ومسؤولية اجتماعية.', 'Efficiency & governance.'],
  ]),
  makeRef('st-exam-ethics', 'social_tech', 'مهارات', 'Skills', 'آداب واستراتيجيات قاعة الاختبار', 'Exam Hall Strategies', 'تنظيم الوقت والهدوء الذهني.', 'Score higher calmly.', [
    ['ابدأ بالسهل أولاً', 'Easy First', 'يضمن نقاطك ويرفع ثقتك ويحفظ الوقت.', 'Build momentum.'],
    ['استبعد الإجابات الخاطئة', 'Elimination', 'ارفع احتمال الإجابة الصحيحة من 25% إلى 50%.', 'Narrow down choices.'],
    ['راجع الأسئلة المعلّمة', 'Review Flags', 'خصّص آخر 10% من الوقت للمراجعة الهادئة.', 'Check flagged items.'],
  ]),
  makeRef('st-citations', 'social_tech', 'بحث علمي', 'Research', 'أنواع التوثيق العلمي (APA / MLA)', 'APA vs MLA Comparison', 'متى تستخدم كل نظام توثيق.', 'Quick format comparison.', [
    ['APA', 'APA (Sciences)', 'المؤلف والسنة — (Al-Harbi, 2025).', 'Science & education.'],
    ['MLA', 'MLA (Literature)', 'المؤلف ورقم الصفحة — (Al-Harbi 42).', 'Humanities & literature.'],
  ]),
  makeRef('st-eco-sustain', 'social_tech', 'استدامة', 'Environment', 'مصادر الطاقة المتجددة', 'Renewable Energy Types', 'الطاقة الشمسية، الرياح، المائية، الحرارية.', 'Clean power sources.', [
    ['الطاقة الشمسية', 'Solar', 'تحويل ضوء الشمس إلى كهرباء نظيفة.', 'Photovoltaic power.'],
    ['طاقة الرياح والمياه', 'Wind & Hydro', 'توليد كهرباء من حركة الهواء والماء.', 'Turbine clean power.'],
  ]),
  makeRef('st-presentation', 'social_tech', 'إلقاء', 'Speaking', 'قاعدة 10-20-30 للعروض التقديمية', '10-20-30 Slide Rule', 'تصميم عرض تقديمي احترافي أمام الصف.', 'Clean persuasive slides.', [
    ['10 شرائح كحد أقصى', '10 Slides', 'كل شريحة تحمل فكرة واحدة واضحة.', 'Keep focused.'],
    ['20 دقيقة أو أقل', '20 Minutes', 'اترك مجالاً للأسئلة والنقاش.', 'Concise delivery.'],
    ['خط بحجم 30 فأكثر', '30pt Font', 'لسهولة القراءة من آخر القاعة.', 'Always legible.'],
  ]),
  makeRef('st-reading-strat', 'social_tech', 'مهارات', 'Reading', 'استراتيجية SQ3R للمذاكرة العميقة', 'SQ3R Study Method', 'تصفّح، اسأل، اقرأ، سمّع، راجع.', 'Retain more from textbooks.', [
    ['Survey & Question', 'تصفّح واسأل', 'اطلع على العناوين وحوّلها لأسئلة قبل القراءة.', 'Preview first.'],
    ['Read, Recite, Review', 'اقرأ وسمّع وراجع', 'أجب عن الأسئلة من ذاكرتك ثم راجع الأخطاء.', 'Active recall.'],
  ]),
];

export const LOGIC_STUDY_TOOLS: StudyToolDef[] = [
  // 9 Unit Converters
  makeCalc('lg-len', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الأطوال (متر/سم/كم/قدم/بوصة)', 'Length Converter', 'تحويل فوري لوحدات الطول.', 'Convert meters across units.', [{ key: 'm', labelAr: 'المتر (m)', labelEn: 'Meters', type: 'number', defaultValue: '10' }], (v) => {
    const m = num(v.m);
    return { primaryAr: `${fmt(m * 100, 2)} سم | ${fmt(m / 1000, 4)} كم`, primaryEn: `${fmt(m * 100, 2)} cm | ${fmt(m / 1000, 4)} km`, details: [{ labelAr: 'قدم / بوصة', labelEn: 'ft / in', value: `${fmt(m * 3.28084, 2)} ft | ${fmt(m * 39.3701, 2)} in` }] };
  }, undefined, 'converter'),
  makeCalc('lg-mass', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الكتلة (كجم/جم/رطل/أونصة)', 'Mass Converter', 'تحويل فوري للكتل والأوزان.', 'Convert kilograms across units.', [{ key: 'kg', labelAr: 'كيلوجرام (kg)', labelEn: 'Kilograms', type: 'number', defaultValue: '5' }], (v) => {
    const kg = num(v.kg);
    return { primaryAr: `${fmt(kg * 1000, 0)} جم | ${fmt(kg * 2.20462, 2)} رطل`, primaryEn: `${fmt(kg * 1000, 0)} g | ${fmt(kg * 2.20462, 2)} lb` };
  }, undefined, 'converter'),
  makeCalc('lg-area', 'logic_study', 'محولات الوحدات', 'Converters', 'محول المساحات (م²/هكتار/كم²)', 'Area Converter', 'تحويل وحدات المساحة الهندسية.', 'Convert m² to hectares & km².', [{ key: 'a', labelAr: 'متر مربع (m²)', labelEn: 'Square Meters', type: 'number', defaultValue: '5000' }], (v) => ({
    primaryAr: `${fmt(num(v.a) / 10000, 4)} هكتار`, primaryEn: `${fmt(num(v.a) / 10000, 4)} ha`, details: [{ labelAr: 'كم²', labelEn: 'km²', value: fmt(num(v.a) / 1e6, 6) }],
  }), undefined, 'converter'),
  makeCalc('lg-vol', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الحجوم (لتر/مل/م³/جالون)', 'Volume Converter', 'تحويل وحدات السوائل والحجم.', 'Convert liters across units.', [{ key: 'l', labelAr: 'لتر (L)', labelEn: 'Liters', type: 'number', defaultValue: '10' }], (v) => ({
    primaryAr: `${fmt(num(v.l) * 1000, 0)} مل | ${fmt(num(v.l) * 0.264172, 2)} جالون`, primaryEn: `${fmt(num(v.l) * 1000, 0)} mL | ${fmt(num(v.l) * 0.264172, 2)} gal`,
  }), undefined, 'converter'),
  makeCalc('lg-spd', 'logic_study', 'محولات الوحدات', 'Converters', 'محول السرعة (كم/س ↔ م/ث ↔ ميل/س)', 'Speed Converter', 'مهم جداً لمسائل القدرات والفيزياء.', 'km/h to m/s and mph.', [{ key: 'k', labelAr: 'كم/س (km/h)', labelEn: 'km/h', type: 'number', defaultValue: '90' }], (v) => ({
    primaryAr: `${fmt(num(v.k) / 3.6, 2)} م/ث`, primaryEn: `${fmt(num(v.k) / 3.6, 2)} m/s`, details: [{ labelAr: 'ميل/س', labelEn: 'mph', value: fmt(num(v.k) * 0.621371, 2) }],
  }), undefined, 'converter'),
  makeCalc('lg-time', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الزمن (ساعات/دقائق/ثوانٍ)', 'Time Converter', 'لحل مسائل السرعة والمؤقتات.', 'Convert hours to mins & seconds.', [{ key: 'h', labelAr: 'ساعات', labelEn: 'Hours', type: 'number', defaultValue: '2.5' }], (v) => ({
    primaryAr: `${fmt(num(v.h) * 60, 1)} دقيقة | ${fmt(num(v.h) * 3600, 0)} ثانية`, primaryEn: `${fmt(num(v.h) * 60, 1)} min | ${fmt(num(v.h) * 3600, 0)} s`,
  }), undefined, 'converter'),
  makeCalc('lg-energy', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الطاقة (جول/سعرة/كيلوواط ساعة)', 'Energy Converter', 'تحويل وحدات الطاقة والغذاء.', 'Convert Joules to kcal & kWh.', [{ key: 'j', labelAr: 'جول (J)', labelEn: 'Joules', type: 'number', defaultValue: '4184' }], (v) => ({
    primaryAr: `${fmt(num(v.j) / 4184, 3)} سعرة حرارية (kcal)`, primaryEn: `${fmt(num(v.j) / 4184, 3)} kcal`,
  }), undefined, 'converter'),
  makeCalc('lg-press', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الضغط (atm/bar/kPa/mmHg)', 'Pressure Converter', 'تحويل ضغط الغازات والسوائل.', 'Convert atmospheres.', [{ key: 'a', labelAr: 'ضغط جوي (atm)', labelEn: 'atm', type: 'number', defaultValue: '1' }], (v) => ({
    primaryAr: `${fmt(num(v.a) * 101.325, 2)} kPa | ${fmt(num(v.a) * 760, 0)} mmHg`, primaryEn: `${fmt(num(v.a) * 101.325, 2)} kPa | ${fmt(num(v.a) * 760, 0)} mmHg`,
  }), undefined, 'converter'),
  makeCalc('lg-angle', 'logic_study', 'محولات الوحدات', 'Converters', 'محول الزوايا (درجات ↔ راديان)', 'Angle Converter', 'للرياضيات والمثلثات والفيزياء.', 'Degrees to radians.', [{ key: 'd', labelAr: 'الزاوية (درجة)', labelEn: 'Degrees', type: 'number', defaultValue: '180' }], (v) => ({
    primaryAr: `${fmt((num(v.d) * Math.PI) / 180, 5)} rad`, primaryEn: `${fmt((num(v.d) * Math.PI) / 180, 5)} rad`,
  }), undefined, 'converter'),

  // 11 Quick Math & Logic Calculators
  makeCalc('lg-roman', 'logic_study', 'أرقام ومنطق', 'Numbers', 'محول الأرقام الرومانية', 'Roman Numerals Converter', 'من 1 حتى 3999.', 'Integer to Roman numerals.', [{ key: 'n', labelAr: 'العدد', labelEn: 'Number', type: 'number', defaultValue: '2026' }], (v) => {
    let n = Math.max(1, Math.min(3999, Math.floor(num(v.n, 1))));
    const tbl: Array<[number, string]> = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    let out = '';
    for (const [val, sym] of tbl) { while (n >= val) { out += sym; n -= val; } }
    return { primaryAr: out, primaryEn: out };
  }, undefined, 'converter'),
  makeCalc('lg-prime', 'logic_study', 'رياضيات سريعة', 'Quick Math', 'فاحص الأعداد الأولية والتحليل للعوامل', 'Prime & Factors Checker', 'يحدد هل العدد أولي ويعرض عوامله.', 'Checks primality & prime factors.', [{ key: 'n', labelAr: 'عدد صحيح', labelEn: 'Integer', type: 'number', defaultValue: '84' }], (v) => {
    const n = Math.max(2, Math.floor(num(v.n, 2)));
    const factors: number[] = [];
    let x = n;
    for (let d = 2; d * d <= x; d++) { while (x % d === 0) { factors.push(d); x /= d; } }
    if (x > 1) factors.push(x);
    return { primaryAr: factors.length === 1 ? `${n} عدد أولي ✓` : `${n} غير أولي = ${factors.join(' × ')}`, primaryEn: factors.length === 1 ? `${n} is prime` : `${n} = ${factors.join(' × ')}` };
  }),
  makeCalc('lg-gcd', 'logic_study', 'رياضيات سريعة', 'Quick Math', 'القاسم المشترك الأكبر والمضاعف الأصغر', 'GCD & LCM Calculator', 'مهم جداً لتبسيط الكسور ومسائل القدرات.', 'Compute GCD and LCM.', [
    { key: 'a', labelAr: 'العدد الأول', labelEn: 'First', type: 'number', defaultValue: '24' },
    { key: 'b', labelAr: 'العدد الثاني', labelEn: 'Second', type: 'number', defaultValue: '36' },
  ], (v) => {
    const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
    const a = Math.max(1, Math.round(num(v.a, 1))), b = Math.max(1, Math.round(num(v.b, 1)));
    const g = gcd(a, b);
    return { primaryAr: `القاسم الأكبر: ${g} | المضاعف الأصغر: ${(a * b) / g}`, primaryEn: `GCD: ${g} | LCM: ${(a * b) / g}` };
  }),
  makeCalc('lg-discount', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'حاسبة الخصم والضريبة (VAT 15%)', 'Discount & VAT Calculator', 'السعر النهائي بعد الخصم وضريبة القيمة المضافة.', 'Final price with discount & VAT.', [
    { key: 'p', labelAr: 'السعر الأصلي', labelEn: 'Price', type: 'number', defaultValue: '200' },
    { key: 'd', labelAr: 'الخصم (%)', labelEn: 'Discount (%)', type: 'number', defaultValue: '20' },
    { key: 'tax', labelAr: 'الضريبة (%)', labelEn: 'VAT (%)', type: 'number', defaultValue: '15' },
  ], (v) => {
    const afterD = num(v.p) * (1 - num(v.d) / 100);
    const fin = afterD * (1 + num(v.tax) / 100);
    return { primaryAr: `النهائي: ${fmt(fin, 2)}`, primaryEn: `Final: ${fmt(fin, 2)}`, details: [{ labelAr: 'قبل الضريبة', labelEn: 'After discount', value: fmt(afterD, 2) }] };
  }),
  makeCalc('lg-pctchange', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'نسبة الزيادة أو النقصان المئوية', 'Percent Change Calculator', 'متكرر جداً في مسائل القدرات.', 'Find % increase or decrease.', [
    { key: 'old', labelAr: 'القيمة الأصلية', labelEn: 'Original', type: 'number', defaultValue: '80' },
    { key: 'nw', labelAr: 'القيمة الجديدة', labelEn: 'New Value', type: 'number', defaultValue: '100' },
  ], (v) => {
    const ch = num(v.old) !== 0 ? ((num(v.nw) - num(v.old)) / num(v.old)) * 100 : NaN;
    return { primaryAr: `${ch >= 0 ? 'زيادة' : 'نقصان'} ${fmt(Math.abs(ch), 2)}%`, primaryEn: `${ch >= 0 ? '+' : ''}${fmt(ch, 2)}%` };
  }),
  makeCalc('lg-workrate', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'مسائل العمل المشترك (صنبوران/عاملان)', 'Combined Work Rate', 'كم يستغرق شخصان معاً لإنجاز عمل؟', 'Time together for 2 workers.', [
    { key: 't1', labelAr: 'زمن الأول (ساعة)', labelEn: 'Time 1 (hrs)', type: 'number', defaultValue: '6' },
    { key: 't2', labelAr: 'زمن الثاني (ساعة)', labelEn: 'Time 2 (hrs)', type: 'number', defaultValue: '3' },
  ], (v) => {
    const t = num(v.t1) + num(v.t2) > 0 ? (num(v.t1) * num(v.t2)) / (num(v.t1) + num(v.t2)) : NaN;
    return { primaryAr: `معاً: ${fmt(t, 2)} ساعة`, primaryEn: `Together: ${fmt(t, 2)} hours` };
  }),
  makeCalc('lg-clockangle', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'زاوية عقربي الساعة', 'Clock Hands Angle', 'قانون القدرات الشهير لحساب الزاوية بين العقربين.', 'Exact angle between hour & minute hands.', [
    { key: 'h', labelAr: 'الساعات (1–12)', labelEn: 'Hours', type: 'number', defaultValue: '3' },
    { key: 'm', labelAr: 'الدقائق (0–59)', labelEn: 'Minutes', type: 'number', defaultValue: '30' },
  ], (v) => {
    const diff = Math.abs(30 * (num(v.h) % 12) - 5.5 * num(v.m));
    const ang = Math.min(diff, 360 - diff);
    return { primaryAr: `${fmt(ang, 1)}°`, primaryEn: `${fmt(ang, 1)}°` };
  }, '|30H − 5.5M|'),
  makeCalc('lg-mean-quick', 'logic_study', 'إحصاء سريع', 'Quick Stats', 'المتوسط والوسيط والمدى لقائمة أرقام', 'Mean, Median & Range', 'أدخل أرقاماً مفصولة بفاصلة.', 'Comma-separated stats.', [
    { key: 'nums', labelAr: 'الأرقام', labelEn: 'Numbers', type: 'text', defaultValue: '12, 15, 18, 15, 25' },
  ], (v) => {
    const arr = (v.nums || '').split(/[,\s]+/).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
    if (!arr.length) return { primaryAr: '—', primaryEn: '—' };
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const mid = Math.floor(arr.length / 2);
    const med = arr.length % 2 === 0 ? (arr[mid - 1] + arr[mid]) / 2 : arr[mid];
    return { primaryAr: `المتوسط: ${fmt(mean, 2)} | الوسيط: ${fmt(med, 2)}`, primaryEn: `Mean: ${fmt(mean, 2)} | Median: ${fmt(med, 2)}`, details: [{ labelAr: 'المدى', labelEn: 'Range', value: fmt(arr[arr.length - 1] - arr[0], 2) }] };
  }, undefined, 'text'),
  makeCalc('lg-seq', 'logic_study', 'قدرات ومنطق', 'Patterns', 'مكتشف الحد التالي في المتتابعات', 'Sequence Next-Term Finder', 'يكتشف المتتابعات الحسابية والهندسية.', 'Detects arithmetic/geometric series.', [
    { key: 'nums', labelAr: 'حدود المتتابعة', labelEn: 'Sequence Terms', type: 'text', defaultValue: '3, 7, 11, 15' },
  ], (v) => {
    const a = (v.nums || '').split(/[,\s]+/).map(Number).filter(Number.isFinite);
    if (a.length < 3) return { primaryAr: 'أدخل 3 أرقام على الأقل', primaryEn: 'Enter at least 3 terms' };
    const d1 = a[1] - a[0], d2 = a[2] - a[1];
    if (Math.abs(d1 - d2) < 1e-6) return { primaryAr: `التالي: ${fmt(a[a.length - 1] + d1)} (حسابية +${fmt(d1)})`, primaryEn: `Next: ${fmt(a[a.length - 1] + d1)} (diff ${fmt(d1)})` };
    if (a[0] !== 0 && a[1] !== 0 && Math.abs(a[1] / a[0] - a[2] / a[1]) < 1e-6) {
      const r = a[1] / a[0];
      return { primaryAr: `التالي: ${fmt(a[a.length - 1] * r)} (هندسية ×${fmt(r)})`, primaryEn: `Next: ${fmt(a[a.length - 1] * r)} (ratio ${fmt(r)})` };
    }
    return { primaryAr: `الفرق الأخير: +${fmt(a[a.length - 1] - a[a.length - 2])}`, primaryEn: `Last diff: ${fmt(a[a.length - 1] - a[a.length - 2])}` };
  }, undefined, 'text'),
  makeCalc('lg-handshakes', 'logic_study', 'قدرات ومنطق', 'Qudurat Math', 'مسألة المصافحات وعدد المباريات', 'Handshakes & Matches', 'كم مصافحة تحدث بين n أشخاص.', 'Pairs among n people.', [{ key: 'n', labelAr: 'عدد الأشخاص n', labelEn: 'People (n)', type: 'number', defaultValue: '10' }], (v) => {
    const n = Math.max(0, Math.floor(num(v.n)));
    return { primaryAr: `${(n * (n - 1)) / 2} مصافحة / مباراة`, primaryEn: `${(n * (n - 1)) / 2} pairs` };
  }, 'n(n − 1) / 2'),
  makeCalc('lg-ratio-split', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'تقسيم مبلغ بنسبة معينة (a : b)', 'Split Amount by Ratio', 'مثال: تقسيم 600 بنسبة 2 إلى 3.', 'Divide total by A:B.', [
    { key: 'total', labelAr: 'المبلغ الكلي', labelEn: 'Total', type: 'number', defaultValue: '600' },
    { key: 'a', labelAr: 'الجزء الأول', labelEn: 'Part A', type: 'number', defaultValue: '2' },
    { key: 'b', labelAr: 'الجزء الثاني', labelEn: 'Part B', type: 'number', defaultValue: '3' },
  ], (v) => {
    const s = Math.max(1e-9, num(v.a) + num(v.b));
    return { primaryAr: `${fmt((num(v.total) * num(v.a)) / s, 2)}  و  ${fmt((num(v.total) * num(v.b)) / s, 2)}`, primaryEn: `${fmt((num(v.total) * num(v.a)) / s, 2)} & ${fmt((num(v.total) * num(v.b)) / s, 2)}` };
  }),
  // 20 Reference, Study Strategy & Mental Math Guides
  makeCalc('lg-venn', 'logic_study', 'منطق ومجموعات', 'Sets', 'عمليات المجموعات (الاتحاد والتقاطع والفرق)', 'Set Union / Intersection', 'أدخل عناصر المجموعتين مفصولة بفاصلة.', 'Compare two sets.', [
    { key: 'a', labelAr: 'المجموعة A', labelEn: 'Set A', type: 'text', defaultValue: '1,2,3,4' },
    { key: 'b', labelAr: 'المجموعة B', labelEn: 'Set B', type: 'text', defaultValue: '3,4,5,6' },
  ], (v) => {
    const A = new Set((v.a || '').split(/[,\s]+/).filter(Boolean));
    const B = new Set((v.b || '').split(/[,\s]+/).filter(Boolean));
    const inter = [...A].filter((x) => B.has(x));
    const uni = [...new Set([...A, ...B])];
    return { primaryAr: `التقاطع: {${inter.join(', ')}}`, primaryEn: `A ∩ B: {${inter.join(', ')}}`, details: [{ labelAr: 'الاتحاد A ∪ B', labelEn: 'A ∪ B', value: `{${uni.join(', ')}}` }] };
  }, undefined, 'text'),
  makeCalc('lg-age-diff', 'logic_study', 'قدرات ومنطق', 'Qudurat Math', 'مسائل الأعمار السريعة', 'Age Difference Projection', 'متى يصبح عمر الأب ضعف عمر ابنه؟', 'Years until parent is twice child age.', [
    { key: 'p', labelAr: 'عمر الأب', labelEn: 'Parent Age', type: 'number', defaultValue: '38' },
    { key: 'c', labelAr: 'عمر الابن', labelEn: 'Child Age', type: 'number', defaultValue: '12' },
  ], (v) => {
    const yrs = num(v.p) - 2 * num(v.c);
    return { primaryAr: yrs >= 0 ? `بعد ${yrs} سنة` : `قبل ${Math.abs(yrs)} سنة`, primaryEn: yrs >= 0 ? `In ${yrs} years` : `${Math.abs(yrs)} years ago` };
  }),
  makeCalc('lg-sum-n', 'logic_study', 'قدرات ورياضيات', 'Quick Math', 'مجموع الأعداد المتتالية (1 إلى n)', 'Gauss Sum (1 to n)', 'قانون غاوس الشهير للجمع السريع.', 'Sum from 1 to n.', [{ key: 'n', labelAr: 'العدد الأخير n', labelEn: 'Last n', type: 'number', defaultValue: '100' }], (v) => {
    const n = Math.max(0, Math.floor(num(v.n)));
    return { primaryAr: `${(n * (n + 1)) / 2}`, primaryEn: `${(n * (n + 1)) / 2}` };
  }, 'n(n + 1) / 2'),
  makeCalc('lg-cubes', 'logic_study', 'قدرات ورياضيات', 'Quick Math', 'حاسبة المربعات والمكعبات والجذور', 'Squares, Cubes & Roots', 'للإلمام السريع في الحساب الذهني.', 'Powers & roots.', [{ key: 'n', labelAr: 'العدد', labelEn: 'Number', type: 'number', defaultValue: '12' }], (v) => {
    const n = num(v.n);
    return { primaryAr: `x² = ${fmt(n * n)} | x³ = ${fmt(n ** 3)}`, primaryEn: `x² = ${fmt(n * n)} | x³ = ${fmt(n ** 3)}`, details: [{ labelAr: '√x', labelEn: '√x', value: n >= 0 ? fmt(Math.sqrt(n), 4) : '—' }] };
  }),
  makeCalc('lg-percent-of', 'logic_study', 'قدرات ورياضيات', 'Quick Math', 'حساب نسبة من عدد بسرعة', 'Percent of a Number', 'احسب p% من العدد x.', 'Find p% of x.', [
    { key: 'p', labelAr: 'النسبة (%)', labelEn: 'Percent (%)', type: 'number', defaultValue: '15' },
    { key: 'x', labelAr: 'العدد', labelEn: 'Value', type: 'number', defaultValue: '240' },
  ], (v) => ({ primaryAr: `${fmt((num(v.p) / 100) * num(v.x), 3)}`, primaryEn: `${fmt((num(v.p) / 100) * num(v.x), 3)}` })),
  makeCalc('lg-profit', 'logic_study', 'قدرات ورياضيات', 'Qudurat Math', 'حاسبة نسبة الربح والخسارة', 'Profit & Loss Margin', 'من سعر الشراء وسعر البيع.', 'Margin from cost & sell price.', [
    { key: 'buy', labelAr: 'سعر الشراء', labelEn: 'Cost', type: 'number', defaultValue: '150' },
    { key: 'sell', labelAr: 'سعر البيع', labelEn: 'Sell Price', type: 'number', defaultValue: '180' },
  ], (v) => {
    const diff = num(v.sell) - num(v.buy);
    const pct = num(v.buy) > 0 ? (diff / num(v.buy)) * 100 : NaN;
    return { primaryAr: `${diff >= 0 ? 'ربح' : 'خسارة'}: ${fmt(Math.abs(diff), 2)} (${fmt(Math.abs(pct), 2)}%)`, primaryEn: `${diff >= 0 ? 'Profit' : 'Loss'}: ${fmt(Math.abs(diff), 2)} (${fmt(Math.abs(pct), 2)}%)` };
  }),
  makeCalc('lg-trees', 'logic_study', 'قدرات ومنطق', 'Qudurat Math', 'مسألة الأعمدة / الأشجار والمسافات', 'Fence Posts / Trees Count', 'عدد الأشجار على طريق مستقيم.', 'Posts = (Length / Spacing) + 1.', [
    { key: 'len', labelAr: 'طول الطريق (م)', labelEn: 'Length (m)', type: 'number', defaultValue: '100' },
    { key: 'gap', labelAr: 'المسافة بين كل شجرتين', labelEn: 'Spacing (m)', type: 'number', defaultValue: '10' },
  ], (v) => ({
    primaryAr: `${Math.floor(num(v.len) / Math.max(1e-6, num(v.gap, 1))) + 1} شجرة / عمود`,
    primaryEn: `${Math.floor(num(v.len) / Math.max(1e-6, num(v.gap, 1))) + 1} posts`,
  })),
  makeCalc('lg-pages-incl', 'logic_study', 'قدرات ومنطق', 'Qudurat Math', 'عدد الصفحات الشاملة (من صفحة س إلى ص)', 'Inclusive Page Count', 'ص − س + 1 (فخ شهير في القدرات!).', 'End - Start + 1.', [
    { key: 's', labelAr: 'من صفحة', labelEn: 'Start Page', type: 'number', defaultValue: '12' },
    { key: 'e', labelAr: 'إلى صفحة', labelEn: 'End Page', type: 'number', defaultValue: '45' },
  ], (v) => ({
    primaryAr: `${Math.max(0, Math.round(num(v.e) - num(v.s)) + 1)} صفحة`,
    primaryEn: `${Math.max(0, Math.round(num(v.e) - num(v.s)) + 1)} pages`,
  })),
  makeCalc('lg-avg-speed', 'logic_study', 'قدرات وفيزياء', 'Qudurat Math', 'السرعة المتوسطة ذهاباً وإياباً', 'Round-Trip Average Speed', 'القانون الذهبي: 2×س₁×س₂ ÷ (س₁+س₂).', 'Harmonic mean speed.', [
    { key: 'v1', labelAr: 'سرعة الذهاب', labelEn: 'Going Speed', type: 'number', defaultValue: '60' },
    { key: 'v2', labelAr: 'سرعة الإياب', labelEn: 'Return Speed', type: 'number', defaultValue: '40' },
  ], (v) => ({
    primaryAr: `${fmt(num(v.v1) + num(v.v2) > 0 ? (2 * num(v.v1) * num(v.v2)) / (num(v.v1) + num(v.v2)) : NaN, 2)} كم/س`,
    primaryEn: `${fmt(num(v.v1) + num(v.v2) > 0 ? (2 * num(v.v1) * num(v.v2)) / (num(v.v1) + num(v.v2)) : NaN, 2)} km/h`,
  })),
  makeRef('lg-mult-tricks', 'logic_study', 'حساب ذهني', 'Mental Math', 'حيل الضرب الذهني السريع', 'Mental Math Tricks', 'لحل القدرات بدون آلة حاسبة.', 'Multiply faster in your head.', [
    ['الضرب في 5', '× 5 Trick', 'اقسم العدد على 2 ثم اضرب في 10 (48×5 = 24×10 = 240).', 'Halve then ×10.'],
    ['الضرب في 11', '× 11 Trick', 'اجمع الرقمين وضعهما في الوسط (35×11 = 385).', 'Sum digits in middle.'],
    ['تربيع ما ينتهي بـ 5', 'Squares ending in 5', 'n×(n+1) ثم ضع 25 (35² = 3×4|25 = 1225).', 'n(n+1) + 25.'],
  ]),
  makeRef('lg-divisibility', 'logic_study', 'حساب ذهني', 'Quick Math', 'قواعد قابلية القسمة (2–11)', 'Divisibility Rules', 'اعرف القابلية فوراً دون قسمة مطولة.', 'Fast factor checks.', [
    ['2 / 5 / 10', '2, 5, 10', 'الآحاد زوجي / (0 أو 5) / (0).', 'Last digit checks.'],
    ['3 / 9', '3 & 9', 'مجموع الأرقام يقبل القسمة على 3 أو 9.', 'Digit sum check.'],
    ['4 / 8', '4 & 8', 'آخر رقمين على 4 / آخر 3 أرقام على 8.', 'Ending digits check.'],
  ]),
  makeRef('lg-pythag-triples', 'logic_study', 'هندسة القدرات', 'Geometry', 'أشهر ثلاثيات فيثاغورس المحفوظة', 'Pythagorean Triples', 'توفر دقائق في اختبارات القدرات ونافس.', 'Memorize for instant triangles.', [
    ['3 : 4 : 5', '3-4-5', 'ومضاعفاتها: 6-8-10، 9-12-15، 12-16-20.', 'Most common triple.'],
    ['5 : 12 : 13', '5-12-13', 'ومضاعفاتها: 10-24-26.', 'Frequent exam triple.'],
    ['8 : 15 : 17 & 7 : 24 : 25', 'Others', 'مثلثات قائمة شهيرة في القدرات.', 'Advanced triples.'],
  ]),
  makeRef('lg-fractions-pct', 'logic_study', 'قدرات سريعة', 'Fractions', 'جدول الكسور والنسب المئوية الشهيرة', 'Fraction ↔ Percent Table', 'احفظها لتسرّع حساباتك.', 'Instant mental conversions.', [
    ['1/2 = 50% · 1/4 = 25% · 3/4 = 75%', 'Halves/Quarters', 'الكسور الأساسية الأكثر استخداماً.', 'Core fractions.'],
    ['1/3 ≈ 33.3% · 2/3 ≈ 66.7%', 'Thirds', 'متكررة جداً في الدوائر والنسب.', 'Common pie shares.'],
    ['1/5 = 20% · 1/8 = 12.5% · 1/6 ≈ 16.7%', 'Fifths/Eighths', 'تفيدك في الخصومات والمقارنة الكمية.', 'Speed discounts.'],
  ]),
  makeRef('lg-leitner', 'logic_study', 'ذاكرة وحفظ', 'Memory', 'نظام التكرار المتباعد (لايتنر)', 'Spaced Repetition Schedule', 'توقيت مراجعة الدروس لترسيخها.', 'Beat the forgetting curve.', [
    ['اليوم 1 ثم اليوم 3', 'Early Review', 'مراجعة سريعة لتثبيت الذاكرة قصيرة المدى.', 'Reinforce early.'],
    ['اليوم 7 ثم اليوم 14 ثم 30', 'Long-Term', 'تحويل المعلومات إلى ذاكرة دائمة قبل الاختبار.', 'Lock in memory.'],
  ]),
  makeRef('lg-feynman', 'logic_study', 'فهم عميق', 'Mastery', 'تقنية فاينمان لفهم أي درس صعب', 'Feynman Technique', 'كيف تتقن المواد العلمية في 4 خطوات.', 'Learn deeply by teaching.', [
    ['1–2. اختر مفهوماً واشرحه ببساطة', 'Teach Simply', 'تخيّل أنك تشرحه لطالب في الابتدائي.', 'No jargon.'],
    ['3–4. اكشف الفجوات وبسّطها', 'Close Gaps', 'ارجع للكتاب حيث توقفت ثم أعد الصياغة.', 'Refine & review.'],
  ]),
  makeRef('lg-breathing', 'logic_study', 'توازن نفسي', 'Focus', 'تمرين تنفس 4-7-8 لتهدئة التوتر', '4-7-8 Calm Breathing', 'مثالي قبل الدخول لقاعة الاختبار.', 'Reset nerves before exams.', [
    ['شهيق 4 ثوانٍ', 'Inhale 4s', 'خذ نفساً هادئاً من الأنف.', 'Breathe in calmly.'],
    ['حبس 7 ثوانٍ', 'Hold 7s', 'حافظ على استرخاء كتفيك.', 'Gentle pause.'],
    ['زفير 8 ثوانٍ', 'Exhale 8s', 'أخرج الهواء ببطء من الفم (كرر 4 مرات).', 'Slow release ×4.'],
  ]),
  makeRef('lg-readiness', 'logic_study', 'يوم الاختبار', 'Checklist', 'قائمة الجاهزية ليوم الاختبار', 'Exam Day Checklist', 'لا تنسَ شيئاً مهماً قبل الانطلاق.', 'Calm prep list.', [
    ['الليلة السابقة', 'Night Before', 'نوم 7–8 ساعات وتجهيز الهوية والأدوات.', 'Sleep well & pack ID.'],
    ['الصباح', 'Morning', 'فطور خفيف متوازن + ماء + الوصول مبكراً.', 'Light meal, arrive early.'],
  ]),
  makeRef('lg-active-recall', 'logic_study', 'ذاكرة وحفظ', 'Study', 'الاسترجاع النشط مقابل القراءة الصامتة', 'Active Recall Tips', 'أقوى طريقة علمية للتحصيل العالي.', 'Double your retention.', [
    ['أغلق الكتاب وسمّع', 'Test Yourself', 'اختبر نفسك بعد كل صفحة بدلاً من إعادة القراءة.', 'Quiz > reread.'],
    ['اكتب خريطة ذهنية من الذاكرة', 'Brain Dump', 'ثم قارنها بالدرس لإكمال الناقص.', 'Spot weak spots.'],
  ]),
  makeRef('lg-shapes-quick', 'logic_study', 'هندسة سريعة', 'Geometry', 'ملخص مساحات ومحيطات الأشكال', '2D Area & Perimeter Cheat Sheet', 'مرجع سريع للقدرات ونافس.', 'Common shapes formulas.', [
    ['مربع / مستطيل', 'Square / Rect', 'المربع: s² | المستطيل: L×W', 'Basic quadrilaterals.'],
    ['مثلث / دائرة', 'Triangle / Circle', 'المثلث: ½bh | الدائرة: πr² ومحيطها 2πr', 'Core shapes.'],
  ]),
  makeRef('lg-angles-quick', 'logic_study', 'هندسة سريعة', 'Geometry', 'مجموع زوايا المضلعات المنتظمة', 'Polygon Angle Sums', 'قانون (n − 2) × 180°.', 'Interior angle reference.', [
    ['مثلث (3) / رباعي (4)', '3 & 4 Sides', '180° / 360°', 'Triangle & Quad.'],
    ['خماسي (5) / سداسي (6) / ثماني (8)', '5, 6, 8 Sides', '540° / 720° / 1080°', 'Frequent in Qudurat.'],
  ]),
];
