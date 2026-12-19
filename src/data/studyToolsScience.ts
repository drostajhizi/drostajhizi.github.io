import { fmt, num, type StudyToolDef } from './studyToolsTypes';

const PERIODIC_TABLE: Array<[number, string, string, string, number, string]> = [
  [1, 'H', 'هيدروجين', 'Hydrogen', 1.008, 'لافلز'],
  [2, 'He', 'هيليوم', 'Helium', 4.003, 'غاز نبيل'],
  [3, 'Li', 'ليثيوم', 'Lithium', 6.94, 'فلز قلوي'],
  [4, 'Be', 'بيريليوم', 'Beryllium', 9.012, 'فلز قلوي ترابي'],
  [5, 'B', 'بورون', 'Boron', 10.81, 'شبه فلز'],
  [6, 'C', 'كربون', 'Carbon', 12.011, 'لافلز'],
  [7, 'N', 'نيتروجين', 'Nitrogen', 14.007, 'لافلز'],
  [8, 'O', 'أكسجين', 'Oxygen', 15.999, 'لافلز'],
  [9, 'F', 'فلور', 'Fluorine', 18.998, 'هالوجين'],
  [10, 'Ne', 'نيون', 'Neon', 20.18, 'غاز نبيل'],
  [11, 'Na', 'صوديوم', 'Sodium', 22.99, 'فلز قلوي'],
  [12, 'Mg', 'مغنيسيوم', 'Magnesium', 24.305, 'فلز قلوي ترابي'],
  [13, 'Al', 'ألمنيوم', 'Aluminum', 26.982, 'فلز'],
  [14, 'Si', 'سيليكون', 'Silicon', 28.085, 'شبه فلز'],
  [15, 'P', 'فوسفور', 'Phosphorus', 30.974, 'لافلز'],
  [16, 'S', 'كبريت', 'Sulfur', 32.06, 'لافلز'],
  [17, 'Cl', 'كلور', 'Chlorine', 35.45, 'هالوجين'],
  [18, 'Ar', 'أرجون', 'Argon', 39.948, 'غاز نبيل'],
  [19, 'K', 'بوتاسيوم', 'Potassium', 39.098, 'فلز قلوي'],
  [20, 'Ca', 'كالسيوم', 'Calcium', 40.078, 'فلز قلوي ترابي'],
  [26, 'Fe', 'حديد', 'Iron', 55.845, 'فلز انتقالي'],
  [29, 'Cu', 'نحاس', 'Copper', 63.546, 'فلز انتقالي'],
  [30, 'Zn', 'خارصين', 'Zinc', 65.38, 'فلز انتقالي'],
  [47, 'Ag', 'فضة', 'Silver', 107.868, 'فلز انتقالي'],
  [79, 'Au', 'ذهب', 'Gold', 196.967, 'فلز انتقالي'],
  [80, 'Hg', 'زئبق', 'Mercury', 200.592, 'فلز انتقالي'],
  [82, 'Pb', 'رصاص', 'Lead', 207.2, 'فلز'],
  [92, 'U', 'يورانيوم', 'Uranium', 238.029, 'أكتينيد'],
];

const CODON_MAP: Record<string, string> = {
  AUG: 'Met (بدء)',
  UUU: 'Phe', UUC: 'Phe', UUA: 'Leu', UUG: 'Leu',
  CUU: 'Leu', CUC: 'Leu', CUA: 'Leu', CUG: 'Leu',
  AUU: 'Ile', AUC: 'Ile', AUA: 'Ile',
  GUU: 'Val', GUC: 'Val', GUA: 'Val', GUG: 'Val',
  UCU: 'Ser', UCC: 'Ser', UCA: 'Ser', UCG: 'Ser', AGU: 'Ser', AGC: 'Ser',
  CCU: 'Pro', CCC: 'Pro', CCA: 'Pro', CCG: 'Pro',
  ACU: 'Thr', ACC: 'Thr', ACA: 'Thr', ACG: 'Thr',
  GCU: 'Ala', GCC: 'Ala', GCA: 'Ala', GCG: 'Ala',
  UAU: 'Tyr', UAC: 'Tyr', CAU: 'His', CAC: 'His',
  CAA: 'Gln', CAG: 'Gln', AAU: 'Asn', AAC: 'Asn',
  AAA: 'Lys', AAG: 'Lys', GAU: 'Asp', GAC: 'Asp',
  GAA: 'Glu', GAG: 'Glu', UGU: 'Cys', UGC: 'Cys',
  UGG: 'Trp', CGU: 'Arg', CGC: 'Arg', CGA: 'Arg', CGG: 'Arg', AGA: 'Arg', AGG: 'Arg',
  GGU: 'Gly', GGC: 'Gly', GGA: 'Gly', GGG: 'Gly',
  UAA: 'STOP (توقف)', UAG: 'STOP (توقف)', UGA: 'STOP (توقف)',
};

const COMP_MASSES: Record<string, number> = {
  H2O: 18.015,
  CO2: 44.009,
  NaCl: 58.44,
  O2: 31.998,
  N2: 28.014,
  CH4: 16.043,
  H2SO4: 98.079,
  HCl: 36.458,
  NaOH: 39.997,
  NH3: 17.031,
  CaCO3: 100.086,
  C6H12O6: 180.156,
  C2H5OH: 46.069,
  Fe2O3: 159.688,
};

export const SCIENCE_TOOLS: StudyToolDef[] = [
  // ===== PHYSICS (16) =====
  {
    id: 'sci-speed',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'السرعة المتوسطة',
    titleEn: 'Average Speed',
    descAr: 'حساب السرعة من المسافة والزمن.',
    descEn: 'Compute speed from distance and time.',
    formula: 'v = d / t',
    kind: 'calc',
    inputs: [
      { key: 'd', labelAr: 'المسافة (متر)', labelEn: 'Distance (m)', type: 'number', defaultValue: '150' },
      { key: 't', labelAr: 'الزمن (ثانية)', labelEn: 'Time (s)', type: 'number', defaultValue: '10' },
    ],
    compute: (v) => {
      const d = num(v.d), t = num(v.t, 1);
      const speed = t !== 0 ? d / t : NaN;
      return {
        primaryAr: `${fmt(speed)} م/ث`,
        primaryEn: `${fmt(speed)} m/s`,
        details: [{ labelAr: 'بوحدة كم/س', labelEn: 'In km/h', value: `${fmt(speed * 3.6)} km/h` }],
      };
    },
  },
  {
    id: 'sci-accel',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'التسارع (العجلة)',
    titleEn: 'Acceleration',
    descAr: 'معدل تغير السرعة مع الزمن.',
    descEn: 'Rate of change of velocity over time.',
    formula: 'a = (v₂ - v₁) / t',
    kind: 'calc',
    inputs: [
      { key: 'v1', labelAr: 'السرعة الابتدائية (م/ث)', labelEn: 'Initial Velocity (m/s)', type: 'number', defaultValue: '4' },
      { key: 'v2', labelAr: 'السرعة النهائية (م/ث)', labelEn: 'Final Velocity (m/s)', type: 'number', defaultValue: '20' },
      { key: 't', labelAr: 'الزمن (ثانية)', labelEn: 'Time (s)', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => {
      const a = num(v.t) !== 0 ? (num(v.v2) - num(v.v1)) / num(v.t) : NaN;
      return { primaryAr: `${fmt(a)} م/ث²`, primaryEn: `${fmt(a)} m/s²` };
    },
  },
  {
    id: 'sci-newton2',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'قانون نيوتن الثاني (القوة)',
    titleEn: "Newton's Second Law",
    descAr: 'حساب القوة المحصلة من الكتلة والتسارع.',
    descEn: 'Calculate net force from mass and acceleration.',
    formula: 'F = m × a',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (كجم)', labelEn: 'Mass (kg)', type: 'number', defaultValue: '12' },
      { key: 'a', labelAr: 'التسارع (م/ث²)', labelEn: 'Acceleration (m/s²)', type: 'number', defaultValue: '3.5' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.m) * num(v.a))} نيوتن`,
      primaryEn: `${fmt(num(v.m) * num(v.a))} N`,
      details: [{ labelAr: 'الوزن على الأرض (mg)', labelEn: 'Weight on Earth', value: `${fmt(num(v.m) * 9.81)} N` }],
    }),
  },
  {
    id: 'sci-work',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'الشغل الميكانيكي',
    titleEn: 'Mechanical Work',
    descAr: 'الشغل المبذول بقوة مائلة بزاوية θ.',
    descEn: 'Work done by force at angle θ.',
    formula: 'W = F × d × cos(θ)',
    kind: 'calc',
    inputs: [
      { key: 'f', labelAr: 'القوة (N)', labelEn: 'Force (N)', type: 'number', defaultValue: '50' },
      { key: 'd', labelAr: 'الإزاحة (m)', labelEn: 'Displacement (m)', type: 'number', defaultValue: '8' },
      { key: 'ang', labelAr: 'الزاوية (درجة)', labelEn: 'Angle (deg)', type: 'number', defaultValue: '0' },
    ],
    compute: (v) => {
      const w = num(v.f) * num(v.d) * Math.cos((num(v.ang) * Math.PI) / 180);
      return { primaryAr: `${fmt(w)} جول`, primaryEn: `${fmt(w)} J` };
    },
  },
  {
    id: 'sci-power',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'القدرة الفيزيائية',
    titleEn: 'Mechanical Power',
    descAr: 'معدل إنجاز الشغل في وحدة الزمن.',
    descEn: 'Rate at which work is performed.',
    formula: 'P = W / t',
    kind: 'calc',
    inputs: [
      { key: 'w', labelAr: 'الشغل (جول)', labelEn: 'Work (J)', type: 'number', defaultValue: '1200' },
      { key: 't', labelAr: 'الزمن (ثانية)', labelEn: 'Time (s)', type: 'number', defaultValue: '6' },
    ],
    compute: (v) => {
      const p = num(v.t) !== 0 ? num(v.w) / num(v.t) : NaN;
      return {
        primaryAr: `${fmt(p)} واط`,
        primaryEn: `${fmt(p)} W`,
        details: [{ labelAr: 'بالحصان الميكانيكي', labelEn: 'Horsepower', value: `${fmt(p / 745.7)} hp` }],
      };
    },
  },
  {
    id: 'sci-ke',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'الطاقة الحركية',
    titleEn: 'Kinetic Energy',
    descAr: 'طاقة الجسم الناتجة عن حركته.',
    descEn: 'Energy due to object motion.',
    formula: 'KE = ½ m v²',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (كجم)', labelEn: 'Mass (kg)', type: 'number', defaultValue: '10' },
      { key: 'v', labelAr: 'السرعة (م/ث)', labelEn: 'Velocity (m/s)', type: 'number', defaultValue: '6' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(0.5 * num(v.m) * num(v.v) ** 2)} جول`,
      primaryEn: `${fmt(0.5 * num(v.m) * num(v.v) ** 2)} J`,
    }),
  },
  {
    id: 'sci-pe',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'طاقة الوضع الجاذبية',
    titleEn: 'Gravitational Potential Energy',
    descAr: 'الطاقة المختزنة بسبب الارتفاع.',
    descEn: 'Energy stored due to height.',
    formula: 'PE = m × g × h',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (كجم)', labelEn: 'Mass (kg)', type: 'number', defaultValue: '5' },
      { key: 'h', labelAr: 'الارتفاع (متر)', labelEn: 'Height (m)', type: 'number', defaultValue: '12' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.m) * 9.81 * num(v.h))} جول`,
      primaryEn: `${fmt(num(v.m) * 9.81 * num(v.h))} J`,
    }),
  },
  {
    id: 'sci-momentum',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'كمية التحرك (الزخم)',
    titleEn: 'Linear Momentum',
    descAr: 'حاصل ضرب الكتلة في السرعة.',
    descEn: 'Product of mass and velocity.',
    formula: 'p = m × v',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (كجم)', labelEn: 'Mass (kg)', type: 'number', defaultValue: '70' },
      { key: 'v', labelAr: 'السرعة (م/ث)', labelEn: 'Velocity (m/s)', type: 'number', defaultValue: '4' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.m) * num(v.v))} كجم·م/ث`,
      primaryEn: `${fmt(num(v.m) * num(v.v))} kg·m/s`,
    }),
  },
  {
    id: 'sci-density',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'الكثافة والطفو',
    titleEn: 'Density & Buoyancy Check',
    descAr: 'حساب الكثافة ومعرفة يطفو أو يغوص في الماء.',
    descEn: 'Compute density and check float/sink in water.',
    formula: 'ρ = m / V',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (جرام)', labelEn: 'Mass (g)', type: 'number', defaultValue: '250' },
      { key: 'vol', labelAr: 'الحجم (سم³)', labelEn: 'Volume (cm³)', type: 'number', defaultValue: '200' },
    ],
    compute: (v) => {
      const rho = num(v.vol) !== 0 ? num(v.m) / num(v.vol) : NaN;
      return {
        primaryAr: `${fmt(rho)} جم/سم³`,
        primaryEn: `${fmt(rho)} g/cm³`,
        noteAr: rho < 1 ? 'يطفو فوق الماء (أقل من 1)' : rho > 1 ? 'يغوص في الماء (أكبر من 1)' : 'معلّق في الماء',
        noteEn: rho < 1 ? 'Floats in water (< 1)' : rho > 1 ? 'Sinks in water (> 1)' : 'Neutrally buoyant',
      };
    },
  },
  {
    id: 'sci-pressure',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'الضغط',
    titleEn: 'Pressure',
    descAr: 'القوة العمودية المؤثرة على وحدة المساحة.',
    descEn: 'Force applied per unit area.',
    formula: 'P = F / A',
    kind: 'calc',
    inputs: [
      { key: 'f', labelAr: 'القوة (نيوتن)', labelEn: 'Force (N)', type: 'number', defaultValue: '600' },
      { key: 'a', labelAr: 'المساحة (م²)', labelEn: 'Area (m²)', type: 'number', defaultValue: '0.2' },
    ],
    compute: (v) => {
      const p = num(v.a) !== 0 ? num(v.f) / num(v.a) : NaN;
      return {
        primaryAr: `${fmt(p)} باسكال`,
        primaryEn: `${fmt(p)} Pa`,
        details: [{ labelAr: 'كيلو باسكال', labelEn: 'kPa', value: fmt(p / 1000) }],
      };
    },
  },
  {
    id: 'sci-ohm',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'قانون أوم الكهربائي',
    titleEn: "Ohm's Law",
    descAr: 'حساب الجهد والتيار والقدرة الكهربائية.',
    descEn: 'Voltage and electrical power from I and R.',
    formula: 'V = I × R  |  P = I² R',
    kind: 'calc',
    inputs: [
      { key: 'i', labelAr: 'التيار (أمبير)', labelEn: 'Current (A)', type: 'number', defaultValue: '2.5' },
      { key: 'r', labelAr: 'المقاومة (أوم)', labelEn: 'Resistance (Ω)', type: 'number', defaultValue: '12' },
    ],
    compute: (v) => {
      const V = num(v.i) * num(v.r);
      const P = V * num(v.i);
      return {
        primaryAr: `V = ${fmt(V)} فولت`,
        primaryEn: `V = ${fmt(V)} V`,
        details: [{ labelAr: 'القدرة (واط)', labelEn: 'Power (W)', value: `${fmt(P)} W` }],
      };
    },
  },
  {
    id: 'sci-resistors',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'المقاومة المكافئة (توالي / توازي)',
    titleEn: 'Series & Parallel Resistors',
    descAr: 'حساب محصلة مقاومتين في الدوائر.',
    descEn: 'Equivalent resistance for two resistors.',
    formula: 'Rs = R₁+R₂  |  Rp = R₁R₂/(R₁+R₂)',
    kind: 'calc',
    inputs: [
      { key: 'r1', labelAr: 'R₁ (أوم)', labelEn: 'R₁ (Ω)', type: 'number', defaultValue: '6' },
      { key: 'r2', labelAr: 'R₂ (أوم)', labelEn: 'R₂ (Ω)', type: 'number', defaultValue: '12' },
    ],
    compute: (v) => {
      const r1 = num(v.r1), r2 = num(v.r2);
      return {
        primaryAr: `توالي: ${fmt(r1 + r2)} Ω | توازي: ${fmt(r1 + r2 !== 0 ? (r1 * r2) / (r1 + r2) : NaN)} Ω`,
        primaryEn: `Series: ${fmt(r1 + r2)} Ω | Parallel: ${fmt(r1 + r2 !== 0 ? (r1 * r2) / (r1 + r2) : NaN)} Ω`,
      };
    },
  },
  {
    id: 'sci-wave',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'سرعة الموجة والتردد',
    titleEn: 'Wave Speed & Period',
    descAr: 'العلاقة بين السرعة والطول الموجي والتردد.',
    descEn: 'Wave velocity from frequency and wavelength.',
    formula: 'v = f × λ  |  T = 1/f',
    kind: 'calc',
    inputs: [
      { key: 'f', labelAr: 'التردد (هرتز)', labelEn: 'Frequency (Hz)', type: 'number', defaultValue: '50' },
      { key: 'lam', labelAr: 'الطول الموجي (م)', labelEn: 'Wavelength (m)', type: 'number', defaultValue: '2.4' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.f) * num(v.lam))} م/ث`,
      primaryEn: `${fmt(num(v.f) * num(v.lam))} m/s`,
      details: [{ labelAr: 'الزمن الدوري T', labelEn: 'Period T', value: `${fmt(num(v.f) !== 0 ? 1 / num(v.f) : NaN)} s` }],
    }),
  },
  {
    id: 'sci-heat',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'كمية الحرارة المكتسبة',
    titleEn: 'Specific Heat Transfer',
    descAr: 'حساب الطاقة الحرارية اللازمة لتغير الحرارة.',
    descEn: 'Thermal energy from mass, c, and ΔT.',
    formula: 'Q = m × c × ΔT',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (كجم)', labelEn: 'Mass (kg)', type: 'number', defaultValue: '2' },
      { key: 'c', labelAr: 'الحرارة النوعية (للماء 4184)', labelEn: 'Specific Heat (J/kg·°C)', type: 'number', defaultValue: '4184' },
      { key: 'dt', labelAr: 'تغير الحرارة ΔT (°C)', labelEn: 'Temp Change ΔT (°C)', type: 'number', defaultValue: '15' },
    ],
    compute: (v) => {
      const Q = num(v.m) * num(v.c) * num(v.dt);
      return {
        primaryAr: `${fmt(Q, 2)} جول`,
        primaryEn: `${fmt(Q, 2)} J`,
        details: [{ labelAr: 'كيلوجول', labelEn: 'kJ', value: fmt(Q / 1000, 3) }],
      };
    },
  },
  {
    id: 'sci-pendulum',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'الزمن الدوري للبندول',
    titleEn: 'Simple Pendulum Period',
    descAr: 'زمن ذبذبة كاملة لبندول بسيط.',
    descEn: 'Full oscillation period from string length.',
    formula: 'T = 2π √(L / g)',
    kind: 'calc',
    inputs: [
      { key: 'l', labelAr: 'طول الخيط (متر)', labelEn: 'Length (m)', type: 'number', defaultValue: '1' },
    ],
    compute: (v) => {
      const T = 2 * Math.PI * Math.sqrt(Math.max(0, num(v.l)) / 9.81);
      return { primaryAr: `${fmt(T)} ثانية`, primaryEn: `${fmt(T)} s` };
    },
  },
  {
    id: 'sci-hooke',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'قانون هوك (النابض)',
    titleEn: "Hooke's Law (Spring)",
    descAr: 'القوة وطاقة الوضع المرونية في نابض.',
    descEn: 'Restoring force and elastic energy.',
    formula: 'F = k × x  |  PE = ½ k x²',
    kind: 'calc',
    inputs: [
      { key: 'k', labelAr: 'ثابت النابض (N/m)', labelEn: 'Spring Constant k', type: 'number', defaultValue: '200' },
      { key: 'x', labelAr: 'الاستطالة (متر)', labelEn: 'Extension x (m)', type: 'number', defaultValue: '0.15' },
    ],
    compute: (v) => ({
      primaryAr: `F = ${fmt(num(v.k) * num(v.x))} N`,
      primaryEn: `F = ${fmt(num(v.k) * num(v.x))} N`,
      details: [{ labelAr: 'طاقة الوضع المرونية', labelEn: 'Elastic PE', value: `${fmt(0.5 * num(v.k) * num(v.x) ** 2)} J` }],
    }),
  },

  // ===== CHEMISTRY (12) =====
  {
    id: 'sci-periodic',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'باحث الجدول الدوري',
    titleEn: 'Periodic Table Lookup',
    descAr: 'ابحث بالرمز أو الاسم أو العدد الذري.',
    descEn: 'Search element by symbol, name, or atomic number.',
    kind: 'reference',
    referenceItems: PERIODIC_TABLE.map(([z, sym, ar, en, mass, grp]) => ({
      headAr: `${sym} — ${ar} (${z})`,
      headEn: `${sym} — ${en} (${z})`,
      bodyAr: `الكتلة الذرية: ${mass} | التصنيف: ${grp}`,
      bodyEn: `Atomic Mass: ${mass} u | Group: ${grp}`,
      tag: String(z),
    })),
  },
  {
    id: 'sci-moles',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'حساب عدد المولات',
    titleEn: 'Moles Calculator',
    descAr: 'من الكتلة بالجرام والكتلة المولية.',
    descEn: 'Compute moles from mass and molar mass.',
    formula: 'n = m / M',
    kind: 'calc',
    inputs: [
      { key: 'm', labelAr: 'الكتلة (جرام)', labelEn: 'Mass (g)', type: 'number', defaultValue: '36' },
      { key: 'M', labelAr: 'الكتلة المولية (للماء 18.015)', labelEn: 'Molar Mass (g/mol)', type: 'number', defaultValue: '18.015' },
    ],
    compute: (v) => {
      const n = num(v.M) !== 0 ? num(v.m) / num(v.M) : NaN;
      return {
        primaryAr: `${fmt(n)} مول`,
        primaryEn: `${fmt(n)} mol`,
        details: [{ labelAr: 'عدد الجزيئات (×10²³)', labelEn: 'Molecules (×10²³)', value: fmt(n * 6.022, 3) }],
      };
    },
  },
  {
    id: 'sci-molar-mass',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'الكتل المولية للمركبات الشائعة',
    titleEn: 'Common Compound Molar Mass',
    descAr: 'اختر مركباً لمعرفة كتلته المولية فوراً.',
    descEn: 'Pick a compound for instant molar mass.',
    kind: 'calc',
    inputs: [
      {
        key: 'comp',
        labelAr: 'المركب الكيميائي',
        labelEn: 'Compound',
        type: 'select',
        defaultValue: 'H2O',
        options: Object.keys(COMP_MASSES).map((k) => ({ value: k, labelAr: k, labelEn: k })),
      },
    ],
    compute: (v) => {
      const mm = COMP_MASSES[v.comp] ?? 18.015;
      return {
        primaryAr: `${v.comp} = ${mm} جم/مول`,
        primaryEn: `${v.comp} = ${mm} g/mol`,
      };
    },
  },
  {
    id: 'sci-molarity',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'المولارية (تركيز المحلول)',
    titleEn: 'Molarity Calculator',
    descAr: 'عدد المولات في لتر واحد من المحلول.',
    descEn: 'Moles of solute per liter of solution.',
    formula: 'M = n / V(L)',
    kind: 'calc',
    inputs: [
      { key: 'n', labelAr: 'المولات (mol)', labelEn: 'Moles (mol)', type: 'number', defaultValue: '0.5' },
      { key: 'v', labelAr: 'الحجم (لتر)', labelEn: 'Volume (L)', type: 'number', defaultValue: '2' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.v) !== 0 ? num(v.n) / num(v.v) : NaN)} M`,
      primaryEn: `${fmt(num(v.v) !== 0 ? num(v.n) / num(v.v) : NaN)} M`,
    }),
  },
  {
    id: 'sci-dilution',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'معادلة التخفيف',
    titleEn: 'Dilution Law (C₁V₁ = C₂V₂)',
    descAr: 'احسب الحجم المطلوب لتحضير محلول مخفف.',
    descEn: 'Find volume needed for a diluted solution.',
    formula: 'V₂ = (C₁ × V₁) / C₂',
    kind: 'calc',
    inputs: [
      { key: 'c1', labelAr: 'التركيز الابتدائي C₁', labelEn: 'Initial Conc. C₁', type: 'number', defaultValue: '6' },
      { key: 'v1', labelAr: 'الحجم الابتدائي V₁ (mL)', labelEn: 'Initial Vol. V₁ (mL)', type: 'number', defaultValue: '50' },
      { key: 'c2', labelAr: 'التركيز المطلوب C₂', labelEn: 'Target Conc. C₂', type: 'number', defaultValue: '1.5' },
    ],
    compute: (v) => ({
      primaryAr: `V₂ = ${fmt(num(v.c2) !== 0 ? (num(v.c1) * num(v.v1)) / num(v.c2) : NaN)} مل`,
      primaryEn: `V₂ = ${fmt(num(v.c2) !== 0 ? (num(v.c1) * num(v.v1)) / num(v.c2) : NaN)} mL`,
    }),
  },
  {
    id: 'sci-ph',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'حاسبة الأس الهيدروجيني (pH)',
    titleEn: 'pH / pOH Analyzer',
    descAr: 'تحويل pH إلى pOH وتركيز [H+] وتصنيف المحلول.',
    descEn: 'Convert pH to pOH, [H+], and acidity type.',
    formula: 'pH + pOH = 14',
    kind: 'calc',
    inputs: [
      { key: 'ph', labelAr: 'قيمة pH (0–14)', labelEn: 'pH value (0–14)', type: 'number', defaultValue: '3.5' },
    ],
    compute: (v) => {
      const ph = Math.max(0, Math.min(14, num(v.ph, 7)));
      const typeAr = ph < 7 ? 'حمضي' : ph > 7 ? 'قاعدي' : 'متعادل';
      const typeEn = ph < 7 ? 'Acidic' : ph > 7 ? 'Basic' : 'Neutral';
      return {
        primaryAr: `${typeAr} (pOH = ${fmt(14 - ph, 2)})`,
        primaryEn: `${typeEn} (pOH = ${fmt(14 - ph, 2)})`,
        details: [{ labelAr: '[H⁺] (M)', labelEn: '[H⁺] (M)', value: Math.pow(10, -ph).toExponential(2) }],
      };
    },
  },
  {
    id: 'sci-temp',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'محول درجات الحرارة',
    titleEn: 'Temperature Converter',
    descAr: 'تحويل فوري بين مئوي وفهرنهايت وكلفن.',
    descEn: 'Instant Celsius / Fahrenheit / Kelvin conversion.',
    formula: 'K = °C + 273.15  |  °F = 1.8°C + 32',
    kind: 'converter',
    inputs: [
      { key: 'c', labelAr: 'الدرجة المئوية (°C)', labelEn: 'Celsius (°C)', type: 'number', defaultValue: '25' },
    ],
    compute: (v) => {
      const c = num(v.c);
      return {
        primaryAr: `${fmt(c * 1.8 + 32, 2)} °F  |  ${fmt(c + 273.15, 2)} K`,
        primaryEn: `${fmt(c * 1.8 + 32, 2)} °F  |  ${fmt(c + 273.15, 2)} K`,
      };
    },
  },
  {
    id: 'sci-yield',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'النسبة المئوية للمردود',
    titleEn: 'Percent Yield',
    descAr: 'مقارنة المردود الفعلي بالناتج النظري.',
    descEn: 'Actual yield divided by theoretical yield.',
    formula: '% Yield = (Actual / Theoretical) × 100',
    kind: 'calc',
    inputs: [
      { key: 'act', labelAr: 'المردود الفعلي (جم)', labelEn: 'Actual (g)', type: 'number', defaultValue: '18' },
      { key: 'theo', labelAr: 'المردود النظري (جم)', labelEn: 'Theoretical (g)', type: 'number', defaultValue: '24' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.theo) !== 0 ? (num(v.act) / num(v.theo)) * 100 : NaN, 2)}%`,
      primaryEn: `${fmt(num(v.theo) !== 0 ? (num(v.act) / num(v.theo)) * 100 : NaN, 2)}%`,
    }),
  },
  {
    id: 'sci-boyle',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'قانون بويل للغازات',
    titleEn: "Boyle's Gas Law",
    descAr: 'العلاقة العكسية بين الضغط والحجم.',
    descEn: 'Inverse pressure-volume relation at constant T.',
    formula: 'P₁V₁ = P₂V₂',
    kind: 'calc',
    inputs: [
      { key: 'p1', labelAr: 'P₁ (atm)', labelEn: 'P₁ (atm)', type: 'number', defaultValue: '2' },
      { key: 'v1', labelAr: 'V₁ (L)', labelEn: 'V₁ (L)', type: 'number', defaultValue: '5' },
      { key: 'v2', labelAr: 'V₂ (L)', labelEn: 'V₂ (L)', type: 'number', defaultValue: '2.5' },
    ],
    compute: (v) => ({
      primaryAr: `P₂ = ${fmt(num(v.v2) !== 0 ? (num(v.p1) * num(v.v1)) / num(v.v2) : NaN)} atm`,
      primaryEn: `P₂ = ${fmt(num(v.v2) !== 0 ? (num(v.p1) * num(v.v1)) / num(v.v2) : NaN)} atm`,
    }),
  },
  {
    id: 'sci-charles',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'قانون شارل للغازات',
    titleEn: "Charles's Gas Law",
    descAr: 'العلاقة الطردية بين الحجم ودرجة الحرارة (كلفن).',
    descEn: 'Volume vs temperature in Kelvin.',
    formula: 'V₁ / T₁ = V₂ / T₂',
    kind: 'calc',
    inputs: [
      { key: 'v1', labelAr: 'V₁ (L)', labelEn: 'V₁ (L)', type: 'number', defaultValue: '4' },
      { key: 't1', labelAr: 'T₁ (°C)', labelEn: 'T₁ (°C)', type: 'number', defaultValue: '27' },
      { key: 't2', labelAr: 'T₂ (°C)', labelEn: 'T₂ (°C)', type: 'number', defaultValue: '127' },
    ],
    compute: (v) => {
      const T1 = num(v.t1) + 273.15, T2 = num(v.t2) + 273.15;
      return {
        primaryAr: `V₂ = ${fmt(T1 > 0 ? (num(v.v1) * T2) / T1 : NaN)} L`,
        primaryEn: `V₂ = ${fmt(T1 > 0 ? (num(v.v1) * T2) / T1 : NaN)} L`,
      };
    },
  },
  {
    id: 'sci-idealgas',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'قانون الغاز المثالي',
    titleEn: 'Ideal Gas Law (PV = nRT)',
    descAr: 'حساب الضغط من المولات والحجم والحرارة.',
    descEn: 'Calculate pressure using R = 0.0821.',
    formula: 'P = nRT / V',
    kind: 'calc',
    inputs: [
      { key: 'n', labelAr: 'المولات n', labelEn: 'Moles n', type: 'number', defaultValue: '1' },
      { key: 't', labelAr: 'الحرارة (°C)', labelEn: 'Temp (°C)', type: 'number', defaultValue: '25' },
      { key: 'vol', labelAr: 'الحجم (L)', labelEn: 'Volume (L)', type: 'number', defaultValue: '24.47' },
    ],
    compute: (v) => {
      const P = num(v.vol) > 0 ? (num(v.n) * 0.0821 * (num(v.t) + 273.15)) / num(v.vol) : NaN;
      return { primaryAr: `P = ${fmt(P, 3)} atm`, primaryEn: `P = ${fmt(P, 3)} atm` };
    },
  },
  {
    id: 'sci-halflife',
    subject: 'science',
    categoryAr: 'كيمياء',
    categoryEn: 'Chemistry',
    titleAr: 'اضمحلال عمر النصف',
    titleEn: 'Half-Life Decay',
    descAr: 'الكمية المتبقية من مادة مشعة بعد زمن معين.',
    descEn: 'Remaining sample after elapsed time.',
    formula: 'N = N₀ × (½)^(t / t½)',
    kind: 'calc',
    inputs: [
      { key: 'n0', labelAr: 'الكمية الأصلية', labelEn: 'Initial Amount', type: 'number', defaultValue: '100' },
      { key: 't', labelAr: 'الزمن المنقضي', labelEn: 'Elapsed Time', type: 'number', defaultValue: '15' },
      { key: 'hl', labelAr: 'عمر النصف', labelEn: 'Half-Life', type: 'number', defaultValue: '5' },
    ],
    compute: (v) => {
      const rem = num(v.hl) > 0 ? num(v.n0) * Math.pow(0.5, num(v.t) / num(v.hl)) : NaN;
      return { primaryAr: `المتبقي: ${fmt(rem)}`, primaryEn: `Remaining: ${fmt(rem)}` };
    },
  },

  // ===== BIOLOGY & EARTH SCIENCE (12) =====
  {
    id: 'sci-dna',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'مترجم DNA إلى RNA والأحماض الأمينية',
    titleEn: 'DNA → mRNA → Amino Acid Translator',
    descAr: 'أدخل تسلسل DNA مثل ATGGCTTTC لتوليد mRNA والبروتين.',
    descEn: 'Enter DNA bases (A,T,G,C) to translate codons.',
    kind: 'text',
    inputs: [
      { key: 'seq', labelAr: 'تسلسل DNA', labelEn: 'DNA Sequence', type: 'text', defaultValue: 'ATGGCTTTCGCTTAA' },
    ],
    compute: (v) => {
      const dna = (v.seq || '').toUpperCase().replace(/[^ATGC]/g, '');
      const mrna = dna.replace(/A/g, 'u').replace(/T/g, 'A').replace(/C/g, 'g').replace(/G/g, 'C').toUpperCase();
      const codons = mrna.match(/.{1,3}/g) || [];
      const acids = codons.filter((c) => c.length === 3).map((c) => CODON_MAP[c] || '?');
      return {
        primaryAr: `mRNA: ${mrna || '—'}`,
        primaryEn: `mRNA: ${mrna || '—'}`,
        details: [{ labelAr: 'الأحماض الأمينية', labelEn: 'Amino Acids', value: acids.join(' - ') || '—' }],
      };
    },
  },
  {
    id: 'sci-punnett',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'مربع بانيت الوراثي (صفة واحدة)',
    titleEn: 'Punnett Square (Monohybrid)',
    descAr: 'احتمالات الطرز الجينية من تزاوج أبوين مثل Aa × Aa.',
    descEn: 'Offspring genotype ratios for 2-letter parents.',
    kind: 'text',
    inputs: [
      { key: 'p1', labelAr: 'الأب الأول (مثل Aa)', labelEn: 'Parent 1 (e.g. Aa)', type: 'text', defaultValue: 'Aa' },
      { key: 'p2', labelAr: 'الأب الثاني (مثل Aa)', labelEn: 'Parent 2 (e.g. Aa)', type: 'text', defaultValue: 'Aa' },
    ],
    compute: (v) => {
      const a = (v.p1 || 'Aa').trim().slice(0, 2);
      const b = (v.p2 || 'Aa').trim().slice(0, 2);
      if (a.length < 2 || b.length < 2) return { primaryAr: 'أدخل حرفين لكل أب', primaryEn: 'Enter 2 alleles per parent' };
      const counts = new Map<string, number>();
      for (const x of a) {
        for (const y of b) {
          const pair = [x, y].sort((m, n) => (m === m.toUpperCase() && n === n.toLowerCase() ? -1 : m === m.toLowerCase() && n === n.toUpperCase() ? 1 : m.localeCompare(n))).join('');
          counts.set(pair, (counts.get(pair) || 0) + 1);
        }
      }
      const res = Array.from(counts.entries()).map(([k, c]) => `${k}: ${c * 25}%`).join(' | ');
      return { primaryAr: res, primaryEn: res };
    },
  },
  {
    id: 'sci-hr',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'مناطق نبض القلب التدريبية',
    titleEn: 'Target Heart Rate Zones',
    descAr: 'الحد الأقصى للنبض ومناطق اللياقة.',
    descEn: 'Max HR and aerobic zone by age.',
    formula: 'HRmax = 220 - Age',
    kind: 'calc',
    inputs: [{ key: 'age', labelAr: 'العمر (سنة)', labelEn: 'Age (years)', type: 'number', defaultValue: '18' }],
    compute: (v) => {
      const max = Math.max(80, 220 - num(v.age, 18));
      return {
        primaryAr: `الأقصى: ${fmt(max, 0)} نبضة/د`,
        primaryEn: `Max: ${fmt(max, 0)} bpm`,
        details: [{ labelAr: 'منطقة اللياقة (60–80%)', labelEn: 'Aerobic Zone (60–80%)', value: `${Math.round(max * 0.6)}–${Math.round(max * 0.8)} bpm` }],
      };
    },
  },
  {
    id: 'sci-eco10',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'هرم الطاقة البيئي (قاعدة 10%)',
    titleEn: 'Ecological 10% Energy Rule',
    descAr: 'الطاقة المنتقلة عبر مستويات السلسلة الغذائية.',
    descEn: 'Energy transfer across trophic levels.',
    kind: 'calc',
    inputs: [{ key: 'e', labelAr: 'طاقة المنتجات (جول)', labelEn: 'Producer Energy (J)', type: 'number', defaultValue: '10000' }],
    compute: (v) => {
      const e = num(v.e);
      return {
        primaryAr: `مستهلك أول: ${fmt(e * 0.1)} J`,
        primaryEn: `Primary Consumer: ${fmt(e * 0.1)} J`,
        details: [
          { labelAr: 'مستهلك ثانوي', labelEn: 'Secondary', value: `${fmt(e * 0.01)} J` },
          { labelAr: 'مستهلك ثالثي', labelEn: 'Tertiary', value: `${fmt(e * 0.001)} J` },
        ],
      };
    },
  },
  {
    id: 'sci-popgrowth',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'معدل النمو السكاني للجماعة',
    titleEn: 'Population Growth Rate',
    descAr: 'المواليد والوفيات والهجرة.',
    descEn: 'Growth from births, deaths, and migration.',
    kind: 'calc',
    inputs: [
      { key: 'b', labelAr: 'المواليد', labelEn: 'Births', type: 'number', defaultValue: '120' },
      { key: 'd', labelAr: 'الوفيات', labelEn: 'Deaths', type: 'number', defaultValue: '40' },
      { key: 'im', labelAr: 'هجرة داخلية', labelEn: 'Immigration', type: 'number', defaultValue: '15' },
      { key: 'em', labelAr: 'هجرة خارجية', labelEn: 'Emigration', type: 'number', defaultValue: '10' },
    ],
    compute: (v) => {
      const g = num(v.b) - num(v.d) + num(v.im) - num(v.em);
      return { primaryAr: `صافي النمو: ${fmt(g, 0)} فرد`, primaryEn: `Net Growth: ${fmt(g, 0)}` };
    },
  },
  {
    id: 'sci-richter',
    subject: 'science',
    categoryAr: 'علوم الأرض',
    categoryEn: 'Earth Science',
    titleAr: 'مقارنة شدة الزلازل (ريختر)',
    titleEn: 'Richter Energy Comparison',
    descAr: 'كم مرة تزيد طاقة زلزال عن آخر.',
    descEn: 'Energy ratio between two magnitudes.',
    formula: 'Ratio ≈ 31.6^(M₂ - M₁)',
    kind: 'calc',
    inputs: [
      { key: 'm1', labelAr: 'الزلزال الأول M₁', labelEn: 'Magnitude 1', type: 'number', defaultValue: '4' },
      { key: 'm2', labelAr: 'الزلزال الثاني M₂', labelEn: 'Magnitude 2', type: 'number', defaultValue: '6' },
    ],
    compute: (v) => {
      const diff = num(v.m2) - num(v.m1);
      const ratio = Math.pow(31.6227, diff);
      return {
        primaryAr: `الطاقة أكبر بـ ${fmt(ratio, 1)} مرة`,
        primaryEn: `Energy is ${fmt(ratio, 1)}× larger`,
      };
    },
  },
  {
    id: 'sci-lightyear',
    subject: 'science',
    categoryAr: 'علوم الفضاء',
    categoryEn: 'Astronomy',
    titleAr: 'محول السنة الضوئية والوحدة الفلكية',
    titleEn: 'Light-Year & AU Converter',
    descAr: 'تحويل المسافات الكونية الشاسعة.',
    descEn: 'Convert light-years to km and AU.',
    kind: 'converter',
    inputs: [{ key: 'ly', labelAr: 'السنوات الضوئية', labelEn: 'Light-Years', type: 'number', defaultValue: '4.24' }],
    compute: (v) => {
      const ly = num(v.ly);
      return {
        primaryAr: `${fmt(ly * 63241, 0)} وحدة فلكية (AU)`,
        primaryEn: `${fmt(ly * 63241, 0)} AU`,
        details: [{ labelAr: 'بالكيلومتر', labelEn: 'In km', value: (ly * 9.461e12).toExponential(3) }],
      };
    },
  },
  {
    id: 'sci-altitude',
    subject: 'science',
    categoryAr: 'علوم الأرض',
    categoryEn: 'Earth Science',
    titleAr: 'الضغط الجوي والحرارة مع الارتفاع',
    titleEn: 'Temperature Lapse by Altitude',
    descAr: 'انخفاض الحرارة بمعدل 6.5°C لكل كيلومتر.',
    descEn: 'Estimate air temp drop with elevation.',
    kind: 'calc',
    inputs: [
      { key: 't0', labelAr: 'حرارة سطح البحر (°C)', labelEn: 'Sea Level Temp (°C)', type: 'number', defaultValue: '30' },
      { key: 'h', labelAr: 'الارتفاع (متر)', labelEn: 'Altitude (m)', type: 'number', defaultValue: '2000' },
    ],
    compute: (v) => ({
      primaryAr: `${fmt(num(v.t0) - (num(v.h) / 1000) * 6.5, 1)} °C`,
      primaryEn: `${fmt(num(v.t0) - (num(v.h) / 1000) * 6.5, 1)} °C`,
    }),
  },
  {
    id: 'sci-body-systems',
    subject: 'science',
    categoryAr: 'أحياء',
    categoryEn: 'Biology',
    titleAr: 'دليل أجهزة جسم الإنسان',
    titleEn: 'Human Body Systems Guide',
    descAr: 'ملخص سريع لوظيفة وأعضاء كل جهاز.',
    descEn: 'Quick summary of organ systems.',
    kind: 'reference',
    referenceItems: [
      { headAr: 'الجهاز الدوري', headEn: 'Circulatory System', bodyAr: 'القلب والأوعية والدم — نقل الأكسجين والغذاء.', bodyEn: 'Heart, vessels, blood — oxygen & nutrient transport.' },
      { headAr: 'الجهاز التنفسي', headEn: 'Respiratory System', bodyAr: 'الرئتان والقصبة الهوائية — تبادل O₂ و CO₂.', bodyEn: 'Lungs, trachea — gas exchange.' },
      { headAr: 'الجهاز العصبي', headEn: 'Nervous System', bodyAr: 'الدماغ والحبل الشوكي والأعصاب — التحكم والاستجابة.', bodyEn: 'Brain, spinal cord, nerves — control & signals.' },
      { headAr: 'الجهاز الهضمي', headEn: 'Digestive System', bodyAr: 'المعدة والأمعاء والكبد — تفكيك الطعام وامتصاصه.', bodyEn: 'Stomach, intestines, liver — nutrient absorption.' },
      { headAr: 'الجهاز المناعي', headEn: 'Immune System', bodyAr: 'كريات الدم البيضاء والعقد اللمفاوية — الدفاع ضد العدوى.', bodyEn: 'White blood cells, lymph nodes — defense.' },
      { headAr: 'الجهاز الهيكلي والعضلي', headEn: 'Skeletal & Muscular', bodyAr: 'العظام والعضلات — الدعامة والحركة وحماية الأعضاء.', bodyEn: 'Bones & muscles — structure and movement.' },
    ],
  },
  {
    id: 'sci-states',
    subject: 'science',
    categoryAr: 'كيمياء وفيزياء',
    categoryEn: 'Matter',
    titleAr: 'تحولات حالات المادة',
    titleEn: 'Phase Changes Guide',
    descAr: 'مرجع سريع للانصهار والتبخر والتسامي والتكاثف.',
    descEn: 'Quick reference for phase transitions.',
    kind: 'reference',
    referenceItems: [
      { headAr: 'انصهار (ماص للحرارة)', headEn: 'Melting (Endothermic)', bodyAr: 'صلب ← سائل', bodyEn: 'Solid → Liquid' },
      { headAr: 'تجمد (طارد للحرارة)', headEn: 'Freezing (Exothermic)', bodyAr: 'سائل ← صلب', bodyEn: 'Liquid → Solid' },
      { headAr: 'تبخر / غليان (ماص)', headEn: 'Vaporization (Endo)', bodyAr: 'سائل ← غاز', bodyEn: 'Liquid → Gas' },
      { headAr: 'تكاثف (طارد)', headEn: 'Condensation (Exo)', bodyAr: 'غاز ← سائل', bodyEn: 'Gas → Liquid' },
      { headAr: 'تسامي (ماص)', headEn: 'Sublimation (Endo)', bodyAr: 'صلب ← غاز مباشرة', bodyEn: 'Solid → Gas directly' },
      { headAr: 'ترسيب (طارد)', headEn: 'Deposition (Exo)', bodyAr: 'غاز ← صلب مباشرة', bodyEn: 'Gas → Solid directly' },
    ],
  },
  {
    id: 'sci-method',
    subject: 'science',
    categoryAr: 'مهارات علمية',
    categoryEn: 'Inquiry',
    titleAr: 'خطوات الطريقة العلمية',
    titleEn: 'Scientific Method Steps',
    descAr: 'تسلسل إجراء التجارب والأبحاث العلمية.',
    descEn: 'Ordered steps for experiments.',
    kind: 'reference',
    referenceItems: [
      { headAr: '1. الملاحظة وطرح السؤال', headEn: '1. Observation & Question', bodyAr: 'رصد ظاهرة طبيعية وصياغة سؤال قابل للاختبار.', bodyEn: 'Observe and ask a testable question.' },
      { headAr: '2. الفرضية', headEn: '2. Hypothesis', bodyAr: 'تفسير مؤقت وتوقع قابل للقياس (إذا... فإن...).', bodyEn: 'Testable prediction (If..., then...).' },
      { headAr: '3. التجربة والمتغيرات', headEn: '3. Experiment & Variables', bodyAr: 'متغير مستقل، تابع، وضابط (ثابت).', bodyEn: 'Independent, dependent, and control variables.' },
      { headAr: '4. تحليل البيانات', headEn: '4. Data Analysis', bodyAr: 'تنظيم النتائج في جداول ورسوم بيانية.', bodyEn: 'Tables, charts, and calculations.' },
      { headAr: '5. الاستنتاج والتواصل', headEn: '5. Conclusion', bodyAr: 'قبول أو رفض الفرضية ومشاركة النتائج.', bodyEn: 'Support/reject hypothesis and report.' },
    ],
  },
  {
    id: 'sci-em-spectrum',
    subject: 'science',
    categoryAr: 'فيزياء',
    categoryEn: 'Physics',
    titleAr: 'ترتيب الطيف الكهرومغناطيسي',
    titleEn: 'Electromagnetic Spectrum',
    descAr: 'من الأطول موجياً (الأقل طاقة) إلى الأقصر (الأعلى طاقة).',
    descEn: 'Ordered from lowest to highest energy.',
    kind: 'reference',
    referenceItems: [
      { headAr: 'موجات الراديو', headEn: 'Radio Waves', bodyAr: 'أطول موجة، أقل تردد وطاقة — البث والاتصالات.', bodyEn: 'Longest λ, lowest energy — broadcasting.' },
      { headAr: 'الميكروويف', headEn: 'Microwaves', bodyAr: 'الرادار وتسخين الطعام والاتصالات الفضائية.', bodyEn: 'Radar, cooking, satellite links.' },
      { headAr: 'الأشعة تحت الحمراء', headEn: 'Infrared', bodyAr: 'الحرارة وأجهزة التحكم عن بُعد.', bodyEn: 'Heat imaging & remotes.' },
      { headAr: 'الضوء المرئي', headEn: 'Visible Light', bodyAr: 'الأحمر ← البنفسجي (400–700 nm).', bodyEn: 'Red → Violet (400–700 nm).' },
      { headAr: 'الأشعة فوق البنفسجية', headEn: 'Ultraviolet (UV)', bodyAr: 'التعقيم وفيتامين د.', bodyEn: 'Sterilization & vitamin D.' },
      { headAr: 'الأشعة السينية وغاما', headEn: 'X-Rays & Gamma', bodyAr: 'أعلى تردد وطاقة — التصوير الطبي والنووية.', bodyEn: 'Highest energy — medical imaging & nuclear.' },
    ],
  },
];
