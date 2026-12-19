export type StudySubjectId = 'science' | 'arabic' | 'english' | 'social_tech' | 'logic_study';

export type StudyToolKind = 'calc' | 'text' | 'reference' | 'converter';

export interface StudyToolInput {
  key: string;
  labelAr: string;
  labelEn: string;
  type: 'number' | 'text' | 'textarea' | 'select';
  defaultValue: string;
  placeholderAr?: string;
  placeholderEn?: string;
  options?: Array<{ value: string; labelAr: string; labelEn: string }>;
}

export interface StudyToolResult {
  primaryAr: string;
  primaryEn: string;
  details?: Array<{ labelAr: string; labelEn: string; value: string }>;
  noteAr?: string;
  noteEn?: string;
}

export interface StudyToolDef {
  id: string;
  subject: StudySubjectId;
  categoryAr: string;
  categoryEn: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  formula?: string;
  kind: StudyToolKind;
  inputs?: StudyToolInput[];
  compute?: (vals: Record<string, string>) => StudyToolResult;
  referenceItems?: Array<{
    headAr: string;
    headEn: string;
    bodyAr: string;
    bodyEn: string;
    tag?: string;
  }>;
}

export const fmt = (n: number, d = 4): string => {
  if (!Number.isFinite(n)) return '—';
  const rounded = Number(n.toFixed(d));
  return String(rounded);
};

export const num = (v: string | undefined, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
