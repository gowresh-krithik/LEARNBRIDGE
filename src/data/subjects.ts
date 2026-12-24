import {
  Calculator,
  Gauge,
  Zap,
  GitBranch,
  Cpu,
  type LucideIcon,
} from 'lucide-react';
import {
  DEMO_SERIES_CURRENT_QUESTION,
  DIAGNOSTIC_QUESTIONS,
  REASSESSMENT_QUESTIONS,
  getConceptCategory,
  type ConceptCategory,
} from './dataset';
import type { QuestionItem } from '../types/learnbridge';

export interface SubjectModule {
  id: ConceptCategory;
  titleEn: string;
  titleTa: string;
  subtitleEn: string;
  subtitleTa: string;
  range: [number, number];
  icon: LucideIcon;
  accentHex: string;
  /** Tailwind classes tailored for crisp contrast in both Light and Dark mode */
  iconBgClass: string;
  iconTextClass: string;
  barClass: string;
  ringClass: string;
  badgeTextClass: string;
}

export const SUBJECT_MODULES: SubjectModule[] = [
  {
    id: 'Foundations',
    titleEn: 'Math Foundations',
    titleTa: 'கணித அடித்தளம்',
    subtitleEn: 'Arithmetic & equation solving',
    subtitleTa: 'எண்கணிதம் & சமன்பாடுகள்',
    range: [1, 5],
    icon: Calculator,
    accentHex: '#3B82F6',
    iconBgClass: 'bg-blue-500/12 dark:bg-blue-500/15',
    iconTextClass: 'text-blue-600 dark:text-blue-400',
    barClass: 'bg-blue-500',
    ringClass: 'hover:border-blue-500/50',
    badgeTextClass: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'Units & Charge',
    titleEn: 'Units & Charge',
    titleTa: 'அலகுகள் & மின்னூட்டம்',
    subtitleEn: 'Conversions, charge & current',
    subtitleTa: 'அலகு மாற்றம் & மின்னோட்டம்',
    range: [6, 10],
    icon: Gauge,
    accentHex: '#10B981',
    iconBgClass: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    iconTextClass: 'text-emerald-600 dark:text-emerald-400',
    barClass: 'bg-emerald-500',
    ringClass: 'hover:border-emerald-500/50',
    badgeTextClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: "Ohm's Law",
    titleEn: "Ohm's Law",
    titleTa: 'ஓம் விதி',
    subtitleEn: 'Voltage, current & resistance',
    subtitleTa: 'மின்னழுத்தம், மின்னோட்டம் & தடை',
    range: [11, 15],
    icon: Zap,
    accentHex: '#F59E0B',
    iconBgClass: 'bg-amber-500/12 dark:bg-amber-500/15',
    iconTextClass: 'text-amber-600 dark:text-amber-400',
    barClass: 'bg-amber-500',
    ringClass: 'hover:border-amber-500/50',
    badgeTextClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'Series & Parallel',
    titleEn: 'Series & Parallel',
    titleTa: 'தொடர் & இணைச் சுற்றுகள்',
    subtitleEn: 'Networks, dividers & KCL',
    subtitleTa: 'பிரிப்பிகள் & மின்னோட்டப் பகிர்வு',
    range: [16, 24],
    icon: GitBranch,
    accentHex: '#0EA5E9',
    iconBgClass: 'bg-sky-500/12 dark:bg-sky-500/15',
    iconTextClass: 'text-sky-600 dark:text-sky-400',
    barClass: 'bg-sky-500',
    ringClass: 'hover:border-sky-500/50',
    badgeTextClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'Kirchhoff & Power',
    titleEn: 'Kirchhoff & Power',
    titleTa: 'கிர்க்காஃப் & மின்திறன்',
    subtitleEn: 'Loops, heating & energy',
    subtitleTa: 'மூடிய சுற்று & ஆற்றல்',
    range: [25, 30],
    icon: Cpu,
    accentHex: '#8B5CF6',
    iconBgClass: 'bg-purple-500/12 dark:bg-purple-500/15',
    iconTextClass: 'text-purple-600 dark:text-purple-400',
    barClass: 'bg-purple-500',
    ringClass: 'hover:border-purple-500/50',
    badgeTextClass: 'text-purple-600 dark:text-purple-400',
  },
];

export function getSubjectForConcept(conceptId: number): SubjectModule {
  const cat = getConceptCategory(conceptId);
  return SUBJECT_MODULES.find((m) => m.id === cat) ?? SUBJECT_MODULES[0];
}

/** Core exam-priority DC Circuits concepts highlighted under "High Weightage". */
export const HIGH_WEIGHTAGE_CONCEPT_IDS = new Set<number>([
  11, 12, 13, 16, 17, 18, 19, 20, 21, 22, 24, 25, 27, 28, 29, 30,
]);

export function getAllQuestions(): QuestionItem[] {
  return [
    DEMO_SERIES_CURRENT_QUESTION,
    ...DIAGNOSTIC_QUESTIONS,
    ...REASSESSMENT_QUESTIONS,
  ];
}

export function findQuestionById(id: string): QuestionItem | undefined {
  return getAllQuestions().find((q) => q.id === id);
}

export function getQuestionCountForConcept(conceptId: number): number {
  const diag = DIAGNOSTIC_QUESTIONS.filter((q) => q.concept === conceptId).length;
  const reass = REASSESSMENT_QUESTIONS.filter((q) => q.concept === conceptId).length;
  return diag + reass;
}

export interface MCQOption {
  id: string;
  value: number;
  label: string;
}

function formatNumeric(val: number): string {
  if (Number.isInteger(val)) return String(val);
  const rounded = Math.round(val * 1000) / 1000;
  return String(rounded);
}

/**
 * Generates 4 deterministic, realistic numeric choices for a question so users
 * can tap wide rounded answer cards in distraction-free practice mode.
 * Always includes the exact answer and common diagnostic distractors (e.g. 6 A for DEMO-17-1).
 */
export function buildMCQOptions(question: QuestionItem): MCQOption[] {
  const correct = question.answer;
  const unitSuffix = question.unit ? ` ${question.unit}` : '';
  const values = new Set<number>([correct]);

  // Classic misconception value for the 24 V / (4 Ω + 2 Ω) demo scenario
  if (question.id === 'DEMO-17-1') {
    values.add(6);
    values.add(12);
    values.add(3);
  } else {
    const candidates: number[] = [];
    if (Math.abs(correct) >= 1) {
      if (Number.isInteger(correct)) {
        candidates.push(
          correct * 2,
          Math.max(1, correct + Math.max(1, Math.round(Math.abs(correct) * 0.5))),
          Math.max(1, correct - Math.max(1, Math.round(Math.abs(correct) * 0.25))),
          correct + 2,
          correct + 4,
          Math.max(1, Math.round(correct / 2))
        );
      } else {
        candidates.push(
          Math.round(correct * 10 * 1000) / 1000,
          Math.round(correct * 2 * 1000) / 1000,
          Math.round((correct / 2) * 1000) / 1000,
          Math.round((correct + 0.5) * 1000) / 1000
        );
      }
    } else if (correct > 0) {
      candidates.push(
        Math.round(correct * 10 * 10000) / 10000,
        Math.round(correct * 100 * 10000) / 10000,
        Math.round(correct * 2 * 10000) / 10000,
        Math.round((correct / 2) * 10000) / 10000
      );
    } else {
      candidates.push(1, 2, 4, 6);
    }

    for (const c of candidates) {
      if (values.size >= 4) break;
      if (Number.isFinite(c) && c >= 0 && Math.abs(c - correct) > 1e-6) {
        values.add(c);
      }
    }
    let step = 1;
    while (values.size < 4) {
      values.add(Math.round((correct + step) * 100) / 100);
      step += 1;
    }
  }

  // Deterministic shuffle based on question ID hash
  let seed = 0;
  for (let i = 0; i < question.id.length; i += 1) {
    seed = (seed * 31 + question.id.charCodeAt(i)) % 997;
  }
  const ordered = Array.from(values);
  for (let i = ordered.length - 1; i > 0; i -= 1) {
    seed = (seed * 17 + 13) % 997;
    const j = seed % (i + 1);
    const tmp = ordered[i];
    ordered[i] = ordered[j];
    ordered[j] = tmp;
  }

  const letters = ['A', 'B', 'C', 'D'];
  return ordered.slice(0, 4).map((val, idx) => ({
    id: letters[idx],
    value: val,
    label: `${formatNumeric(val)}${unitSuffix}`,
  }));
}
