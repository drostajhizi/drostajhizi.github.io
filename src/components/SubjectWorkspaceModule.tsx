import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BookOpen,
  Bot,
  Calculator,
  Check,
  ClipboardCheck,
  Copy,
  Dna,
  FlaskConical,
  Globe,
  Languages,
  PenTool,
  RotateCcw,
  Search,
  Sparkles,
  Type,
  Wand2,
  Wrench,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { LangCode, ModuleId } from '../types/math';
import type { StudyToolDef } from '../data/studyToolsTypes';
import { SCIENCE_TOOLS } from '../data/studyToolsScience';
import { ARABIC_TOOLS, ENGLISH_TOOLS } from '../data/studyToolsLangs';
import {
  ARABIC_CURRICULUM,
  BIOLOGY_CURRICULUM,
  CHEMISTRY_CURRICULUM,
  ENGLISH_CURRICULUM,
  PHYSICS_CURRICULUM,
  type CurriculumTopic,
} from '../data/subjectDeepContent';
import {
  ARABIC_CALLIGRAPHY_STYLES,
  ARABIC_EXPRESSION_TEMPLATES,
  ARABIC_IRAB_BANK,
  ARABIC_SPELLING_RULES,
  EARTH_SPACE_CURRICULUM,
  ENGLISH_SENTENCE_FRAMES,
  ENGLISH_VOCAB_PACKS,
} from '../data/arabicEnglishRichContent';
import { SubjectAiTutor, type AiSubjectId } from './SubjectAiTutor';
import { ArabicEvaluatorPanel, type ArabicEvalMode } from './ArabicEvaluatorPanel';
import { SmartEvaluatorsPanel } from './SmartEvaluatorsPanel';
import { TopicQuizPanel } from './TopicQuizPanel';
import { EnglishChallengePanel } from './EnglishChallengePanel';
import { EnglishTranslatorPanel } from './EnglishTranslatorPanel';
import { ToeflVocabPanel } from './ToeflVocabPanel';
import type { ScienceBranchId } from './HomePortalModule';

export type WorkspaceSubject = 'arabic' | 'english' | 'science' | 'math';

interface SubjectWorkspaceModuleProps {
  subject: WorkspaceSubject;
  lang: LangCode;
  t: TranslationBundle;
  initialScienceBranch?: ScienceBranchId;
  onSelectModule: (id: ModuleId) => void;
  onBackHome: () => void;
  onRecordHistory: (category: string, query: string, result: string) => void;
}

type InnerTab =
  | 'tools'
  | 'evaluator'
  | 'smart-eval'
  | 'en-challenge'
  | 'translator'
  | 'quiz'
  | 'guide'
  | 'irab'
  | 'expression'
  | 'spelling'
  | 'calligraphy'
  | 'vocab'
  | 'frames'
  | 'ai';

const MATH_GROUPS: Array<{ titleAr: string; titleEn: string; ids: ModuleId[] }> = [
  {
    titleAr: 'الحساب والجبر والمعادلات',
    titleEn: 'Core Arithmetic & Algebra',
    ids: ['mod-calc', 'mod-equations', 'mod-functions', 'mod-ratios', 'mod-complex', 'mod-adv-algebra'],
  },
  {
    titleAr: 'التفاضل والتكامل والتحليل المتقدم',
    titleEn: 'Calculus & Advanced Analysis',
    ids: ['mod-calculus', 'mod-multivar', 'mod-special-fns', 'mod-pde-physics', 'mod-opt-control'],
  },
  {
    titleAr: 'الهندسة والتمثيل البياني',
    titleEn: 'Geometry & Graphing',
    ids: ['mod-shapes2d', 'mod-trig', 'mod-graph', 'mod-3d', 'mod-analytic', 'mod-diffgeom', 'mod-astro-coord', 'mod-pure-visual'],
  },
  {
    titleAr: 'المصفوفات والإحصاء والتطبيقات',
    titleEn: 'Matrices, Stats & Applied Math',
    ids: ['mod-matrices', 'mod-linear-pro', 'mod-stats', 'mod-stochastic', 'mod-discrete', 'mod-algo-coding', 'mod-number-theory', 'mod-numtheory-pro', 'mod-finance', 'mod-econ-or'],
  },
  {
    titleAr: 'الموسوعة والاختبارات',
    titleEn: 'Formulas & Practice Exams',
    ids: ['mod-formulas', 'mod-exam', 'mod-plans'],
  },
];

function getToolDefaults(tool: StudyToolDef): Record<string, string> {
  const out: Record<string, string> = {};
  if (tool.inputs) {
    for (const inp of tool.inputs) out[inp.key] = inp.defaultValue;
  }
  return out;
}

function classifyScienceTool(tool: StudyToolDef): ScienceBranchId {
  const cat = tool.categoryAr;
  if (cat.includes('كيمياء') && !cat.includes('وفيزياء')) return 'chemistry';
  if (cat.includes('أحياء')) return 'biology';
  if (cat.includes('الأرض') || cat.includes('الفضاء')) return 'earth';
  return 'physics';
}

export const SubjectWorkspaceModule: React.FC<SubjectWorkspaceModuleProps> = ({
  subject,
  lang,
  t,
  initialScienceBranch = 'physics',
  onSelectModule,
  onBackHome,
  onRecordHistory,
}) => {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [tab, setTab] = useState<InnerTab>('tools');
  const [scienceBranch, setScienceBranch] = useState<ScienceBranchId>(initialScienceBranch);
  const [toolQuery, setToolQuery] = useState('');
  const [guideQuery, setGuideQuery] = useState('');
  const [vocabQuery, setVocabQuery] = useState('');
  const [selectedToolId, setSelectedToolId] = useState<string>('');
  const [inputsByTool, setInputsByTool] = useState<Record<string, Record<string, string>>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [evalInitMode, setEvalInitMode] = useState<ArabicEvalMode>('essay');

  // Live Arabic Calligraphy studio state
  const [calligraphyText, setCalligraphyText] = useState('العِلمُ نورٌ ودروسُ تجهيز رفيقُ النجاح');
  const [calligraphySize, setCalligraphySize] = useState(38);

  useEffect(() => {
    if (subject === 'science') setScienceBranch(initialScienceBranch);
  }, [initialScienceBranch, subject]);

  useEffect(() => {
    setToolQuery('');
    setGuideQuery('');
    setVocabQuery('');
    setTab('tools');
  }, [subject]);

  const rawTools: StudyToolDef[] = useMemo(() => {
    if (subject === 'arabic') return ARABIC_TOOLS;
    if (subject === 'english') return ENGLISH_TOOLS;
    if (subject === 'science') {
      return SCIENCE_TOOLS.filter((tool) => {
        const b = classifyScienceTool(tool);
        if (scienceBranch === 'earth') return b === 'earth';
        if (scienceBranch === 'chemistry') {
          return b === 'chemistry' || tool.categoryAr.includes('كيمياء');
        }
        return b === scienceBranch;
      });
    }
    return [];
  }, [scienceBranch, subject]);

  const filteredTools = useMemo(() => {
    const q = toolQuery.trim().toLowerCase();
    if (!q) return rawTools;
    return rawTools.filter(
      (item) =>
        item.titleAr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.descAr.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q) ||
        (item.formula ? item.formula.toLowerCase().includes(q) : false)
    );
  }, [rawTools, toolQuery]);

  const activeTool = useMemo(() => {
    const found = filteredTools.find((x) => x.id === selectedToolId);
    return found ?? filteredTools[0] ?? null;
  }, [filteredTools, selectedToolId]);

  const activeVals = activeTool ? (inputsByTool[activeTool.id] ?? getToolDefaults(activeTool)) : {};
  const computed = useMemo(() => {
    if (!activeTool?.compute) return null;
    try {
      return activeTool.compute(activeVals);
    } catch {
      return { primaryAr: 'تحقق من المدخلات', primaryEn: 'Check inputs' };
    }
  }, [activeTool, activeVals]);

  const curriculumTopics: CurriculumTopic[] = useMemo(() => {
    if (subject === 'arabic') return ARABIC_CURRICULUM;
    if (subject === 'english') return ENGLISH_CURRICULUM;
    if (subject === 'science') {
      if (scienceBranch === 'chemistry') return CHEMISTRY_CURRICULUM;
      if (scienceBranch === 'biology') return BIOLOGY_CURRICULUM;
      if (scienceBranch === 'earth') return EARTH_SPACE_CURRICULUM;
      return PHYSICS_CURRICULUM;
    }
    return [];
  }, [scienceBranch, subject]);

  const filteredTopics = useMemo(() => {
    const q = guideQuery.trim().toLowerCase();
    if (!q) return curriculumTopics;
    return curriculumTopics
      .map((topic) => ({
        ...topic,
        points: topic.points.filter(
          (p) =>
            p.headAr.toLowerCase().includes(q) ||
            p.headEn.toLowerCase().includes(q) ||
            p.detailAr.toLowerCase().includes(q) ||
            p.detailEn.toLowerCase().includes(q) ||
            (p.formula ? p.formula.toLowerCase().includes(q) : false)
        ),
      }))
      .filter(
        (topic) =>
          topic.points.length > 0 ||
          topic.titleAr.toLowerCase().includes(q) ||
          topic.titleEn.toLowerCase().includes(q)
      );
  }, [curriculumTopics, guideQuery]);

  const filteredVocabPacks = useMemo(() => {
    const q = vocabQuery.trim().toLowerCase();
    if (!q) return ENGLISH_VOCAB_PACKS;
    return ENGLISH_VOCAB_PACKS.map((pack) => ({
      ...pack,
      items: pack.items.filter(
        (it) =>
          it.word.toLowerCase().includes(q) ||
          it.meaningAr.toLowerCase().includes(q) ||
          it.example.toLowerCase().includes(q)
      ),
    })).filter((pack) => pack.items.length > 0);
  }, [vocabQuery]);

  const aiConfig = useMemo<{
    aiSubject: AiSubjectId;
    titleAr: string;
    titleEn: string;
    subtitleAr: string;
    subtitleEn: string;
    startersAr: string[];
    startersEn: string[];
    placeholderAr: string;
    placeholderEn: string;
  }>(() => {
    if (subject === 'arabic') {
      return {
        aiSubject: 'arabic',
        titleAr: 'معلم لغتي الذكي (AI)',
        titleEn: 'AI Arabic Tutor',
        subtitleAr:
          'اكتب أي جملة للإعراب، أو اطلب كتابة تعبير أو رسالة رسمية، أو اسأل عن الرسم الإملائي والهمزات والخطوط العربية والبلاغة والعروض.',
        subtitleEn:
          'Ask about Arabic I’rab (parsing), essay writing, spelling, calligraphy, rhetoric, or verbal Qudurat.',
        startersAr: [
          'أعرب: العلمُ نورٌ والجهلُ ظلامٌ',
          'اكتب لي تعبيراً قصيراً عن أهمية الوقت',
          'الفرق بين خط النسخ والرقعة والثلث',
        ],
        startersEn: [
          'Parse: العلمُ نورٌ',
          'Write a short Arabic essay about time',
          'Difference between Naskh, Ruqah, and Thuluth',
        ],
        placeholderAr: 'اكتب جملة للإعراب أو موضوع تعبير أو سؤالاً في لغتي...',
        placeholderEn: 'Ask an Arabic grammar, writing, or calligraphy question...',
      };
    }
    if (subject === 'english') {
      return {
        aiSubject: 'english',
        titleAr: 'معلم اللغة الإنجليزية الذكي (AI)',
        titleEn: 'AI English Tutor',
        subtitleAr:
          'صحّح أي فقرة إنجليزية، واسأل عن Grammar والأزمنة الـ 12، ومفردات STEP/IELTS (Vocabulary)، وقوالب الجمل (Sentence Frames).',
        subtitleEn:
          'Check writing, practice Grammar & 12 tenses, build STEP/IELTS Vocabulary, and generate custom Sentence Frames.',
        startersAr: [
          'صحح الجملة: She don’t like going to school yesterday',
          'أعطني 5 قوالب جمل (Frames) لكتابة رأيي في مقال IELTS',
          'الفرق بين Present Perfect و Past Simple',
        ],
        startersEn: [
          'Correct: She don’t like going yesterday',
          'Give 5 essay opinion sentence frames',
          'Present Perfect vs Past Simple',
        ],
        placeholderAr: 'اكتب جملة للتصحيح أو اطلب قواعد أو مفردات أو Frames...',
        placeholderEn: 'Paste English text or ask about grammar, vocab, or frames...',
      };
    }
    if (subject === 'science') {
      if (scienceBranch === 'chemistry') {
        return {
          aiSubject: 'chemistry',
          titleAr: 'معلم الكيمياء الذكي (AI)',
          titleEn: 'AI Chemistry Tutor',
          subtitleAr:
            'اسأل عن وزن المعادلات، المول والكتلة المولية، الجدول الدوري، الروابط، الغازات، pH، الاتزان، أو الكيمياء العضوية.',
          subtitleEn:
            'Ask about balancing equations, moles, periodic trends, bonding, pH, gases, or organic chemistry.',
          startersAr: [
            'زن المعادلة: Fe + O₂ → Fe₂O₃',
            'احسب عدد المولات في 36 جم من الماء H₂O',
            'اشرح الفرق بين الرابطة الأيونية والتساهمية',
          ],
          startersEn: [
            'Balance: Fe + O₂ → Fe₂O₃',
            'Find moles in 36 g of H₂O',
            'Ionic vs covalent bonding',
          ],
          placeholderAr: 'اكتب معادلة للوزن أو سؤالاً في الكيمياء...',
          placeholderEn: 'Ask a Chemistry problem or equation...',
        };
      }
      if (scienceBranch === 'biology') {
        return {
          aiSubject: 'biology',
          titleAr: 'معلم علم الأحياء الذكي (AI)',
          titleEn: 'AI Biology Tutor',
          subtitleAr:
            'اسأل عن الخلية، البناء الضوئي والتنفس الخلوي، DNA وتصنيع البروتين، الانقسام المتساوي والمنصف، الوراثة، وأجهزة الجسم.',
          subtitleEn:
            'Ask about cells, photosynthesis, respiration, DNA/RNA, mitosis/meiosis, genetics, or body systems.',
          startersAr: [
            'الفرق بين الانقسام المتساوي والمنصف',
            'قارن بين الخلية النباتية والحيوانية',
            'اشرح عملية نسخ DNA إلى mRNA',
          ],
          startersEn: [
            'Mitosis vs Meiosis summary',
            'Plant vs animal cell organelles',
            'Explain DNA transcription',
          ],
          placeholderAr: 'اكتب سؤالاً في علم الأحياء أو الوراثة...',
          placeholderEn: 'Ask a Biology or genetics question...',
        };
      }
      if (scienceBranch === 'earth') {
        return {
          aiSubject: 'science',
          titleAr: 'معلم علوم الأرض والفضاء (AI)',
          titleEn: 'AI Earth & Space Tutor',
          subtitleAr:
            'اسأل عن طبقات الأرض، الصخور والمعادن، الصفائح التكتونية، الطقس والمناخ، المجموعة الشمسية، وأطوار القمر والنجوم.',
          subtitleEn:
            'Ask about Earth layers, rocks, plate tectonics, weather, solar system, and moon phases.',
          startersAr: [
            'ما الفرق بين الصخور النارية والرسوبية والمتحولة؟',
            'لماذا تحدث الفصول الأربعة؟',
            'اشرح دورة الماء في الطبيعة باختصار',
          ],
          startersEn: [
            'Igneous vs sedimentary vs metamorphic rocks',
            'Why do Earth’s four seasons occur?',
            'Summarize the water cycle',
          ],
          placeholderAr: 'اكتب سؤالاً في علوم الأرض أو الفضاء...',
          placeholderEn: 'Ask an Earth & Space question...',
        };
      }
      return {
        aiSubject: 'physics',
        titleAr: 'معلم الفيزياء الذكي (AI)',
        titleEn: 'AI Physics Tutor',
        subtitleAr:
          'اكتب أي مسألة في الحركة، نيوتن، الشغل والطاقة، الكهرباء والمغناطيسية، الموجات والبصريات، أو الفيزياء الحديثة.',
        subtitleEn:
          'Ask about kinematics, forces, energy, circuits, waves, optics, or modern physics.',
        startersAr: [
          'جسم كتلته 5kg يتسارع بـ 4m/s²، احسب القوة',
          'احسب المقاومة المكافئة لـ 6Ω و 3Ω على التوازي',
          'اشرح قانون سنل للانكسار بمثال',
        ],
        startersEn: [
          'Find force for 5 kg at 4 m/s²',
          'Parallel resistance of 6 Ω and 3 Ω',
          'Explain Snell’s law with an example',
        ],
        placeholderAr: 'اكتب مسألة فيزياء أو قانوناً تريد شرحه...',
        placeholderEn: 'Ask a Physics problem or formula...',
      };
    }
    return {
      aiSubject: 'math',
      titleAr: 'معلم الرياضيات الذكي (AI)',
      titleEn: 'AI Math Tutor',
      subtitleAr:
        'اكتب أي معادلة أو مسألة جبر أو تفاضل أو هندسة أو إحصاء (أو التقط صورة) وسأشرح الحل خطوة بخطوة.',
      subtitleEn:
        'Enter any equation, calculus, geometry, or statistics problem (or upload a photo) for step-by-step help.',
      startersAr: [
        'حل المعادلة: 2x² - 5x - 3 = 0',
        'احسب مشتقة f(x) = x³ · sin(x)',
        'مساحة مثلث أضلاعه 6 و 8 و 10',
      ],
      startersEn: [
        'Solve 2x² - 5x - 3 = 0',
        'Derivative of x³ · sin(x)',
        'Area of a 6-8-10 triangle',
      ],
      placeholderAr: 'اكتب مسألة رياضيات أو أرفق صورتها...',
      placeholderEn: 'Type a math problem or upload a photo...',
    };
  }, [scienceBranch, subject]);

  const headerMeta = useMemo(() => {
    if (subject === 'arabic') {
      return {
        titleAr: 'لغتي (اللغة العربية الشاملة)',
        titleEn: 'Arabic Language (Lughati)',
        descAr: 'الإعراب، التعبير والإنشاء، الرسم الإملائي، استوديو الخطوط العربية، 40 أداة، ومعلم لغتي الذكي.',
        descEn: 'I’rab, Expression, Spelling, Arabic Calligraphy Studio, 40 tools & AI tutor.',
        icon: <BookOpen className="h-5 w-5 text-amber-600 dark:text-amber-400" />,
      };
    }
    if (subject === 'english') {
      return {
        titleAr: 'اللغة الإنجليزية (Grammar · Vocabulary · Frames)',
        titleEn: 'English Hub (Grammar · Vocabulary · Frames)',
        descAr: 'جميع القواعد والأزمنة الـ 12، قوائم المفردات، قوالب الجمل الجاهزة (Frames)، 40 أداة، ومعلم إنجليزي ذكي.',
        descEn: 'Complete Grammar, Vocabulary packs, copyable Sentence Frames, 40 tools & AI tutor.',
        icon: <Languages className="h-5 w-5 text-teal-600 dark:text-teal-400" />,
      };
    }
    if (subject === 'science') {
      return {
        titleAr: 'العلوم (فيزياء · كيمياء · أحياء · الأرض والفضاء)',
        titleEn: 'Science (Physics · Chemistry · Biology · Earth)',
        descAr: 'اختر فرع العلوم بالأسفل للوصول إلى الحاسبات والقوانين والملخصات ومعلم الذكاء الاصطناعي المخصص للفرع.',
        descEn: 'Switch between Physics, Chemistry, Biology, and Earth & Space with branch-specific AI tutoring.',
        icon: <FlaskConical className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />,
      };
    }
    return {
      titleAr: 'الرياضيات الشاملة',
      titleEn: 'Mathematics Hub',
      descAr: 'جميع الآلات الحاسبة والمختبرات الـ 29 كما هي + موسوعة القوانين + معلم الرياضيات الذكي.',
      descEn: 'All 29 interactive math & engineering labs + formula vault + AI math tutor.',
      icon: <Calculator className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />,
    };
  }, [subject]);

  const copyResult = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  const tabBtnCls = (active: boolean, emerald = false) =>
    `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
      active
        ? emerald
          ? 'border-emerald-600 bg-emerald-600 text-white'
          : 'border-sky-600 bg-sky-600 text-white'
        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-sky-400'
    }`;

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Header Card */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
        <div className="space-y-1 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex h-8 items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline mb-1"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
          </button>
          <div className="flex items-center gap-2.5">
            {headerMeta.icon}
            <h2 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
              {isAr ? headerMeta.titleAr : headerMeta.titleEn}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {isAr ? headerMeta.descAr : headerMeta.descEn}
          </p>
        </div>

        {/* Science Branch Switcher */}
        {subject === 'science' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {[
              { id: 'physics' as ScienceBranchId, labelAr: 'الفيزياء', labelEn: 'Physics', icon: <Atom className="h-4 w-4" /> },
              { id: 'chemistry' as ScienceBranchId, labelAr: 'الكيمياء', labelEn: 'Chemistry', icon: <FlaskConical className="h-4 w-4" /> },
              { id: 'biology' as ScienceBranchId, labelAr: 'علم الأحياء', labelEn: 'Biology', icon: <Dna className="h-4 w-4" /> },
              { id: 'earth' as ScienceBranchId, labelAr: 'الأرض والفضاء', labelEn: 'Earth & Space', icon: <Globe className="h-4 w-4" /> },
            ].map((br) => {
              const active = scienceBranch === br.id;
              return (
                <button
                  key={br.id}
                  type="button"
                  onClick={() => {
                    setScienceBranch(br.id);
                    setSelectedToolId('');
                    setToolQuery('');
                  }}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors ${
                    active
                      ? 'border-cyan-600 bg-cyan-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:border-cyan-500'
                  }`}
                >
                  {br.icon}
                  <span>{isAr ? br.labelAr : br.labelEn}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Inner Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 dark:border-slate-800 pt-3">
          <button type="button" onClick={() => setTab('tools')} className={tabBtnCls(tab === 'tools')}>
            <Wrench className="h-3.5 w-3.5" />
            <span>
              {subject === 'math'
                ? isAr ? 'المختبرات (29)' : 'Labs (29)'
                : isAr ? `الأدوات (${rawTools.length})` : `Tools (${rawTools.length})`}
            </span>
          </button>

          {subject === 'arabic' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEvalInitMode('essay');
                  setTab('evaluator');
                }}
                className={tabBtnCls(tab === 'evaluator', true)}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>{isAr ? 'تقييم التعبير وتصحيح الإعراب' : 'Essay & I’rab Evaluator'}</span>
              </button>
              <button type="button" onClick={() => setTab('irab')} className={tabBtnCls(tab === 'irab')}>
                <BookOpen className="h-3.5 w-3.5" />
                <span>{isAr ? 'الإعراب والنحو' : 'I’rab & Grammar'}</span>
              </button>
              <button type="button" onClick={() => setTab('expression')} className={tabBtnCls(tab === 'expression')}>
                <PenTool className="h-3.5 w-3.5" />
                <span>{isAr ? 'التعبير والإنشاء' : 'Expression'}</span>
              </button>
              <button type="button" onClick={() => setTab('spelling')} className={tabBtnCls(tab === 'spelling')}>
                <Type className="h-3.5 w-3.5" />
                <span>{isAr ? 'الرسم الإملائي' : 'Spelling'}</span>
              </button>
              <button type="button" onClick={() => setTab('calligraphy')} className={tabBtnCls(tab === 'calligraphy')}>
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isAr ? 'الخطوط العربية' : 'Calligraphy'}</span>
              </button>
            </>
          )}

          {subject === 'english' && (
            <>
              <button
                type="button"
                onClick={() => setTab('translator')}
                className={tabBtnCls(tab === 'translator', true)}
              >
                <Languages className="h-3.5 w-3.5" />
                <span>{isAr ? 'المترجم الذكي (صوت وتصوير)' : 'Smart Translator'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('en-challenge')}
                className={tabBtnCls(tab === 'en-challenge', true)}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>{isAr ? 'اختبار الكتابة والقواعد' : 'Writing & Grammar Exam'}</span>
              </button>
              <button type="button" onClick={() => setTab('guide')} className={tabBtnCls(tab === 'guide')}>
                <BookOpen className="h-3.5 w-3.5" />
                <span>Grammar</span>
              </button>
              <button type="button" onClick={() => setTab('vocab')} className={tabBtnCls(tab === 'vocab')}>
                <Type className="h-3.5 w-3.5" />
                <span>{isAr ? 'كلمات توفل (50,000)' : 'TOEFL Vocab (50k)'}</span>
              </button>
              <button type="button" onClick={() => setTab('frames')} className={tabBtnCls(tab === 'frames')}>
                <PenTool className="h-3.5 w-3.5" />
                <span>Frames</span>
              </button>
            </>
          )}

          {subject === 'science' && (
            <button type="button" onClick={() => setTab('guide')} className={tabBtnCls(tab === 'guide')}>
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isAr ? 'الملخص والقوانين' : 'Study Guide'}</span>
            </button>
          )}

          {subject === 'arabic' && (
            <button type="button" onClick={() => setTab('guide')} className={tabBtnCls(tab === 'guide')}>
              <BookOpen className="h-3.5 w-3.5" />
              <span>{isAr ? 'الموسوعة والبلاغة' : 'Reference'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('smart-eval')}
            className={tabBtnCls(tab === 'smart-eval', true)}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>
              {subject === 'arabic'
                ? isAr
                  ? 'أدوات التقييم الذكية (21)'
                  : 'Smart AI Evaluators (21)'
                : subject === 'science'
                  ? isAr
                    ? 'أدوات التقييم الذكية (18)'
                    : 'Smart AI Evaluators (18)'
                  : subject === 'english'
                    ? isAr
                      ? 'أدوات التقييم الذكية (17)'
                      : 'Smart AI Evaluators (17)'
                    : isAr
                      ? 'أدوات التقييم الذكية (8)'
                      : 'Smart AI Evaluators (8)'}
            </span>
          </button>

          <button type="button" onClick={() => setTab('quiz')} className={tabBtnCls(tab === 'quiz', true)}>
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>{isAr ? 'اختبار شامل / بأي موضوع' : 'Topic & Full Quiz'}</span>
          </button>

          <button type="button" onClick={() => setTab('ai')} className={tabBtnCls(tab === 'ai', true)}>
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAr ? 'المعلم الذكي AI' : 'AI Tutor'}</span>
          </button>
        </div>
      </section>

      {/* MATH: All 29 original labs */}
      {tab === 'tools' && subject === 'math' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3">
            <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              {isAr
                ? 'جميع آلات ومختبرات الرياضيات الـ 29 كما هي، بالإضافة للمحلل الذكي بالكاميرا.'
                : 'All 29 original math labs and calculators, plus camera AI solver.'}
            </div>
            <button
              type="button"
              onClick={() => onSelectModule('mod-ai')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>{isAr ? 'المحلل بالكاميرا' : 'Camera AI'}</span>
            </button>
          </div>

          {MATH_GROUPS.map((grp) => (
            <section
              key={grp.titleEn}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? grp.titleAr : grp.titleEn}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {grp.ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectModule(id)}
                    className="flex h-12 items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-3.5 text-start text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                  >
                    <span className="truncate">{t.modules[id]}</span>
                    {isAr ? (
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    )}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* INTERACTIVE TOOLS (Arabic / English / Science) */}
      {tab === 'tools' && subject !== 'math' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={toolQuery}
                  onChange={(e) => setToolQuery(e.target.value)}
                  placeholder={isAr ? 'ابحث في أدوات هذا القسم...' : 'Search tools...'}
                  className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 ps-9 pe-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-[60dvh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredTools.map((tool) => {
                const active = activeTool?.id === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setSelectedToolId(tool.id)}
                    className={`block w-full px-3.5 py-3 text-start transition-colors ${
                      active
                        ? 'bg-sky-50/90 dark:bg-sky-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/45'
                    }`}
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {isAr ? tool.titleAr : tool.titleEn}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {isAr ? tool.descAr : tool.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {activeTool && (
            <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3.5">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isAr ? activeTool.categoryAr : activeTool.categoryEn}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {isAr ? activeTool.titleAr : activeTool.titleEn}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    {isAr ? activeTool.descAr : activeTool.descEn}
                  </p>
                </div>
                {activeTool.inputs && (
                  <button
                    type="button"
                    onClick={() =>
                      setInputsByTool((prev) => ({
                        ...prev,
                        [activeTool.id]: getToolDefaults(activeTool),
                      }))
                    }
                    aria-label={isAr ? 'إعادة ضبط' : 'Reset'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
              </div>

              {activeTool.formula && (
                <div
                  dir="ltr"
                  className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-3 py-2 font-math text-xs sm:text-sm text-sky-700 dark:text-sky-300 overflow-x-auto"
                >
                  {activeTool.formula}
                </div>
              )}

              {activeTool.inputs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeTool.inputs.map((inp) => {
                    const val = activeVals[inp.key] ?? inp.defaultValue;
                    const wide = inp.type === 'textarea' || activeTool.inputs!.length === 1;
                    return (
                      <div key={inp.key} className={wide ? 'sm:col-span-2' : ''}>
                        <label
                          htmlFor={`sw-${activeTool.id}-${inp.key}`}
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                        >
                          {isAr ? inp.labelAr : inp.labelEn}
                        </label>
                        {inp.type === 'textarea' ? (
                          <textarea
                            id={`sw-${activeTool.id}-${inp.key}`}
                            rows={4}
                            value={val}
                            onChange={(e) =>
                              setInputsByTool((prev) => ({
                                ...prev,
                                [activeTool.id]: {
                                  ...(prev[activeTool.id] ?? getToolDefaults(activeTool)),
                                  [inp.key]: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                          />
                        ) : inp.type === 'select' && inp.options ? (
                          <select
                            id={`sw-${activeTool.id}-${inp.key}`}
                            value={val}
                            onChange={(e) =>
                              setInputsByTool((prev) => ({
                                ...prev,
                                [activeTool.id]: {
                                  ...(prev[activeTool.id] ?? getToolDefaults(activeTool)),
                                  [inp.key]: e.target.value,
                                },
                              }))
                            }
                            className="h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                          >
                            {inp.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? opt.labelAr : opt.labelEn}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`sw-${activeTool.id}-${inp.key}`}
                            type={inp.type === 'number' ? 'number' : 'text'}
                            step="any"
                            value={val}
                            onChange={(e) =>
                              setInputsByTool((prev) => ({
                                ...prev,
                                [activeTool.id]: {
                                  ...(prev[activeTool.id] ?? getToolDefaults(activeTool)),
                                  [inp.key]: e.target.value,
                                },
                              }))
                            }
                            className="h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 font-math tabular-nums focus:border-sky-500 focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {computed && (
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="text-lg font-bold text-sky-700 dark:text-sky-300 font-math tabular-nums break-words">
                      {isAr ? computed.primaryAr : computed.primaryEn}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void copyResult(
                          isAr ? computed.primaryAr : computed.primaryEn,
                          activeTool.id
                        )
                      }
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
                    >
                      {copiedId === activeTool.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{isAr ? 'نسخ' : 'Copy'}</span>
                    </button>
                  </div>
                  {computed.details && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">
                      {computed.details.map((d, i) => (
                        <div
                          key={i}
                          className="flex items-baseline justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800/60"
                        >
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {isAr ? d.labelAr : d.labelEn}
                          </span>
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-math tabular-nums text-end">
                            {d.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTool.referenceItems && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                  {activeTool.referenceItems.map((item, idx) => (
                    <div key={idx} className="py-2.5 space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {isAr ? item.headAr : item.headEn}
                        </h4>
                        {item.tag && (
                          <span dir="ltr" className="text-xs font-math text-sky-700 dark:text-sky-400">
                            {item.tag}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                        {isAr ? item.bodyAr : item.bodyEn}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ARABIC TAB: ESSAY GRADER & I'RAB CHECKER / PARSER */}
      {tab === 'evaluator' && subject === 'arabic' && (
        <ArabicEvaluatorPanel
          key={evalInitMode}
          lang={lang}
          initialMode={evalInitMode}
          onRecordHistory={onRecordHistory}
        />
      )}

      {/* ENGLISH TAB: ESSAY WRITING & GRAMMAR SENTENCE CHALLENGE EXAM */}
      {tab === 'en-challenge' && subject === 'english' && (
        <EnglishChallengePanel lang={lang} onRecordHistory={onRecordHistory} />
      )}

      {/* ENGLISH TAB: SMART MULTILINGUAL TRANSLATOR (TEXT + OCR + MIC + TTS) */}
      {tab === 'translator' && subject === 'english' && (
        <EnglishTranslatorPanel lang={lang} onRecordHistory={onRecordHistory} />
      )}

      {/* SMART AI EVALUATORS (80 TOTAL: Arabic 21 · Science 18 · English 17 · Math 8 · Nafis 8 · Qudurat 8) */}
      {tab === 'smart-eval' && (
        <SmartEvaluatorsPanel
          subject={subject}
          scienceBranch={subject === 'science' ? scienceBranch : undefined}
          lang={lang}
          onRecordHistory={onRecordHistory}
          onOpenArabicCoreEval={
            subject === 'arabic'
              ? () => {
                  setEvalInitMode('essay');
                  setTab('evaluator');
                }
              : undefined
          }
        />
      )}

      {/* PER-TOPIC & COMPREHENSIVE QUIZ (ALL 4 SUBJECTS) */}
      {tab === 'quiz' && (
        <TopicQuizPanel
          subject={subject}
          scienceBranch={subject === 'science' ? scienceBranch : undefined}
          lang={lang}
          onRecordHistory={onRecordHistory}
        />
      )}

      {/* ARABIC TAB: I'RAB BANK */}
      {tab === 'irab' && subject === 'arabic' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              نماذج إعراب محلولة بالتفصيل مع التشكيل — أو جرّب تصحيح إعرابك وإعراب أي جملة فوراً.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setEvalInitMode('check_irab');
                  setTab('evaluator');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-50 dark:bg-sky-950/35 px-3.5 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
              >
                <span>صحّح إعرابي</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEvalInitMode('parse_irab');
                  setTab('evaluator');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>أعرب جملتك بالذكاء الاصطناعي</span>
              </button>
            </div>
          </div>
          {ARABIC_IRAB_BANK.map((ex, i) => (
            <section
              key={i}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {ex.sentenceAr}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">{ex.categoryAr}</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                {ex.breakdown.map((b, j) => (
                  <div key={j} className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 py-2.5">
                    <div className="sm:col-span-3 text-sm font-bold text-sky-700 dark:text-sky-400">
                      {b.word}
                    </div>
                    <div className="sm:col-span-9 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {b.role}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ARABIC TAB: EXPRESSION & WRITING TEMPLATES */}
      {tab === 'expression' && subject === 'arabic' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ARABIC_EXPRESSION_TEMPLATES.map((tpl) => (
            <section
              key={tpl.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{tpl.typeAr}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    {tpl.summaryAr}
                  </p>
                </div>
                <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">العناصر والترتيب:</div>
                  <ul className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc ps-5">
                    {tpl.structureAr.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200">عبارات افتتاحية: </span>
                  {tpl.startersAr.join(' · ')}
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 p-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                  {tpl.sampleAr}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyResult(tpl.sampleAr, tpl.id)}
                className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500"
              >
                {copiedId === tpl.id ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>نسخ النموذج</span>
              </button>
            </section>
          ))}
        </div>
      )}

      {/* ARABIC TAB: SPELLING (الرسم الإملائي) */}
      {tab === 'spelling' && subject === 'arabic' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 divide-y divide-slate-100 dark:divide-slate-800/80">
          {ARABIC_SPELLING_RULES.map((rule, idx) => (
            <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {rule.titleAr}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {rule.ruleAr}
              </p>
              <div className="text-xs sm:text-sm font-semibold text-sky-700 dark:text-sky-400">
                أمثلة: {rule.examplesAr}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* ARABIC TAB: LIVE CALLIGRAPHY STUDIO (الخطوط العربية) */}
      {tab === 'calligraphy' && subject === 'arabic' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-8">
                <label
                  htmlFor="calligraphy-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  اكتب أي نص عربي لمعاينته بكل الخطوط العربية:
                </label>
                <input
                  id="calligraphy-input"
                  type="text"
                  value={calligraphyText}
                  onChange={(e) => setCalligraphyText(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div className="md:col-span-4 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>حجم الخط</span>
                  <span className="font-math tabular-nums">{calligraphySize}px</span>
                </div>
                <input
                  type="range"
                  min={22}
                  max={60}
                  value={calligraphySize}
                  onChange={(e) => setCalligraphySize(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARABIC_CALLIGRAPHY_STYLES.map((st) => (
              <section
                key={st.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{st.nameAr}</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{st.nameEn}</span>
                </div>
                <div
                  dir="rtl"
                  style={{ fontFamily: st.fontFamily, fontSize: `${calligraphySize}px` }}
                  className="min-h-[86px] flex items-center justify-center rounded-lg bg-slate-50 dark:bg-slate-900/60 px-4 py-5 text-center text-slate-900 dark:text-white leading-relaxed break-words"
                >
                  {calligraphyText || 'العِلمُ نورٌ'}
                </div>
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">النشأة: </strong>
                    {st.originAr}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">الخصائص: </strong>
                    {st.traitsAr}
                  </div>
                  <div>
                    <strong className="text-slate-800 dark:text-slate-200">الاستخدامات: </strong>
                    {st.usesAr}
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      {/* ENGLISH TAB: 50,000 TOEFL VOCABULARY BANK + CORE PACKS */}
      {tab === 'vocab' && subject === 'english' && (
        <div className="space-y-6">
          <ToeflVocabPanel lang={lang} />

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {isAr ? 'باقات المفردات الأساسية المصنفة' : 'Categorized Core Vocabulary Packs'}
            </h3>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={vocabQuery}
                onChange={(e) => setVocabQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في الباقات الأساسية...' : 'Search core vocabulary packs...'}
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] ps-10 pe-4 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredVocabPacks.map((pack) => (
              <section
                key={pack.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {isAr ? pack.titleAr : pack.titleEn}
                  </h3>
                  <span className="text-xs text-slate-500 tabular-nums">{pack.items.length}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {pack.items.map((it, idx) => (
                    <div key={idx} className="py-2.5 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span dir="ltr" className="text-sm font-bold text-teal-700 dark:text-teal-300">
                          {it.word} <span className="text-xs font-normal text-slate-400">({it.pos})</span>
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {it.meaningAr}
                        </span>
                      </div>
                      <p dir="ltr" className="text-xs text-slate-500 dark:text-slate-400 text-start">
                        {it.example}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          </div>
        </div>
      )}

      {/* ENGLISH TAB: SENTENCE FRAMES */}
      {tab === 'frames' && subject === 'english' && (
        <div className="space-y-4">
          {ENGLISH_SENTENCE_FRAMES.map((grp) => (
            <section
              key={grp.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-3"
            >
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {isAr ? grp.titleAr : grp.titleEn}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                {grp.frames.map((fr, idx) => {
                  const key = `${grp.id}-${idx}`;
                  return (
                    <div key={key} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="space-y-1 min-w-0">
                        <div dir="ltr" className="text-sm font-bold text-sky-700 dark:text-sky-300 text-start">
                          {fr.pattern}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{fr.usageAr}</div>
                        <div dir="ltr" className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 text-start">
                          “{fr.example}”
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copyResult(fr.pattern, key)}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-sky-500 w-fit"
                      >
                        {copiedId === key ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{isAr ? 'نسخ' : 'Copy'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* CURRICULUM GUIDE (Science / Arabic / English Grammar) */}
      {tab === 'guide' && subject !== 'math' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={guideQuery}
              onChange={(e) => setGuideQuery(e.target.value)}
              placeholder={
                isAr ? 'ابحث في القوانين والقواعد والملخصات...' : 'Search laws, rules & summaries...'
              }
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] ps-10 pe-4 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>

          {filteredTopics.map((topic) => (
            <section
              key={topic.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-3"
            >
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {isAr ? topic.titleAr : topic.titleEn}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {isAr ? topic.summaryAr : topic.summaryEn}
                </p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200 dark:border-slate-800">
                {topic.points.map((pt, idx) => (
                  <div key={idx} className="py-3 space-y-1.5">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {isAr ? pt.headAr : pt.headEn}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isAr ? pt.detailAr : pt.detailEn}
                    </p>
                    {pt.formula && (
                      <div
                        dir="ltr"
                        className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-3 py-1.5 font-math text-xs text-sky-700 dark:text-sky-300 overflow-x-auto"
                      >
                        {pt.formula}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* BUILT-IN SUBJECT AI TUTOR */}
      {tab === 'ai' && (
        <SubjectAiTutor
          subject={aiConfig.aiSubject}
          lang={lang}
          titleAr={aiConfig.titleAr}
          titleEn={aiConfig.titleEn}
          subtitleAr={aiConfig.subtitleAr}
          subtitleEn={aiConfig.subtitleEn}
          starterPromptsAr={aiConfig.startersAr}
          starterPromptsEn={aiConfig.startersEn}
          placeholderAr={aiConfig.placeholderAr}
          placeholderEn={aiConfig.placeholderEn}
          onRecordHistory={onRecordHistory}
        />
      )}
    </div>
  );
};
