import type { GeneratedExamQuestion } from '../types/math';
import {
  BANK_TOTAL_PER_TRACK,
  buildNumericDistractors,
  finalizeFourOptions,
  formatQId,
  makeRng,
  permuteIndex,
  pickOne,
  randInt,
} from './bankEngineCore';

/** Exact 9-domain filter supported by the 50,000-question Nafis engine */
export type NafisDomainFilter =
  | 'all'
  | 'math'
  | 'science'
  | 'reading'
  | 'algebra'
  | 'geometry'
  | 'stats'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'earth'
  | 'arabic_lang';

export const NAFIS_DOMAIN_LABELS: ReadonlyArray<{ id: NafisDomainFilter; ar: string; en: string }> = [
  { id: 'all', ar: 'شامل كل المواضيع (9 مجالات)', en: 'All 9 Domains' },
  { id: 'algebra', ar: 'الجبر والدوال', en: 'Algebra' },
  { id: 'geometry', ar: 'الهندسة والإحداثيات', en: 'Geometry & Coords' },
  { id: 'stats', ar: 'الإحصاء والاحتمالات', en: 'Stats & Prob' },
  { id: 'physics', ar: 'الفيزياء', en: 'Physics' },
  { id: 'chemistry', ar: 'الكيمياء', en: 'Chemistry' },
  { id: 'biology', ar: 'الأحياء', en: 'Biology' },
  { id: 'earth', ar: 'الأرض والفضاء', en: 'Earth & Space' },
  { id: 'reading', ar: 'القراءة والفهم', en: 'Reading Comp' },
  { id: 'arabic_lang', ar: 'لغتي (نحو/إملاء/بلاغة)', en: 'Arabic Grammar' },
];

// Periodic elements pool for Chemistry
const ELEMENTS: ReadonlyArray<{
  name: string;
  sym: string;
  Z: number;
  N: number;
  group: string;
  period: number;
  valence: number;
}> = [
  { name: 'الهيدروجين', sym: 'H', Z: 1, N: 0, group: 'لافلز', period: 1, valence: 1 },
  { name: 'الهيليوم', sym: 'He', Z: 2, N: 2, group: 'غاز نبيل', period: 1, valence: 2 },
  { name: 'الليثيوم', sym: 'Li', Z: 3, N: 4, group: 'فلز قلوي', period: 2, valence: 1 },
  { name: 'الكربون', sym: 'C', Z: 6, N: 6, group: 'لافلز', period: 2, valence: 4 },
  { name: 'النيتروجين', sym: 'N', Z: 7, N: 7, group: 'لافلز', period: 2, valence: 5 },
  { name: 'الأكسجين', sym: 'O', Z: 8, N: 8, group: 'لافلز', period: 2, valence: 6 },
  { name: 'الفلور', sym: 'F', Z: 9, N: 10, group: 'هالوجين', period: 2, valence: 7 },
  { name: 'النيون', sym: 'Ne', Z: 10, N: 10, group: 'غاز نبيل', period: 2, valence: 8 },
  { name: 'الصوديوم', sym: 'Na', Z: 11, N: 12, group: 'فلز قلوي', period: 3, valence: 1 },
  { name: 'المغنيسيوم', sym: 'Mg', Z: 12, N: 12, group: 'فلز قلوي ترابي', period: 3, valence: 2 },
  { name: 'الألمنيوم', sym: 'Al', Z: 13, N: 14, group: 'فلز', period: 3, valence: 3 },
  { name: 'السيليكون', sym: 'Si', Z: 14, N: 14, group: 'شبه فلز', period: 3, valence: 4 },
  { name: 'الكبريت', sym: 'S', Z: 16, N: 16, group: 'لافلز', period: 3, valence: 6 },
  { name: 'الكلور', sym: 'Cl', Z: 17, N: 18, group: 'هالوجين', period: 3, valence: 7 },
  { name: 'الأرجون', sym: 'Ar', Z: 18, N: 22, group: 'غاز نبيل', period: 3, valence: 8 },
  { name: 'البوتاسيوم', sym: 'K', Z: 19, N: 20, group: 'فلز قلوي', period: 4, valence: 1 },
  { name: 'الكالسيوم', sym: 'Ca', Z: 20, N: 20, group: 'فلز قلوي ترابي', period: 4, valence: 2 },
  { name: 'الحديد', sym: 'Fe', Z: 26, N: 30, group: 'فلز انتقالي', period: 4, valence: 2 },
];

// Biology concepts (Cells, Division, Systems, Ecology, Genetics)
const BIO_CONCEPTS: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
  d: [string, string, string];
  why: string;
  tip: string;
}> = [
  {
    tag: 'الخلية والعضيات',
    q: 'ما العضية المسؤولة عن إنتاج معظم الطاقة (ATP) داخل الخلية حقيقية النواة؟',
    a: 'الميتوكندريا',
    d: ['الرايبوسومات', 'الجهاز الغولجي', 'الجدار الخلوي'],
    why: 'الميتوكندريا تُنجز التنفس الخلوي الهوائي لإنتاج طاقة ATP.',
    tip: 'ATP ← الميتوكندريا · البروتين ← الرايبوسومات.',
  },
  {
    tag: 'الخلية النباتية والحيوانية',
    q: 'أي تراكيب توجد في الخلية النباتية ولا توجد في الخلية الحيوانية؟',
    a: 'الجدار الخلوي والبلاستيدات الخضراء',
    d: ['النواة والميتوكندريا', 'الغشاء البلازمي والسيتوبلازم', 'الرايبوسومات والنوية'],
    why: 'الجدار الخلوي يعطي الدعامة والبلاستيدات الخضراء تُجري البناء الضوئي.',
    tip: 'ثنائي التمييز للخلية النباتية: جدار خلوي + بلاستيدات خضراء.',
  },
  {
    tag: 'الانقسام الخلوي',
    q: 'ما ناتج انقسام منصف (ميوزي) واحد لخلية أم ثنائية المجموعة الكروموسومية (2n)؟',
    a: '4 خلايا جنسية أحادية المجموعة (1n)',
    d: ['خليتان متطابقتان (2n)', 'خليتان أحاديتان (1n)', '4 خلايا جسدية (2n)'],
    why: 'الانقسام المنصف يختزل الكروموسومات للنصف وينتج 4 أمشاج.',
    tip: 'متساوٍ = خليتان (2n) · منصف = 4 خلايا (1n).',
  },
  {
    tag: 'الوراثة و DNA',
    q: 'في جزيء DNA، أي قاعدة نيتروجينية ترتبط دائماً بالأدينين (A)؟',
    a: 'الثايمين (T)',
    d: ['الجوانين (G)', 'السايتوسين (C)', 'اليوراسيل (U)'],
    why: 'قاعدة الاقتران في DNA: A يرتبط بـ T، و G يرتبط بـ C.',
    tip: 'في DNA: A↔T و G↔C (أما في RNA فبدل T يوجد U).',
  },
  {
    tag: 'البناء الضوئي والتنفس',
    q: 'ما الغاز الذي يستهلكه النبات في البناء الضوئي وما الغاز الذي يطلقه؟',
    a: 'يستهلك ثاني أكسيد الكربون ويطلق الأكسجين',
    d: ['يستهلك الأكسجين ويطلق ثاني أكسيد الكربون', 'يستهلك النيتروجين ويطلق الهيدروجين', 'لا يتبادل الغازات'],
    why: 'البناء الضوئي يحوّل CO₂ والماء بضوء الشمس إلى جلوكوز و O₂.',
    tip: 'البناء الضوئي عكس التنفس الخلوي في المدخلات والنواتج.',
  },
  {
    tag: 'أجهزة جسم الإنسان',
    q: 'ما الجزء من الدم المسؤول أساساً عن نقل الأكسجين إلى خلايا الجسم؟',
    a: 'خلايا الدم الحمراء (الهيموجلوبين)',
    d: ['خلايا الدم البيضاء', 'الصفائح الدموية', 'الإنزيمات الهاضمة'],
    why: 'الهيموجلوبين داخل خلايا الدم الحمراء يرتبط بالأكسجين وينقله.',
    tip: 'حمراء = أكسجين · بيضاء = مناعة · صفائح = تخثر.',
  },
  {
    tag: 'الأنظمة البيئية',
    q: 'ماذا نسمّي المخلوقات التي تحوّل الطاقة الضوئية إلى غذاء في بداية السلسلة الغذائية؟',
    a: 'المنتِجات (مثل النباتات والطحالب)',
    d: ['المستهلكات الثانوية', 'المحللات البكتيرية', 'الآكلات اللاحمة'],
    why: 'المنتجات تصنع غذاءها بنفسها وتبدأ بها كل سلسلة غذائية.',
    tip: 'سلسلة غذائية: منتج ← مستهلك أول ← مستهلك ثانٍ ← محلل.',
  },
  {
    tag: 'المناعة والفيروسات',
    q: 'لماذا لا تُعالَج العدوى الفيروسية بالمضادات الحيوية؟',
    a: 'لأنَّ المضادات الحيوية تستهدف البكتيريا وليس الفيروسات',
    d: ['لأنَّ الفيروسات أكبر حجماً من الخلايا', 'لأنَّ الفيروسات تنتج الأكسجين', 'لأنَّ المضاد الحيوي يقتل الفطريات فقط'],
    why: 'الفيروسات تفتقر إلى جدار وتراكيب بكتيرية تستهدفها المضادات الحيوية.',
    tip: 'البكتيريا ← مضاد حيوي · الفيروسات ← لقاحات ومضادات فيروسية.',
  },
];

// Earth & Space concepts
const EARTH_CONCEPTS: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
  d: [string, string, string];
  why: string;
  tip: string;
}> = [
  {
    tag: 'طبقات الأرض',
    q: 'ما الطبقة الأكبر حجماً وكتلةً بين طبقات كوكب الأرض الداخلية؟',
    a: 'الوشاح (الستار)',
    d: ['القشرة الأرضية', 'اللب الداخلي الصلب', 'الغلاف المائي'],
    why: 'الوشاح يشكّل أكثر من 80% من حجم الأرض ويقع بين القشرة واللب.',
    tip: 'الترتيب من الخارج للداخل: قشرة ← وشاح ← لب خارجي ← لب داخلي.',
  },
  {
    tag: 'دورة الصخور',
    q: 'كيف تتكون الصخور المتحولة داخل القشرة الأرضية؟',
    a: 'بتعرض صخور سابقة لحرارة وضغط مرتفعين دون انصهار كامل',
    d: ['بتبريد الصهارة مباشرة فوق السطح', 'بترسب الرمال في قاع البحر فقط', 'بتبخر مياه الأمطار'],
    why: 'الحرارة والضغط تعيدان ترتيب معادن الصخر لإنتاج صخر متحول (كالرخام).',
    tip: 'نارية = تبريد صهارة · رسوبية = ترسب وتراص · متحولة = حرارة وضغط.',
  },
  {
    tag: 'الزلازل والبراكين',
    q: 'ماذا نسمي النقطة على سطح الأرض الواقعة مباشرة فوق بؤرة الزلزال؟',
    a: 'المركز السطحي للزلزال',
    d: ['الصدع العمودي', 'الوشاح السفلي', 'الحجرة الصهارية'],
    why: 'البؤرة في باطن الأرض وأقرب نقطة فوقها على السطح هي المركز السطحي.',
    tip: 'تصل الموجات الأولية (P) أسرع من الموجات الثانوية (S).',
  },
  {
    tag: 'الصفائح التكتونية',
    q: 'ما الظاهرة التي تنشأ غالباً عند حدود الصفائح المتباعدة في قاع المحيط؟',
    a: 'حفر الانهدام وظهر المحيط وتجدد القشرة المحيطية',
    d: ['تكوّن السلاسل الجبلية العالية فقط', 'تلاشي المجال المغناطيسي للأرض', 'انخفاض درجة حرارة اللب'],
    why: 'تباعد الصفائح يسمح للصهارة بالصعود وتكوين قشرة محيطية جديدة.',
    tip: 'متباعدة = ظهر محيط · متقاربة = جبال/خندق · جانبية = زلازل.',
  },
  {
    tag: 'الفصول الأربعة',
    q: 'ما السبب الرئيس لحدوث الفصول الأربعة على كوكب الأرض؟',
    a: 'ميل محور الأرض (23.5°) أثناء دورانها حول الشمس',
    d: ['قرب الأرض من الشمس في الصيف فقط', 'دوران القمر حول الأرض شهرياً', 'توقف دوران الأرض حول نفسها'],
    why: 'الميل الثابت يغيّر زاوية سقوط الأشعة الشمسية وطول النهار على مدار العام.',
    tip: 'الفصول = ميل المحور + الثورة السنوية حول الشمس.',
  },
  {
    tag: 'الكسوف والخسوف',
    q: 'متى يحدث كسوف الشمس الكلي أو الجزئي؟',
    a: 'عندما يقع القمر بين الشمس والأرض (طور المحاق)',
    d: ['عندما تقع الأرض بين الشمس والقمر (بدر)', 'عند التربيع الأول دائماً', 'في منتصف الليل'],
    why: 'يحجب القمر ضوء الشمس عن جزء من الأرض أثناء طور المحاق.',
    tip: 'كسوف الشمس = محاق (قمر في الوسط) · خسوف القمر = بدر (أرض في الوسط).',
  },
  {
    tag: 'الغلاف الجوي',
    q: 'في أي طبقة من طبقات الغلاف الجوي تحدث معظم ظواهر الطقس والسحب والأمطار؟',
    a: 'التروبوسفير',
    d: ['الستراتوسفير', 'الميزوسفير', 'الثرموسفير'],
    why: 'التروبوسفير هي الطبقة الملامسة للأرض وتحتوي معظم بخار الماء.',
    tip: 'تروبوسفير = طقس · ستراتوسفير = طبقة الأوزون.',
  },
  {
    tag: 'الفضاء والمجرات',
    q: 'ما الوحدة المستخدمة لقياس المسافات الشاسعة بين النجوم والمجرات؟',
    a: 'السنة الضوئية',
    d: ['الكيلومتر المربع', 'الوحدة النيوتنية', 'البارومتر'],
    why: 'السنة الضوئية هي المسافة التي يقطعها الضوء في سنة واحدة.',
    tip: 'السنة الضوئية تقيس مسافة وليس زمناً!',
  },
];

// Reading Comprehension Passages
const G9_PASSAGES: ReadonlyArray<{
  title: string;
  text: string;
  qs: ReadonlyArray<{ skill: string; q: string; a: string; d: [string, string, string]; why: string }>;
}> = [
  {
    title: 'إعادة التدوير والاقتصاد الدائري',
    text: 'تسعى المدن الحديثة إلى تحويل النفايات من عبء بيئي إلى مورد اقتصادي عبر إعادة التدوير. فإعادة تدوير طن واحد من الورق تنقذ قرابة 17 شجرة وتوفر قرابة 4000 كيلوواط/ساعة من الكهرباء. ويؤكد الخبراء أنَّ فرز النفايات من المنزل هو الخطوة الأولى لنجاح هذه المنظومة.',
    qs: [
      {
        skill: 'الفكرة الرئيسة',
        q: 'ما الفكرة المحورية في النص؟',
        a: 'تحويل النفايات إلى مورد نافع عبر إعادة التدوير والفرز المنزلي',
        d: ['الاعتماد على المرادم التقليدية', 'إيقاف صناعة الورق نهائياً', 'ارتفاع تكلفة الكهرباء في القرى'],
        why: 'الفقرة تبرز الفوائد البيئية والاقتصادية لإعادة التدوير.',
      },
      {
        skill: 'الاستدلال الرقمي',
        q: 'كم شجرة تقريباً تُنقَذ عند إعادة تدوير 3 أطنان من الورق؟',
        a: '51 شجرة تقريباً',
        d: ['17 شجرة', '34 شجرة', '68 شجرة'],
        why: 'الطن الواحد ينقذ 17 شجرة، إذن 3 × 17 = 51 شجرة.',
      },
      {
        skill: 'استخراج الحقائق',
        q: 'ما الخطوة الأولى لنجاح منظومة إعادة التدوير حسب الخبراء؟',
        a: 'فرز النفايات من المنزل',
        d: ['حرق جميع النفايات', 'زيادة استهلاك الورق', 'إغلاق المصانع'],
        why: 'ذُكرت صراحة في ختام النص.',
      },
    ],
  },
  {
    title: 'الذكاء الاصطناعي في التعليم',
    text: 'أحدثت تقنيات الذكاء الاصطناعي تحولاً ملموساً في أساليب التعلم، إذ تساعد الطالب على الحصول على شروح مخصصة تناسب مستواه. ومع ذلك، يشدد التربويون على أنَّ هذه التقنيات أداة مساندة لا تغني عن التفكير النقدي والتحقق من صحة المعلومات ودور المعلم في التوجيه وبناء القيم.',
    qs: [
      {
        skill: 'السبب والنتيجة',
        q: 'لماذا لا يغني الذكاء الاصطناعي عن المعلم حسب النص؟',
        a: 'لأنَّ للمعلم دوراً أساسياً في التوجيه وبناء القيم وتنمية التفكير النقدي',
        d: ['لأنَّ التقنية لا تعمل بالإنترنت', 'لأنَّ الطلاب لا يحتاجون إلى شرح', 'لأنَّ المدارس أوقفت الحاسوب'],
        why: 'التقنية أداة مساندة فقط ولا تحل محل دور المعلم التربوي.',
      },
      {
        skill: 'المعنى السياقي',
        q: 'ما المرادف الأدق لكلمة «ملموساً» في عبارة «تحولاً ملموساً»؟',
        a: 'واضحاً ومحسوساً',
        d: ['خفياً ونادراً', 'مؤقتاً وضعيفاً', 'معقداً ومبهماً'],
        why: 'التحول الملموس يعني التحول الظاهر الذي نلمس أثره.',
      },
    ],
  },
  {
    title: 'الترشيد المائي والتقنيات المستدامة',
    text: 'تمثل المياه العذبة ثروة محدودة في المناطق الجافة، لذلك اعتمدت الدول تقنيات الري بالتنقيط التي تقلل الفاقد بالتبخر بنسبة تصل إلى 50% مقارنة بالري السطحي، كما شجعت على تركيب مرشدات الاستهلاك في المنازل والمدارس لضمان الاستدامة.',
    qs: [
      {
        skill: 'حقيقة ورأي',
        q: 'أي مما يلي يمثل حقيقة رقمية وردت في النص؟',
        a: 'يقلل الري بالتنقيط الفاقد بالتبخر بنسبة تصل إلى 50%',
        d: ['الماء غير مهم للمدارس', 'الري السطحي أفضل من التنقيط', 'جميع المناطق غنية بالأنهار'],
        why: 'هذه نسبة محددة وردت نصاً داخل الفقرة.',
      },
      {
        skill: 'الغرض من النص',
        q: 'ما الهدف الرئيس للكاتب؟',
        a: 'التوعية بأهمية ترشيد المياه واستخدام التقنيات المستدامة',
        d: ['الترويج للري بالغمر', 'التحذير من الزراعة', 'شرح تاريخ السدود القديمة'],
        why: 'النص يركز على الترشيد وتقنيات التنقيط ومرشدات الاستهلاك.',
      },
    ],
  },
  {
    title: 'تاريخ علم الفلك عند العرب',
    text: 'برع العلماء العرب والمسلمون في علم الفلك، وأسسوا مراصد دقيقة لقياس حركة النجوم والكواكب، وطوّروا أداة الأسطرلاب لتحديد الوقت والاتجاهات ومواقيت الصلاة، ووضعوا جداول فلكية تُعرف بـ «الأزياج» استفادت منها البشرية قروناً طويلة.',
    qs: [
      {
        skill: 'الفهم المباشر',
        q: 'ما المقصود بكلمة «الأزياج» كما وردت في النص؟',
        a: 'جداول فلكية لقياس حركة النجوم والكواكب',
        d: ['أنواع من السفن البحرية', 'أجهزة كهربائية حديثة', 'مدارس للأدب والشعر'],
        why: 'النص عرّف الأزياج مباشرة بأنها جداول فلكية.',
      },
      {
        skill: 'استخراج المعلومات',
        q: 'في أي غرض استُخدمت أداة الأسطرلاب وفق النص؟',
        a: 'تحديد الوقت والاتجاهات ومواقيت الصلاة',
        d: ['علاج الأمراض المزمنة', 'قياس شدة الزلازل', 'توليد الكهرباء'],
        why: 'ذُكر ذلك صراحة في منتصف الفقرة.',
      },
    ],
  },
];

// Grammar / Spelling / Morphology / Rhetoric
const G9_ARABIC_LANG: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
  d: [string, string, string];
  why: string;
  tip: string;
}> = [
  {
    tag: 'النواسخ (كان وإن)',
    q: 'ما إعراب كلمة «مجتهداً» في: (كانَ الطالبُ مجتهداً في دروسهِ)؟',
    a: 'خبر كان منصوب وعلامة نصبه الفتحة',
    d: ['اسم كان مرفوع بالضمة', 'مفعول به منصوب', 'نعت مرفوع'],
    why: 'كان وأخواتها ترفع الاسم وتنصب الخبر.',
    tip: 'كان: ترفع وتنصب · إنّ: تنصب وترفع.',
  },
  {
    tag: 'الهمزة المتوسطة',
    q: 'لماذا كُتبت الهمزة على نبرة (ئ) في كلمة «سُئِلَ»؟',
    a: 'لأنها مكسورة وما قبلها مضموم، والكسرة أقوى من الضمة',
    d: ['لأنها مفتوحة بعد سكون', 'لأنها مضمومة بعد كسر', 'لأنها متطرفة بعد مد'],
    why: 'الكسرة أقوى الحركات وتناسبها النبرة (ئ).',
    tip: 'القوة: الكسرة > الضمة > الفتحة > السكون.',
  },
  {
    tag: 'الهمزة المتطرفة',
    q: 'لماذا كُتبت الهمزة على السطر في كلمة «سَماء» و«بُطْء»؟',
    a: 'لأنَّ الحرف الذي قبلها ساكن أو حرف مد',
    d: ['لأنها مكسورة', 'لأنها مضمومة', 'لأنها في أول الكلمة'],
    why: 'الهمزة المتطرفة تتبع حركة الحرف قبلها فقط، فإن كان ساكناً تُكتب على السطر.',
    tip: 'المتطرفة = انظر إلى حركة ما قبلها فقط.',
  },
  {
    tag: 'الأسماء الخمسة',
    q: 'ما علامة نصب «أخاك» في: (شاهدتُ أخاكَ في المكتبةِ)؟',
    a: 'الألف؛ لأنه من الأسماء الخمسة',
    d: ['الفتحة الظاهرة', 'الياء', 'الواو'],
    why: 'الأسماء الخمسة تُرفع بالواو وتُنصب بالألف وتُجر بالياء.',
    tip: 'واو رفع · ألف نصب · ياء جر.',
  },
  {
    tag: 'الأفعال الخمسة',
    q: 'ما إعراب «يكتبوا» في: (أراد الطلابُ أن يكتبوا الدرسَ)؟',
    a: 'فعل مضارع منصوب وعلامة نصبه حذف النون',
    d: ['فعل مضارع مرفوع بالواو', 'فعل ماضٍ مبني على الضم', 'فعل أمر مجزوم'],
    why: 'سُبق بأن الناصبة، والأفعال الخمسة تُنصب بحذف النون.',
    tip: 'الأفعال الخمسة: ثبوت النون رفعاً · حذفها نصباً وجزماً.',
  },
  {
    tag: 'الحال والتمييز',
    q: 'ما إعراب «مبتسماً» في: (عادَ الطالبُ إلى البيتِ مبتسماً)؟',
    a: 'حال منصوبة وعلامة نصبها الفتحة الظاهرة',
    d: ['مفعول لأجله منصوب', 'مضاف إليه مجرور', 'خبر مرفوع'],
    why: 'الحال اسم نكرة منصوب يبين هيئة صاحبه ويصح جواباً لـ «كيف؟».',
    tip: 'الحال جواب «كيف؟» · المفعول لأجله جواب «لماذا؟».',
  },
  {
    tag: 'المشتقات (اسم الآلة)',
    q: 'ما نوع المشتق «مِفتاح» في: (الاجتهادُ مفتاحُ النجاحِ)؟',
    a: 'اسم آلة على وزن مِفعال',
    d: ['اسم فاعل على وزن فاعل', 'اسم مفعول على وزن مفعول', 'صيغة مبالغة على وزن فعول'],
    why: 'مِفتاح اسم آلة قياسي مشتق على وزن مِفعال.',
    tip: 'أوزان اسم الآلة القياسية: مِفعال، مِفعل، مِفعلة.',
  },
  {
    tag: 'الميزان الصرفي',
    q: 'ما الوزن الصرفي لكلمة «اسْتِغْفَار»؟',
    a: 'اسْتِفْعَال',
    d: ['انْفِعَال', 'تَفْعِيل', 'مُفَاعَلَة'],
    why: 'جذرها (غ ف ر) مقابل (ف ع ل) وبزيادة (ا، س، ت، ا) تكون اسْتِفْعَال.',
    tip: 'جرد الكلمة ثم أرجع حروف الزيادة في موضعها.',
  },
  {
    tag: 'البدل والتوكيد',
    q: 'ما نوع التابع في قولنا: (قرأتُ الكتابَ كلَّهُ)؟',
    a: 'توكيد معنوي منصوب',
    d: ['بدل مطابق', 'نعت سببي', 'مفعول مطلق'],
    why: 'ألفاظ التوكيد المعنوي: نفس، عين، كل، جميع، كلا، كلتا مع ضمير يعود للمؤكَّد.',
    tip: '«كلّه» متصلة بضمير وتتبع المؤكد في الإعراب = توكيد معنوي.',
  },
  {
    tag: 'الأسلوب اللغوي',
    q: 'ما نوع الأسلوب في قولنا: (نِعْمَ خُلُقاً الصدقُ)؟',
    a: 'أسلوب مدح',
    d: ['أسلوب ذم', 'أسلوب تعجب', 'أسلوب شرط'],
    why: 'نِعْمَ وحبّذا يُستخدمان للمدح، وبِئْسَ ولا حبّذا للذم.',
    tip: 'نِعْمَ = مدح · بِئْسَ = ذم.',
  },
  {
    tag: 'البلاغة (الاستعارة)',
    q: 'ما نوع الصورة البيانية في: (ابتسمتِ الأرضُ بعد نزولِ الغيثِ)؟',
    a: 'استعارة مكنية',
    d: ['تشبيه بليغ', 'جناس تام', 'طباق سلب'],
    why: 'شُبّهت الأرض بإنسان يبتسم وحُذف المشبه به وبقيت صفته.',
    tip: 'حذف المشبه به مع بقاء صفته = استعارة مكنية.',
  },
  {
    tag: 'الألف اللينة',
    q: 'لماذا كُتبت الألف قائمة في «دَعَا» ومقصورة في «رَمَى»؟',
    a: 'لأنَّ أصل ألف «دعا» واو (يدعو) وأصل ألف «رمى» ياء (يرمي)',
    d: ['لأنَّ دعا اسم ورمى فعل', 'لأنَّ دعا رباعي', 'تكتب عشوائياً'],
    why: 'في الفعل الثلاثي نرد الألف لأصلها بالمضارع أو المصدر.',
    tip: 'واو ← (ا) · ياء ← (ى).',
  },
];

// ================= 1. ALGEBRA =================
function buildAlgebra(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const k = idx % 5;
  if (k === 0) {
    // Linear equation with variable on both sides
    const x = randInt(rng, 1, 18);
    const a = randInt(rng, 4, 11);
    const c = randInt(rng, 1, a - 1);
    const b = randInt(rng, 2, 20);
    const d = (a - c) * x + b;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(x),
      buildNumericDistractors(x, '', [1, -1, 2, -2, 3, -3])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الجبر',
      skillTag: 'المعادلات متعددة الخطوات',
      difficulty: 'easy',
      prompt: `حل المعادلة: ${a}س + ${b} = ${c}س + ${d}`,
      options,
      correctIndex,
      explanation: `نطرح ${c}س من الطرفين: ${a - c}س + ${b} = ${d}، ثم نطرح ${b}: ${a - c}س = ${d - b}، إذن س = ${x}.`,
      shortcut: 'اجمع المتغيرات في طرف والأعداد في الآخر.',
    };
  }
  if (k === 1) {
    // Discriminant of quadratic
    const a = randInt(rng, 1, 3);
    const b = randInt(rng, -9, 9);
    const c = randInt(rng, -6, 9);
    const disc = b * b - 4 * a * c;
    const ans = disc > 0 ? 'حلّان حقيقيان مختلفان' : disc === 0 ? 'حل حقيقي واحد' : 'لا توجد حلول حقيقية';
    const { options, correctIndex } = finalizeFourOptions(rng, ans, [
      'حلّان حقيقيان مختلفان',
      'حل حقيقي واحد',
      'لا توجد حلول حقيقية',
      'ثلاثة حلول حقيقية',
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الجبر',
      skillTag: 'المميز والدوال التربيعية',
      difficulty: 'medium',
      prompt: `ما عدد الحلول الحقيقية للمعادلة: ${a === 1 ? '' : a}س² ${b >= 0 ? '+' : '-'} ${Math.abs(b)}س ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = 0 ؟`,
      options,
      correctIndex,
      explanation: `المميز = (${b})² - 4(${a})(${c}) = ${disc}. لذا الإجابة: ${ans}.`,
      shortcut: 'موجب = حلّان · صفر = حل واحد · سالب = لا حلول.',
    };
  }
  if (k === 2) {
    // Roots by factoring
    const r1 = randInt(rng, 1, 10);
    const r2 = randInt(rng, 1, 10);
    const { options, correctIndex } = finalizeFourOptions(rng, `${r1} و ${r2}`, [
      `${r1 + 1} و ${r2}`,
      `${-r1} و ${-r2}`,
      `${r1} و ${r2 + 2}`,
      `${r1 + r2} و ${r1 * r2}`,
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الجبر',
      skillTag: 'تحليل كثيرات الحدود',
      difficulty: 'medium',
      prompt: `ما جذرا المعادلة التربيعية: س² - ${r1 + r2}س + ${r1 * r2} = 0 ؟`,
      options,
      correctIndex,
      explanation: `نبحث عن عددين حاصل ضربهما ${r1 * r2} ومجموعهما ${r1 + r2}، وهما ${r1} و ${r2}.`,
      shortcut: 'حاصل ضرب الجذرين = الحد الثابت.',
    };
  }
  if (k === 3) {
    // Linear system sum
    const x = randInt(rng, 2, 14);
    const y = randInt(rng, 1, 12);
    const s = x + y;
    const diff = x - y;
    const askX = rng() > 0.5;
    const ans = askX ? x : y;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(ans),
      buildNumericDistractors(ans, '', [1, -1, 2, -2, 3, -3])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الجبر',
      skillTag: 'أنظمة المعادلات',
      difficulty: 'medium',
      prompt: `إذا كان س + ص = ${s} و س - ص = ${diff}، فما قيمة ${askX ? 'س' : 'ص'}؟`,
      options,
      correctIndex,
      explanation: `بجمع المعادلتين: 2س = ${2 * x} ← س = ${x}، ومنها ص = ${y}.`,
      shortcut: askX ? 'اجمع المعادلتين واقسم على 2.' : 'اطرح المعادلتين واقسم على 2.',
    };
  }
  // Exponents evaluation
  const base = randInt(rng, 2, 5);
  const e1 = randInt(rng, 2, 4);
  const e2 = randInt(rng, 1, e1 - 1);
  const ans = Math.pow(base, e1 - e2);
  const { options, correctIndex } = finalizeFourOptions(
    rng,
    String(ans),
    buildNumericDistractors(ans, '', [base, -base, 1, -1, 2, 4])
  );
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'رياضيات · الجبر',
    skillTag: 'قوانين الأسس',
    difficulty: 'easy',
    prompt: `ما قيمة المقدار: (${base}^${e1}) ÷ (${base}^${e2}) ؟`,
    options,
    correctIndex,
    explanation: `عند قسمة الأساسات المتساوية نطرح الأسس: ${base}^(${e1} - ${e2}) = ${base}^${e1 - e2} = ${ans}.`,
    shortcut: 'القسمة ← طرح الأسس · الضرب ← جمع الأسس.',
  };
}

// ================= 2. GEOMETRY & COORDINATES =================
function buildGeometryCoords(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const k = idx % 6;
  if (k === 0) {
    // Slope between two points
    const x1 = randInt(rng, -6, 6);
    const y1 = randInt(rng, -6, 6);
    const dx = pickOne(rng, [1, 2, 3, 4]);
    const slope = randInt(rng, -4, 5) || 2;
    const x2 = x1 + dx;
    const y2 = y1 + slope * dx;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(slope),
      buildNumericDistractors(slope, '', [1, -1, 2, -2, 3, -3])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الهندسة والإحداثيات',
      skillTag: 'الإحداثيات وميل المستقيم',
      difficulty: 'medium',
      prompt: `ما ميل المستقيم المار بالنقطتين أ(${x1}، ${y1}) و ب(${x2}، ${y2})؟`,
      options,
      correctIndex,
      explanation: `الميل = (ص₂ - ص₁) ÷ (س₂ - س₁) = (${y2} - (${y1})) ÷ (${x2} - (${x1})) = ${slope}.`,
      shortcut: 'فرق الصادات ÷ فرق السينات.',
    };
  }
  if (k === 1) {
    // Midpoint in coordinate plane
    const x1 = randInt(rng, -5, 5) * 2;
    const y1 = randInt(rng, -5, 5) * 2;
    const x2 = randInt(rng, -5, 5) * 2;
    const y2 = randInt(rng, -5, 5) * 2;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const ans = `(${mx}، ${my})`;
    const { options, correctIndex } = finalizeFourOptions(rng, ans, [
      `(${mx + 1}، ${my})`,
      `(${mx}، ${my + 1})`,
      `(${my}، ${mx})`,
      `(${x1 + x2}، ${y1 + y2})`,
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الهندسة والإحداثيات',
      skillTag: 'نقطة المنتصف',
      difficulty: 'easy',
      prompt: `ما إحداثيات نقطة المنتصف للقطعة الواصلة بين (${x1}، ${y1}) و (${x2}، ${y2})؟`,
      options,
      correctIndex,
      explanation: `المنتصف = ((س₁ + س₂)/2 ، (ص₁ + ص₂)/2) = (${mx}، ${my}).`,
      shortcut: 'اجمع الإحداثيين واقسم على 2.',
    };
  }
  if (k === 2) {
    // Distance formula / Pythagoras
    const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]];
    const [a0, b0, c0] = pickOne(rng, triples);
    const m = randInt(rng, 1, 4);
    const x1 = randInt(rng, -4, 4);
    const y1 = randInt(rng, -4, 4);
    const x2 = x1 + a0 * m;
    const y2 = y1 + b0 * m;
    const dist = c0 * m;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${dist} وحدات`,
      buildNumericDistractors(dist, 'وحدات', [m, -m, 2, -2, 3, 4]),
      'وحدات'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الهندسة والإحداثيات',
      skillTag: 'المسافة بين نقطتين وفيثاغورس',
      difficulty: 'medium',
      prompt: `ما المسافة بين النقطتين (${x1}، ${y1}) و (${x2}، ${y2}) في المستوى الإحداثي؟`,
      options,
      correctIndex,
      explanation: `المسافة = √(${a0 * m}² + ${b0 * m}²) = ${dist} وحدات.`,
      shortcut: 'استفد من ثلاثيات فيثاغورس الشهيرة.',
    };
  }
  if (k === 3) {
    // Coordinate transformation (reflection or translation)
    const x = randInt(rng, 1, 9);
    const y = randInt(rng, 1, 9);
    const isRefX = rng() > 0.5;
    if (isRefX) {
      const { options, correctIndex } = finalizeFourOptions(rng, `(${x}، ${-y})`, [
        `(${-x}، ${y})`,
        `(${-x}، ${-y})`,
        `(${y}، ${x})`,
        `(${x}، ${y})`,
      ]);
      return {
        id: qId,
        track: 'nafis_g9',
        section: 'رياضيات · الهندسة والإحداثيات',
        skillTag: 'التحويلات الهندسية',
        difficulty: 'easy',
        prompt: `ما صورة النقطة (${x}، ${y}) بالانعكاس حول محور السينات (x)؟`,
        options,
        correctIndex,
        explanation: `الانعكاس حول محور السينات يغيّر إشارة الإحداثي الصادي فقط: (س، -ص) = (${x}، ${-y}).`,
        shortcut: 'انعكاس حول س ← اعكس إشارة ص.',
      };
    }
    const dx = randInt(rng, 2, 6);
    const dy = randInt(rng, -5, -1);
    const { options, correctIndex } = finalizeFourOptions(rng, `(${x + dx}، ${y + dy})`, [
      `(${x - dx}، ${y + dy})`,
      `(${x + dx}، ${y - dy})`,
      `(${x + dy}، ${y + dx})`,
      `(${x}، ${y + dy})`,
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الهندسة والإحداثيات',
      skillTag: 'الانسحاب في المستوى',
      difficulty: 'easy',
      prompt: `ما صورة النقطة (${x}، ${y}) بعد انسحاب ${dx} وحدات لليمين و${Math.abs(dy)} وحدات للأسفل؟`,
      options,
      correctIndex,
      explanation: `ليمين نجمع مع س، وللأسفل نطرح من ص: (${x}+${dx}، ${y}${dy}) = (${x + dx}، ${y + dy}).`,
      shortcut: 'يمين (+)، يسار (-)، أعلى (+)، أسفل (-).',
    };
  }
  if (k === 4) {
    // Similarity area scaling
    const scale = randInt(rng, 2, 6);
    const smallArea = randInt(rng, 4, 20);
    const bigArea = smallArea * scale * scale;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${bigArea} سم²`,
      [`${smallArea * scale} سم²`, `${smallArea * 2 * scale} سم²`, `${bigArea + smallArea} سم²`, `${bigArea + 12} سم²`],
      'سم²'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الهندسة والإحداثيات',
      skillTag: 'التشابه والمساحات',
      difficulty: 'hard',
      prompt: `مضلعان متشابهان معامل التشابه بين أضلاعهما ${scale}. إذا كانت مساحة الأصغر ${smallArea} سم²، فما مساحة الأكبر؟`,
      options,
      correctIndex,
      explanation: `نسبة المساحتين = (${scale})² = ${scale * scale}. إذن مساحة الأكبر = ${smallArea} × ${scale * scale} = ${bigArea} سم².`,
      shortcut: 'ربّع معامل التشابه لإيجاد المساحة.',
    };
  }
  // Trig ratio in right triangle
  const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
  const [opp, adj, hyp] = pickOne(rng, triples);
  const fn = pickOne(rng, ['جا (sin)', 'جتا (cos)', 'ظا (tan)'] as const);
  const ans = fn.startsWith('جا') ? `${opp}/${hyp}` : fn.startsWith('جتا') ? `${adj}/${hyp}` : `${opp}/${adj}`;
  const { options, correctIndex } = finalizeFourOptions(rng, ans, [
    `${adj}/${hyp}`,
    `${opp}/${hyp}`,
    `${opp}/${adj}`,
    `${adj}/${opp}`,
  ]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'رياضيات · الهندسة والإحداثيات',
    skillTag: 'النسب المثلثية',
    difficulty: 'medium',
    prompt: `في مثلث قائم الزاوية، المقابل = ${opp} سم، والمجاور = ${adj} سم، والوتر = ${hyp} سم. ما قيمة ${fn}؟`,
    options,
    correctIndex,
    explanation: `جا = مقابل/وتر (${opp}/${hyp})، جتا = مجاور/وتر (${adj}/${hyp})، ظا = مقابل/مجاور (${opp}/${adj}).`,
    shortcut: 'جا مقابل/وتر · جتا مجاور/وتر · ظا مقابل/مجاور.',
  };
}

// ================= 3. STATISTICS & PROBABILITY =================
function buildStatsProb(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const k = idx % 4;
  if (k === 0) {
    // Mean of 5 numbers
    const target = randInt(rng, 8, 30);
    const nums = [target - 4, target - 2, target, target + 2, target + 4];
    const shift = randInt(rng, -3, 3);
    const arr = nums.map((x) => x + shift);
    const avg = target + shift;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(avg),
      buildNumericDistractors(avg, '', [1, -1, 2, -2, 3, -3])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الإحصاء والاحتمالات',
      skillTag: 'المتوسط الحسابي',
      difficulty: 'easy',
      prompt: `ما المتوسط الحسابي للبيانات التالية: ${arr.join('، ')} ؟`,
      options,
      correctIndex,
      explanation: `المجموع = ${arr.reduce((a, b) => a + b, 0)}، والعدد = 5. إذن المتوسط = ${avg}.`,
      shortcut: 'عندما تكون الأعداد متناظرة فالمتوسط هو القيمة الوسطى.',
    };
  }
  if (k === 1) {
    // Range & Median
    const a = randInt(rng, 2, 10);
    const d = randInt(rng, 2, 6);
    const arr = [a, a + d, a + 2 * d, a + 3 * d, a + 5 * d];
    const range = arr[arr.length - 1] - arr[0];
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(range),
      buildNumericDistractors(range, '', [d, -d, 2, -2, 3, 5])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الإحصاء والاحتمالات',
      skillTag: 'المدى ومقاييس التشتت',
      difficulty: 'easy',
      prompt: `ما المدى لمجموعة البيانات: ${arr.join('، ')} ؟`,
      options,
      correctIndex,
      explanation: `المدى = أكبر قيمة - أصغر قيمة = ${arr[arr.length - 1]} - ${arr[0]} = ${range}.`,
      shortcut: 'المدى = الأكبر - الأصغر.',
    };
  }
  if (k === 2) {
    // Permutations / Combinations
    const n = randInt(rng, 4, 8);
    const r = pickOne(rng, [2, 3]);
    const isPerm = rng() > 0.5;
    let ans = 1;
    for (let i = 0; i < r; i++) ans *= n - i;
    if (!isPerm) ans /= r === 2 ? 2 : 6;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(ans),
      buildNumericDistractors(ans, '', [n, -n, 2, -2, 4, 6])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات · الإحصاء والاحتمالات',
      skillTag: isPerm ? 'التباديل' : 'التوافيق',
      difficulty: 'hard',
      prompt: isPerm
        ? `بكم طريقة يمكن ترتيب ${r} طلاب من بين ${n} طلاب في مناصب مختلفة؟`
        : `بكم طريقة يمكن اختيار لجنة غير مرتبة من ${r} طلاب من بين ${n} طلاب؟`,
      options,
      correctIndex,
      explanation: isPerm ? `ل(${n}، ${r}) = ${ans}.` : `ق(${n}، ${r}) = ${ans}.`,
      shortcut: isPerm ? 'الترتيب مهم ← تباديل.' : 'الترتيب غير مهم ← توافيق.',
    };
  }
  // Probability
  const red = randInt(rng, 2, 7);
  const blue = randInt(rng, 2, 7);
  const total = red + blue;
  const pct = Math.round((red / total) * 100);
  const ans = `${red}/${total}`;
  const { options, correctIndex } = finalizeFourOptions(rng, ans, [
    `${blue}/${total}`,
    `${red}/${blue}`,
    `1/${total}`,
    `${Math.max(1, red - 1)}/${total}`,
  ]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'رياضيات · الإحصاء والاحتمالات',
    skillTag: 'الاحتمال النظري',
    difficulty: 'easy',
    prompt: `كيس يحتوي على ${red} كرات حمراء و${blue} كرات زرقاء. ما احتمال سحب كرة حمراء عشوائياً؟`,
    options,
    correctIndex,
    explanation: `الاحتمال = عدد الحمراء ÷ المجموع الكلي = ${red}/${total} (قرابة ${pct}%).`,
    shortcut: 'عدد النواتج المرغوبة ÷ جميع النواتج الممكنة.',
  };
}

// ================= 4. PHYSICS =================
function buildPhysics(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const k = idx % 5;
  if (k === 0) {
    const m = randInt(rng, 2, 25);
    const a = randInt(rng, 2, 9);
    const F = m * a;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${F} نيوتن`,
      buildNumericDistractors(F, 'نيوتن', [m, -m, a, 10, -10]),
      'نيوتن'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الفيزياء',
      skillTag: 'قانون نيوتن الثاني',
      difficulty: 'easy',
      prompt: `جسم كتلته ${m} كجم يتسارع بمعدل ${a} م/ث². ما القوة المحصلة المؤثرة فيه؟`,
      options,
      correctIndex,
      explanation: `F = m × a = ${m} × ${a} = ${F} نيوتن.`,
      shortcut: 'القوة = الكتلة × التسارع.',
    };
  }
  if (k === 1) {
    const v0 = randInt(rng, 0, 12);
    const a = randInt(rng, 2, 6);
    const t = randInt(rng, 2, 8);
    const v1 = v0 + a * t;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${a} م/ث²`,
      buildNumericDistractors(a, 'م/ث²', [1, -1, 2, -2, 3]),
      'م/ث²'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الفيزياء',
      skillTag: 'التسارع والحركة',
      difficulty: 'medium',
      prompt: `تغيرت سرعة سيارة من ${v0} م/ث إلى ${v1} م/ث خلال ${t} ثوانٍ. ما مقدار تسارعها؟`,
      options,
      correctIndex,
      explanation: `التسارع = (${v1} - ${v0}) ÷ ${t} = ${a} م/ث².`,
      shortcut: 'a = (v₂ - v₁) ÷ t.',
    };
  }
  if (k === 2) {
    const I = randInt(rng, 2, 10);
    const R = randInt(rng, 3, 20);
    const V = I * R;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${V} فولت`,
      buildNumericDistractors(V, 'فولت', [I, -I, R, 5, -5]),
      'فولت'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الفيزياء',
      skillTag: 'قانون أوم والكهرباء',
      difficulty: 'easy',
      prompt: `مقاومة مقدارها ${R} أوم يمر فيها تيار شدته ${I} أمبير. ما فرق الجهد بين طرفيها؟`,
      options,
      correctIndex,
      explanation: `بقانون أوم: V = I × R = ${I} × ${R} = ${V} فولت.`,
      shortcut: 'V = I × R.',
    };
  }
  if (k === 3) {
    // Work W = F*d or Kinetic energy KE = 0.5*m*v^2
    const m = randInt(rng, 1, 8) * 2;
    const v = randInt(rng, 2, 10);
    const ke = 0.5 * m * v * v;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ke} جول`,
      buildNumericDistractors(ke, 'جول', [m * v, -m, 10, -10, 20]),
      'جول'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الفيزياء',
      skillTag: 'الطاقة الحركية',
      difficulty: 'medium',
      prompt: `ما الطاقة الحركية لجسم كتلته ${m} كجم يتحرك بسرعة ${v} م/ث؟`,
      options,
      correctIndex,
      explanation: `الطاقة الحركية = ½ × الكتلة × مربع السرعة = ½ × ${m} × ${v}² = ${ke} جول.`,
      shortcut: 'KE = ½ m v².',
    };
  }
  // Wave speed v = f * lambda
  const f = randInt(rng, 2, 20);
  const lam = randInt(rng, 2, 15);
  const speed = f * lam;
  const { options, correctIndex } = finalizeFourOptions(
    rng,
    `${speed} م/ث`,
    buildNumericDistractors(speed, 'م/ث', [f, -f, lam, 10, -10]),
    'م/ث'
  );
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'علوم · الفيزياء',
    skillTag: 'الموجات وسرعتها',
    difficulty: 'medium',
    prompt: `موجة ترددها ${f} هرتز وطولها الموجي ${lam} متر. ما سرعة انتشارها؟`,
    options,
    correctIndex,
    explanation: `سرعة الموجة = التردد × الطول الموجي = ${f} × ${lam} = ${speed} م/ث.`,
    shortcut: 'v = f × λ.',
  };
}

// ================= 5. CHEMISTRY =================
function buildChemistry(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const k = idx % 4;
  if (k === 0) {
    const el = pickOne(rng, ELEMENTS);
    const A = el.Z + el.N;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${el.N} نيوترون`,
      buildNumericDistractors(el.N, 'نيوترون', [1, -1, 2, 3, A - el.N + 2]),
      'نيوترون'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الكيمياء',
      skillTag: 'الذرة والنظائر',
      difficulty: 'easy',
      prompt: `ذرة ${el.name} (${el.sym}) عددها الذري ${el.Z} والكتلي ${A}. كم عدد النيوترونات في نواتها؟`,
      options,
      correctIndex,
      explanation: `النيوترونات = العدد الكتلي - العدد الذري = ${A} - ${el.Z} = ${el.N}.`,
      shortcut: 'N = A - Z.',
    };
  }
  if (k === 1) {
    const ph = randInt(rng, 1, 14);
    const kindAr = ph < 7 ? 'حمضي' : ph === 7 ? 'متعادل' : 'قاعدي';
    const { options, correctIndex } = finalizeFourOptions(rng, kindAr, ['حمضي', 'متعادل', 'قاعدي', 'غاز نبيل']);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الكيمياء',
      skillTag: 'الأحماض والقواعد و pH',
      difficulty: 'easy',
      prompt: `محلول رقمه الهيدروجيني (pH) يساوي ${ph}. ما نوع هذا المحلول؟`,
      options,
      correctIndex,
      explanation: `أقل من 7 حمضي، يساوي 7 متعادل، وأكبر من 7 قاعدي. إذن المحلول ${kindAr}.`,
      shortcut: 'pH < 7 حمضي · = 7 متعادل · > 7 قاعدي.',
    };
  }
  if (k === 2) {
    // Law of conservation of mass
    const m1 = randInt(rng, 5, 40);
    const m2 = randInt(rng, 5, 45);
    const total = m1 + m2;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${total} جم`,
      buildNumericDistractors(total, 'جم', [Math.abs(m1 - m2) - total || -5, 5, -5, 10, -10]),
      'جم'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الكيمياء',
      skillTag: 'قانون حفظ الكتلة',
      difficulty: 'easy',
      prompt: `تفاعلت مادة كتلتها ${m1} جم تفاعلاً تاماً مع مادة أخرى كتلتها ${m2} جم في وعاء مغلق. ما كتلة المواد الناتجة؟`,
      options,
      correctIndex,
      explanation: `بقانون حفظ الكتلة: مجموع كتل المتفاعلات = النواتج = ${m1} + ${m2} = ${total} جم.`,
      shortcut: 'الكتلة محفوظة في التفاعلات الكيميائية.',
    };
  }
  const el = pickOne(rng, ELEMENTS);
  const { options, correctIndex } = finalizeFourOptions(rng, el.group, [
    'فلز قلوي',
    'لافلز',
    'غاز نبيل',
    'هالوجين',
    'شبه فلز',
  ]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'علوم · الكيمياء',
    skillTag: 'الجدول الدوري والخصائص',
    difficulty: 'medium',
    prompt: `إلى أي فئة كيميائية في الجدول الدوري ينتمي عنصر ${el.name} (${el.sym}) ذو العدد الذري ${el.Z}؟`,
    options,
    correctIndex,
    explanation: `ينتمي عنصر ${el.name} (${el.sym}) إلى فئة (${el.group}) في الدورة ${el.period}.`,
    shortcut: 'تعرّف على مواقع الفلزات القلوية والهالوجينات والغازات النبيلة.',
  };
}

// ================= 6. BIOLOGY =================
function buildBiology(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  if (idx % 2 === 0) {
    const crosses: Array<{ p1: string; p2: string; q: string; a: string; d: [string, string, string]; why: string }> = [
      { p1: 'TT', p2: 'tt', q: 'نسبة الأبناء أصحاب الصفة السائدة', a: '100% (جميعهم Tt)', d: ['50%', '75%', '25%'], why: 'كل ناتج يحمل T من الأول و t من الثاني (100% Tt).' },
      { p1: 'Tt', p2: 'Tt', q: 'نسبة الأبناء أصحاب الصفة المتنحية (tt)', a: '25%', d: ['50%', '75%', '0%'], why: 'النواتج: TT, Tt, Tt, tt أي 1 من 4 = 25%.' },
      { p1: 'Tt', p2: 'tt', q: 'نسبة الأبناء أصحاب الصفة السائدة (Tt)', a: '50%', d: ['25%', '75%', '100%'], why: 'النواتج: Tt, Tt, tt, tt أي 50% سائد هجين.' },
      { p1: 'Tt', p2: 'Tt', q: 'النسبة المظهرية للأبناء (سائد : متنحٍ)', a: '3 : 1', d: ['1 : 1', '1 : 3', '2 : 2'], why: '3 أفراد سائدون مقابل فرد واحد متنحٍ.' },
    ];
    const cr = pickOne(rng, crosses);
    const { options, correctIndex } = finalizeFourOptions(rng, cr.a, [...cr.d]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الأحياء',
      skillTag: 'الوراثة المندلية ومربع بانيت',
      difficulty: 'medium',
      prompt: `عند تهجين فردين طرازهما الجيني (${cr.p1} × ${cr.p2})، ما ${cr.q}؟`,
      options,
      correctIndex,
      explanation: cr.why,
      shortcut: 'ارسم مربع بانيت 2×2 لحساب النسب بدقة.',
    };
  }
  const c = pickOne(rng, BIO_CONCEPTS);
  const { options, correctIndex } = finalizeFourOptions(rng, c.a, [...c.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'علوم · الأحياء',
    skillTag: c.tag,
    difficulty: 'medium',
    prompt: c.q,
    options,
    correctIndex,
    explanation: c.why,
    shortcut: c.tip,
  };
}

// ================= 7. EARTH & SPACE =================
function buildEarth(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  if (idx % 3 === 0) {
    // Seismic wave or light-year distance calculation
    const speed = pickOne(rng, [5, 6, 7, 8]); // km/s
    const time = randInt(rng, 4, 25);
    const dist = speed * time;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${dist} كم`,
      buildNumericDistractors(dist, 'كم', [speed, -speed, 10, -10, 5]),
      'كم'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم · الأرض والفضاء',
      skillTag: 'الموجات الزلزالية والمسافات',
      difficulty: 'medium',
      prompt: `إذا انتقلت موجة زلزالية أولية بسرعة ${speed} كم/ث ووصلت إلى محطة الرصد بعد ${time} ثانية، فما بُعد المركز السطحي؟`,
      options,
      correctIndex,
      explanation: `المسافة = السرعة × الزمن = ${speed} × ${time} = ${dist} كم.`,
      shortcut: 'd = v × t.',
    };
  }
  const c = pickOne(rng, EARTH_CONCEPTS);
  const { options, correctIndex } = finalizeFourOptions(rng, c.a, [...c.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'علوم · الأرض والفضاء',
    skillTag: c.tag,
    difficulty: 'medium',
    prompt: c.q,
    options,
    correctIndex,
    explanation: c.why,
    shortcut: c.tip,
  };
}

// ================= 8. READING COMPREHENSION =================
function buildReading(qId: string, rng: () => number): GeneratedExamQuestion {
  const p = pickOne(rng, G9_PASSAGES);
  const pq = pickOne(rng, p.qs);
  const { options, correctIndex } = finalizeFourOptions(rng, pq.a, [...pq.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'لغتي · القراءة والفهم',
    skillTag: pq.skill,
    difficulty: 'medium',
    passage: `${p.title}: ${p.text}`,
    prompt: pq.q,
    options,
    correctIndex,
    explanation: pq.why,
    shortcut: 'ارجع إلى الكلمات المفتاحية داخل الفقرة.',
  };
}

// ================= 9. ARABIC GRAMMAR / SPELLING / RHETORIC =================
function buildArabicLang(qId: string, rng: () => number): GeneratedExamQuestion {
  const s = pickOne(rng, G9_ARABIC_LANG);
  const { options, correctIndex } = finalizeFourOptions(rng, s.a, [...s.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'لغتي · نحو وإملاء وبلاغة',
    skillTag: s.tag,
    difficulty: 'medium',
    prompt: s.q,
    options,
    correctIndex,
    explanation: s.why,
    shortcut: s.tip,
  };
}

/**
 * Generates a single deterministic Nafis question across ALL 9 domains:
 * 0 Algebra · 1 Geometry/Coords · 2 Stats/Prob · 3 Physics · 4 Chemistry
 * 5 Biology · 6 Earth/Space · 7 Reading · 8 Arabic Grammar/Spelling/Rhetoric
 */
export function getNafisG9QuestionByIndex(
  indexZeroBased: number,
  focus: NafisDomainFilter = 'all'
): GeneratedExamQuestion {
  const safeIdx =
    ((Math.trunc(indexZeroBased) % BANK_TOTAL_PER_TRACK) + BANK_TOTAL_PER_TRACK) %
    BANK_TOTAL_PER_TRACK;
  const qId = formatQId('N9', safeIdx);
  const rng = makeRng(safeIdx * 6997 + 224737);

  let domain = safeIdx % 9;
  if (focus === 'algebra') domain = 0;
  else if (focus === 'geometry') domain = 1;
  else if (focus === 'stats') domain = 2;
  else if (focus === 'physics') domain = 3;
  else if (focus === 'chemistry') domain = 4;
  else if (focus === 'biology') domain = 5;
  else if (focus === 'earth') domain = 6;
  else if (focus === 'reading') domain = 7;
  else if (focus === 'arabic_lang') domain = 8;
  else if (focus === 'math') domain = safeIdx % 3; // 0,1,2
  else if (focus === 'science') domain = 3 + (safeIdx % 4); // 3,4,5,6

  const subIdx = Math.floor(safeIdx / 9);
  switch (domain) {
    case 0:
      return buildAlgebra(subIdx, qId, rng);
    case 1:
      return buildGeometryCoords(subIdx, qId, rng);
    case 2:
      return buildStatsProb(subIdx, qId, rng);
    case 3:
      return buildPhysics(subIdx, qId, rng);
    case 4:
      return buildChemistry(subIdx, qId, rng);
    case 5:
      return buildBiology(subIdx, qId, rng);
    case 6:
      return buildEarth(subIdx, qId, rng);
    case 7:
      return buildReading(qId, rng);
    default:
      return buildArabicLang(qId, rng);
  }
}

/** Generates a batch of unique unseen Nafis questions with prompt deduplication. */
export function drawNafisG9Batch(
  startCursor: number,
  salt: number,
  count: number,
  focus: NafisDomainFilter = 'all'
): { questions: GeneratedExamQuestion[]; nextCursor: number } {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const questions: GeneratedExamQuestion[] = [];
  const seenPrompts = new Set<string>();
  let cursor = startCursor;
  let attempts = 0;
  const maxAttempts = safeCount * 10;
  while (questions.length < safeCount && attempts < maxAttempts) {
    attempts++;
    const permuted = permuteIndex(cursor, salt);
    const q = getNafisG9QuestionByIndex(permuted, focus);
    cursor = (cursor + 1) % BANK_TOTAL_PER_TRACK;
    const key = `${q.prompt}|${q.passage || ''}`;
    if (seenPrompts.has(key) && attempts < maxAttempts - safeCount) continue;
    seenPrompts.add(key);
    questions.push(q);
  }
  return { questions, nextCursor: cursor };
}
