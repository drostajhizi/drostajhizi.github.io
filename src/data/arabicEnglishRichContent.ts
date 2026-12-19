export interface ExpressionTemplate {
  id: string;
  typeAr: string;
  summaryAr: string;
  structureAr: string[];
  startersAr: string[];
  sampleAr: string;
}

export interface CalligraphyStyle {
  id: string;
  nameAr: string;
  nameEn: string;
  fontFamily: string;
  originAr: string;
  traitsAr: string;
  usesAr: string;
}

export interface IrabExample {
  sentenceAr: string;
  categoryAr: string;
  breakdown: Array<{ word: string; role: string }>;
}

export interface SpellingRule {
  titleAr: string;
  ruleAr: string;
  examplesAr: string;
}

export interface VocabPack {
  id: string;
  titleAr: string;
  titleEn: string;
  items: Array<{
    word: string;
    pos: string;
    meaningAr: string;
    example: string;
  }>;
}

export interface SentenceFrameGroup {
  id: string;
  titleAr: string;
  titleEn: string;
  frames: Array<{
    pattern: string;
    usageAr: string;
    example: string;
  }>;
}

export const ARABIC_IRAB_BANK: IrabExample[] = [
  {
    sentenceAr: 'العِلمُ نورٌ يُضيءُ الطريقَ.',
    categoryAr: 'جملة اسمية + جملة فعلية في محل رفع نعت',
    breakdown: [
      { word: 'العِلمُ', role: 'مبتدأ مرفوع وعلامة رفعه الضمة الظاهرة على آخره.' },
      { word: 'نورٌ', role: 'خبر مرفوع وعلامة رفعه الضمة الظاهرة على آخره.' },
      { word: 'يُضيءُ', role: 'فعل مضارع مرفوع بالضمة، والفاعل ضمير مستتر تقديره (هو).' },
      { word: 'الطريقَ', role: 'مفعول به منصوب وعلامة نصبه الفتحة الظاهرة على آخره.' },
    ],
  },
  {
    sentenceAr: 'كانَ الطالبُ مُجتهدًا في دُروسِهِ.',
    categoryAr: 'الأفعال الناسخة (كان وأخواتها)',
    breakdown: [
      { word: 'كانَ', role: 'فعل ماضٍ ناسخ مبني على الفتح.' },
      { word: 'الطالبُ', role: 'اسم كان مرفوع وعلامة رفعه الضمة الظاهرة.' },
      { word: 'مُجتهدًا', role: 'خبر كان منصوب وعلامة نصبه الفتحة الظاهرة.' },
      { word: 'في دُروسِهِ', role: 'جار ومجرور، والهاء ضمير متصل مبني في محل جر مضاف إليه.' },
    ],
  },
  {
    sentenceAr: 'إنَّ الصَّبرَ مِفتاحُ الفَرَجِ.',
    categoryAr: 'الحروف الناسخة (إنّ وأخواتها)',
    breakdown: [
      { word: 'إنَّ', role: 'حرف توكيد ونصب مبني على الفتح.' },
      { word: 'الصَّبرَ', role: 'اسم إنَّ منصوب وعلامة نصبه الفتحة الظاهرة.' },
      { word: 'مِفتاحُ', role: 'خبر إنَّ مرفوع بالضمة وهو مضاف.' },
      { word: 'الفَرَجِ', role: 'مضاف إليه مجرور وعلامة جره الكسرة الظاهرة.' },
    ],
  },
  {
    sentenceAr: 'قرأتُ القصةَ مُستمتعًا بأحداثِها.',
    categoryAr: 'تاء الفاعل + الحال المفردة',
    breakdown: [
      { word: 'قرأتُ', role: 'فعل ماضٍ مبني على السكون، والتاء ضمير متصل في محل رفع فاعل.' },
      { word: 'القصةَ', role: 'مفعول به منصوب وعلامة نصبه الفتحة الظاهرة.' },
      { word: 'مُستمتعًا', role: 'حال منصوبة وعلامة نصبها الفتحة الظاهرة على آخرها.' },
      { word: 'بأحداثِها', role: 'الباء حرف جر، وأحداث اسم مجرور بالكسرة، و(ها) مضاف إليه.' },
    ],
  },
  {
    sentenceAr: 'لمْ يُهملِ المُعلمُ واجبَهُ.',
    categoryAr: 'جزم الفعل المضارع',
    breakdown: [
      { word: 'لمْ', role: 'حرف نفي وجزم وقلب مبني على السكون.' },
      { word: 'يُهملِ', role: 'فعل مضارع مجزوم بـ (لم) وعلامة جزمه السكون، وحُرّك بالكسر منعاً لالتقاء الساكنين.' },
      { word: 'المُعلمُ', role: 'فاعل مرفوع وعلامة رفعه الضمة الظاهرة.' },
      { word: 'واجبَهُ', role: 'مفعول به منصوب بالفتحة، والهاء مضاف إليه.' },
    ],
  },
];

export const ARABIC_EXPRESSION_TEMPLATES: ExpressionTemplate[] = [
  {
    id: 'exp-article',
    typeAr: 'المقال (العلمي أو الاجتماعي)',
    summaryAr: 'عرض فكرة أو قضية بأسلوب منطقي متسلسل مع شواهد وأدلة.',
    structureAr: [
      'العنوان: جذّاب وواضح ومرتبط بالموضوع.',
      'المقدمة: تمهيد مشوّق + طرح الفكرة الرئيسة أو السؤال المحوري.',
      'العرض: فقرتان أو ثلاث فقرات، كل فقرة تتناول فكرة فرعية مع مثال أو شاهد.',
      'الخاتمة: تلخيص لأهم النتائج + توصية أو نظرة مستقبلية مؤثرة.',
    ],
    startersAr: ['ممّا لا شكّ فيه أنّ...', 'من هذا المنطلق...', 'وعلى صعيدٍ آخر...', 'وفي الختام يتّضح لنا...'],
    sampleAr: 'العنوان: القراءة بوابة المعرفة\nالمقدمة: تعدُّ القراءةُ غذاءَ العقل وركيزةً أساسية لبناء المجتمعات الواعية...\nالعرض: أوّلاً، تُوسّع القراءةُ مداركَ الإنسان وتُثري حصيلتَه اللغوية...\nالخاتمة: لذا ينبغي أن نجعلَ للكتاب نصيباً يومياً في حياتنا.',
  },
  {
    id: 'exp-letter',
    typeAr: 'الرسالة الرسمية والطلب',
    summaryAr: 'مراسلة موجّهة لجهة رسمية أو مدير مدرسة بلغة مهذبة ومختصرة.',
    structureAr: [
      'البسملة والتاريخ والمكان.',
      'المرسل إليه مع اللقب المناسب (سعادة / الأستاذ الفاضل).',
      'التحية الافتتاحية (السلام عليكم ورحمة الله وبركاته، وبعد:).',
      'نص الرسالة: تحديد الغرض بوضوح واختصار.',
      'الخاتمة والتوقيع (وتفضّلوا بقبول فائق الاحترام والتقدير).',
    ],
    startersAr: ['يسعدني أن أرفع إليكم...', 'أرجو التكرم بالموافقة على...', 'شاكرين لكم حسن تعاونكم...'],
    sampleAr: 'بسم الله الرحمن الرحيم\nسعادة مدير المدرسة حفظه الله\nالسلام عليكم ورحمة الله وبركاته، وبعد:\nأرجو التكرم بالموافقة على تنظيم نشاطٍ قرائي أسبوعي في المكتبة المدرسية...\nوتفضلوا بقبول خالص التقدير.',
  },
  {
    id: 'exp-story',
    typeAr: 'القصة القصيرة',
    summaryAr: 'سرد حدث مشوق بعناصره الفنية الكاملة.',
    structureAr: [
      'الزمان والمكان والشخصيات.',
      'البداية الهادئة وتمهيد المشهد.',
      'العُقدة / المشكلة (نقطة التحول).',
      'الأحداث المتصاعدة والصراع.',
      'الحل والخاتمة والمغزى المستفاد.',
    ],
    startersAr: ['في صباحٍ هادئ...', 'لم تمضِ دقائق حتى...', 'وعندها أدرك أن...', 'وهكذا تعلّم درساً لا يُنسى...'],
    sampleAr: 'في مساءٍ ممطرٍ كان خالدٌ عائدًا من المكتبة، فلاحظَ محفظةً ملقاةً قرب الرصيف...',
  },
  {
    id: 'exp-desc',
    typeAr: 'الوصف الأدبي (مشهد أو شخصية)',
    summaryAr: 'رسم صورة حيّة للموصوف باستخدام الحواس والصور البلاغية.',
    structureAr: [
      'وصف عام يحدد المشهد أو الشخصية.',
      'تفاصيل حسية (الألوان، الأصوات، الروائح، الملامح).',
      'تشبيهات واستعارات لطيفة تضفي جمالاً.',
      'الانطباع الشعوري للكاتب تجاه الموصوف.',
    ],
    startersAr: ['تراءى أمام عينيّ...', 'كأنّه لوحةٌ فنية...', 'يفوح من أرجائه...', 'يترك في النفس أثراً...'],
    sampleAr: 'امتدت الحديقةُ بساطاً أخضر تتناثر فوقه أزهارٌ كأنها نجومٌ صغيرة تبتسم للصباح...',
  },
  {
    id: 'exp-report',
    typeAr: 'التقرير والتلخيص',
    summaryAr: 'نقل وقائع محددة بدقة وموضوعية أو اختصار نص طويل في أفكاره الأساسية.',
    structureAr: [
      'تحديد الهدف أو موضوع التقرير وتاريخه.',
      'عرض الحقائق والخطوات أو النتائج بنقاط واضحة.',
      'الملاحظات والمقترحات العملية.',
      'التلخيص: حذف التكرار والأمثلة الزائدة مع الإبقاء على المعنى الأصلي.',
    ],
    startersAr: ['يهدف هذا التقرير إلى...', 'وقد تم تنفيذ الأنشطة التالية...', 'أبرز ما يُوصى به...'],
    sampleAr: 'يُعدُّ التقرير عرضاً موضوعياً يُبرز ما أُنجز، مدعوماً بالتواريخ والأرقام والنتائج القابلة للقياس.',
  },
];

export const ARABIC_SPELLING_RULES: SpellingRule[] = [
  { titleAr: 'همزة الوصل والقطع', ruleAr: 'ندخل الواو أو الفاء قبل الكلمة؛ إن نُطقت الهمزة فهي قطع (أَ/إِ/أُ)، وإن اختفت نطقاً فهي وصل (ا).', examplesAr: 'وَأحمد (قطع) · وَاستغفرَ (وصل) · فَاكتب (وصل) · وَإلى (قطع)' },
  { titleAr: 'الهمزة المتوسطة', ruleAr: 'أقوى الحركات: الكسرة (ئ) > الضمة (ؤ) > الفتحة (أ) > السكون (ء). تكتب الهمزة على حرف يناسب أقوى الحركتين (حركتها وحركة ما قبلها).', examplesAr: 'سُئِل (كسر) · مُؤْمن (ضم) · سَأَل (فتح) · قراءة (مفتوحة بعد ألف مد)' },
  { titleAr: 'الهمزة المتطرفة', ruleAr: 'تعتمد فقط على حركة الحرف الذي قبلها: كسرة (ئ)، ضمة (ؤ)، فتحة (أ)، سكون أو مد (ء على السطر).', examplesAr: 'شاطئ · لؤلؤ · بدأ · سماء · جزء · بطء' },
  { titleAr: 'الألف اللينة في الأفعال والأسماء', ruleAr: 'في الثلاثي نردها لأصلها بالمضارع أو المصدر: أصلها واو (ا)، أصلها ياء (ى). وفي غير الثلاثي تُكتب (ى) إلا إذا سبقتها ياء فتُكتب (ا).', examplesAr: 'دعا (يدعو) · رمى (يرمي) · مستشفى · دنيا / قضايا' },
  { titleAr: 'التاء المربوطة والمفتوحة والهاء', ruleAr: 'المربوطة (ة) تنطق هاءً عند الوقف وتاءً عند الوصل. المفتوحة (ت) تنطق تاءً دائماً. الهاء (هـ) تنطق هاءً في الوقف والوصل.', examplesAr: 'مدرسةٌ (ة) · بيتٌ / معلماتٌ (ت) · وجهٌ / مياهٌ (هـ)' },
  { titleAr: 'علامات الترقيم الأساسية', ruleAr: 'الفاصلة (،) بين الجمل المترابطة، المنقوطة (؛) للسبب والنتيجة، النقطتان (:) بعد القول أو قبل التعداد، النقطة (.) نهاية المعنى، الاستفهام (؟)، التعجب (!).', examplesAr: 'ذاكرْ بجدٍّ؛ لتنجحَ. قال المعلمُ: «العلمُ نورٌ».' },
];

export const ARABIC_CALLIGRAPHY_STYLES: CalligraphyStyle[] = [
  {
    id: 'naskh',
    nameAr: 'خط النسخ',
    nameEn: 'Naskh',
    fontFamily: '"Amiri", "Noto Naskh Arabic", serif',
    originAr: 'ازدهر على يد ابن مقلة وابن البواب، وسُمّي بالنسخ لاستخدامه في نسخ الكتب.',
    traitsAr: 'واضح، متوازن، مرن في التشكيل، وسهل القراءة على جميع الأعمار.',
    usesAr: 'كتابة المصحف الشريف، الكتب المدرسية، الصحف والمواقع الإلكترونية.',
  },
  {
    id: 'ruqaa',
    nameAr: 'خط الرقعة',
    nameEn: 'Ruq’ah',
    fontFamily: '"Aref Ruqaa", serif',
    originAr: 'تطور في العصر العثماني ليكون أسرع خط عربي في الكتابة اليومية.',
    traitsAr: 'حروف قصيرة ومستقيمة غالباً، نقاطه شرطات، ولا يحتاج إلى زخرفة كثيرة.',
    usesAr: 'الكتابة اليدوية اليومية، المذكرات السريعة، التوقيعات وبعض العناوين.',
  },
  {
    id: 'kufi',
    nameAr: 'الخط الكوفي',
    nameEn: 'Kufic',
    fontFamily: '"Reem Kufi", sans-serif',
    originAr: 'أقدم الخطوط العربية المنظمة، نشأ في الكوفة بالعراق وانتشر في العمارة الإسلامية.',
    traitsAr: 'هندسي بزوايا حادة وخطوط مستقيمة ومنتظمة تمنحه هيبة زخرفية.',
    usesAr: 'الزخارف المعمارية، الشعارات الحديثة، العناوين الكبرى وتصميم الهويات.',
  },
  {
    id: 'thuluth',
    nameAr: 'خط الثلث (النمط الكلاسيكي)',
    nameEn: 'Thuluth / Classical Display',
    fontFamily: '"Amiri", serif',
    originAr: 'يُعدُّ «أمَّ الخطوط العربية» لصعوبته وجمال نسبه المتناسقة.',
    traitsAr: 'حروف طويلة ومقوّسة، مرونة عالية في التركيب، وإيقاع فني متماسك.',
    usesAr: 'تزيين المساجد، عناوين السور، لوحات الخط العربي الرسمية.',
  },
  {
    id: 'lateef',
    nameAr: 'الخط الديواني واللين',
    nameEn: 'Classic Flowing / Diwani-inspired',
    fontFamily: '"Lateef", serif',
    originAr: 'ارتبط بدواوين السلاطين والمراسلات الرسمية الفاخرة لمرونة منحنياته.',
    traitsAr: 'انحناءات انسيابية متصلة وأطراف رشيقة تمنح النص مظهراً احتفالياً.',
    usesAr: 'شهادات التقدير، الدعوات الرسمية، المخطوطات واللوحات الفنية.',
  },
  {
    id: 'modern',
    nameAr: 'الخط الحديث (التقني)',
    nameEn: 'Modern Geometric Arabic',
    fontFamily: '"Cairo", sans-serif',
    originAr: 'تطور مع الطباعة الرقمية الحديثة ليوازن بين الجمال العربي ووضوح الشاشات.',
    traitsAr: 'متناسق السماكة، واضح على الهواتف الصغيرة والشاشات عالية الدقة.',
    usesAr: 'التطبيقات التعليمية، واجهات المواقع، العروض التقديمية والإنفوجرافيك.',
  },
];

export const ENGLISH_VOCAB_PACKS: VocabPack[] = [
  {
    id: 'voc-academic',
    titleAr: 'المفردات الأكاديمية (STEP & IELTS)',
    titleEn: 'Academic Core Vocabulary',
    items: [
      { word: 'analyze', pos: 'v.', meaningAr: 'يحلّل', example: 'Scientists analyze the data carefully.' },
      { word: 'significant', pos: 'adj.', meaningAr: 'مهم / ذو دلالة واضحة', example: 'There was a significant rise in scores.' },
      { word: 'approach', pos: 'n./v.', meaningAr: 'منهج / يقترب', example: 'We need a practical approach to learning.' },
      { word: 'establish', pos: 'v.', meaningAr: 'يؤسس / يُثبت', example: 'The school established a new science lab.' },
      { word: 'evaluate', pos: 'v.', meaningAr: 'يُقيّم', example: 'Teachers evaluate essays using a rubric.' },
      { word: 'consequence', pos: 'n.', meaningAr: 'نتيجة / عاقبة', example: 'Every decision has a consequence.' },
      { word: 'maintain', pos: 'v.', meaningAr: 'يحافظ على', example: 'Regular revision helps maintain high grades.' },
      { word: 'benefit', pos: 'n./v.', meaningAr: 'فائدة / يستفيد', example: 'Reading daily benefits your vocabulary.' },
    ],
  },
  {
    id: 'voc-science',
    titleAr: 'العلوم والتقنية',
    titleEn: 'Science & Technology',
    items: [
      { word: 'hypothesis', pos: 'n.', meaningAr: 'فرضية علمية', example: 'We tested our hypothesis in the lab.' },
      { word: 'experiment', pos: 'n.', meaningAr: 'تجربة', example: 'The chemistry experiment succeeded.' },
      { word: 'renewable', pos: 'adj.', meaningAr: 'متجدد (مثل الطاقة)', example: 'Solar power is a renewable energy source.' },
      { word: 'evidence', pos: 'n.', meaningAr: 'دليل', example: 'Strong evidence supports the conclusion.' },
      { word: 'device', pos: 'n.', meaningAr: 'جهاز', example: 'This device measures temperature accurately.' },
      { word: 'efficient', pos: 'adj.', meaningAr: 'كفء / فعّال', example: 'LED bulbs are more energy efficient.' },
    ],
  },
  {
    id: 'voc-phrasal',
    titleAr: 'الأفعال المركبة (Phrasal Verbs)',
    titleEn: 'Essential Phrasal Verbs',
    items: [
      { word: 'figure out', pos: 'phr. v.', meaningAr: 'يكتشف / يفهم حلاً', example: 'I finally figured out the math problem.' },
      { word: 'give up', pos: 'phr. v.', meaningAr: 'يستسلم', example: 'Never give up when a question feels hard.' },
      { word: 'look up', pos: 'phr. v.', meaningAr: 'يبحث عن معنى كلمة/معلومة', example: 'Look up unfamiliar words in a dictionary.' },
      { word: 'carry out', pos: 'phr. v.', meaningAr: 'ينفذ (بحثاً/تجربة)', example: 'They carried out a field study.' },
      { word: 'come across', pos: 'phr. v.', meaningAr: 'يصادف', example: 'I came across a great study tip today.' },
      { word: 'put off', pos: 'phr. v.', meaningAr: 'يؤجّل', example: 'Do not put off your exam preparation.' },
    ],
  },
  {
    id: 'voc-synonyms',
    titleAr: 'مترادفات ومضادات متكررة',
    titleEn: 'High-Frequency Synonyms & Antonyms',
    items: [
      { word: 'expand ↔ shrink', pos: 'pair', meaningAr: 'يتوسع ↔ ينكمش', example: 'Metals expand when heated.' },
      { word: 'increase ↔ decrease', pos: 'pair', meaningAr: 'يزداد ↔ ينخفض', example: 'Sales increased by 15%.' },
      { word: 'essential = crucial', pos: 'syn.', meaningAr: 'ضروري / حاسم', example: 'Sleep is crucial for memory.' },
      { word: 'rapid = swift', pos: 'syn.', meaningAr: 'سريع', example: 'We saw rapid progress this term.' },
      { word: 'temporary ↔ permanent', pos: 'pair', meaningAr: 'مؤقت ↔ دائم', example: 'This is a temporary change.' },
      { word: 'accurate ↔ vague', pos: 'pair', meaningAr: 'دقيق ↔ غامض', example: 'Use accurate numbers in reports.' },
    ],
  },
];

export const ENGLISH_SENTENCE_FRAMES: SentenceFrameGroup[] = [
  {
    id: 'fr-opinion',
    titleAr: 'التعبير عن الرأي (Giving Opinions)',
    titleEn: 'Giving Opinions',
    frames: [
      { pattern: 'In my view, [topic] is essential because [reason].', usageAr: 'تقديم رأي واضح مدعوم بالسبب', example: 'In my view, daily practice is essential because it builds lasting confidence.' },
      { pattern: 'I strongly believe that [claim], as shown by [evidence].', usageAr: 'دعم رأيك بدليل أو مثال', example: 'I strongly believe that reading improves writing, as shown by top exam scores.' },
      { pattern: 'From an educational perspective, [idea] offers [benefit].', usageAr: 'صياغة أكاديمية راقية لمقالات STEP/IELTS', example: 'From an educational perspective, group study offers stronger problem solving.' },
    ],
  },
  {
    id: 'fr-compare',
    titleAr: 'المقارنة والتباين (Compare & Contrast)',
    titleEn: 'Compare & Contrast',
    frames: [
      { pattern: 'While [A] focuses on [X], [B] emphasizes [Y].', usageAr: 'المقارنة بين فكرتين في جملة واحدة متماسكة', example: 'While physics focuses on forces, chemistry emphasizes matter and reactions.' },
      { pattern: 'Compared to [A], [B] is significantly more [adjective].', usageAr: 'إبراز التفوق أو الفرق الكمي', example: 'Compared to memorizing alone, active recall is significantly more effective.' },
      { pattern: 'Both [A] and [B] share [similarity], yet they differ in [difference].', usageAr: 'جمع التشابه والاختلاف بدقة', example: 'Both mitosis and meiosis divide cells, yet they differ in final chromosome count.' },
    ],
  },
  {
    id: 'fr-cause',
    titleAr: 'السبب والنتيجة (Cause & Effect)',
    titleEn: 'Cause & Effect',
    frames: [
      { pattern: 'Due to [cause], [result] occurred.', usageAr: 'ربط السبب بالنتيجة رسمياً', example: 'Due to consistent preparation, her test score rose sharply.' },
      { pattern: '[Action] leads to [outcome], which in turn affects [factor].', usageAr: 'شرح سلسلة تأثيرات علمية أو اجتماعية', example: 'Regular revision leads to stronger recall, which in turn boosts exam speed.' },
      { pattern: 'As a consequence of [cause], it is necessary to [solution].', usageAr: 'تقديم توصية منطقية', example: 'As a consequence of pollution, it is necessary to invest in clean energy.' },
    ],
  },
  {
    id: 'fr-email',
    titleAr: 'الرسائل الرسمية والإيميل (Formal Emails)',
    titleEn: 'Formal Emails & Letters',
    frames: [
      { pattern: 'I am writing to inquire about [topic / course / schedule].', usageAr: 'بدء إيميل استفسار رسمي', example: 'I am writing to inquire about the upcoming summer science workshop.' },
      { pattern: 'Could you please provide more details regarding [item]?', usageAr: 'طلب معلومات بأسلوب مهذب', example: 'Could you please provide more details regarding the exam registration?' },
      { pattern: 'Thank you in advance for your time and assistance.', usageAr: 'خاتمة رسمية احترافية', example: 'Thank you in advance for your time and assistance. Best regards,' },
    ],
  },
  {
    id: 'fr-essay',
    titleAr: 'خواتيم المقالات والربط (Transitions & Conclusions)',
    titleEn: 'Transitions & Conclusions',
    frames: [
      { pattern: 'To summarize, [main point 1] and [main point 2] highlight [thesis].', usageAr: 'بدء فقرة الخاتمة', example: 'To summarize, clear planning and daily practice highlight the path to mastery.' },
      { pattern: 'Furthermore, research indicates that [supporting point].', usageAr: 'إضافة دليل جديد', example: 'Furthermore, research indicates that teaching others deepens understanding.' },
      { pattern: 'Although [counterargument], [your main argument] remains true.', usageAr: 'الرد الذكي على الرأي المخالف', example: 'Although online study requires discipline, its flexibility remains a major advantage.' },
    ],
  },
];

export const EARTH_SPACE_CURRICULUM = [
  {
    id: 'es-earth',
    titleAr: 'طبقات الأرض والصخور والصفائح التكتونية',
    titleEn: 'Earth Layers, Rocks & Plate Tectonics',
    summaryAr: 'بنية كوكب الأرض، دورة الصخور، وحركات الصفائح المسببة للزلازل والبراكين.',
    summaryEn: 'Interior structure, rock cycle, and tectonic boundaries.',
    points: [
      { headAr: 'طبقات الأرض الأربع', headEn: 'Four Earth Layers', detailAr: 'القشرة (رقيقة وصلبة)، الستار/الوشاح (صخور ساخنة وشبه منصهرة)، اللب الخارجي (سائل حديد ونيكل)، اللب الداخلي (صلب جداً).', detailEn: 'Crust, Mantle, liquid Outer Core, solid Inner Core.' },
      { headAr: 'أنواع الصخور الثلاثة', headEn: 'Three Rock Types', detailAr: 'نارية (تبرد الصهارة)، رسوبية (تراكم الرواسب وتوجد فيها الأحافير)، متحولة (حرارة وضغط عاليان).', detailEn: 'Igneous, Sedimentary (fossils), and Metamorphic.' },
      { headAr: 'حدود الصفائح التكتونية', headEn: 'Plate Boundaries', detailAr: 'تباعدية (قاع المحيط)، تقاربية (جبال وخنادق)، جانبية/انزلاقية (زلازل قوية).', detailEn: 'Divergent, convergent, and transform boundaries.' },
    ],
  },
  {
    id: 'es-weather',
    titleAr: 'الغلاف الجوي والطقس ودورة الماء',
    titleEn: 'Atmosphere, Weather & Water Cycle',
    summaryAr: 'طبقات الغلاف الجوي، الضغط الجوي، التكاثف والهطول، والعوامل المؤثرة في المناخ.',
    summaryEn: 'Atmospheric layers, pressure, clouds, and hydrological cycle.',
    points: [
      { headAr: 'طبقات الغلاف الجوي', headEn: 'Atmospheric Layers', detailAr: 'التروبوسفير (الطقس)، الستراتوسفير (طبقة الأوزون)، الميزوسفير (احتراق الشهب)، الثيرموسفير، الإكسوسفير.', detailEn: 'Troposphere, Stratosphere (ozone), Mesosphere, Thermosphere, Exosphere.' },
      { headAr: 'دورة الماء في الطبيعة', headEn: 'Water Cycle', detailAr: 'تبخر ← نتح (من النباتات) ← تكاثف (سحب) ← هطول ← جريان سطحي وتسرّب جوفي.', detailEn: 'Evaporation → transpiration → condensation → precipitation → runoff.' },
    ],
  },
  {
    id: 'es-space',
    titleAr: 'المجموعة الشمسية والنجوم وأطوار القمر',
    titleEn: 'Solar System, Stars & Moon Phases',
    summaryAr: 'الكواكب الصخرية والغازية، الفصول الأربعة، الكسوف والخسوف، ووحدات قياس الكون.',
    summaryEn: 'Planets, seasons, eclipses, lunar phases, and cosmic distances.',
    points: [
      { headAr: 'الكواكب بالترتيب من الشمس', headEn: 'Planets in Order', detailAr: 'صخرية داخلية: عطارد، الزهرة، الأرض، المريخ. غازية/جليدية خارجية: المشتري، زحل، أورانوس، نبتون.', detailEn: 'Mercury, Venus, Earth, Mars · Jupiter, Saturn, Uranus, Neptune.' },
      { headAr: 'سبب الفصول الأربعة وأطوار القمر', headEn: 'Seasons & Moon Phases', detailAr: 'الفصول تحدث بسبب ميل محور الأرض (23.5°) أثناء دورانها حول الشمس. الكسوف يحدث عند المحاق والخسوف عند البدر.', detailEn: 'Axial tilt (23.5°) drives seasons; solar eclipse at new moon, lunar at full moon.' },
    ],
  },
];
