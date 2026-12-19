export interface CurriculumTopic {
  id: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  points: Array<{
    headAr: string;
    headEn: string;
    detailAr: string;
    detailEn: string;
    formula?: string;
  }>;
}

export const PHYSICS_CURRICULUM: CurriculumTopic[] = [
  {
    id: 'phy-mechanics',
    titleAr: 'الميكانيكا والحركة وقوانين نيوتن',
    titleEn: 'Mechanics, Kinematics & Newton Laws',
    summaryAr: 'وصف الحركة في بُعد وبُعدين، السقوط الحر، المقذوفات، وقوانين القوة والاحتكاك.',
    summaryEn: 'Motion in 1D/2D, free fall, projectiles, forces, and friction.',
    points: [
      { headAr: 'معادلات الحركة بتسارع ثابت', headEn: 'Kinematic Equations', detailAr: 'تستخدم عندما يكون التسارع a ثابتاً على خط مستقيم.', detailEn: 'Valid for constant acceleration a.', formula: 'v = v₀ + at | Δx = v₀t + ½at² | v² = v₀² + 2aΔx' },
      { headAr: 'قوانين نيوتن الثلاثة', headEn: 'Newton’s Three Laws', detailAr: 'الأول (القصور الذاتي)، الثاني (القوة = الكتلة × التسارع)، الثالث (لكل فعل رد فعل مساوٍ ومعاكس).', detailEn: 'Inertia, F = ma, and equal/opposite action-reaction pairs.', formula: 'ΣF = m·a | F₁₂ = -F₂₁' },
      { headAr: 'قوة الاحتكاك والوزن', headEn: 'Friction & Weight', detailAr: 'الاحتكاك السكوني أكبر من الحركي عادةً ويعاكس اتجاه الحركة.', detailEn: 'Static friction exceeds kinetic friction and opposes motion.', formula: 'Fg = m·g | fk = μk·FN | fs ≤ μs·FN' },
      { headAr: 'المقذوفات والحركة الدائرية', headEn: 'Projectiles & Circular Motion', detailAr: 'السرعة الأفقية ثابتة بينما الرأسية تتأثر بالجاذبية؛ وفي الدائرية يتجه التسارع للمركز.', detailEn: 'Horizontal velocity stays constant; centripetal acceleration points inward.', formula: 'ac = v²/r | Fc = mv²/r | R = v₀²·sin(2θ)/g' },
    ],
  },
  {
    id: 'phy-energy',
    titleAr: 'الشغل والطاقة والقدرة والزخم',
    titleEn: 'Work, Energy, Power & Momentum',
    summaryAr: 'قوانين الحفظ الأساسية في الفيزياء الكلاسيكية والتصادمات.',
    summaryEn: 'Core conservation laws and collision mechanics.',
    points: [
      { headAr: 'الشغل والقدرة', headEn: 'Work & Power', detailAr: 'الشغل يساوي حاصل الضرب القياسي للقوة في الإزاحة، والقدرة معدل إنجاز الشغل.', detailEn: 'Work is force times displacement; power is work per unit time.', formula: 'W = F·d·cosθ | P = W/t = F·v' },
      { headAr: 'الطاقة الحركية والكامنة وحفظ الطاقة', headEn: 'Kinetic, Potential & Conservation', detailAr: 'الطاقة لا تفنى ولا تستحدث في نظام معزول، بل تتحول بين حركية وكامنة.', detailEn: 'Total mechanical energy is conserved without non-conservative forces.', formula: 'KE = ½mv² | PE = mgh | E = KE + PE' },
      { headAr: 'الدفع والزخم والتصادمات', headEn: 'Impulse, Momentum & Collisions', detailAr: 'الزخم محفوظ في التصادم المرِن وغير المرِن، والطاقة الحركية محفوظة في المرِن فقط.', detailEn: 'Momentum conserved in all isolated collisions; KE conserved in elastic only.', formula: 'p = m·v | J = F·Δt = Δp' },
    ],
  },
  {
    id: 'phy-electricity',
    titleAr: 'الكهرباء والمغناطيسية والدوائر',
    titleEn: 'Electricity, Magnetism & Circuits',
    summaryAr: 'قانون كولوم، المجال الكهربائي، قانون أوم، التوصيل على التوالي والتوازي، والحث الكهرومغناطيسي.',
    summaryEn: 'Coulomb’s law, Ohm’s law, series/parallel circuits, and induction.',
    points: [
      { headAr: 'قانون كولوم والمجال والجهد', headEn: 'Coulomb’s Law & Field', detailAr: 'القوة تتناسب طردياً مع الشحنتين وعكسياً مع مربع المسافة.', detailEn: 'Electrostatic force follows inverse-square law.', formula: 'F = k·|q₁q₂|/r² | E = F/q | V = W/q' },
      { headAr: 'قانون أوم والقدرة الكهربائية', headEn: 'Ohm’s Law & Electrical Power', detailAr: 'التيار يزداد بزيادة الجهد ويقل بزيادة المقاومة.', detailEn: 'Current scales with voltage and inversely with resistance.', formula: 'V = I·R | P = I·V = I²R = V²/R' },
      { headAr: 'التوالي والتوازي', headEn: 'Series vs Parallel', detailAr: 'في التوالي: التيار ثابت والمقاومات تُجمع. في التوازي: الجهد ثابت والمقاومة الكلية أقل من أصغر مقاومة.', detailEn: 'Series shares current; parallel shares voltage.', formula: 'R_series = ΣR | 1/R_par = Σ(1/R)' },
      { headAr: 'القوة المغناطيسية وفاراداي', headEn: 'Magnetic Force & Induction', detailAr: 'تغير التدفق المغناطيسي يولد قوة دافعة كهربائية حثية تعاكس سببها (قانون لنز).', detailEn: 'Changing magnetic flux induces EMF opposing the change.', formula: 'F = qvB·sinθ | F = ILB·sinθ | ε = -N·ΔΦ/Δt' },
    ],
  },
  {
    id: 'phy-waves-optics',
    titleAr: 'الموجات والصوت والضوء والبصريات',
    titleEn: 'Waves, Sound & Optics',
    summaryAr: 'خصائص الموجات، تأثير دوبلر، الانعكاس والانكسار، والمرايا والعدسات.',
    summaryEn: 'Wave speed, Doppler effect, reflection, Snell’s law, mirrors & lenses.',
    points: [
      { headAr: 'معادلة الموجة', headEn: 'Wave Equation', detailAr: 'سرعة الموجة تساوي حاصل ضرب التردد في الطول الموجي.', detailEn: 'Speed equals frequency times wavelength.', formula: 'v = f·λ | f = 1/T' },
      { headAr: 'قانون سنل والانكسار', headEn: 'Snell’s Law', detailAr: 'انحناء الضوء عند انتقاله بين وسطين مختلفين في معامل الانكسار.', detailEn: 'Refraction between media of different indices.', formula: 'n₁·sinθ₁ = n₂·sinθ₂ | n = c/v' },
      { headAr: 'المرايا والعدسات', headEn: 'Mirrors & Lenses', detailAr: 'المعادلة العامة لحساب البُعد البؤري والتكبير.', detailEn: 'Thin lens/mirror equation and magnification.', formula: '1/f = 1/d₀ + 1/dᵢ | m = -dᵢ/d₀ = hᵢ/h₀' },
    ],
  },
  {
    id: 'phy-modern',
    titleAr: 'الحرارة والفيزياء الحديثة والنووية',
    titleEn: 'Thermodynamics, Quantum & Nuclear Physics',
    summaryAr: 'كمية الحرارة، قوانين الديناميكا، الفوتون، التأثير الكهروضوئي، وتكافؤ الكتلة والطاقة.',
    summaryEn: 'Heat transfer, photons, photoelectric effect, and mass-energy.',
    points: [
      { headAr: 'الحرارة النوعية وتغير الحالة', headEn: 'Specific & Latent Heat', detailAr: 'الطاقة اللازمة لرفع درجة الحرارة أو تحويل الحالة الفيزيائية.', detailEn: 'Thermal energy for temperature or phase change.', formula: 'Q = m·c·ΔT | Q = m·L' },
      { headAr: 'طاقة الفوتون وموجة دي برولي', headEn: 'Photon Energy & de Broglie', detailAr: 'ازدواجية الموجة والجسيم أساس ميكانيكا الكم.', detailEn: 'Wave-particle duality fundamentals.', formula: 'E = h·f = hc/λ | λ = h/p' },
      { headAr: 'النسبية والنشاط الإشعاعي', headEn: 'Mass-Energy & Half-Life', detailAr: 'طاقة الكتلة السكونية واضمحلال الأنوية المشعة بمرور عمر النصف.', detailEn: 'Rest energy and exponential decay.', formula: 'E = mc² | N(t) = N₀·(½)^(t/T½)' },
    ],
  },
];

export const CHEMISTRY_CURRICULUM: CurriculumTopic[] = [
  {
    id: 'chem-atom',
    titleAr: 'تركيب الذرة والتوزيع الإلكتروني والجدول الدوري',
    titleEn: 'Atomic Structure & Periodic Trends',
    summaryAr: 'البروتونات والنيوترونات والإلكترونات، مبدأ أوفباو، وتدرج الخواص الدورية.',
    summaryEn: 'Subatomic particles, electron configuration, and periodic trends.',
    points: [
      { headAr: 'العدد الذري والكتلي والنظائر', headEn: 'Atomic & Mass Number', detailAr: 'العدد الذري = عدد البروتونات؛ الكتلي = البروتونات + النيوترونات؛ النظائر تتفق في الذري وتختلف في الكتلي.', detailEn: 'Z = protons; A = protons + neutrons; isotopes differ in neutrons.', formula: 'A = Z + N' },
      { headAr: 'مبدأ أوفباو وقاعدة هوند', headEn: 'Aufbau & Hund Rules', detailAr: 'تُملأ المستويات الأقل طاقة أولاً (1s 2s 2p 3s 3p 4s 3d 4p...) وتوزع الإلكترونات فرادى قبل الازدواج.', detailEn: 'Fill lowest energy subshells first; maximize unpaired electrons.' },
      { headAr: 'تدرج خواص الجدول الدوري', headEn: 'Periodic Trends', detailAr: 'عبر الدورة (يسار ← يمين): يقل نصف القطر وتزداد طاقة التأين والسالبية الكهربائية. عبر المجموعة (أعلى ← أسفل): يحدث العكس.', detailEn: 'Across period: radius decreases, IE & EN increase. Down group: opposite.' },
    ],
  },
  {
    id: 'chem-bonding',
    titleAr: 'الروابط الكيميائية والتسمية والمعادلات',
    titleEn: 'Bonding, Nomenclature & Reactions',
    summaryAr: 'الأيونية، التساهمية، الفلزية، قوى التجاذب بين الجزيئات، وأنواع التفاعلات.',
    summaryEn: 'Ionic, covalent, metallic bonds, IMFs, and reaction types.',
    points: [
      { headAr: 'أنواع الروابط', headEn: 'Bond Types', detailAr: 'الأيونية (انتقال إلكترونات: فلز + لافلز)، التساهمية (مشاركة: لافلز + لافلز)، الفلزية (بحر الإلكترونات).', detailEn: 'Ionic (transfer), covalent (sharing), metallic (electron sea).' },
      { headAr: 'أنواع التفاعلات الكيميائية', headEn: 'Reaction Types', detailAr: 'تكوين (A+B→AB)، تفكك (AB→A+B)، احتراق، إحلال بسيط، إحلال مزدوج (ترسيب/تعادل).', detailEn: 'Synthesis, decomposition, combustion, single & double replacement.' },
      { headAr: 'الرابطة الهيدروجينية والقطبية', headEn: 'Hydrogen Bonding', detailAr: 'أقوى القوى بين الجزيئات وتحدث عندما يرتبط H مع F أو O أو N.', detailEn: 'Strongest IMF when H bonds to F, O, or N.' },
    ],
  },
  {
    id: 'chem-stoich',
    titleAr: 'المول والحسابات الكيميائية والغازات',
    titleEn: 'Mole, Stoichiometry & Gas Laws',
    summaryAr: 'عدد أفوجادرو، الكتلة المولية، المردود المئوي، وقانون الغاز المثالي.',
    summaryEn: 'Avogadro number, molarity, percent yield, and ideal gas law.',
    points: [
      { headAr: 'علاقات المول الأساسية', headEn: 'Core Mole Equations', detailAr: 'عدد المولات يربط الكتلة وعدد الجسيمات وحجم المحلول.', detailEn: 'Moles bridge mass, particles, and solution volume.', formula: 'n = m/M | N = n × 6.022×10²³ | M = n/V(L)' },
      { headAr: 'قوانين الغازات والتخفيف', headEn: 'Gas Laws & Dilution', detailAr: 'تحويل درجة الحرارة إلى كلفن (K = °C + 273.15) إلزامي في كل قوانين الغازات.', detailEn: 'Always convert temperature to Kelvin in gas laws.', formula: 'PV = nRT | M₁V₁ = M₂V₂ | P₁V₁/T₁ = P₂V₂/T₂' },
    ],
  },
  {
    id: 'chem-acids-eq',
    titleAr: 'الأحماض والقواعد والاتزان والأكسدة والاختزال',
    titleEn: 'Acids/Bases, Equilibrium & Redox',
    summaryAr: 'مقياس pH، لو شاتولييه، وقواعد حفظ الإلكترونات في الخلايا الكهروكيميائية.',
    summaryEn: 'pH scale, Le Chatelier’s principle, and OIL RIG electrochemistry.',
    points: [
      { headAr: 'الرقم الهيدروجيني pH', headEn: 'pH & pOH Scale', detailAr: 'pH < 7 حمضي، pH = 7 متعادل، pH > 7 قاعدي عند 25°C.', detailEn: 'pH < 7 acidic, = 7 neutral, > 7 basic at 25°C.', formula: 'pH = -log[H⁺] | pH + pOH = 14' },
      { headAr: 'الاتزان ومبدأ لو شاتولييه', headEn: 'Equilibrium & Le Chatelier', detailAr: 'عند تطبيق جهد (تركيز/ضغط/حرارة) ينزاح الاتزان في الاتجاه الذي يقلل أثر هذا الجهد.', detailEn: 'System shifts to counteract stress applied to equilibrium.', formula: 'Keq = [Products]^p / [Reactants]^r' },
      { headAr: 'الأكسدة والاختزال', headEn: 'Oxidation & Reduction', detailAr: 'الأكسدة: فقد إلكترونات (ارتفاع عدد الأكسدة) وتحدث عند الأنود. الاختزال: اكتساب إلكترونات ويحدث عند الكاثود.', detailEn: 'Oxidation loses e⁻ (anode); reduction gains e⁻ (cathode).' },
    ],
  },
  {
    id: 'chem-organic',
    titleAr: 'الكيمياء العضوية والمجموعات الوظيفية',
    titleEn: 'Organic Chemistry & Functional Groups',
    summaryAr: 'الهيدروكربونات (ألكانات/ألكينات/ألكاينات) وأهم المجموعات الوظيفية وتسميتها.',
    summaryEn: 'Hydrocarbons and major functional groups.',
    points: [
      { headAr: 'الهيدروكربونات', headEn: 'Hydrocarbons', detailAr: 'ألكانات (روابط أحادية مشبعة)، ألكينات (ثنائية)، ألكاينات (ثلاثية).', detailEn: 'Alkanes (single), alkenes (double), alkynes (triple).', formula: 'CnH₂n+₂ | CnH₂n | CnH₂n-₂' },
      { headAr: 'أهم المجموعات الوظيفية', headEn: 'Key Functional Groups', detailAr: 'كحول (-OH)، إيثر (-O-)، ألدهيد (-CHO)، كيتون (-CO-)، حمض كربوكسيلي (-COOH)، إستر (-COO-)، أمين (-NH₂).', detailEn: 'Alcohol, ether, aldehyde, ketone, carboxylic acid, ester, amine.' },
    ],
  },
];

export const BIOLOGY_CURRICULUM: CurriculumTopic[] = [
  {
    id: 'bio-cell',
    titleAr: 'الخلية والعضيات والانقسام الخلوي',
    titleEn: 'Cell Structure & Cell Division',
    summaryAr: 'الفرق بين بدائية وحقيقية النواة، النباتية والحيوانية، والانقسام المتساوي والمنصف.',
    summaryEn: 'Prokaryotic vs eukaryotic cells, organelles, mitosis & meiosis.',
    points: [
      { headAr: 'العضيات الرئيسية', headEn: 'Major Organelles', detailAr: 'النواة (DNA والتحكم)، الميتوكوندريا (إنتاج ATP)، الرايبوسومات (بناء البروتين)، الشبكة الإندوبلازمية، جهاز جولجي (التغليف)، الليسوسومات (الهضم).', detailEn: 'Nucleus, mitochondria (ATP), ribosomes (protein), ER, Golgi, lysosomes.' },
      { headAr: 'النباتية مقابل الحيوانية', headEn: 'Plant vs Animal Cells', detailAr: 'تتميز النباتية بوجود: الجدار الخلوي (سيليلوز)، البلاستيدات الخضراء (البناء الضوئي)، وفجوة عصارية مركزية كبيرة.', detailEn: 'Plant cells add cell wall, chloroplasts, and a large central vacuole.' },
      { headAr: 'المتساوي (Mitosis) والمنصف (Meiosis)', headEn: 'Mitosis vs Meiosis', detailAr: 'المتساوي: ينتج خليتين متطابقتين (2n) للنمو والترميم. المنصف: ينتج 4 أمشاج أحادية المجموعة (n) للتكاثر الجنسي والتنوع.', detailEn: 'Mitosis yields 2 identical 2n cells; meiosis yields 4 genetically varied n gametes.' },
    ],
  },
  {
    id: 'bio-energy',
    titleAr: 'البناء الضوئي والتنفس الخلوي',
    titleEn: 'Photosynthesis & Cellular Respiration',
    summaryAr: 'مسارات تحويل الطاقة الحيوية في النباتات والحيوانات وتكامل المعادلتين.',
    summaryEn: 'ATP generation and complementary energy pathways.',
    points: [
      { headAr: 'البناء الضوئي (في البلاستيدة)', headEn: 'Photosynthesis', detailAr: 'يستخدم الطاقة الضوئية والماء وثاني أكسيد الكربون لإنتاج الجلوكوز والأكسجين.', detailEn: 'Converts light, water, and CO₂ into glucose and O₂.', formula: '6CO₂ + 6H₂O + Light → C₆H₁₂O₆ + 6O₂' },
      { headAr: 'التنفس الخلوي الهوائي (في الميتوكوندريا)', headEn: 'Cellular Respiration', detailAr: 'يحطم الجلوكوز لإنتاج نحو 36–38 جزيء ATP عبر التحلل السكري ودورة كريبس وسلسلة نقل الإلكترون.', detailEn: 'Breaks down glucose via glycolysis, Krebs cycle & ETC to produce ATP.', formula: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP' },
    ],
  },
  {
    id: 'bio-genetics',
    titleAr: 'الوراثة الجزيئية (DNA) والوراثة المندلية',
    titleEn: 'DNA, Protein Synthesis & Genetics',
    summaryAr: 'النسخ والترجمة، قوانين مندل، مربع بانيت، وفصائل الدم.',
    summaryEn: 'Transcription, translation, Mendel’s laws, and blood types.',
    points: [
      { headAr: 'قواعد DNA وRNA', headEn: 'Base Pairing Rules', detailAr: 'في DNA: A↔T و C↔G. في RNA يُستبدل الثايمين باليوراسيل (A↔U).', detailEn: 'DNA pairs A–T and C–G; RNA substitutes U for T.' },
      { headAr: 'النسخ والترجمة', headEn: 'Central Dogma', detailAr: 'DNA ← (نسخ في النواة) ← mRNA ← (ترجمة في الرايبوسوم) ← بروتين.', detailEn: 'DNA → mRNA (nucleus) → Protein (ribosome).' },
      { headAr: 'فصائل الدم ABO', headEn: 'ABO Blood Groups', detailAr: 'A و B سيادة مشتركة، و O متنحٍ. فصيلة O- معطي عام و AB+ مستقبل عام.', detailEn: 'A & B are codominant; O is recessive.' },
    ],
  },
  {
    id: 'bio-systems',
    titleAr: 'أجهزة جسم الإنسان والمناعة والبيئة',
    titleEn: 'Human Systems, Immunity & Ecology',
    summaryAr: 'وظائف الأجهزة الحيوية، الهرمونات، المناعة، والسلاسل الغذائية.',
    summaryEn: 'Organ systems, homeostasis, immune defense, and ecosystems.',
    points: [
      { headAr: 'أبرز الأجهزة ووظائفها', headEn: 'Key Body Systems', detailAr: 'الدوري (نقل)، التنفسي (تبادل غازات)، العصبي (تحكم سريع)، الغدد الصماء (هرمونات)، الإخراجي (الكلى وتنقية الدم)، المناعي (دفاع نوعي وغير نوعي).', detailEn: 'Circulatory, respiratory, nervous, endocrine, excretory, and immune.' },
      { headAr: 'انتقال الطاقة في النظام البيئي', headEn: '10% Energy Rule', detailAr: 'ينتقل نحو 10% فقط من الطاقة من مستوى غذائي إلى المستوى الأعلى وتُفقد البقية كحرارة.', detailEn: 'Only ~10% of energy transfers up each trophic level.' },
    ],
  },
];

export const ARABIC_CURRICULUM: CurriculumTopic[] = [
  {
    id: 'ar-nahw',
    titleAr: 'النحو والإعراب الشامل',
    titleEn: 'Comprehensive Arabic Grammar (Nahw)',
    summaryAr: 'علامات الإعراب الأصلية والفرعية، الجمل، النواسخ، المفاعيل، التوابع والممنوع من الصرف.',
    summaryEn: 'Case endings, nominal/verbal clauses, Kana/Inna, objects, and modifiers.',
    points: [
      { headAr: 'المرفوعات', headEn: 'Nominative (Marfu’)', detailAr: 'المبتدأ، الخبر، الفاعل، نائب الفاعل، اسم كان وأخواتها، خبر إنّ وأخواتها، الفعل المضارع غير المسبوق بناصب أو جازم.', detailEn: 'Subject, predicate, doer, Kana-subject, Inna-predicate.' },
      { headAr: 'المنصوبات', headEn: 'Accusative (Mansub)', detailAr: 'المفاعيل الخمسة (به، مطلق، لأجله، فيه، معه)، خبر كان، اسم إنّ، الحال، التمييز، المنادى، المستثنى بإلّا.', detailEn: 'Objects, Kana-predicate, Inna-subject, Hal, Tamyiz, vocative.' },
      { headAr: 'المجرورات والمجزومات', headEn: 'Genitive & Jussive', detailAr: 'المجرور بحرف الجر أو بالإضافة، والمجزوم في المضارع بأدوات الجزم (لم، لمّا، لام الأمر، لا الناهية، أدوات الشرط الجازمة).', detailEn: 'Prepositional/Idafa genitives and jussive imperfect verbs.' },
      { headAr: 'التوابع الأربعة', headEn: 'Four Followers', detailAr: 'النعت، التوكيد، العطف، البدل — تتبع المتبوع في الإعراب رفعاً ونصباً وجراً.', detailEn: 'Adjective, emphasis, conjunction, and apposition match the head noun.' },
      { headAr: 'الممنوع من الصرف', headEn: 'Diptotes', detailAr: 'لا ينون ويُجر بالفتحة نيابة عن الكسرة (إلّا إذا عُرّف بـ «ال» أو أُضيف) مثل: مساجدَ، فاطمةَ، أحمرَ، عطشانَ.', detailEn: 'No tanwin; takes fatha in genitive unless definite or in Idafa.' },
    ],
  },
  {
    id: 'ar-imla',
    titleAr: 'الإملاء والهمزات والترقيم',
    titleEn: 'Spelling, Hamza Rules & Punctuation',
    summaryAr: 'همزة الوصل والقطع، الهمزة المتوسطة والمتطرفة، والتاء المربوطة والمفتوحة، والألف اللينة.',
    summaryEn: 'Hamza placement, ta marbuta/maftuha, and alif maqsura.',
    points: [
      { headAr: 'أقوى الحركات للهمزة المتوسطة', headEn: 'Vowel Strength Hierarchy', detailAr: 'الكسرة (ي/ئ) ← الضمة (و/ؤ) ← الفتحة (أ) ← السكون (ء). نقارن حركة الهمزة بحركة ما قبلها ونكتبها على حرف الأقوى.', detailEn: 'Kasra > Damma > Fatha > Sukun determines the seat letter.' },
      { headAr: 'همزة الوصل والقطع', headEn: 'Hamzat Wasl vs Qat’', detailAr: 'أضف «و» أو «ف» قبل الكلمة: إن نُطقت الهمزة فهي قطع (أحمد، إلى، إتقان)، وإن سقطت نطقاً فهي وصل (ابن، اسم، استغفار، الكتاب).', detailEn: 'Prepend wa/fa to test whether the glottal stop is pronounced.' },
      { headAr: 'التاء المربوطة والهاء', headEn: 'Ta Marbuta vs Ha', detailAr: 'عند الوقف تنطق هاء، وعند الوصل أو التنوين تنطق التاء تاءً (مدرسةٌ) وتبقى الهاء هاءً (وجهٌ، مياهٌ).', detailEn: 'Pronounce with tanwin to distinguish ة from هـ.' },
    ],
  },
  {
    id: 'ar-balagha',
    titleAr: 'البلاغة والنصوص والقدرات اللفظي',
    titleEn: 'Rhetoric (Balagha) & Verbal Qudurat',
    summaryAr: 'علم البيان (تشبيه/استعارة/كناية)، البديع (طباق/مقابلة/جناس)، ومهارات القسم اللفظي.',
    summaryEn: 'Simile, metaphor, antithesis, and verbal reasoning strategies.',
    points: [
      { headAr: 'علم البيان', headEn: 'Figures of Speech', detailAr: 'التشبيه (وجود المشبه والمشبه به)، الاستعارة المكنية (حذف المشبه به مع قرينة)، التصريحية (التصريح بالمشبه به)، الكناية (معنى لازم).', detailEn: 'Simile, implicit/explicit metaphor, and metonymy.' },
      { headAr: 'المحسنات البديعية', headEn: 'Rhetorical Devices', detailAr: 'الطباق (تضاد بين لفظتين)، المقابلة (بين معنيين أو جملتين)، الجناس (تشابه لفظي واختلاف معنى)، السجع (اتفاق أواخر الفواصل).', detailEn: 'Antithesis, parallelism, paronomasia, and rhymed prose.' },
      { headAr: 'مفاتيح القسم اللفظي (القدرات)', headEn: 'Verbal Qudurat Keys', detailAr: 'في التناظر: حدد العلاقة والاتجاه بدقة. في الخطأ السياقي: قسّم الجملة لنصفين وتفقد الكلمة التي تخالف المعنى العام. في الإكمال: جرب الخيارين معاً في السياق.', detailEn: 'Analogy direction, contextual contradiction checks, and dual-blank matching.' },
    ],
  },
];

export const ENGLISH_CURRICULUM: CurriculumTopic[] = [
  {
    id: 'en-tenses',
    titleAr: 'جميع الأزمنة الإنجليزية الـ 12',
    titleEn: 'All 12 English Tenses',
    summaryAr: 'التركيب، الكلمات الدالة، والاستخدام لكل زمن في الماضي والحاضر والمستقبل.',
    summaryEn: 'Structure, signal words, and usage for every tense.',
    points: [
      { headAr: 'المضارع (Present)', headEn: 'Present Tenses', detailAr: 'Simple: V/V-s (always/usually) | Continuous: am/is/are + V-ing (now) | Perfect: have/has + V3 (since/for/already/yet) | Perfect Cont.: have/has been + V-ing.', detailEn: 'Habits, actions in progress, completed with present link, duration.' },
      { headAr: 'الماضي (Past)', headEn: 'Past Tenses', detailAr: 'Simple: V2 (yesterday/ago) | Continuous: was/were + V-ing (while/when) | Perfect: had + V3 (before/after) | Perfect Cont.: had been + V-ing.', detailEn: 'Finished past, interrupted past, earlier past action, past duration.' },
      { headAr: 'المستقبل (Future)', headEn: 'Future Tenses', detailAr: 'Simple: will + V / be going to | Continuous: will be + V-ing | Perfect: will have + V3 (by next...) | Perfect Cont.: will have been + V-ing.', detailEn: 'Predictions/plans, ongoing future, completed before a future point.' },
    ],
  },
  {
    id: 'en-grammar',
    titleAr: 'القواعد الأساسية لاختبارات STEP وIELTS',
    titleEn: 'Core Grammar for STEP & IELTS',
    summaryAr: 'الشرطيات، المبني للمجهول، الكلام المنقول، المودالز، وتطابق الفاعل والفعل.',
    summaryEn: 'Conditionals, passive voice, reported speech, modals & agreement.',
    points: [
      { headAr: 'جمل الشرط (Conditionals)', headEn: 'If-Conditionals (0–3)', detailAr: 'Zero: If+V1 → V1 | First: If+V1 → will+V | Second: If+V2 → would+V | Third: If+had V3 → would have V3.', detailEn: 'Facts, real future, unreal present, unreal past.' },
      { headAr: 'المبني للمجهول (Passive)', headEn: 'Passive Voice', detailAr: 'Object + form of (be) + V3 (+ by agent). يحافظ الفعل المساعد على نفس زمن الجملة الأصلية.', detailEn: 'Move object to subject; match tense with “be + V3”.' },
      { headAr: 'تطابق الفاعل والفعل وأحرف الجر', headEn: 'Agreement & Prepositions', detailAr: 'Every/Each/Everyone تأخذ فعلاً مفرداً. الزمن: AT (ساعة)، ON (يوم/تاريخ)، IN (شهر/سنة/فصل).', detailEn: 'Singular verbs after each/every; AT time, ON day, IN month/year.' },
    ],
  },
  {
    id: 'en-writing',
    titleAr: 'مهارات الكتابة والقراءة والمفردات',
    titleEn: 'Writing Templates & Reading Strategies',
    summaryAr: 'تنظيم المقال الأكاديمي، أدوات الربط، واستراتيجيات استيعاب المقروء.',
    summaryEn: 'Essay structure, cohesive connectors, and reading tactics.',
    points: [
      { headAr: 'هيكل المقال الأكاديمي', headEn: 'Academic Essay Structure', detailAr: 'Introduction (Hook + Thesis) → Body 1 (Topic + Evidence + Example) → Body 2 → Conclusion (Restate + Insight).', detailEn: '4-paragraph coherent structure for STEP/IELTS Task 2.' },
      { headAr: 'أقوى أدوات الربط', headEn: 'Cohesive Connectors', detailAr: 'إضافة: Furthermore, Moreover | تعارض: However, Although, Whereas | سبب/نتيجة: Therefore, Consequently, Due to | مثال: For instance.', detailEn: 'Transition markers that raise coherence scores.' },
    ],
  },
];
