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

// Authentic Grade 9 Atomic Elements
const ELEMENTS: ReadonlyArray<{ name: string; sym: string; Z: number; N: number; group: string }> = [
  { name: 'الهيدروجين', sym: 'H', Z: 1, N: 0, group: 'لافلز' },
  { name: 'الهيليوم', sym: 'He', Z: 2, N: 2, group: 'غاز نبيل' },
  { name: 'الكربون', sym: 'C', Z: 6, N: 6, group: 'لافلز' },
  { name: 'النيتروجين', sym: 'N', Z: 7, N: 7, group: 'لافلز' },
  { name: 'الأكسجين', sym: 'O', Z: 8, N: 8, group: 'لافلز' },
  { name: 'الصوديوم', sym: 'Na', Z: 11, N: 12, group: 'فلز قلوي' },
  { name: 'المغنيسيوم', sym: 'Mg', Z: 12, N: 12, group: 'فلز قلوي ترابي' },
  { name: 'الألمنيوم', sym: 'Al', Z: 13, N: 14, group: 'فلز' },
  { name: 'الكلور', sym: 'Cl', Z: 17, N: 18, group: 'هالوجين' },
  { name: 'البوتاسيوم', sym: 'K', Z: 19, N: 20, group: 'فلز قلوي' },
  { name: 'الكالسيوم', sym: 'Ca', Z: 20, N: 20, group: 'فلز قلوي ترابي' },
  { name: 'الحديد', sym: 'Fe', Z: 26, N: 30, group: 'فلز انتقالي' },
];

// Grade 9 Science Concept Questions (Chemistry / Genetics / Earth & Space)
const SCIENCE_CONCEPTS: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
  d: [string, string, string];
  why: string;
  tip: string;
}> = [
  {
    tag: 'الخلية والانقسام الخلوي',
    q: 'ما عدد الخلايا الناتجة من انقسام خلوي منصف (ميوزي) واحد لخلية أم ثنائية المجموعة الكروموسومية؟',
    a: '4 خلايا أحادية المجموعة الكروموسومية (1n)',
    d: ['خليتان متطابقتان (2n)', 'خليتان أحاديتان (1n)', '4 خلايا ثنائية (2n)'],
    why: 'الانقسام المنصف يمر بمرحلتين فينتج 4 أمشاج لكل منها نصف عدد الكروموسومات.',
    tip: 'المتساوي = خليتان (2n)، المنصف = 4 خلايا (1n).',
  },
  {
    tag: 'الوراثة و DNA',
    q: 'في جزيء الحمض النووي DNA، ما القاعدة النيتروجينية التي ترتبط بالثايمين (T) دائماً؟',
    a: 'الأدينين (A)',
    d: ['الجوانين (G)', 'السايتوسين (C)', 'اليوراسيل (U)'],
    why: 'في DNA يرتبط الأدينين (A) بالثايمين (T)، والجوانين (G) بالسايتوسين (C).',
    tip: 'تذكّر قاعدة شارغاف: A=T و G=C.',
  },
  {
    tag: 'الروابط والتفاعلات الكيميائية',
    q: 'أي مما يلي يمثل دليلاً على حدوث تغير كيميائي؟',
    a: 'تصاعد فقاعات غاز وتكوّن راسب جديد',
    d: ['انصهار الجليد إلى ماء', 'تكسّر الزجاج إلى قطع صغيرة', 'ذوبان السكر في الماء الساخن'],
    why: 'تكوّن راسب أو غاز يدل على مواد جديدة ناتجة عن تفاعل كيميائي.',
    tip: 'التغير الكيميائي ينتج مواد جديدة؛ الفيزيائي يغيّر الشكل أو الحالة فقط.',
  },
  {
    tag: 'الزلازل والصفائح التكتونية',
    q: 'ماذا نسمّي النقطة على سطح الأرض الواقعة مباشرة فوق بؤرة الزلزال؟',
    a: 'المركز السطحي للزلزال',
    d: ['خط الصدع', 'الوشاح العلوي', 'فوهة البركان'],
    why: 'البؤرة داخل الأرض، والنقطة المقابلة لها مباشرة على السطح هي المركز السطحي.',
    tip: 'البؤرة (داخل الأرض) ← المركز السطحي (فوقها مباشرة).',
  },
  {
    tag: 'الفضاء والنظام الشمسي',
    q: 'ما السبب الرئيس لحدوث الفصول الأربعة على كوكب الأرض؟',
    a: 'ميل محور دوران الأرض (23.5°) أثناء دورانها حول الشمس',
    d: ['قرب الأرض من الشمس في الصيف فقط', 'دوران القمر حول الأرض', 'تغير شدة إشعاع الشمس كل شهر'],
    why: 'ميل محور الأرض يجعل زاوية سقوط أشعة الشمس تتغير بين نصفي الكرة خلال السنة.',
    tip: 'الفصول = ميل المحور + الدوران حول الشمس (وليس المسافة!).',
  },
  {
    tag: 'الموجات والمغناطيسية',
    q: 'كيف نحصل على مغناطيس كهربائي أقوى داخل ملف لولبي؟',
    a: 'بزيادة عدد لفات الملف وشدة التيار ووضع قلب حديدي',
    d: ['بتقليل عدد اللفات وإزالة القلب الحديدي', 'باستبدال السلك بقطعة بلاستيك', 'بفصل مصدر التيار الكهربائي'],
    why: 'شدة المجال المغناطيسي تزداد طردياً مع عدد اللفات والتيار وبوجود الحديد المطاوع.',
    tip: 'لفات أكثر + تيار أكبر + قلب حديدي = مغناطيس أقوى.',
  },
  {
    tag: 'حفظ الكتلة',
    q: 'تفاعل 12 جم من الكربون مع 32 جم من الأكسجين تفاعلاً تاماً لتكوين ثاني أكسيد الكربون. ما كتلة الناتج؟',
    a: '44 جم',
    d: ['20 جم', '32 جم', '24 جم'],
    why: 'حسب قانون حفظ الكتلة: مجموع كتل المتفاعلات = كتل النواتج (12 + 32 = 44 جم).',
    tip: 'الكتلة لا تُفنى ولا تُستحدث أثناء التفاعل الكيميائي.',
  },
  {
    tag: 'الجهاز الدوري والخلية',
    q: 'ما العضية المسؤولة عن إنتاج معظم الطاقة (ATP) داخل الخلية حقيقية النواة؟',
    a: 'الميتوكندريا',
    d: ['الرايبوسومات', 'الفجوة العصارية', 'الجدار الخلوي'],
    why: 'تُسمّى الميتوكندريا «بيت الطاقة» لأنها تنجز التنفس الخلوي الهوائي.',
    tip: 'طاقة (ATP) ← الميتوكندريا؛ بناء البروتين ← الرايبوسومات.',
  },
];

// Grade 9 Reading Passages
const G9_PASSAGES: ReadonlyArray<{
  title: string;
  text: string;
  qs: ReadonlyArray<{ skill: string; q: string; a: string; d: [string, string, string]; why: string }>;
}> = [
  {
    title: 'إعادة التدوير والاقتصاد الدائري',
    text: 'تسعى المدن الحديثة إلى تحويل النفايات من عبء بيئي إلى مورد اقتصادي عبر إعادة التدوير. فإعادة تدوير طن واحد من الورق تنقذ قرابة 17 شجرة وتوفر ما يقارب 4000 كيلوواط/ساعة من الكهرباء، وتقلل كمية النفايات التي تصل إلى المرادم بنسبة كبيرة. ويؤكد الخبراء أنَّ فرز النفايات من المنزل هو الخطوة الأولى لنجاح هذه المنظومة.',
    qs: [
      {
        skill: 'الفكرة الرئيسة',
        q: 'ما الفكرة المحورية في النص؟',
        a: 'تحويل النفايات إلى مورد نافع عبر إعادة التدوير والفرز المنزلي',
        d: ['الاعتماد الكامل على المرادم التقليدية', 'إيقاف صناعة الورق نهائياً', 'ارتفاع تكلفة الكهرباء في القرى'],
        why: 'الفقرة تبرز الفوائد البيئية والاقتصادية لإعادة التدوير وأهمية الفرز.',
      },
      {
        skill: 'استخراج المعلومات',
        q: 'كم شجرة تقريباً تُنقَذ عند إعادة تدوير طنين من الورق؟',
        a: '34 شجرة تقريباً',
        d: ['17 شجرة فقط', '8 أشجار', '50 شجرة'],
        why: 'الطن الواحد ينقذ 17 شجرة، إذن الطنان = 17 × 2 = 34 شجرة.',
      },
      {
        skill: 'التمييز والاستدلال',
        q: 'ما الخطوة الأولى لنجاح إعادة التدوير وفق رأي الخبراء؟',
        a: 'فرز النفايات من المنزل',
        d: ['حرق جميع النفايات', 'زيادة استهلاك الورق', 'إغلاق المصانع'],
        why: 'ذُكر صراحة في الجملة الأخيرة من النص.',
      },
    ],
  },
  {
    title: 'الذكاء الاصطناعي في التعليم',
    text: 'أحدثت تقنيات الذكاء الاصطناعي تحولاً ملموساً في أساليب التعلم، إذ باتت تساعد الطالب على الحصول على شروح مخصصة تناسب مستواه وسرعة استيعابه. ومع ذلك، يشدد التربويون على أنَّ هذه التقنيات أداة مساندة لا تغني عن التفكير النقدي والتحقق من صحة المعلومات ودور المعلم في التوجيه وبناء القيم.',
    qs: [
      {
        skill: 'السبب والنتيجة',
        q: 'لماذا لا يغني الذكاء الاصطناعي عن المعلم حسب النص؟',
        a: 'لأنَّ للمعلم دوراً أساسياً في التوجيه وبناء القيم وتنمية التفكير النقدي',
        d: ['لأنَّ التقنية لا تعمل بالإنترنت', 'لأنَّ الطلاب لا يحتاجون إلى شرح', 'لأنَّ المدارس أوقفت استخدام الحاسوب'],
        why: 'وضّح النص أن التقنية أداة مساندة ولا تحل محل التوجيه وبناء القيم.',
      },
      {
        skill: 'المعنى السياقي',
        q: 'ما المرادف الأدق لكلمة «ملموساً» في عبارة «تحولاً ملموساً»؟',
        a: 'واضحاً ومحسوساً',
        d: ['خفياً ونادراً', 'مؤقتاً وضعيفاً', 'معقداً ومبهماً'],
        why: 'التحول الملموس يعني التحول الواضح الذي يظهر أثره.',
      },
    ],
  },
  {
    title: 'الترشيد المائي في المناطق الجافة',
    text: 'تمثل المياه العذبة ثروة محدودة في المناطق الجافة، ولذلك اعتمدت الدول المتقدمة تقنيات الري بالتنقيط التي تقلل الفاقد من الماء بالتبخر بنسبة تصل إلى 50% مقارنة بالري السطحي. كما شجعت على تركيب مرشدات الاستهلاك في المنازل والمدارس لضمان استدامة الموارد للأجيال القادمة.',
    qs: [
      {
        skill: 'حقيقة ورأي',
        q: 'أي مما يلي يمثل «حقيقة رقمية» وردت في النص؟',
        a: 'يقلل الري بالتنقيط الفاقد بالتبخر بنسبة تصل إلى 50%',
        d: ['الماء غير مهم للمدارس', 'الري السطحي أفضل من التنقيط', 'جميع المناطق غنية بالأنهار'],
        why: 'هذه معلومة رقمية محددة وردت صراحة في الفقرة.',
      },
      {
        skill: 'الغرض من النص',
        q: 'ما الهدف الرئيس للكاتب من هذه الفقرة؟',
        a: 'التوعية بأهمية ترشيد المياه واستخدام التقنيات المستدامة',
        d: ['الترويج للري بالغمر', 'التحذير من الزراعة', 'شرح تاريخ بناء السدود'],
        why: 'النص يركز على الترشيد وتقنيات التنقيط ومرشدات الاستهلاك.',
      },
    ],
  },
];

// Grade 9 Grammar / Spelling / Morphology / Rhetoric Bank
const G9_ARABIC_SKILLS: ReadonlyArray<{
  tag: string;
  q: string;
  a: string;
  d: [string, string, string];
  why: string;
  tip: string;
}> = [
  {
    tag: 'الإعراب والنواسخ',
    q: 'ما إعراب كلمة «مجتهداً» في الجملة: (كانَ الطالبُ مجتهداً في دروسهِ)؟',
    a: 'خبر كان منصوب وعلامة نصبه الفتحة الظاهرة',
    d: ['اسم كان مرفوع بالضمة', 'مفعول به منصوب بالفتحة', 'نعت مرفوع بالضمة'],
    why: 'كان ترفع المبتدأ اسماً لها وتنصب الخبر خبراً لها.',
    tip: 'كان وأخواتها: ترفع الاسم وتنصب الخبر.',
  },
  {
    tag: 'الهمزة المتوسطة',
    q: 'لماذا كُتبت الهمزة على نبرة (ي) في كلمة «سُئِلَ»؟',
    a: 'لأنها مكسورة وما قبلها مضموم، والكسرة أقوى من الضمة',
    d: ['لأنها مفتوحة بعد سكون', 'لأنها مضمومة بعد كسر', 'لأنها متطرفة بعد مد'],
    why: 'ترتيب قوة الحركات: الكسرة > الضمة > الفتحة > السكون.',
    tip: 'أقوى الحركات الكسرة وتناسبها النبرة (ئ).',
  },
  {
    tag: 'المشتقات والصرف',
    q: 'ما نوع المشتق «مُفتاح» في جملة: (الاجتهادُ مفتاحُ النجاحِ)؟',
    a: 'اسم آلة على وزن مِفعال',
    d: ['اسم فاعل على وزن فاعل', 'اسم مفعول على وزن مفعول', 'صيغة مبالغة على وزن فعول'],
    why: 'مِفتاح يدل على أداة الفتح وهو اسم آلة قياسي على وزن مِفعال.',
    tip: 'أوزان اسم الآلة القياسية: مِفعال، مِفعل، مِفعلة.',
  },
  {
    tag: 'الأسماء الخمسة',
    q: 'ما علامة نصب «أخاك» في جملة: (شاهدتُ أخاكَ في المكتبةِ)؟',
    a: 'الألف؛ لأنه من الأسماء الخمسة',
    d: ['الفتحة الظاهرة', 'الياء', 'الواو'],
    why: 'الأسماء الخمسة (أب، أخ، حم، فو، ذو) تُرفع بالواو وتُنصب بالألف وتُجر بالياء.',
    tip: 'الأسماء الخمسة: واو رفع · ألف نصب · ياء جر.',
  },
  {
    tag: 'الأفعال الخمسة',
    q: 'ما إعراب «يكتبوا» في جملة: (أراد الطلابُ أن يكتبوا الدرسَ)؟',
    a: 'فعل مضارع منصوب وعلامة نصبه حذف النون',
    d: ['فعل مضارع مرفوع بالواو', 'فعل ماضٍ مبني على الضم', 'فعل أمر مجزوم بالسكون'],
    why: 'سُبق بأن الناصبة، والأفعال الخمسة تُنصب وتُجزم بحذف النون.',
    tip: 'الأفعال الخمسة: ثبوت النون رفعاً · حذفها نصباً وجزماً.',
  },
  {
    tag: 'الحال والتمييز',
    q: 'ما إعراب كلمة «مبتسماً» في جملة: (عادَ الطالبُ إلى البيتِ مبتسماً)؟',
    a: 'حال منصوبة وعلامة نصبها الفتحة الظاهرة',
    d: ['مفعول لأجله منصوب', 'مضاف إليه مجرور', 'خبر مرفوع بالضمة'],
    why: 'مبتسماً نكرة منصوبة تبيّن هيئة الفاعل عند وقوع الفعل وتصح جواباً لـ «كيف؟».',
    tip: 'الحال جواب لـ «كيف؟» والمفعول لأجله جواب لـ «لماذا؟».',
  },
  {
    tag: 'الأسلوب اللغوي',
    q: 'ما نوع الأسلوب في قولنا: (نِعْمَ خُلُقاً الصدقُ)؟',
    a: 'أسلوب مدح',
    d: ['أسلوب ذم', 'أسلوب تعجب', 'أسلوب نداء'],
    why: 'استخدام الفعل «نِعْمَ» يدل على أسلوب المدح، بينما «بِئْسَ» للذم.',
    tip: 'نِعْمَ / حبّذا للمدح · بِئْسَ / لا حبّذا للذم.',
  },
  {
    tag: 'البلاغة والصور البيانية',
    q: 'ما نوع الصورة البيانية في عبارة: (ابتسمتِ الأرضُ بعد نزولِ المطر)؟',
    a: 'استعارة مكنية (شُبّهت الأرض بإنسان يبتسم)',
    d: ['تشبيه بليغ', 'جناس تام', 'طباق سلب'],
    why: 'حُذف المشبه به (الإنسان) وبقيت صفة من صفاته (ابتسمت) فهي استعارة مكنية.',
    tip: 'إذا حُذف المشبه به وبقيت صفته فهي استعارة مكنية.',
  },
  {
    tag: 'الميزان الصرفي',
    q: 'ما الوزن الصرفي لكلمة «اسْتِغْفَار»؟',
    a: 'اسْتِفْعَال',
    d: ['انْفِعَال', 'تَفْعِيل', 'مُفَاعَلَة'],
    why: 'جذرها (غ ف ر) مقابل (ف ع ل)، وبإضافة حروف الزيادة يصبح الوزن اسْتِفْعَال.',
    tip: 'جرّد الكلمة إلى جذرها الثلاثي ثم أرجع حروف الزيادة في مواضعها.',
  },
  {
    tag: 'الألف اللينة',
    q: 'لماذا كُتبت الألف قائمة (ا) في الفعل الثلاثي «دَعَا» ومقصورة (ى) في «رَمَى»؟',
    a: 'لأنَّ أصل ألف «دعا» واو (يدعو) وأصل ألف «رمى» ياء (يرمي)',
    d: ['لأنَّ «دعا» اسم و«رمى» فعل', 'لأنَّ «دعا» رباعي', 'تُكتب الألف عشوائياً في الثلاثي'],
    why: 'نرد الألف اللينة في الثلاثي إلى أصلها عبر المضارع أو المصدر.',
    tip: 'أصلها واو ← (ا) · أصلها ياء ← (ى).',
  },
  {
    tag: 'التاء المربوطة والمفتوحة',
    q: 'أي الكلمات التالية كُتبت تاؤها صحيحة؟',
    a: 'مَكْتَبَة — مُعَلِّمَات — وُجُوه',
    d: ['مكتبه — معلمت — وجوه', 'مكتبت — معلمات — وجوة', 'مكتبة — معلمة — وجوة'],
    why: 'المربوطة تنطق هاءً وقفاً وتاءً وصلاً (مكتبة)، جمع المؤنث تاء مفتوحة (معلمات)، والهاء أصلية (وجوه).',
    tip: 'قف على الكلمة بالسكون ونوّنها لتفرق بين (ة / ت / هـ).',
  },
  {
    tag: 'اسم الفاعل واسم المفعول',
    q: 'ما اسم المفعول من الفعل الثلاثي «كَتَبَ» وما اسم الفاعل منه؟',
    a: 'اسم المفعول: مكتوب · اسم الفاعل: كاتب',
    d: ['مكتوب · كتاب', 'كاتب · مكتوب', 'مَكتَب · كَتُوب'],
    why: 'من الثلاثي: اسم الفاعل على وزن (فاعل) واسم المفعول على وزن (مفعول).',
    tip: 'فاعل (من قام بالفعل) · مفعول (من وقع عليه الفعل).',
  },
];

function buildNafisMath(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const kind = idx % 8;

  if (kind === 0) {
    // Slope of a line through 2 points
    const x1 = randInt(rng, -5, 5);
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
      section: 'رياضيات',
      skillTag: 'الميل والدوال الخطية',
      difficulty: 'medium',
      prompt: `ما ميل المستقيم المار بالنقطتين (${x1}، ${y1}) و (${x2}، ${y2})؟`,
      options,
      correctIndex,
      explanation: `الميل = (ص₂ - ص₁) ÷ (س₂ - س₁) = (${y2} - (${y1})) ÷ (${x2} - (${x1})) = ${y2 - y1} ÷ ${dx} = ${slope}.`,
      shortcut: 'فرق الصادات ÷ فرق السينات مع الانتباه للإشارات.',
    };
  }

  if (kind === 1) {
    // Discriminant & number of real solutions
    const a = randInt(rng, 1, 3);
    const b = randInt(rng, -8, 8);
    const c = randInt(rng, -6, 8);
    const disc = b * b - 4 * a * c;
    const ans = disc > 0 ? 'حلّان حقيقيان مختلفان' : disc === 0 ? 'حل حقيقي واحد (مكرر)' : 'لا توجد حلول حقيقية';
    const { options, correctIndex } = finalizeFourOptions(rng, ans, [
      'حلّان حقيقيان مختلفان',
      'حل حقيقي واحد (مكرر)',
      'لا توجد حلول حقيقية',
      'ثلاثة حلول حقيقية',
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'المميز والمعادلة التربيعية',
      difficulty: 'medium',
      prompt: `ما عدد الحلول الحقيقية للمعادلة التربيعية: ${a === 1 ? '' : a}س² ${b >= 0 ? '+' : '-'} ${Math.abs(b)}س ${c >= 0 ? '+' : '-'} ${Math.abs(c)} = 0 ؟`,
      options,
      correctIndex,
      explanation: `المميز = ب² - 4أج = (${b})² - 4(${a})(${c}) = ${disc}. بما أنَّ المميز ${disc > 0 ? 'موجب (> 0)' : disc === 0 ? 'يساوي صفراً' : 'سالب (< 0)'}، إذن ${ans}.`,
      shortcut: 'المميز موجب = حلّان · صفر = حل واحد · سالب = لا حلول حقيقية.',
    };
  }

  if (kind === 2) {
    // Factoring / Roots of quadratic
    const r1 = randInt(rng, 1, 9);
    const r2 = randInt(rng, 1, 9);
    const sum = r1 + r2;
    const prod = r1 * r2;
    const ans = `${r1} و ${r2}`;
    const { options, correctIndex } = finalizeFourOptions(rng, ans, [
      `${r1 + 1} و ${r2}`,
      `${-r1} و ${-r2}`,
      `${r1} و ${r2 + 2}`,
      `${sum} و ${prod}`,
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'تحليل كثيرات الحدود',
      difficulty: 'medium',
      prompt: `ما جذرا (حلا) المعادلة التربيعية: س² - ${sum}س + ${prod} = 0 ؟`,
      options,
      correctIndex,
      explanation: `نبحث عن عددين حاصل ضربهما ${prod} ومجموعهما ${sum}، وهما ${r1} و ${r2}، أي (س - ${r1})(س - ${r2}) = 0.`,
      shortcut: 'جرّب ضرب الجذرين (= الحد الثابت) وجمعهما (= عكس معامل س).',
    };
  }

  if (kind === 3) {
    // Pythagoras / distance
    const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]];
    const [a0, b0, c0] = pickOne(rng, triples);
    const k = randInt(rng, 1, 4);
    const x1 = randInt(rng, -4, 4);
    const y1 = randInt(rng, -4, 4);
    const x2 = x1 + a0 * k;
    const y2 = y1 + b0 * k;
    const dist = c0 * k;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${dist} وحدات`,
      buildNumericDistractors(dist, 'وحدات', [k, -k, 2, -2, 3, 4]),
      'وحدات'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'المسافة وفيثاغورس',
      difficulty: 'medium',
      prompt: `ما المسافة بين النقطتين أ(${x1}، ${y1}) و ب(${x2}، ${y2}) في المستوى الإحداثي؟`,
      options,
      correctIndex,
      explanation: `المسافة = √((${x2}-${x1})² + (${y2}-${y1})²) = √(${a0 * k}² + ${b0 * k}²) = ${dist} وحدات.`,
      shortcut: 'احسب فرق س وفرق ص ثم طبّق ثلاثية فيثاغورس.',
    };
  }

  if (kind === 4) {
    // Trig ratio (sin / cos / tan) in right triangle
    const triples: Array<[number, number, number]> = [[3, 4, 5], [5, 12, 13], [8, 15, 17]];
    const [opp, adj, hyp] = pickOne(rng, triples);
    const fn = pickOne(rng, ['جا (sin)', 'جتا (cos)', 'ظا (tan)'] as const);
    const ans = fn.startsWith('جا') ? `${opp}/${hyp}` : fn.startsWith('جتا') ? `${adj}/${hyp}` : `${opp}/${adj}`;
    const { options, correctIndex } = finalizeFourOptions(rng, ans, [
      `${adj}/${hyp}`,
      `${opp}/${hyp}`,
      `${opp}/${adj}`,
      `${adj}/${opp}`,
      `${hyp}/${opp}`,
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'النسب المثلثية',
      difficulty: 'medium',
      prompt: `في مثلث قائم الزاوية، طول الضلع المقابل للزاوية هـ يساوي ${opp} سم، والمجاور ${adj} سم، والوتر ${hyp} سم. ما قيمة ${fn} للزاوية هـ؟`,
      options,
      correctIndex,
      explanation: `جا = المقابل/الوتر (${opp}/${hyp})، جتا = المجاور/الوتر (${adj}/${hyp})، ظا = المقابل/المجاور (${opp}/${adj}).`,
      shortcut: 'احفظ: جا مقابل/وتر · جتا مجاور/وتر · ظا مقابل/مجاور.',
    };
  }

  if (kind === 5) {
    // Similarity & area scale ratio
    const k = randInt(rng, 2, 6);
    const smallArea = randInt(rng, 4, 25);
    const largeArea = smallArea * k * k;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${largeArea} سم²`,
      [
        `${smallArea * k} سم²`,
        `${smallArea * 2 * k} سم²`,
        `${largeArea + smallArea} سم²`,
        `${largeArea + 10} سم²`,
      ],
      'سم²'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'التشابه والنسبة بين المساحات',
      difficulty: 'hard',
      prompt: `مضلعان متشابهان معامل التشابه بين أطوال أضلاعهما يساوي ${k}. إذا كانت مساحة الأصغر ${smallArea} سم²، فما مساحة الأكبر؟`,
      options,
      correctIndex,
      explanation: `النسبة بين المساحتين تساوي مربع معامل التشابه (${k}² = ${k * k}). إذن مساحة الأكبر = ${smallArea} × ${k * k} = ${largeArea} سم².`,
      shortcut: 'للمساحات ربّع معامل التشابه، وللمحيط اضرب فيه مباشرة.',
    };
  }

  if (kind === 6) {
    // Multi-step linear equation with variable on both sides
    const x = randInt(rng, 1, 15);
    const a = randInt(rng, 4, 10);
    const c = randInt(rng, 1, a - 1);
    const b = randInt(rng, 2, 18);
    const d = (a - c) * x + b;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      String(x),
      buildNumericDistractors(x, '', [1, -1, 2, -2, 3, -3])
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'رياضيات',
      skillTag: 'المعادلات متعددة الخطوات',
      difficulty: 'easy',
      prompt: `حل المعادلة: ${a}س + ${b} = ${c}س + ${d}`,
      options,
      correctIndex,
      explanation: `نطرح ${c}س من الطرفين: ${a - c}س + ${b} = ${d}، ثم نطرح ${b}: ${a - c}س = ${d - b}، إذن س = ${x}.`,
      shortcut: 'اجمع المتغيرات في طرف والأعداد في الطرف الآخر.',
    };
  }

  // kind === 7: Permutations / Combinations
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
    section: 'رياضيات',
    skillTag: isPerm ? 'التباديل' : 'التوافيق',
    difficulty: 'hard',
    prompt: isPerm
      ? `بكم طريقة يمكن اختيار ${r} طلاب من بين ${n} طلاب لتولي مناصب مرتبة (رئيس، نائب${r === 3 ? '، أمين سر' : ''})؟`
      : `بكم طريقة يمكن تكوين لجنة غير مرتبة من ${r} طلاب يُختارون من بين ${n} طلاب؟`,
    options,
    correctIndex,
    explanation: isPerm
      ? `الترتيب مهم لذا نستخدم التباديل: ل(${n}، ${r}) = ${ans}.`
      : `الترتيب غير مهم لذا نستخدم التوافيق: ق(${n}، ${r}) = ${ans}.`,
    shortcut: isPerm ? 'الترتيب مهم ← تباديل (ن ر).' : 'الترتيب غير مهم ← توافيق.',
  };
}

function buildNafisScience(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  const kind = idx % 6;

  if (kind === 0) {
    // Acceleration or Newton F = m*a
    if (rng() > 0.5) {
      const m = randInt(rng, 2, 25);
      const a = randInt(rng, 2, 9);
      const F = m * a;
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${F} نيوتن`,
        buildNumericDistractors(F, 'نيوتن', [m, -m, a, 10, -10, 5]),
        'نيوتن'
      );
      return {
        id: qId,
        track: 'nafis_g9',
        section: 'علوم',
        skillTag: 'قانون نيوتن الثاني',
        difficulty: 'easy',
        prompt: `جسم كتلته ${m} كجم يتسارع بمعدل ${a} م/ث². ما مقدار القوة المحصلة المؤثرة فيه؟`,
        options,
        correctIndex,
        explanation: `القوة المحصلة = الكتلة × التسارع = ${m} × ${a} = ${F} نيوتن.`,
        shortcut: 'F = m × a.',
      };
    }
    const v0 = randInt(rng, 0, 10);
    const a = randInt(rng, 2, 6);
    const t = randInt(rng, 2, 8);
    const v1 = v0 + a * t;
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${a} م/ث²`,
      buildNumericDistractors(a, 'م/ث²', [1, -1, 2, -2, 3, 4]),
      'م/ث²'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم',
      skillTag: 'الحركة والتسارع',
      difficulty: 'medium',
      prompt: `تغيرت سرعة جسم من ${v0} م/ث إلى ${v1} م/ث خلال ${t} ثوانٍ. ما مقدار تسارعه؟`,
      options,
      correctIndex,
      explanation: `التسارع = (السرعة النهائية - الابتدائية) ÷ الزمن = (${v1} - ${v0}) ÷ ${t} = ${a} م/ث².`,
      shortcut: 'a = (v₂ - v₁) ÷ t.',
    };
  }

  if (kind === 1) {
    // Atomic structure (protons / neutrons / mass number)
    const el = pickOne(rng, ELEMENTS);
    const A = el.Z + el.N;
    const askNeutrons = rng() > 0.4;
    if (askNeutrons) {
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${el.N} نيوترون`,
        buildNumericDistractors(el.N, 'نيوترون', [1, -1, 2, el.Z === el.N ? 3 : el.Z - el.N, A - el.N]),
        'نيوترون'
      );
      return {
        id: qId,
        track: 'nafis_g9',
        section: 'علوم',
        skillTag: 'تركيب الذرة والنظائر',
        difficulty: 'easy',
        prompt: `ذرة ${el.name} (${el.sym}) عددها الذري ${el.Z} وعددها الكتلي ${A}. كم عدد النيوترونات في نواتها؟`,
        options,
        correctIndex,
        explanation: `عدد النيوترونات = العدد الكتلي - العدد الذري = ${A} - ${el.Z} = ${el.N}.`,
        shortcut: 'النيوترونات = الكتلي - الذري.',
      };
    }
    const { options, correctIndex } = finalizeFourOptions(rng, el.group, [
      'فلز قلوي',
      'لافلز',
      'غاز نبيل',
      'هالوجين',
      'فلز انتقالي',
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم',
      skillTag: 'الجدول الدوري',
      difficulty: 'medium',
      prompt: `إلى أي فئة في الجدول الدوري ينتمي عنصر ${el.name} (${el.sym})؟`,
      options,
      correctIndex,
      explanation: `عنصر ${el.name} (${el.sym}) عدده الذري ${el.Z} ويُصنَّف ضمن (${el.group}).`,
      shortcut: 'احفظ المجموعات الرئيسة: الأولى قلوية، الـ17 هالوجينات، الـ18 غازات نبيلة.',
    };
  }

  if (kind === 2) {
    // Ohm's law or electric power
    const I = randInt(rng, 2, 10);
    const R = randInt(rng, 3, 20);
    const V = I * R;
    const askP = rng() > 0.55;
    if (askP) {
      const P = V * I;
      const { options, correctIndex } = finalizeFourOptions(
        rng,
        `${P} واط`,
        buildNumericDistractors(P, 'واط', [V - P, I * 5, 10, -10, 20, 15]),
        'واط'
      );
      return {
        id: qId,
        track: 'nafis_g9',
        section: 'علوم',
        skillTag: 'القدرة الكهربائية',
        difficulty: 'medium',
        prompt: `جهاز كهربائي يعمل بفرق جهد ${V} فولت ويمر به تيار شدته ${I} أمبير. ما مقدار قدرته الكهربائية؟`,
        options,
        correctIndex,
        explanation: `القدرة الكهربائية = الجهد × شدة التيار = ${V} × ${I} = ${P} واط.`,
        shortcut: 'P = V × I.',
      };
    }
    const { options, correctIndex } = finalizeFourOptions(
      rng,
      `${V} فولت`,
      buildNumericDistractors(V, 'فولت', [I, -I, R, 5, -5, 10]),
      'فولت'
    );
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم',
      skillTag: 'قانون أوم والدوائر',
      difficulty: 'easy',
      prompt: `مقاومة كهربائية مقدارها ${R} أوم يمر فيها تيار شدته ${I} أمبير. ما فرق الجهد بين طرفيها؟`,
      options,
      correctIndex,
      explanation: `بقانون أوم: الجهد = التيار × المقاومة = ${I} × ${R} = ${V} فولت.`,
      shortcut: 'V = I × R.',
    };
  }

  if (kind === 3) {
    // pH scale
    const ph = randInt(rng, 1, 14);
    const kindAr = ph < 7 ? 'حمضي' : ph === 7 ? 'متعادل' : 'قاعدي';
    const { options, correctIndex } = finalizeFourOptions(rng, kindAr, [
      'حمضي',
      'متعادل',
      'قاعدي',
      'غاز نبيل',
    ]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم',
      skillTag: 'الأحماض والقواعد ومقياس pH',
      difficulty: 'easy',
      prompt: `محلول قياس رقمه الهيدروجيني (pH) يساوي ${ph}. كيف يُصنّف هذا المحلول؟`,
      options,
      correctIndex,
      explanation: `أقل من 7 حمضي، يساوي 7 متعادل، وأكبر من 7 قاعدي. إذن pH = ${ph} محلول ${kindAr}.`,
      shortcut: 'pH < 7 حمضي · pH = 7 متعادل · pH > 7 قاعدي.',
    };
  }

  if (kind === 4) {
    // Mendelian Genetics Punnett square
    const crosses: Array<{ p1: string; p2: string; q: string; a: string; d: [string, string, string]; why: string }> = [
      {
        p1: 'TT',
        p2: 'tt',
        q: 'نسبة الأبناء أصحاب الصفة السائدة',
        a: '100% (جميعهم Tt)',
        d: ['50%', '75%', '25%'],
        why: 'كل مشيج من الأول (T) يجتمع مع (t) من الثاني فينتج 100% هجين سائد (Tt).',
      },
      {
        p1: 'Tt',
        p2: 'Tt',
        q: 'نسبة الأبناء أصحاب الصفة المتنحية (tt)',
        a: '25%',
        d: ['50%', '75%', '0%'],
        why: 'مربع بانيت يعطي: TT, Tt, Tt, tt — أي 1 من 4 = 25% متنحٍ.',
      },
      {
        p1: 'Tt',
        p2: 'tt',
        q: 'نسبة الأبناء أصحاب الصفة السائدة (Tt)',
        a: '50%',
        d: ['25%', '75%', '100%'],
        why: 'النواتج: Tt, Tt, tt, tt — أي 50% سائد هجين و50% متنحٍ.',
      },
      {
        p1: 'Tt',
        p2: 'Tt',
        q: 'النسبة المظهرية للأبناء (سائد : متنحٍ)',
        a: '3 : 1',
        d: ['1 : 1', '1 : 3', '2 : 2'],
        why: 'ثلاثة طرز تحمل الصفة السائدة (TT, Tt, Tt) مقابل طراز واحد متنحٍ (tt).',
      },
    ];
    const cr = pickOne(rng, crosses);
    const { options, correctIndex } = finalizeFourOptions(rng, cr.a, [...cr.d]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'علوم',
      skillTag: 'الوراثة المندلية ومربع بانيت',
      difficulty: 'medium',
      prompt: `عند تهجين فردين طرازهما الجيني (${cr.p1} × ${cr.p2})، ما ${cr.q}؟`,
      options,
      correctIndex,
      explanation: cr.why,
      shortcut: 'ارسم مربع بانيت 2×2 بسرعة لتفادي أخطاء النسب.',
    };
  }

  // kind === 5: Core Grade 9 Science Concepts
  const item = pickOne(rng, SCIENCE_CONCEPTS);
  const { options, correctIndex } = finalizeFourOptions(rng, item.a, [...item.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'علوم',
    skillTag: item.tag,
    difficulty: 'medium',
    prompt: item.q,
    options,
    correctIndex,
    explanation: item.why,
    shortcut: item.tip,
  };
}

function buildNafisReading(idx: number, qId: string, rng: () => number): GeneratedExamQuestion {
  if (idx % 2 === 0) {
    // Reading Comprehension passage
    const p = pickOne(rng, G9_PASSAGES);
    const pq = pickOne(rng, p.qs);
    const { options, correctIndex } = finalizeFourOptions(rng, pq.a, [...pq.d]);
    return {
      id: qId,
      track: 'nafis_g9',
      section: 'قراءة ولغتي',
      skillTag: pq.skill,
      difficulty: 'medium',
      passage: `${p.title}: ${p.text}`,
      prompt: pq.q,
      options,
      correctIndex,
      explanation: pq.why,
      shortcut: 'حدد الكلمة المفتاحية في السؤال ثم طابقها مع الجملة المقابلة في النص.',
    };
  }
  // Grammar / Spelling / Morphology / Rhetoric for Grade 9
  const s = pickOne(rng, G9_ARABIC_SKILLS);
  const { options, correctIndex } = finalizeFourOptions(rng, s.a, [...s.d]);
  return {
    id: qId,
    track: 'nafis_g9',
    section: 'قراءة ولغتي',
    skillTag: s.tag,
    difficulty: 'medium',
    prompt: s.q,
    options,
    correctIndex,
    explanation: s.why,
    shortcut: s.tip,
  };
}

/** Generates a single deterministic Nafis Grade 9 question for index 0..49999. */
export function getNafisG9QuestionByIndex(
  indexZeroBased: number,
  focus: 'all' | 'math' | 'science' | 'reading' = 'all'
): GeneratedExamQuestion {
  const safeIdx = ((Math.trunc(indexZeroBased) % BANK_TOTAL_PER_TRACK) + BANK_TOTAL_PER_TRACK) % BANK_TOTAL_PER_TRACK;
  const qId = formatQId('N9', safeIdx);
  const rng = makeRng(safeIdx * 6997 + 224737);
  const mode =
    focus === 'math'
      ? 0
      : focus === 'science'
        ? 1
        : focus === 'reading'
          ? 2
          : safeIdx % 3;

  if (mode === 0) return buildNafisMath(Math.floor(safeIdx / 3), qId, rng);
  if (mode === 1) return buildNafisScience(Math.floor(safeIdx / 3), qId, rng);
  return buildNafisReading(Math.floor(safeIdx / 3), qId, rng);
}

/** Generates a batch of unique unseen Nafis Grade 9 questions starting from cursor. */
export function drawNafisG9Batch(
  startCursor: number,
  salt: number,
  count: number,
  focus: 'all' | 'math' | 'science' | 'reading' = 'all'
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
    const q = getNafisG9QuestionByIndex(permuted, focus);
    cursor = (cursor + 1) % BANK_TOTAL_PER_TRACK;
    const key = `${q.prompt}|${q.passage || ''}`;
    if (seenPrompts.has(key) && attempts < maxAttempts - safeCount) continue;
    seenPrompts.add(key);
    questions.push(q);
  }
  return { questions, nextCursor: cursor };
}
