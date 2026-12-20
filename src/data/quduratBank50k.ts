import type { GeneratedExamQuestion } from '../types/math';
import {
  BANK_TOTAL_PER_TRACK,
  buildNumericDistractors,
  finalizeFourOptions,
  formatQId,
  gcd,
  makeRng,
  permuteIndex,
  pickDistinct,
  pickOne,
  randInt,
} from './bankEngineCore';

// Authentic Saudi Qudurat Verbal Analogy Pairs grouped by exact relationship
const ANALOGY_GROUPS: Array<{ relation: string; pairs: ReadonlyArray<[string, string]> }> = [
  {
    relation: 'علاقة جزء إلى كل',
    pairs: [
      ['غرفة', 'منزل'],
      ['غصن', 'شجرة'],
      ['صفحة', 'كتاب'],
      ['ساعة', 'يوم'],
      ['حرف', 'كلمة'],
      ['فصل', 'مدرسة'],
      ['جناح', 'طائر'],
      ['إصبع', 'يد'],
      ['ثانية', 'دقيقة'],
      ['عجلة', 'سيارة'],
      ['وتر', 'عود'],
      ['آية', 'سورة'],
    ],
  },
  {
    relation: 'علاقة تضاد (طباق)',
    pairs: [
      ['ليل', 'نهار'],
      ['صدق', 'كذب'],
      ['شجاعة', 'جبن'],
      ['نور', 'ظلام'],
      ['سلم', 'حرب'],
      ['صعود', 'هبوط'],
      ['كرم', 'بخل'],
      ['تواضع', 'كبر'],
      ['بداية', 'نهاية'],
      ['قوة', 'ضعف'],
      ['أمل', 'يأس'],
      ['يقظة', 'غفلة'],
    ],
  },
  {
    relation: 'علاقة ترادف',
    pairs: [
      ['أسد', 'غضنفر'],
      ['جبل', 'طود'],
      ['صبر', 'جلد'],
      ['فرح', 'سرور'],
      ['ذكاء', 'فطنة'],
      ['بحر', 'يم'],
      ['بيت', 'منزل'],
      ['جود', 'كرم'],
      ['تعاون', 'تآزر'],
      ['عزم', 'إصرار'],
    ],
  },
  {
    relation: 'علاقة سبب ونتيجة',
    pairs: [
      ['إهمال', 'رسوب'],
      ['اجتهاد', 'نجاح'],
      ['تمرين', 'لياقة'],
      ['مطر', 'نبات'],
      ['جفاف', 'تصحر'],
      ['تخطيط', 'إنجاز'],
      ['غضب', 'ندم'],
      ['إسراف', 'فقر'],
      ['تأمل', 'فهم'],
      ['سرعة', 'حادث'],
    ],
  },
  {
    relation: 'علاقة آلة ووظيفتها',
    pairs: [
      ['منشار', 'قطع'],
      ['مشرط', 'جراحة'],
      ['ميزان', 'وزن'],
      ['بوصلة', 'اتجاه'],
      ['مجهر', 'تكبير'],
      ['سماعة', 'فحص'],
      ['قلم', 'كتابة'],
      ['مقود', 'توجيه'],
      ['مرآة', 'انعكاس'],
      ['مقياس', 'حرارة'],
    ],
  },
  {
    relation: 'علاقة مكانية (الكائن أو النشاط ومكانه)',
    pairs: [
      ['أسد', 'عرين'],
      ['نحل', 'خلية'],
      ['طائر', 'عش'],
      ['طبيب', 'مستشفى'],
      ['قاضٍ', 'محكمة'],
      ['طيار', 'مطار'],
      ['معلم', 'مدرسة'],
      ['سفينة', 'ميناء'],
      ['كتب', 'مكتبة'],
      ['غواص', 'بحر'],
    ],
  },
  {
    relation: 'علاقة تدرج (الأقل ثم الأشد)',
    pairs: [
      ['ابتسامة', 'ضحك'],
      ['نسمة', 'عاصفة'],
      ['شرارة', 'حريق'],
      ['قطرة', 'سيل'],
      ['نعاس', 'نوم'],
      ['حيرة', 'ذهول'],
      ['تلميح', 'تصريح'],
      ['مشي', 'ركض'],
      ['دفء', 'حرارة'],
      ['ضباب', 'ظلام'],
    ],
  },
  {
    relation: 'علاقة مهنة وأداتها',
    pairs: [
      ['نجار', 'مطرقة'],
      ['فلاح', 'محراث'],
      ['خياط', 'إبرة'],
      ['رسام', 'فرشاة'],
      ['فلكي', 'تلسكوب'],
      ['جندي', 'درع'],
      ['صياد', 'شبكة'],
      ['طباخ', 'مقلاة'],
      ['مصور', 'عدسة'],
      ['كاتب', 'قلم'],
    ],
  },
];

// Sentence Completion Bank (Authentic Qudurat Style)
const SENTENCE_COMPLETIONS: ReadonlyArray<{
  text: string;
  answer: string;
  distractors: [string, string, string];
  why: string;
}> = [
  {
    text: 'إنَّ ……… الوقت وتنظيمه من أهم أسباب ……… وتحقيق الأهداف الكبرى.',
    answer: 'استثمار - التفوق',
    distractors: ['إضاعة - الفشل', 'تأجيل - النجاح', 'إهمال - الارتقاء'],
    why: 'المعنى الإيجابي يتطلب استثمار الوقت للوصول إلى التفوق.',
  },
  {
    text: 'كلما زادت ……… الإنسان بنفسه زادت قدرته على مواجهة ……… بثبات.',
    answer: 'ثقة - التحديات',
    distractors: ['شكوك - الأماني', 'عزلة - الصعوبات', 'قسوة - الأحلام'],
    why: 'الثقة بالنفس تعين على مواجهة التحديات بثبات.',
  },
  {
    text: 'القراءة الواعية تفتح للإنسان آفاق ……… وتبعده عن ……… الفكري.',
    answer: 'المعرفة - الجمود',
    distractors: ['الجهل - التطور', 'الكسل - الإبداع', 'الخوف - الفهم'],
    why: 'القراءة تمنح المعرفة وتُبعد الفكر عن الجمود.',
  },
  {
    text: 'من اعتاد ……… عن الأخطاء في صغره صَعُب عليه ……… في كبره.',
    answer: 'الاعتذار - التكبر',
    distractors: ['العناد - التواضع', 'الهرب - الصمود', 'الصمت - النطق'],
    why: 'من يتعود الاعتذار لا يسهل عليه التكبر.',
  },
  {
    text: 'المبدع لا يكتفي بما ……… من نتائج، بل يسعى دائماً إلى ……… الأفضل.',
    answer: 'حقّقه - ابتكار',
    distractors: ['خسره - تدمير', 'تركه - إخفاء', 'نسيه - تكرار'],
    why: 'المبدع يتجاوز النتائج التي حققها نحو ابتكار ما هو أفضل.',
  },
  {
    text: 'التخطيط ……… يختصر كثيراً من ……… والجهد عند تنفيذ المشاريع.',
    answer: 'السليم - الوقت',
    distractors: ['العشوائي - المال', 'المتأخر - الربح', 'الضعيف - الفرح'],
    why: 'التخطيط السليم يوفر الوقت والجهد.',
  },
  {
    text: 'التعاون بين أفراد الفريق يحوّل العمل ……… إلى إنجاز ……… ومثمر.',
    answer: 'الشاق - ميسّر',
    distractors: ['السهل - مستحيل', 'الرائع - ناقص', 'المنظم - فوضوي'],
    why: 'التعاون يجعل العمل الشاق ميسّراً ومثمراً.',
  },
  {
    text: 'إنَّ ……… في إصدار الأحكام يوقِع صاحبها في ……… غير مقصودة.',
    answer: 'التسرع - أخطاء',
    distractors: ['التأني - صواب', 'الحكمة - فوائد', 'العدل - نجاحات'],
    why: 'التسرع سبب مباشر للوقوع في الأخطاء.',
  },
  {
    text: 'الحوار ……… يقرّب وجهات النظر ويقضي على أسباب ……… بين الناس.',
    answer: 'الهادئ - الخلاف',
    distractors: ['العنيف - الوفاق', 'المغلق - التعاون', 'المتشدد - المحبة'],
    why: 'الحوار الهادئ يزيل الخلاف ويقرّب الآراء.',
  },
  {
    text: 'الاعتماد على ……… العلمية الدقيقة يضمن نتائج ……… وموثوقة.',
    answer: 'المصادر - صحيحة',
    distractors: ['الشائعات - مؤكدة', 'الظنون - باهرة', 'المصادفات - يقينية'],
    why: 'المصادر الدقيقة تقود إلى نتائج صحيحة وموثوقة.',
  },
  {
    text: 'الناقد ……… يُبرز مواطن القوة كما ينبّه إلى ……… بأسلوب بنّاء.',
    answer: 'الموضوعي - القصور',
    distractors: ['المتحيز - الإبداع', 'الغاضب - الكمال', 'الساحر - الجودة'],
    why: 'النقد الموضوعي يجمع بين إبراز القوة والتنبيه إلى القصور.',
  },
  {
    text: 'لا تقاس ……… الأمم بكثرة مواردها فحسب، بل بمدى ……… عقول أبنائها.',
    answer: 'نهضة - إبداع',
    distractors: ['أزمة - هروب', 'سقوط - تعلم', 'فقر - تقدم'],
    why: 'النهضة الحقيقية تقاس بإبداع العقول بجانب الموارد.',
  },
];

// Contextual Error Bank (Real Qudurat Style)
const CONTEXT_ERRORS: ReadonlyArray<{
  sentence: string;
  wrongWord: string;
  correction: string;
  distractors: [string, string, string];
  why: string;
}> = [
  {
    sentence: 'الكريمُ يُعطي الناسَ من ماله ولا ينتظر منهم شكراً، وهذا دليل على بخله الشديد.',
    wrongWord: 'بخله',
    correction: 'كرمه/سخائه',
    distractors: ['الكريمُ', 'يُعطي', 'شكراً'],
    why: 'السياق يصف الكرم والعطاء دون انتظار شكر، فالصواب «كرمه» وليس «بخله».',
  },
  {
    sentence: 'الشخص الحكيم يختار كلماته بعناية قبل التحدث حتى لا يجرح مشاعر الآخرين بلطفه.',
    wrongWord: 'بلطفه',
    correction: 'بحدّته / بقسوته',
    distractors: ['الحكيم', 'بعناية', 'مشاعر'],
    why: 'الجرح يكون بالقسوة أو التسرع لا باللطف.',
  },
  {
    sentence: 'الطموحون يرون في العقبات فرصاً للتعلم، بينما يرى المتفائلون فيها نهاية للطريق.',
    wrongWord: 'المتفائلون',
    correction: 'المتشائمون',
    distractors: ['الطموحون', 'العقبات', 'فرصاً'],
    why: 'من يرى العقبات نهاية للطريق هو المتشائم لا المتفائل.',
  },
  {
    sentence: 'المدرسة الناجحة تشجع طلابها على الكسل والتفكير الإبداعي والمبادرة.',
    wrongWord: 'الكسل',
    correction: 'الاجتهاد / النشاط',
    distractors: ['الناجحة', 'الإبداعي', 'المبادرة'],
    why: 'النجاح والإبداع والمبادرة تتناقض مع الكسل.',
  },
  {
    sentence: 'تزداد ثقة الناس بالشخص الذي يخلف وعوده ويصدق في حديثه دائماً.',
    wrongWord: 'يخلف',
    correction: 'يفي بـ',
    distractors: ['ثقة', 'يصدق', 'حديثه'],
    why: 'كسب الثقة يتطلب الوفاء بالوعود لا إخلافها.',
  },
  {
    sentence: 'القراءة السطحية السريعة هي الطريقة المثلى لفهم النصوص العلمية العميقة بدقة.',
    wrongWord: 'السطحية',
    correction: 'المتأنية / المتعمقة',
    distractors: ['الطريقة', 'العلمية', 'بدقة'],
    why: 'النصوص العميقة تحتاج قراءة متعمقة لا سطحية.',
  },
  {
    sentence: 'الرياضة المنتظمة تضعف عضلة القلب وتحسّن اللياقة البدنية وتجدد النشاط.',
    wrongWord: 'تضعف',
    correction: 'تقوّي',
    distractors: ['المنتظمة', 'اللياقة', 'النشاط'],
    why: 'الرياضة المنتظمة تقوّي عضلة القلب لا تضعفها.',
  },
  {
    sentence: 'المواطن الواعي يحافظ على نظافة المرافق العامة ويشوّه جمال مدينته.',
    wrongWord: 'يشوّه',
    correction: 'يصون / يجمل',
    distractors: ['الواعي', 'نظافة', 'العامة'],
    why: 'الحفاظ على النظافة يناقض تشويه الجمال.',
  },
  {
    sentence: 'الصديق الوفي يقف بجانب صديقه في وقت الشدة ويتخلى عنه عند الحاجة.',
    wrongWord: 'يتخلى عنه',
    correction: 'يسانده / يعينه',
    distractors: ['الوفي', 'الشدة', 'الحاجة'],
    why: 'الوفاء يقتضي المساندة عند الحاجة لا التخلي.',
  },
  {
    sentence: 'التسرع في قيادة السيارة يزيد من أمان الركاب ويقلل من احتمال الحوادث.',
    wrongWord: 'التسرع',
    correction: 'التأني / الالتزام',
    distractors: ['أمان', 'الركاب', 'الحوادث'],
    why: 'الذي يزيد الأمان هو التأني والالتزام بالأنظمة لا التسرع.',
  },
];

// Odd-One-Out Semantic Categories (16 groups × 8 words each)
const ODD_CATEGORIES: ReadonlyArray<{ name: string; words: readonly string[] }> = [
  { name: 'كواكب المجموعة الشمسية', words: ['عطارد', 'الزهرة', 'الأرض', 'المريخ', 'المشتري', 'زحل', 'أورانوس', 'نبتون'] },
  { name: 'أشكال هندسية مستوية', words: ['مثلث', 'مربع', 'مستطيل', 'معين', 'شبه منحرف', 'دائرة', 'خماسي', 'سداسي'] },
  { name: 'أدوات قياس علمية', words: ['مسطرة', 'ميزان', 'مقياس حرارة', 'ساعة إيقاف', 'مخبار مدرج', 'أميتر', 'فولتميتر', 'بارومتر'] },
  { name: 'عناصر كيميائية فلزية', words: ['حديد', 'نحاس', 'ألمنيوم', 'ذهب', 'فضة', 'خارصين', 'صوديوم', 'مغنيسيوم'] },
  { name: 'الخطوط العربية الأصيلة', words: ['نسخ', 'رقعة', 'كوفي', 'ثلث', 'ديواني', 'فارسي', 'أندلسي', 'محقق'] },
  { name: 'محاصيل وفواكه', words: ['تمر', 'تفاح', 'برتقال', 'عنب', 'موز', 'رمان', 'مانجو', 'خوخ'] },
  { name: 'طيور', words: ['نسر', 'صقر', 'حمامة', 'عصفور', 'ببغاء', 'هدهد', 'نورس', 'بطريق'] },
  { name: 'أجهزة جسم الإنسان', words: ['الجهاز الدوري', 'التنفسي', 'الهضمي', 'العصبي', 'الهيكلي', 'العضلي', 'المناعي', 'الإخراجي'] },
  { name: 'مدن سعودية', words: ['الرياض', 'جدة', 'مكة المكرمة', 'المدينة المنورة', 'الدمام', 'أبها', 'تبوك', 'الطائف'] },
  { name: 'عملات عالمية', words: ['ريال', 'درهم', 'دينار', 'دولار', 'يورو', 'ين', 'جنيه', 'فرنك'] },
  { name: 'مشتقات صرفية', words: ['اسم فاعل', 'اسم مفعول', 'صيغة مبالغة', 'اسم آلة', 'اسم تفضيل', 'اسم زمان', 'اسم مكان', 'صفة مشبهة'] },
  { name: 'قارات العالم', words: ['آسيا', 'أفريقيا', 'أوروبا', 'أمريكا الشمالية', 'أمريكا الجنوبية', 'أستراليا', 'القارة القطبية', 'أوقيانوسيا'] },
];

// Reading Comprehension Passages for Qudurat Verbal
const QUDURAT_PASSAGES: ReadonlyArray<{
  title: string;
  text: string;
  questions: ReadonlyArray<{ q: string; a: string; d: [string, string, string]; why: string }>;
}> = [
  {
    title: 'النوم وتقوية الذاكرة',
    text: 'تشير الدراسات الحديثة إلى أنَّ النوم الكافي ليس مجرّد راحة جسدية، بل عملية حيوية يعيد فيها الدماغ ترتيب المعلومات وتثبيتها في الذاكرة طويلة المدى. وقد أظهرت تجربة شملت 200 طالب أنَّ الذين ناموا 8 ساعات يومياً حققوا أداءً أعلى بنسبة 25% في اختبارات الاستيعاب مقارنةً بمن ناموا أقل من 5 ساعات.',
    questions: [
      {
        q: 'ما الفكرة الرئيسة للنص؟',
        a: 'أهمية النوم الكافي في تثبيت المعلومات وتحسين الأداء الدراسي',
        d: ['خطورة السهر على البصر فقط', 'استغناء الدماغ عن الراحة الجسدية', 'عدم جدوى اختبارات الاستيعاب'],
        why: 'النص يربط مباشرة بين النوم الكافي وتثبيت الذاكرة والأداء الأعلى.',
      },
      {
        q: 'كم نسبة تفوّق الطلاب الذين ناموا 8 ساعات؟',
        a: '25%',
        d: ['5%', '8%', '50%'],
        why: 'ورد نصاً في الفقرة: حققوا أداءً أعلى بنسبة 25%.',
      },
      {
        q: 'ما معنى كلمة «تثبيتها» في سياق النص؟',
        a: 'ترسيخها وحفظها',
        d: ['نسيانها', 'إلغاؤها', 'تشتيتها'],
        why: 'تثبيت المعلومات في الذاكرة طويلة المدى يعني ترسيخها.',
      },
    ],
  },
  {
    title: 'الطاقة الشمسية في المستقبل',
    text: 'أصبحت الطاقة الشمسية من أسرع مصادر الطاقة نمواً في العالم نتيجة انخفاض تكلفة الألواح وتطور تقنيات التخزين. وتمتاز هذه الطاقة بأنها متجددة ونظيفة ولا تطلق غازات ملوثة عند توليد الكهرباء، مما يجعلها خياراً استراتيجياً للمناطق ذات السطوع الشمسي العالي.',
    questions: [
      {
        q: 'أي مما يلي ليس من مميزات الطاقة الشمسية المذكورة في النص؟',
        a: 'إطلاق كميات كبيرة من الغازات الملوثة',
        d: ['كونها متجددة', 'انخفاض تكلفة الألواح', 'ملاءمتها للمناطق المشمسة'],
        why: 'النص ذكر أنها لا تطلق غازات ملوثة.',
      },
      {
        q: 'ما السبب المباشر لنمو الطاقة الشمسية السريع حسب النص؟',
        a: 'انخفاض تكلفة الألواح وتطور تقنيات التخزين',
        d: ['ندرة الشمس في العالم', 'ارتفاع أسعار البطاريات', 'تقليل استخدام الكهرباء'],
        why: 'هذا ما نصّت عليه الجملة الأولى من الفقرة.',
      },
    ],
  },
  {
    title: 'فن إدارة الأولويات',
    text: 'يخلط كثيرون بين كثرة الانشغال وبين الإنجاز الحقيقي؛ فالمهم ليس عدد الساعات التي نقضيها في العمل، بل مقدار الأثر الذي نُحدثه. ومن أنجح الأساليب ترتيب المهام حسب أهميتها واستعجالها، والبدء بالمهمة الأكثر تأثيراً عندما يكون التركيز في ذروته.',
    questions: [
      {
        q: 'ما المقصود بأنَّ «المهم هو مقدار الأثر لا عدد الساعات»؟',
        a: 'العبرة بجودة النتيجة وفائدتها وليس بطول الوقت فقط',
        d: ['العمل السريع بلا تخطيط أفضل دائماً', 'ينبغي ترك العمل كلياً', 'الساعات الطويلة تضمن النجاح'],
        why: 'النص يميز بين الانشغال الشكلي والإنجاز ذي الأثر.',
      },
      {
        q: 'متى يُنصح بالبدء بالمهمة الأكثر تأثيراً؟',
        a: 'عندما يكون التركيز في ذروته',
        d: ['في نهاية اليوم بعد التعب', 'بعد إنجاز كل المهام الصغيرة', 'أثناء تشتت الذهن'],
        why: 'ذُكر ذلك صراحة في ختام النص.',
      },
    ],
  },
];

const NAMES = ['خالد', 'سارة', 'فهد', 'نورة', 'عبدالله', 'ريم', 'سلطان', 'ليان', 'عمر', 'منى', 'طارق', 'شهد'];

function buildQuduratQuant(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const kind = idx % 14;

  if (kind === 0) {
    // Percentages & discount
    const basePrices = [120, 150, 200, 240, 250, 300, 360, 400, 480, 500, 600, 800, 900, 1000, 1200];
    const price = pickOne(rng, basePrices);
    const pct = pickOne(rng, [10, 15, 20, 25, 30, 35, 40]);
    const isDiscount = rng() > 0.4;
    const delta = (price * pct) / 100;
    const ans = isDiscount ? price - delta : price + delta;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ans} ريال`,
      buildNumericDistractors(ans, 'ريال', [delta, -delta, pct, -pct, 10, -10, 20, 50]),
      'ريال'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: isDiscount ? 'الخصم والنسبة المئوية' : 'الزيادة والنسبة المئوية',
      difficulty: pct % 10 === 0 ? 'easy' : 'medium',
      prompt: isDiscount
        ? `سلعة سعرها ${price} ريالاً خُفض سعرها بنسبة ${pct}%. ما سعرها الجديد؟`
        : `سلعة سعرها ${price} ريالاً ارتفع سعرها بنسبة ${pct}%. ما سعرها بعد الزيادة؟`,
      options,
      correctIndex,
      explanation: `مقدار ${isDiscount ? 'الخصم' : 'الزيادة'} = ${price} × ${pct}% = ${delta} ريالاً. إذن السعر الجديد = ${price} ${isDiscount ? '-' : '+'} ${delta} = ${ans} ريالاً.`,
      shortcut: isDiscount ? `اضرب السعر مباشرة في ${100 - pct}%` : `اضرب السعر مباشرة في ${100 + pct}%`,
    };
  }

  if (kind === 1) {
    // Quantitative Comparison (signature Qudurat format)
    const subtype = randInt(rng, 0, 2);
    let compA = '';
    let compB = '';
    let correct = '';
    let expl = '';
    if (subtype === 0) {
      const a = randInt(rng, 3, 18);
      const b = randInt(rng, 3, 18);
      const lhs = (a + b) * (a + b);
      const rhs = a * a + b * b + randInt(rng, 0, 1) * 2 * a * b;
      compA = `(${a} + ${b})²`;
      compB = rhs === lhs ? `${a}² + ${b}² + ${2 * a * b}` : `${a}² + ${b}²`;
      correct = lhs > rhs ? 'القيمة الأولى أكبر' : 'القيمتان متساويتان';
      expl = `الأولى = ${lhs} والثانية = ${rhs}، لذا ${correct}.`;
    } else if (subtype === 1) {
      const p1 = randInt(rng, 2, 7) * 10;
      const v1 = randInt(rng, 2, 9) * 10;
      const p2 = randInt(rng, 2, 7) * 10;
      const v2 = randInt(rng, 2, 9) * 10;
      const r1 = (p1 * v1) / 100;
      const r2 = (p2 * v2) / 100;
      compA = `${p1}% من ${v1}`;
      compB = `${p2}% من ${v2}`;
      correct = r1 > r2 ? 'القيمة الأولى أكبر' : r2 > r1 ? 'القيمة الثانية أكبر' : 'القيمتان متساويتان';
      expl = `الأولى = ${r1} والثانية = ${r2}، إذن ${correct}.`;
    } else {
      const k = randInt(rng, 2, 9);
      compA = `x² (حيث x عدد حقيقي ≠ 0)`;
      compB = `${k}x`;
      correct = 'المعطيات غير كافية';
      expl = `إذا كان x = 1 تكون الثانية أكبر (${k} > 1)، وإذا كان x = ${k + 2} تكون الأولى أكبر، أو سالباً.`;
    }
    const { options, correctIndex } = finalizeFourOptions(rng, correct, [
      'القيمة الأولى أكبر',
      'القيمة الثانية أكبر',
      'القيمتان متساويتان',
      'المعطيات غير كافية',
    ]);
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'المقارنة الكمية',
      difficulty: subtype === 2 ? 'hard' : 'medium',
      prompt: 'قارن بين القيمتين التاليتين:',
      comparisonA: compA,
      comparisonB: compB,
      options,
      correctIndex,
      explanation: expl,
      shortcut: 'جرّب التبسيط أو التعويض بأعداد موجبة وسالبة في أسئلة المتغيرات.',
    };
  }

  if (kind === 2) {
    // Speed, Distance, Time
    const speed = randInt(rng, 4, 12) * 10; // 40..120
    const time = pickOne(rng, [1.5, 2, 2.5, 3, 3.5, 4, 5]);
    const dist = speed * time;
    const askSpeed = rng() > 0.5;
    const name = pickOne(rng, NAMES);
    if (askSpeed) {
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${speed} كم/س`,
        buildNumericDistractors(speed, 'كم/س', [10, -10, 20, -20, 5, -5, 15]),
        'كم/س'
      );
      return {
        id: qId,
        track: 'qudurat',
        section: 'كمي',
        skillTag: 'السرعة والمسافة والزمن',
        difficulty: 'easy',
        prompt: `قطع ${name} مسافة ${dist} كم بسيارته خلال ${time} ساعة. ما سرعته المتوسطة؟`,
        options,
        correctIndex,
        explanation: `السرعة = المسافة ÷ الزمن = ${dist} ÷ ${time} = ${speed} كم/س.`,
        shortcut: 'احفظ مثلث المسافة: ف = ع × ن.',
      };
    }
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${dist} كم`,
      buildNumericDistractors(dist, 'كم', [speed, -speed, 20, -20, 30, 50, -40]),
      'كم'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'السرعة والمسافة والزمن',
      difficulty: 'easy',
      prompt: `يسير قطار بسرعة ثابتة مقدارها ${speed} كم/س لمدة ${time} ساعة. ما المسافة التي يقطعها؟`,
      options,
      correctIndex,
      explanation: `المسافة = السرعة × الزمن = ${speed} × ${time} = ${dist} كم.`,
      shortcut: 'اضرب السرعة في عدد الساعات مباشرة.',
    };
  }

  if (kind === 3) {
    // Combined work rate (exact integer result)
    const pairs: Array<[number, number, number]> = [
      [2, 2, 1],
      [3, 6, 2],
      [4, 4, 2],
      [4, 12, 3],
      [6, 6, 3],
      [6, 12, 4],
      [5, 20, 4],
      [8, 8, 4],
      [10, 15, 6],
      [12, 12, 6],
      [12, 24, 8],
      [15, 30, 10],
    ];
    const [a, b, both] = pickOne(rng, pairs);
    const mult = randInt(rng, 1, 2);
    const ta = a * mult;
    const tb = b * mult;
    const ans = both * mult;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ans} ساعات`,
      buildNumericDistractors(ans, 'ساعات', [1, 2, -1, 3, Math.round((ta + tb) / 2) - ans, ta - ans]),
      'ساعات'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'معدل العمل المشترك',
      difficulty: 'medium',
      prompt: `يملأ الصنبور الأول خزاناً في ${ta} ساعات، ويملؤه الصنبور الثاني في ${tb} ساعات. في كم ساعة يمتلئ الخزان إذا فُتحا معاً؟`,
      options,
      correctIndex,
      explanation: `1/الزمن الكلي = 1/${ta} + 1/${tb} = 1/${ans}، إذن يمتلئ معاً خلال ${ans} ساعات.`,
      shortcut: 'حاصل ضرب الزمنين ÷ مجموعهما.',
    };
  }

  if (kind === 4) {
    // Linear equation
    const x = randInt(rng, 2, 25);
    const m = randInt(rng, 2, 9);
    const b = randInt(rng, 3, 25);
    const isPlus = rng() > 0.4;
    const rhs = isPlus ? m * x + b : m * x - b;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(x),
      buildNumericDistractors(x, '', [1, -1, 2, -2, 3, -3, 4])
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'المعادلات الجبرية',
      difficulty: 'easy',
      prompt: `إذا كان ${m}س ${isPlus ? '+' : '-'} ${b} = ${rhs}، فما قيمة س؟`,
      options,
      correctIndex,
      explanation: `ننقل ${b} للطرف الآخر: ${m}س = ${m * x}، ثم نقسم على ${m} فنجد س = ${x}.`,
      shortcut: 'اعكس العملية الأخيرة ثم اقسم على معامل س.',
    };
  }

  if (kind === 5) {
    // Difference of squares identity
    const a = randInt(rng, 12, 99);
    const diff = randInt(rng, 1, 5);
    const b = a - diff;
    const ans = a * a - b * b;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(ans),
      buildNumericDistractors(ans, '', [diff, -diff, a + b, -(a + b), 10, -10, 20])
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'المتطابقات الجبرية',
      difficulty: 'medium',
      prompt: `ما قيمة المقدار: ${a}² - ${b}² ؟`,
      options,
      correctIndex,
      explanation: `باستخدام الفرق بين مربعين: (${a} - ${b})(${a} + ${b}) = ${diff} × ${a + b} = ${ans}.`,
      shortcut: 'الفرق × المجموع أسرع بكثير من التربيع.',
    };
  }

  if (kind === 6) {
    // Geometry (Pythagoras, rectangle, or triangle angles)
    const g = randInt(rng, 0, 2);
    if (g === 0) {
      const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
      const [a0, b0, c0] = pickOne(rng, triples);
      const k = randInt(rng, 1, 6);
      const a = a0 * k, b = b0 * k, c = c0 * k;
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${c} سم`,
        buildNumericDistractors(c, 'سم', [k, -k, 2, -2, a + b - c, 4]),
        'سم'
      );
      return {
        id: qId,
        track: 'qudurat',
        section: 'كمي',
        skillTag: 'الهندسة وفيثاغورس',
        difficulty: 'easy',
        prompt: `مثلث قائم الزاوية طولا ضلعي القائمة فيه ${a} سم و ${b} سم. ما طول الوتر؟`,
        options,
        correctIndex,
        explanation: `الوتر = √(${a}² + ${b}²) = √(${a * a + b * b}) = ${c} سم.`,
        shortcut: `تعرّف على ثلاثية فيثاغورس مضروبة في ${k}.`,
      };
    }
    if (g === 1) {
      const len = randInt(rng, 6, 30);
      const wid = randInt(rng, 4, 20);
      const area = len * wid;
      const perim = 2 * (len + wid);
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${area} م²`,
        buildNumericDistractors(area, 'م²', [perim - area, len, -wid, 10, -10, 12]),
        'م²'
      );
      return {
        id: qId,
        track: 'qudurat',
        section: 'كمي',
        skillTag: 'المساحة والمحيط',
        difficulty: 'easy',
        prompt: `حديقة مستطيلة طولها ${len} م وعرضها ${wid} م. ما مساحتها؟`,
        options,
        correctIndex,
        explanation: `مساحة المستطيل = الطول × العرض = ${len} × ${wid} = ${area} م².`,
        shortcut: 'انتبه لعدم الخلط بين المساحة والمحيط.',
      };
    }
    const ang1 = randInt(rng, 25, 85);
    const ang2 = randInt(rng, 25, 145 - ang1);
    const ang3 = 180 - ang1 - ang2;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ang3}°`,
      buildNumericDistractors(ang3, '°', [10, -10, 5, -5, 15, 20]),
      '°'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'زوايا المثلث',
      difficulty: 'easy',
      prompt: `مثلث قياس زاويتين فيه ${ang1}° و ${ang2}°. ما قياس الزاوية الثالثة؟`,
      options,
      correctIndex,
      explanation: `مجموع زوايا المثلث 180°. إذن الثالثة = 180 - (${ang1} + ${ang2}) = ${ang3}°.`,
      shortcut: 'اطرح مجموع الزاويتين من 180°.',
    };
  }

  if (kind === 7) {
    // Average / missing number
    const n = randInt(rng, 4, 6);
    const targetAvg = randInt(rng, 10, 40);
    const total = n * targetAvg;
    const known: number[] = [];
    let sumKnown = 0;
    for (let i = 0; i < n - 1; i++) {
      const v = targetAvg + randInt(rng, -6, 6);
      known.push(v);
      sumKnown += v;
    }
    const missing = total - sumKnown;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(missing),
      buildNumericDistractors(missing, '', [1, -1, 2, -2, 3, -3, 5])
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'المتوسط الحسابي',
      difficulty: 'medium',
      prompt: `إذا كان المتوسط الحسابي للأعداد (${known.join('، ')}، س) يساوي ${targetAvg}، فما قيمة س؟`,
      options,
      correctIndex,
      explanation: `المجموع المطلوب = ${n} × ${targetAvg} = ${total}. مجموع الأعداد المعلومة = ${sumKnown}. إذن س = ${total} - ${sumKnown} = ${missing}.`,
      shortcut: 'المجموع = العدد × المتوسط.',
    };
  }

  if (kind === 8) {
    // Arithmetic sequence or sum 1..N
    if (rng() > 0.45) {
      const a1 = randInt(rng, 2, 15);
      const d = randInt(rng, 2, 9);
      const term = randInt(rng, 7, 25);
      const ans = a1 + (term - 1) * d;
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, '', [d, -d, 1, -1, 2 * d, -2])
      );
      return {
        id: qId,
        track: 'qudurat',
        section: 'كمي',
        skillTag: 'المتتابعات الحسابية',
        difficulty: 'medium',
        prompt: `ما الحد رقم ${term} في المتتابعة الحسابية: ${a1}، ${a1 + d}، ${a1 + 2 * d}، ... ؟`,
        options,
        correctIndex,
        explanation: `الحد النوني = أ + (ن - 1) × د = ${a1} + (${term - 1} × ${d}) = ${ans}.`,
        shortcut: 'عدد القفزات يساوي (ترتيب الحد - 1).',
      };
    }
    const N = randInt(rng, 10, 60);
    const sum = (N * (N + 1)) / 2;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(sum),
      buildNumericDistractors(sum, '', [N, -N, 10, -10, 5, -5, Math.round(N / 2)])
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'مجموع الأعداد المتتالية',
      difficulty: 'medium',
      prompt: `ما مجموع الأعداد الصحيحة من 1 إلى ${N} ؟`,
      options,
      correctIndex,
      explanation: `بقانون غاوس: ن(ن+1) ÷ 2 = (${N} × ${N + 1}) ÷ 2 = ${sum}.`,
      shortcut: 'ن × (ن+1) ÷ 2.',
    };
  }

  if (kind === 9) {
    // Age problem
    const son = randInt(rng, 5, 16);
    const mult = randInt(rng, 3, 5);
    const father = son * mult;
    const years = randInt(rng, 3, 12);
    const ans = father + years;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ans} سنة`,
      buildNumericDistractors(ans, 'سنة', [years, -years, 2, -2, 4, 5]),
      'سنة'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'مسائل الأعمار',
      difficulty: 'easy',
      prompt: `عمر أب ${mult} أضعاف عمر ابنه الآن. إذا كان عمر الابن ${son} سنة، فكم يصبح عمر الأب بعد ${years} سنوات؟`,
      options,
      correctIndex,
      explanation: `عمر الأب الآن = ${mult} × ${son} = ${father} سنة. وبعد ${years} سنوات يصبح ${father} + ${years} = ${ans} سنة.`,
      shortcut: 'احسب العمر الحالي أولاً ثم أضف عدد السنوات.',
    };
  }

  if (kind === 10) {
    // Proportional division
    const r1 = randInt(rng, 1, 5);
    const r2 = randInt(rng, r1 + 1, 8);
    const g = gcd(r1, r2);
    const a = r1 / g;
    const b = r2 / g;
    const part = randInt(rng, 10, 80) * 10;
    const total = (a + b) * part;
    const askLarger = rng() > 0.4;
    const ans = (askLarger ? b : a) * part;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ans} ريال`,
      buildNumericDistractors(ans, 'ريال', [part, -part, part * 2, 100, -50, 50]),
      'ريال'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'التناسب وتوزيع الأجزاء',
      difficulty: 'medium',
      prompt: `قُسّم مبلغ ${total} ريال بين شخصين بنسبة ${a} : ${b}. ما نصيب الشخص ${askLarger ? 'الأكبر' : 'الأصغر'}؟`,
      options,
      correctIndex,
      explanation: `مجموع الأجزاء = ${a} + ${b} = ${a + b}. قيمة الجزء = ${total} ÷ ${a + b} = ${part}. إذن النصيب المطلوب = ${askLarger ? b : a} × ${part} = ${ans} ريال.`,
      shortcut: 'اقسم المبلغ على مجموع الأجزاء لإيجاد قيمة الجزء الواحد.',
    };
  }

  // kind === 11: Handshakes / Diagonals / Counting
  if (rng() > 0.45) {
    const people = randInt(rng, 5, 20);
    const ans = (people * (people - 1)) / 2;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${ans} مصافحة`,
      buildNumericDistractors(ans, 'مصافحة', [people, -people, 2, -2, 5, 10]),
      'مصافحة'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'التوافيق والمصافحات',
      difficulty: 'hard',
      prompt: `اجتمع ${people} أشخاص في قاعة وصافح كل شخص جميع الآخرين مرة واحدة فقط. ما عدد المصافحات الكلي؟`,
      options,
      correctIndex,
      explanation: `عدد المصافحات = ن(ن - 1) ÷ 2 = (${people} × ${people - 1}) ÷ 2 = ${ans}.`,
      shortcut: 'استخدم قانون المصافحات ن(ن - 1) ÷ 2.',
    };
  }
  if (kind === 11) {
    const sides = randInt(rng, 5, 15);
    const diags = (sides * (sides - 3)) / 2;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${diags} قطراً`,
      buildNumericDistractors(diags, 'قطراً', [sides, -sides, 2, -2, 3, 5]),
      'قطراً'
    );
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'أقطار المضلع',
      difficulty: 'hard',
      prompt: `كم عدد أقطار مضلع عدد أضلاعه ${sides} ضلعاً؟`,
      options,
      correctIndex,
      explanation: `عدد الأقطار = ن(ن - 3) ÷ 2 = (${sides} × ${sides - 3}) ÷ 2 = ${diags} قطراً.`,
      shortcut: 'عدد الأقطار = ن(ن - 3) ÷ 2.',
    };
  }

  if (kind === 12) {
    // Coordinate geometry (slope / midpoint / reflection)
    const x1 = randInt(rng, -5, 5);
    const y1 = randInt(rng, -5, 5);
    if (rng() > 0.5) {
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
        track: 'qudurat',
        section: 'كمي',
        skillTag: 'الهندسة الإحداثية والميل',
        difficulty: 'medium',
        prompt: `ما ميل المستقيم المار بالنقطتين (${x1}، ${y1}) و (${x2}، ${y2}) في المستوى الإحداثي؟`,
        options,
        correctIndex,
        explanation: `الميل = (${y2} - (${y1})) ÷ (${x2} - (${x1})) = ${slope}.`,
        shortcut: 'فرق الصادات ÷ فرق السينات.',
      };
    }
    const x2 = x1 + randInt(rng, 1, 5) * 2;
    const y2 = y1 + randInt(rng, 1, 5) * 2;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const { options, correctIndex } = finalizeFourOptions(rng, `(${mx}، ${my})`, [
      `(${mx + 1}، ${my})`,
      `(${mx}، ${my + 1})`,
      `(${my}، ${mx})`,
      `(${x1 + x2}، ${y1 + y2})`,
    ]);
    return {
      id: qId,
      track: 'qudurat',
      section: 'كمي',
      skillTag: 'نقطة المنتصف والإحداثيات',
      difficulty: 'easy',
      prompt: `ما إحداثيات منتصف القطعة الواصلة بين النقطتين (${x1}، ${y1}) و (${x2}، ${y2})؟`,
      options,
      correctIndex,
      explanation: `المنتصف = ((${x1}+${x2})/2 ، (${y1}+${y2})/2) = (${mx}، ${my}).`,
      shortcut: 'اجمع الإحداثيين واقسم على 2.',
    };
  }

  // kind === 13: Probability & Events
  const red = randInt(rng, 2, 8);
  const green = randInt(rng, 2, 8);
  const total = red + green;
  const { options, correctIndex } = finalizeFourOptions(rng, `${red}/${total}`, [
    `${green}/${total}`,
    `${red}/${green}`,
    `1/${total}`,
    `${Math.max(1, red - 1)}/${total}`,
  ]);
  return {
    id: qId,
    track: 'qudurat',
    section: 'كمي',
    skillTag: 'الإحصاء والاحتمالات',
    difficulty: 'easy',
    prompt: `يحتوي صندوق على ${red} كرات حمراء و${green} كرات خضراء. ما احتمال سحب كرة حمراء عشوائياً؟`,
    options,
    correctIndex,
    explanation: `الاحتمال = عدد الكرات الحمراء ÷ العدد الكلي = ${red}/${total}.`,
    shortcut: 'عدد النواتج المطلوبة ÷ مجموع النواتج.',
  };
}

function buildQuduratVerbal(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const kind = idx % 5;

  if (kind === 0) {
    // Verbal Analogy
    const groupIdx = Math.floor(rng() * ANALOGY_GROUPS.length);
    const group = ANALOGY_GROUPS[groupIdx];
    const [stemPair, answerPair] = pickDistinct(rng, group.pairs, 2);
    const otherGroups = ANALOGY_GROUPS.filter((_, i) => i !== groupIdx);
    const distractPairs = pickDistinct(rng, otherGroups, 3).map((g) => pickOne(rng, g.pairs));
    const rev = rng() > 0.72;
    const s = rev ? [stemPair[1], stemPair[0]] : stemPair;
    const a = rev ? [answerPair[1], answerPair[0]] : answerPair;
    const dStr = distractPairs.map((p) => (rev ? `${p[1]} : ${p[0]}` : `${p[0]} : ${p[1]}`));
    const { options, correctIndex } = finalizeFourOptions(rng, `${a[0]} : ${a[1]}`, dStr);
    return {
      id: qId,
      track: 'qudurat',
      section: 'لفظي',
      skillTag: 'التناظر اللفظي',
      difficulty: rev ? 'hard' : 'medium',
      prompt: `اختر الزوج الذي يحمل نفس العلاقة بين: (${s[0]} : ${s[1]})`,
      options,
      correctIndex,
      explanation: `العلاقة هنا هي (${group.relation}) ${rev ? 'بترتيب عكسي' : 'بنفس الترتيب'}، وهي متحققة في (${a[0]} : ${a[1]}).`,
      shortcut: 'صغ جملة قصيرة تربط الكلمتين بنفس الترتيب وطبّقها على الخيارات.',
    };
  }

  if (kind === 1) {
    // Sentence Completion
    const item = pickOne(rng, SENTENCE_COMPLETIONS);
    const { options, correctIndex } = finalizeFourOptions(rng, item.answer, [...item.distractors]);
    return {
      id: qId,
      track: 'qudurat',
      section: 'لفظي',
      skillTag: 'إكمال الجمل',
      difficulty: 'medium',
      prompt: `أكمل الفراغ بما يناسب السياق:\n«${item.text}»`,
      options,
      correctIndex,
      explanation: item.why,
      shortcut: 'تحقق من توافق الكلمة الأولى والثانية مع نبرة الجملة الإيجابية أو السلبية.',
    };
  }

  if (kind === 2) {
    // Contextual Error
    const item = pickOne(rng, CONTEXT_ERRORS);
    const { options, correctIndex } = finalizeFourOptions(rng, item.wrongWord, [...item.distractors]);
    return {
      id: qId,
      track: 'qudurat',
      section: 'لفظي',
      skillTag: 'الخطأ السياقي',
      difficulty: 'medium',
      prompt: `حدد الكلمة التي لا تتفق مع سياق الجملة التالية:\n«${item.sentence}»`,
      options,
      correctIndex,
      explanation: `${item.why} (التصحيح المقترح: «${item.correction}»).`,
      shortcut: 'اقرأ الجملة كجزأين؛ الكلمة الشاذة هي التي تعكس المعنى المقصود.',
    };
  }

  if (kind === 3) {
    // Odd one out
    const mainIdx = Math.floor(rng() * ODD_CATEGORIES.length);
    const mainCat = ODD_CATEGORIES[mainIdx];
    const otherCat = pickOne(rng, ODD_CATEGORIES.filter((_, i) => i !== mainIdx));
    const three = pickDistinct(rng, mainCat.words, 3);
    const odd = pickOne(rng, otherCat.words);
    const { options, correctIndex } = finalizeFourOptions(rng, odd, three);
    return {
      id: qId,
      track: 'qudurat',
      section: 'لفظي',
      skillTag: 'المفردة الشاذة',
      difficulty: 'easy',
      prompt: 'اختر المفردة الشاذة التي لا تنتمي إلى مجموعة الكلمات الأخرى:',
      options,
      correctIndex,
      explanation: `جميع الكلمات الأخرى تنتمي إلى (${mainCat.name})، بينما «${odd}» تنتمي إلى (${otherCat.name}).`,
      shortcut: 'ابحث عن الرابط الجامع بين ثلاث كلمات فتظهر الرابعة تلقائياً.',
    };
  }

  // kind === 4: Reading Comprehension
  const passage = pickOne(rng, QUDURAT_PASSAGES);
  const pq = pickOne(rng, passage.questions);
  const { options, correctIndex } = finalizeFourOptions(rng, pq.a, [...pq.d]);
  return {
    id: qId,
    track: 'qudurat',
    section: 'لفظي',
    skillTag: 'استيعاب المقروء',
    difficulty: 'medium',
    passage: `${passage.title}: ${passage.text}`,
    prompt: pq.q,
    options,
    correctIndex,
    explanation: pq.why,
    shortcut: 'عد مباشرة إلى الكلمات المفتاحية داخل الفقرة ولا تفترض معلومات خارج النص.',
  };
}

/** Generates a single deterministic Qudurat question for index 0..49999. */
export function getQuduratQuestionByIndex(
  indexZeroBased: number,
  focus: 'all' | 'quant' | 'verbal' = 'all'
): GeneratedExamQuestion {
  const safeIdx = ((Math.trunc(indexZeroBased) % BANK_TOTAL_PER_TRACK) + BANK_TOTAL_PER_TRACK) % BANK_TOTAL_PER_TRACK;
  const qId = formatQId('Q', safeIdx);
  const rng = makeRng(safeIdx * 7919 + 104729);
  const useQuant =
    focus === 'quant' ? true : focus === 'verbal' ? false : safeIdx % 2 === 0;
  return useQuant
    ? buildQuduratQuant(Math.floor(safeIdx / 2), qId, rng)
    : buildQuduratVerbal(Math.floor(safeIdx / 2), qId, rng);
}

/** Generates a batch of unique unseen Qudurat questions starting from cursor. */
export function drawQuduratBatch(
  startCursor: number,
  salt: number,
  count: number,
  focus: 'all' | 'quant' | 'verbal' = 'all'
): { questions: GeneratedExamQuestion[]; nextCursor: number } {
  const safeCount = Math.max(1, Math.min(50, Math.round(count)));
  const questions: GeneratedExamQuestion[] = [];
  const seenPrompts = new Set<string>();
  let cursor = startCursor;
  let attempts = 0;
  const maxAttempts = safeCount * 8;
  while (questions.length < safeCount && attempts < maxAttempts) {
    attempts++;
    const permuted = permuteIndex(cursor, salt);
    const q = getQuduratQuestionByIndex(permuted, focus);
    cursor = (cursor + 1) % BANK_TOTAL_PER_TRACK;
    const key = `${q.prompt}|${q.comparisonA || ''}|${q.comparisonB || ''}`;
    if (seenPrompts.has(key) && attempts < maxAttempts - safeCount) continue;
    seenPrompts.add(key);
    questions.push(q);
  }
  return { questions, nextCursor: cursor };
}
