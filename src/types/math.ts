export type LangCode = 'ar' | 'en' | 'fr' | 'es' | 'de' | 'tr' | 'ru' | 'zh';

export type RoundingMode = 'auto' | '0' | '1' | '2' | '3' | '4' | '6' | 'exact';

export type AngleMode = 'DEG' | 'RAD';

export type ModuleId =
  | 'mod-home'
  | 'mod-arabic'
  | 'mod-math'
  | 'mod-english'
  | 'mod-science'
  | 'mod-calc'
  | 'mod-equations'
  | 'mod-calculus'
  | 'mod-functions'
  | 'mod-complex'
  | 'mod-ratios'
  | 'mod-shapes2d'
  | 'mod-trig'
  | 'mod-graph'
  | 'mod-3d'
  | 'mod-matrices'
  | 'mod-stats'
  | 'mod-finance'
  | 'mod-number-theory'
  | 'mod-adv-algebra'
  | 'mod-discrete'
  | 'mod-analytic'
  | 'mod-linear-pro'
  | 'mod-multivar'
  | 'mod-diffgeom'
  | 'mod-numtheory-pro'
  | 'mod-stochastic'
  | 'mod-opt-control'
  | 'mod-special-fns'
  | 'mod-pde-physics'
  | 'mod-algo-coding'
  | 'mod-astro-coord'
  | 'mod-econ-or'
  | 'mod-pure-visual'
  | 'mod-ai'
  | 'mod-exam'
  | 'mod-nafis-qudurat'
  | 'mod-study-hub'
  | 'mod-study-studio'
  | 'mod-plans'
  | 'mod-formulas'
  | 'mod-currency'
  | 'mod-health'
  | 'mod-extras'
  | 'mod-history';

export interface SolutionStep {
  title: string;
  detail: string;
  formula?: string;
}

export interface SolutionResult {
  banner: string;
  steps: SolutionStep[];
  metrics?: Array<{ label: string; value: string }>;
}

export interface HistoryRecord {
  id: string;
  category: string;
  moduleId: ModuleId;
  query: string;
  result: string;
  timestamp: string;
  pinned?: boolean;
  note?: string;
}

export interface CalcTapeItem {
  id: string;
  expr: string;
  result: string;
  angleMode: AngleMode;
  timestamp: string;
}

export interface UserProfile {
  name: string;
  email?: string;
  isGuest: boolean;
  joinedAt: string;
}

export type DiagramColor = 'sky' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';

export interface DiagramElement {
  type: 'point' | 'segment' | 'polygon' | 'circle' | 'vector' | 'rect' | 'curve' | 'label' | 'bar';
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  r?: number;
  w?: number;
  h?: number;
  points?: Array<{ x: number; y: number }>;
  samples?: Array<{ x: number; y: number }>;
  label?: string;
  color?: DiagramColor;
  dashed?: boolean;
  filled?: boolean;
}

export interface DiagramPayload {
  title: string;
  subtitle?: string;
  showGrid: boolean;
  showAxes: boolean;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  elements: DiagramElement[];
}

export interface DiagramQuota {
  limit: number;
  used: number;
  remaining: number;
  resetDate: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  diagramImageUrl?: string;
  diagramTitle?: string;
  diagramSubtitle?: string;
  diagramLoading?: boolean;
  lang?: LangCode;
  mode?: 'solve' | 'simplify' | 'verify' | 'study_hint';
  timestamp: string;
  isError?: boolean;
}

export type Shape2DType =
  | 'triangle_sss'
  | 'triangle_bh'
  | 'circle'
  | 'rectangle'
  | 'square'
  | 'trapezoid'
  | 'rhombus'
  | 'parallelogram'
  | 'polygon'
  | 'ellipse';

export type TrigMode =
  | 'ratios'
  | 'inverse'
  | 'law_cos'
  | 'law_sin'
  | 'pythagoras'
  | 'deg_rad';

export type Solid3DType =
  | 'cube'
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'pyramid';

export interface StudyPracticeQuestion {
  id: string;
  promptAr: string;
  promptEn: string;
  answer: number;
  tolerance?: number;
  hintAr: string;
  hintEn: string;
}

export interface StudyLesson {
  id: string;
  week: number;
  titleAr: string;
  titleEn: string;
  durationMin: number;
  targetModule: ModuleId;
  summaryAr: string;
  summaryEn: string;
  keyFormulas: string[];
  practice: StudyPracticeQuestion;
}

export interface StudyPlan {
  id: string;
  titleAr: string;
  titleEn: string;
  audienceAr: string;
  audienceEn: string;
  levelAr: string;
  levelEn: string;
  durationWeeks: number;
  descriptionAr: string;
  descriptionEn: string;
  lessons: StudyLesson[];
}

export type NafisQuduratTrack = 'nafis_g3' | 'nafis_g6' | 'nafis_g9' | 'nafis_g12' | 'qudurat';

export type NafisQuduratFocus = 'all' | 'math' | 'science' | 'reading' | 'quant' | 'verbal';

export type NafisQuduratLang = 'ar' | 'en';

export type QuestionFigure =
  | {
      kind: 'right_triangle';
      aLabel: string;
      bLabel: string;
      cLabel: string;
      caption?: string;
    }
  | {
      kind: 'angle_pair';
      mode: 'complementary' | 'supplementary' | 'parallel_transversal';
      givenDeg: number;
      anglePos?: 'corresponding' | 'alt_interior';
      caption?: string;
    }
  | {
      kind: 'polygon';
      sides: number;
      label: string;
      caption?: string;
    }
  | {
      kind: 'similar_triangles';
      scale: number;
      smallLabel: string;
      bigLabel: string;
      caption?: string;
    }
  | {
      kind: 'coordinate_grid';
      points: Array<{ x: number; y: number; label: string; color?: string }>;
      connect?: boolean;
      dashedTransform?: boolean;
      caption?: string;
    }
  | {
      kind: 'circle';
      radiusLabel: string;
      mode?: 'radius' | 'diameter';
      caption?: string;
    }
  | {
      kind: 'solid_3d';
      shape: 'prism' | 'cylinder' | 'pyramid' | 'cone' | 'sphere';
      labels: { a?: string; b?: string; h?: string; r?: string };
      caption?: string;
    }
  | {
      kind: 'histogram';
      title: string;
      bins: Array<{ label: string; value: number }>;
      yLabel?: string;
    }
  | {
      kind: 'box_plot';
      title: string;
      min: number;
      q1: number;
      median: number;
      q3: number;
      max: number;
    }
  | {
      kind: 'pie_chart';
      title: string;
      slices: Array<{ label: string; pct: number; color: string }>;
    }
  | {
      kind: 'bar_chart';
      title: string;
      bars: Array<{ label: string; value: number; unit?: string; color?: string }>;
    };

export interface GeneratedExamQuestion {
  id: string;
  track: NafisQuduratTrack;
  section: string;
  skillTag: string;
  difficulty: 'easy' | 'medium' | 'hard';
  prompt: string;
  passage?: string;
  figure?: QuestionFigure;
  comparisonA?: string;
  comparisonB?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  shortcut: string;
}

export interface NafisQuduratAttempt {
  id: string;
  date: string;
  track: NafisQuduratTrack;
  focus: NafisQuduratFocus;
  examLang: NafisQuduratLang;
  score: number;
  total: number;
  accuracy: number;
  timeUsedSec: number;
  durationSec: number;
}

