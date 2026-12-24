import {
  CONCEPT_ANALOGY_MAP,
  CONCEPT_FORMULA_MAP,
  getLearningContent,
  getMisconception,
  getNodeById,
} from '../data/dataset';
import { getDirectPrerequisites } from './graphEngine';
import type { Language } from '../types/learnbridge';

export interface AIStatusResponse {
  configured: boolean;
  provider: 'gemini' | 'none';
  model: string;
}

export interface CoachStructuredReply {
  source: 'gemini' | 'curated';
  model?: string;
  explanation: string;
  analogy: string;
  keySteps: string[];
  formulaSpoken: string;
  checkQuestion: string;
  confidenceNote: string;
  prerequisiteSuggestion: string;
}

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, provider: 'none', model: 'curated' };
    return await res.json();
  } catch {
    return { configured: false, provider: 'none', model: 'curated' };
  }
}

export function buildCuratedCoachReply(params: {
  prompt: string;
  conceptId?: number;
  language: Language;
  mode?: 'doubt' | 'simplify' | 'example' | 'translate' | 'summary' | 'diagram';
}): CoachStructuredReply {
  const conceptId = params.conceptId ?? 17;
  const node = getNodeById(conceptId);
  const content = getLearningContent(conceptId);
  const misconception = getMisconception(conceptId);
  const formula = CONCEPT_FORMULA_MAP[conceptId];
  const analogy = CONCEPT_ANALOGY_MAP[conceptId];
  const prereqs = getDirectPrerequisites(conceptId).map((id) => getNodeById(id)?.title ?? `#${id}`);

  if (params.language === 'ta') {
    return {
      source: 'curated',
      explanation: content?.ta ?? 'இந்தக் கருத்துக்கான சரிபார்க்கப்பட்ட உள்ளூர் விளக்கம் கீழே உள்ளது.',
      analogy: analogy?.ta ?? 'தினசரி வாழ்க்கை எடுத்துக்காட்டாக நீரோட்டத்தை மின்னோட்டத்துடன் ஒப்பிட்டுப் பார்க்கலாம்.',
      keySteps: content
        ? [
            `கருத்து: ${node?.title ?? conceptId}`,
            `சூத்திரம்: ${formula?.formula ?? 'V = IR'}`,
            `எடுத்துக்காட்டு: ${content.example.ta}`,
            `சரிபார்க்கப்பட்ட தீர்வு: ${content.example.solution}`,
          ]
        : ['படி 1: கொடுத்த மதிப்புகளையும் அலகுகளையும் எழுதுக.'],
      formulaSpoken: formula?.spokenTa ?? 'மின்னழுத்தம் சமம் மின்னோட்டம் பெருக்கல் மின்தடை.',
      checkQuestion: content?.example.ta ?? 'இந்தக் கருத்தை உங்கள் சொந்த வார்த்தைகளில் கூறவும்.',
      confidenceNote: 'சரிபார்க்கப்பட்ட உள்ளூர் பாடத்திட்டத் தரவுத்தொகுப்பிலிருந்து (Curated Dataset) உருவாக்கப்பட்ட பதில்.',
      prerequisiteSuggestion:
        prereqs.length > 0 ? `முதலில் இவற்றைச் சரிபார்க்கவும்: ${prereqs.join(', ')}` : 'இது ஒரு அடிப்படைத் தொடக்கக் கருத்து.',
    };
  }

  const lower = params.prompt.toLowerCase();
  const extraHint =
    lower.includes('6') && conceptId === 17
      ? ' Note: 6 A commonly comes from adding 4 + 2 = 6 Ω without dividing V, or dividing 24 V by only 4 Ω.'
      : '';

  return {
    source: 'curated',
    explanation: `${content?.en ?? 'Review the foundational relationship for this concept.'}${extraHint}`,
    analogy: analogy?.en ?? 'Think of current as water flow and resistance as a narrow section of pipe.',
    keySteps: content
      ? [
          `Concept: ${node?.title ?? conceptId}`,
          `Formula: ${formula?.formula ?? 'V = IR'}`,
          `Worked example: ${content.example.en}`,
          `Verified solution: ${content.example.solution}`,
          misconception ? `Watch out for: ${misconception.possible_error}` : 'Double-check units before submitting.',
        ]
      : ['Step 1: List given values and units.'],
    formulaSpoken: formula?.spokenEn ?? 'Voltage equals current multiplied by resistance.',
    checkQuestion: content?.example.en ?? 'Can you apply this formula to a simple series circuit?',
    confidenceNote:
      'Generated from the verified local DC Circuits curriculum dataset (no external AI service was called).',
    prerequisiteSuggestion:
      prereqs.length > 0 ? `Helpful prerequisites: ${prereqs.join(', ')}` : 'This is a root foundational concept.',
  };
}

export async function askLearningCoach(params: {
  prompt: string;
  conceptId?: number;
  conceptTitle?: string;
  language: Language;
  difficulty: 'simple' | 'standard' | 'detailed';
  misconception?: string;
  recentAttemptSummary?: string;
  documentContext?: string;
  mode: 'doubt' | 'simplify' | 'example' | 'translate' | 'summary' | 'diagram';
}): Promise<CoachStructuredReply> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return buildCuratedCoachReply(params);
  }

  try {
    const res = await fetch('/api/ai/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      return buildCuratedCoachReply(params);
    }

    const payload = await res.json();
    if (payload?.source === 'gemini' && payload?.data) {
      return {
        source: 'gemini',
        model: payload.model,
        ...payload.data,
      };
    }
    return buildCuratedCoachReply(params);
  } catch {
    return buildCuratedCoachReply(params);
  }
}
