import type { StudyPlan } from '../types/math';

export const STUDY_PLANS: StudyPlan[] = [
  {
    id: 'plan-algebra',
    titleAr: 'مسار إتقان الجبر والمعادلات',
    titleEn: 'Algebra & Equations Mastery Track',
    audienceAr: 'للمرحلة المتوسطة والثانوية',
    audienceEn: 'For High School & Prep Students',
    levelAr: 'تأسيسي → متقدم',
    levelEn: 'Foundation to Advanced',
    durationWeeks: 4,
    descriptionAr:
      'خطة منظمة على 4 أسابيع تغطي المعادلات التربيعية والتكعيبية، أنظمة المعادلات الخطية، المتتابعات، والحد النوني مع تمارين فورية.',
    descriptionEn:
      'A structured 4-week roadmap covering quadratic & cubic equations, linear systems, sequences, and polynomial roots with interactive drills.',
    lessons: [
      {
        id: 'alg-w1',
        week: 1,
        titleAr: 'المعادلات التربيعية والمميز Δ',
        titleEn: 'Quadratic Equations & Discriminant Δ',
        durationMin: 35,
        targetModule: 'mod-equations',
        summaryAr:
          'فهم المميز Δ = b² - 4ac وتأثيره على عدد الجذور الحقيقية والمركبة، وتطبيق القانون العام بدقة.',
        summaryEn:
          'Master the discriminant Δ = b² - 4ac to classify real vs. complex conjugate roots and apply the quadratic formula.',
        keyFormulas: ['Δ = b² - 4ac', 'x = (-b ± √Δ) / (2a)', 'x₁ + x₂ = -b/a , x₁·x₂ = c/a'],
        practice: {
          id: 'q-alg-1',
          promptAr: 'أوجد قيمة المميز Δ للمعادلة: 2x² - 6x + 3 = 0',
          promptEn: 'Find the discriminant Δ for: 2x² - 6x + 3 = 0',
          answer: 12,
          hintAr: 'استخدم القانون Δ = (-6)² - 4(2)(3)',
          hintEn: 'Compute Δ = (-6)² - 4(2)(3)',
        },
      },
      {
        id: 'alg-w2',
        week: 2,
        titleAr: 'حل الأنظمة الخطية بقاعدة كرامر',
        titleEn: 'Linear Systems via Cramer’s Rule',
        durationMin: 40,
        targetModule: 'mod-equations',
        summaryAr:
          'استخدام المحددات لحل أنظمة معادلتين وثلاث معادلات ومعرفة متى يكون النظام متوازياً أو منطبقاً.',
        summaryEn:
          'Solve 2×2 and 3×3 systems using determinants and identify parallel or dependent lines.',
        keyFormulas: ['D = a₁b₂ - a₂b₁', 'x = Dx / D', 'y = Dy / D'],
        practice: {
          id: 'q-alg-2',
          promptAr: 'حل النظام: x + y = 10 ، x - y = 4. ما قيمة x؟',
          promptEn: 'Solve the system: x + y = 10 and x - y = 4. What is x?',
          answer: 7,
          hintAr: 'اجمع المعادلتين معاً: 2x = 14',
          hintEn: 'Add both equations together: 2x = 14',
        },
      },
      {
        id: 'alg-w3',
        week: 3,
        titleAr: 'الميل ومعادلة الخط المستقيم والمتتابعات',
        titleEn: 'Slope, Line Equations & Nth Term Sequences',
        durationMin: 45,
        targetModule: 'mod-functions',
        summaryAr:
          'حساب الميل بين نقطتين، معادلة المستقيم بصيغة الميل والمقطع، واستنتاج الحد النوني للمتتابعات الحسابية والهندسية.',
        summaryEn:
          'Derive slope-intercept form from two points and compute nth terms and partial sums for arithmetic and geometric progressions.',
        keyFormulas: ['m = (y₂ - y₁) / (x₂ - x₁)', 'aₙ = a₁ + (n - 1)d', 'aₙ = a₁ · r^(n-1)'],
        practice: {
          id: 'q-alg-3',
          promptAr: 'في متتابعة حسابية حدها الأول 5 وأساسها 3، ما قيمة الحد العاشر (a₁₀)؟',
          promptEn: 'In an arithmetic sequence with a₁ = 5 and d = 3, find the 10th term a₁₀.',
          answer: 32,
          hintAr: 'عوض في الصيغة: 5 + (10 - 1) × 3',
          hintEn: 'Substitute into 5 + (10 - 1) × 3',
        },
      },
      {
        id: 'alg-w4',
        week: 4,
        titleAr: 'كثيرات الحدود العليا والجذور المركبة',
        titleEn: 'Higher-Degree Polynomials & Vieta Relations',
        durationMin: 50,
        targetModule: 'mod-equations',
        summaryAr:
          'تحليل المعادلات التكعيبية والرباعية وتطبيق علاقات فييت للربط بين المعاملات ومجموع وحاصل ضرب الجذور.',
        summaryEn:
          'Analyze cubic and quartic polynomials using Cardano reduction and Vieta root-coefficient identities.',
        keyFormulas: ['t³ + pt + q = 0', 'Δ = (q/2)² + (p/3)³', '∑xᵢ = -aₙ₋₁ / aₙ'],
        practice: {
          id: 'q-alg-4',
          promptAr: 'ما مجموع جذور المعادلة التكعيبية: x³ - 9x² + 26x - 24 = 0؟',
          promptEn: 'What is the sum of the roots of x³ - 9x² + 26x - 24 = 0?',
          answer: 9,
          hintAr: 'من علاقات فييت: مجموع الجذور = -b/a',
          hintEn: 'By Vieta’s formulas, sum of roots = -b/a',
        },
      },
    ],
  },
  {
    id: 'plan-geometry',
    titleAr: 'مسار الهندسة والمثلثات والفراغية',
    titleEn: 'Geometry, Trigonometry & 3D Spatial Plan',
    audienceAr: 'لهندسة المرحلة الثانوية والجامعية',
    audienceEn: 'For Geometry & Architecture Learners',
    levelAr: 'متوسط',
    levelEn: 'Intermediate',
    durationWeeks: 3,
    descriptionAr:
      'رحلة تطبيقية عبر الأشكال المستوية 2D، قوانين الجيب وجيب التمام، دائرة الوحدة، وحجوم ومساحات المجسمات الفراغية 3D.',
    descriptionEn:
      'Hands-on track covering 2D polygon geometry, Law of Sines & Cosines, Unit Circle trigonometry, and 3D volume/surface derivations.',
    lessons: [
      {
        id: 'geo-w1',
        week: 1,
        titleAr: 'المضلعات المنتظمة وصيغة هيرون',
        titleEn: 'Regular Polygons & Heron’s Formula',
        durationMin: 35,
        targetModule: 'mod-shapes2d',
        summaryAr:
          'حساب الزوايا الداخلية والخارجية لأي مضلع ذي n ضلعاً، وإيجاد مساحة أي مثلث بمعلومية أضلاعه الثلاثة.',
        summaryEn:
          'Compute interior/exterior polygon angles and solve arbitrary triangles from side lengths using Heron’s formula.',
        keyFormulas: ['Interior = (n-2)×180° / n', 's = (a+b+c)/2', 'A = √(s(s-a)(s-b)(s-c))'],
        practice: {
          id: 'q-geo-1',
          promptAr: 'كم قياس الزاوية الداخلية الواحدة في المضلع السداسي المنتظم (n = 6) بالدرجات؟',
          promptEn: 'What is each interior angle (in degrees) of a regular hexagon (n = 6)?',
          answer: 120,
          hintAr: 'احسب (6 - 2) × 180 ÷ 6',
          hintEn: 'Calculate (6 - 2) × 180 ÷ 6',
        },
      },
      {
        id: 'geo-w2',
        week: 2,
        titleAr: 'دائرة الوحدة وقانون جيب التمام',
        titleEn: 'Unit Circle & Law of Cosines',
        durationMin: 45,
        targetModule: 'mod-trig',
        summaryAr:
          'فهم إحداثيات دائرة الوحدة (cos θ, sin θ) وحل المثلثات غير القائمة باستخدام قانوني الجيب وجيب التمام.',
        summaryEn:
          'Connect Unit Circle projections to sine/cosine signs across quadrants and solve oblique triangles.',
        keyFormulas: ['sin²θ + cos²θ = 1', 'c² = a² + b² - 2ab·cos(C)', 'a/sinA = b/sinB'],
        practice: {
          id: 'q-geo-2',
          promptAr: 'إذا كان ضلعا مثلث 6 و 8 والزاوية المحصورة بينهما 90°، ما طول الضلع الثالث؟',
          promptEn: 'If two sides are 6 and 8 with an included angle of 90°, what is the third side?',
          answer: 10,
          hintAr: 'cos(90°) = 0، تتحول لنظرية فيثاغورس √(6² + 8²)',
          hintEn: 'Since cos(90°) = 0, use √(6² + 8²)',
        },
      },
      {
        id: 'geo-w3',
        week: 3,
        titleAr: 'الحجوم والمساحات في الهندسة الفراغية 3D',
        titleEn: 'Volumes & Surface Areas of 3D Solids',
        durationMin: 40,
        targetModule: 'mod-3d',
        summaryAr:
          'التمييز بين المساحة الجانبية والكلية في الأسطوانة والمخروط والهرم والكرة، وحساب الراسم والقطر الفراغي.',
        summaryEn:
          'Master lateral vs. total surface areas, slant heights, and volumes across cylinders, cones, spheres, and pyramids.',
        keyFormulas: ['V_sphere = (4/3)πr³', 'V_cone = (1/3)πr²h', 'l = √(r² + h²)'],
        practice: {
          id: 'q-geo-3',
          promptAr: 'مكعب طول ضلعه 4 سم، ما مساحته السطحية الكلية (سم²)؟',
          promptEn: 'A cube has side length 4 cm. What is its total surface area (cm²)?',
          answer: 96,
          hintAr: 'المساحة الكلية للمكعب = 6 × a²',
          hintEn: 'Total surface area = 6 × a²',
        },
      },
    ],
  },
  {
    id: 'plan-calculus',
    titleAr: 'مسار التفاضل والتكامل والتمثيل البياني',
    titleEn: 'Calculus, Limits & Curve Sketching Track',
    audienceAr: 'لطلاب التوجيهي والهندسة والجامعات',
    audienceEn: 'For AP Calculus & University Engineering',
    levelAr: 'متقدم',
    levelEn: 'Advanced',
    durationWeeks: 4,
    descriptionAr:
      'إتقان النهايات والاتصال، المشتقات الأولى والثانية، المماس والتقعر، والتكامل المحدد لحساب المساحات تحت المنحنيات.',
    descriptionEn:
      'Build mastery in limits, derivatives, tangent slopes, concavity, definite integrals, and multi-curve intersection analysis.',
    lessons: [
      {
        id: 'cal-w1',
        week: 1,
        titleAr: 'النهايات اليمنى واليسرى والاتصال',
        titleEn: 'Two-Sided Limits & Continuity',
        durationMin: 40,
        targetModule: 'mod-calculus',
        summaryAr:
          'فحص سلوك الدالة عند الاقتراب من نقطة من اليمين واليسار واكتشاف نقاط عدم الاتصال.',
        summaryEn:
          'Evaluate left-hand and right-hand limits numerically and detect removable or jump discontinuities.',
        keyFormulas: ['lim x→c⁻ f(x) = lim x→c⁺ f(x)', 'lim x→0 sin(x)/x = 1'],
        practice: {
          id: 'q-cal-1',
          promptAr: 'ما قيمة النهاية lim (x → 3) للدالة (x² - 9) / (x - 3)؟',
          promptEn: 'Evaluate lim (x → 3) of (x² - 9) / (x - 3).',
          answer: 6,
          hintAr: 'حلل البسط فرق بين مربعين: (x-3)(x+3)/(x-3) = x + 3',
          hintEn: 'Factor numerator as (x-3)(x+3) and cancel (x-3)',
        },
      },
      {
        id: 'cal-w2',
        week: 2,
        titleAr: 'المشتقات وميل المماس والتقعر',
        titleEn: 'Derivatives, Tangents & Concavity',
        durationMin: 45,
        targetModule: 'mod-calculus',
        summaryAr:
          'استخدام المشتقة الأولى لإيجاد ميل المماس والنقاط الحرجة، والمشتقة الثانية لتحديد التقعر لأعلى وأسفل.',
        summaryEn:
          'Use first derivatives for tangent slope & extrema and second derivatives for concavity analysis.',
        keyFormulas: ["d/dx(xⁿ) = n·xⁿ⁻¹", "y - y₀ = f'(x₀)(x - x₀)"],
        practice: {
          id: 'q-cal-2',
          promptAr: "إذا كانت f(x) = x³ - 2x، ما قيمة المشتقة f'(2)؟",
          promptEn: "If f(x) = x³ - 2x, what is f'(2)?",
          answer: 10,
          hintAr: "f'(x) = 3x² - 2 ثم عوض x = 2",
          hintEn: "f'(x) = 3x² - 2, then plug in x = 2",
        },
      },
      {
        id: 'cal-w3',
        week: 3,
        titleAr: 'التكامل المحدد والمساحة تحت المنحنى',
        titleEn: 'Definite Integrals & Area Under Curves',
        durationMin: 50,
        targetModule: 'mod-graph',
        summaryAr:
          'ربط التكامل المحدد بالمساحة المحصورة بين المنحنى ومحور السينات وتطبيق قاعدة سيمبسون العددية.',
        summaryEn:
          'Compute definite integrals and geometric area between curves on the interactive 2D plotter.',
        keyFormulas: ['∫ₐᵇ xⁿ dx = [xⁿ⁺¹/(n+1)]ₐᵇ', 'Average = (1/(b-a)) ∫ₐᵇ f(x) dx'],
        practice: {
          id: 'q-cal-3',
          promptAr: 'احسب قيمة التكامل المحدد ∫[0 → 3] (2x) dx:',
          promptEn: 'Evaluate the definite integral ∫[0 → 3] (2x) dx:',
          answer: 9,
          hintAr: 'المشتقة العكسية لـ 2x هي x² من 0 إلى 3',
          hintEn: 'Antiderivative of 2x is x², evaluated from 0 to 3',
        },
      },
    ],
  },
  {
    id: 'plan-olympiad',
    titleAr: 'خطة الاستعداد لاختبارات القدرات والأولمبياد',
    titleEn: 'Aptitude (Qudurat / SAT) & Olympiad Prep',
    audienceAr: 'للمتفوقين واختبارات القبول الجامعي',
    audienceEn: 'For Competitive Exams & SAT Math',
    levelAr: 'تحدي سريع',
    levelEn: 'Speed & Strategy',
    durationWeeks: 2,
    descriptionAr:
      'خطة مكثفة للنسب والتناسب، مسائل السرعة والزمن، القواسم المشتركة، الاحتمالات، والربح والخسارة بأسلوب الحل السريع.',
    descriptionEn:
      'High-yield sprint covering ratios, profit/loss, GCD/LCM, combinatorics, and motion word problems.',
    lessons: [
      {
        id: 'oly-w1',
        week: 1,
        titleAr: 'النسب والربح والخصومات المركبة',
        titleEn: 'Ratios, Margins & Compound Discounts',
        durationMin: 30,
        targetModule: 'mod-ratios',
        summaryAr:
          'إتقان مسائل النسبة المئوية وتوزيع الحصص وحساب صافي الربح بعد الضريبة والخصم.',
        summaryEn:
          'Solve proportional sharing, markup vs. margin, and compound percentage word problems swiftly.',
        keyFormulas: ['Profit % = (Sell - Cost)/Cost × 100', 'Part = Total × (Ratio / Sum)'],
        practice: {
          id: 'q-oly-1',
          promptAr: 'سلعة تكلفتها 200 وبيعت بربح 25%. ما سعر البيع؟',
          promptEn: 'An item costs 200 and is sold at a 25% profit. What is the selling price?',
          answer: 250,
          hintAr: '200 + (200 × 0.25)',
          hintEn: '200 + (200 × 0.25)',
        },
      },
      {
        id: 'oly-w2',
        week: 2,
        titleAr: 'القواسم، التباديل، والتوافيق',
        titleEn: 'Number Theory, Permutations & Combinations',
        durationMin: 35,
        targetModule: 'mod-stats',
        summaryAr:
          'استخدام التحليل الأولي لإيجاد GCD و LCM والتمييز بين التباديل nPr والتوافيق nCr في مسائل العد.',
        summaryEn:
          'Apply prime factorization for GCD/LCM and choose cleanly between nPr and nCr in counting problems.',
        keyFormulas: ['GCD(a,b) × LCM(a,b) = a × b', 'nCr = n! / (r!(n-r)!)'],
        practice: {
          id: 'q-oly-2',
          promptAr: 'بكم طريقة يمكن اختيار لجنة من شخصين من بين 5 أشخاص (5C2)؟',
          promptEn: 'In how many ways can a committee of 2 be chosen from 5 people (5C2)?',
          answer: 10,
          hintAr: '5C2 = (5 × 4) / (2 × 1)',
          hintEn: '5C2 = (5 × 4) / (2 × 1)',
        },
      },
    ],
  },
];
