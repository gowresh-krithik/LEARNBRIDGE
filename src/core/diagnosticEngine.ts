import {
  DEMO_SERIES_CURRENT_QUESTION,
  getDiagnosticQuestionsForConcept,
  getMisconception,
  getNodeById,
  getReassessmentQuestionsForConcept,
} from '../data/dataset';
import { getDirectPrerequisites } from './graphEngine';
import type {
  ActiveDiagnosticState,
  ConceptMasteryRecord,
  ErrorClassification,
  GapFinding,
  QuestionItem,
} from '../types/learnbridge';

export const MASTERY_REQUIRED_INDEPENDENT_CORRECT = 2;

export function normalizeUnit(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace('amps', 'a')
    .replace('amperes', 'a')
    .replace('amp', 'a')
    .replace('milliamps', 'ma')
    .replace('milliamp', 'ma')
    .replace('volts', 'v')
    .replace('volt', 'v')
    .replace('ohms', 'ω')
    .replace('ohm', 'ω')
    .replace('kiloohms', 'kω')
    .replace('kohm', 'kω')
    .replace('watts', 'w')
    .replace('watt', 'w')
    .replace('joules', 'j')
    .replace('joule', 'j')
    .replace('coulombs', 'c')
    .replace('coulomb', 'c');
}

export function isNumericallyEqual(submitted: number, expected: number, tolerance = 0.015): boolean {
  if (!Number.isFinite(submitted) || !Number.isFinite(expected)) return false;
  const diff = Math.abs(submitted - expected);
  return diff <= Math.max(tolerance, Math.abs(expected) * tolerance);
}

export function parseAnswerInput(rawInput: string): { value: number | null; unit: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { value: null, unit: '' };
  const match = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { value: null, unit: trimmed };
  return {
    value: Number(match[1]),
    unit: match[2].trim(),
  };
}

export interface EvaluationResult {
  correct: boolean;
  unitWarning?: string;
  errorType?: ErrorClassification;
  misconceptionNote?: string;
  likelyPrerequisiteId?: number;
  explanationEn: string;
  explanationTa: string;
  needsClarification: boolean;
}

export function classifyAttempt(
  question: QuestionItem,
  submittedAnswer: number,
  unitEntered: string,
  reasoning = '',
  mastery: Record<number, ConceptMasteryRecord> = {}
): EvaluationResult {
  const expectedUnitNorm = normalizeUnit(question.unit);
  const enteredUnitNorm = normalizeUnit(unitEntered);

  // Check unit mismatch when numeric value is right
  if (isNumericallyEqual(submittedAnswer, question.answer)) {
    if (enteredUnitNorm && expectedUnitNorm && enteredUnitNorm !== expectedUnitNorm) {
      // Check common mA/A confusion (e.g., answered 4 A instead of 4 mA)
      return {
        correct: false,
        errorType: 'mathematical',
        unitWarning: `Expected unit ${question.unit}, received ${unitEntered}.`,
        misconceptionNote: `Magnitude ${submittedAnswer} is accurate, but unit "${unitEntered}" differs from "${question.unit}".`,
        likelyPrerequisiteId: question.concept === 15 ? 7 : question.concept === 14 ? 6 : undefined,
        explanationEn: `Your number (${submittedAnswer}) is right, but please check the unit. Expected ${question.unit}, you entered ${unitEntered}.`,
        explanationTa: `உங்கள் எண் (${submittedAnswer}) சரியானது, ஆனால் அலகைச் சரிபார்க்கவும். எதிர்பார்த்த அலகு ${question.unit}.`,
        needsClarification: false,
      };
    }
    return {
      correct: true,
      explanationEn: `Correct! Verified solution: ${question.solution}.`,
      explanationTa: `சரி! சரிபார்க்கப்பட்ட தீர்வு: ${question.solution}.`,
      needsClarification: false,
    };
  }

  const lowerReason = reasoning.toLowerCase();
  const misconception = getMisconception(question.concept);
  const directPrereqs = getDirectPrerequisites(question.concept);

  // Specific DC circuits demo scenario handling: 24 V source, 4 Ω and 2 Ω in series -> expected 4 A, submitted 6 A
  if (question.id === DEMO_SERIES_CURRENT_QUESTION.id && isNumericallyEqual(submittedAnswer, 6)) {
    const reasonMentionsDiagram = /diagram|image|picture|parallel|figure|படம்/.test(lowerReason);
    const reasonMentionsLanguage = /word|question|english|understand|meaning|புரியவில்லை|கேள்வி/.test(lowerReason);
    const reasonMentionsDivide = /divide|division|dividing|வகு/.test(lowerReason);

    if (reasonMentionsDiagram) {
      return {
        correct: false,
        errorType: 'diagram',
        likelyPrerequisiteId: 16,
        misconceptionNote: 'Misread series connection or treated resistors as separate single paths.',
        explanationEn:
          'You answered 6 A. Notice that 24 ÷ 4 = 6 A (using only the 4 Ω resistor) and 4 + 2 = 6 Ω (reporting total resistance as current). Let us inspect Series Resistance first to make sure the diagram path is clear.',
        explanationTa:
          'நீங்கள் 6 A எனப் பதிலளித்தீர்கள். 24 ÷ 4 = 6 A (ஒரு மின்தடையை மட்டும் பயன்படுத்துவது) அல்லது 4 + 2 = 6 Ω (மின்தடையை மின்னோட்டமாக எழுதுவது). முதலில் தொடர் மின்தடை (Series resistance) கருத்தைச் சரிபார்ப்போம்.',
        needsClarification: false,
      };
    }
    if (reasonMentionsLanguage) {
      return {
        correct: false,
        errorType: 'language',
        likelyPrerequisiteId: 16,
        misconceptionNote: 'Term clarity needed between total resistance (Ω) and current (A).',
        explanationEn:
          'Let us clarify the question terms first: "series" means both resistors share one single path (total resistance = 4 + 2 = 6 Ω), and "current" asks for amperes (I = V / R).',
        explanationTa:
          'முதலில் சொற்களைத் தெளிவுபடுத்துவோம்: "தொடர் இணைப்பு" (series) என்றால் இரு மின்தடைகளும் ஒரே பாதையில் உள்ளன (மொத்தம் 6 Ω). "மின்னோட்டம்" (current) என்றால் ஆம்பியர் மதிப்பைக் (I = V/R) கேட்கிறது.',
        needsClarification: true,
      };
    }
    if (reasonMentionsDivide) {
      return {
        correct: false,
        errorType: 'mathematical',
        likelyPrerequisiteId: 4,
        misconceptionNote: 'Suspected division uncertainty while computing I = V / R.',
        explanationEn:
          '6 is a very common answer here — it can come from confusing 4 + 2 = 6 Ω with the final current, using only the 4 Ω resistor (24 ÷ 4 = 6), or a division slip. Let us check a quick division question first.',
        explanationTa:
          '6 என்பது மிகவும் பொதுவான தவறான விடை. 4 + 2 = 6 Ω என்பதை மின்னோட்டமாகக் கருதுவது அல்லது வகுத்தல் பிழையால் இது வரலாம். முதலில் ஒரு சிறிய வகுத்தல் கேள்வியைச் சரிபார்ப்போம்.',
        needsClarification: false,
      };
    }

    // If reasoning is blank, ask clarification / investigate the prerequisite!
    return {
      correct: false,
      errorType: 'conceptual',
      likelyPrerequisiteId: 16,
      misconceptionNote: misconception?.possible_error ?? 'Used only one resistor or confused resistance (6 Ω) with current.',
      explanationEn:
        'You answered 6 A. That often happens when someone adds 4 + 2 = 6 Ω and reports resistance as current, or divides 24 V by only the 4 Ω resistor (24 ÷ 4 = 6 A). Before jumping ahead, let us check Series Resistance — a direct prerequisite for Series Current.',
      explanationTa:
        'நீங்கள் 6 A எனப் பதிலளித்தீர்கள். இது 4 + 2 = 6 Ω என்ற மின்தடையை மின்னோட்டமாக எழுதியதாலோ, அல்லது 24 V ஐ 4 Ω ஆல் மட்டும் வகுத்ததாலோ வரலாம். எனவே முதலில் தொடர் மின்தடையைச் (Series resistance) சரிபார்ப்போம்.',
      needsClarification: reasoning.trim().length === 0,
    };
  }

  // General reasoning-aware classification
  if (/word|understand|mean|language|tamil|english|புரிய/.test(lowerReason)) {
    return {
      correct: false,
      errorType: 'language',
      likelyPrerequisiteId: pickBestUnmasteredPrerequisite(directPrereqs, mastery),
      misconceptionNote: 'Learner reported difficulty interpreting question wording.',
      explanationEn: 'It looks like the wording may have made this harder than the underlying skill. Let us simplify the wording and check the prerequisite step.',
      explanationTa: 'கேள்வியின் சொற்கள் குழப்பமாக இருந்திருக்கலாம். முதலில் அதை எளிமைப்படுத்தி அடிப்படைக் கருத்தைச் சரிபார்ப்போம்.',
      needsClarification: true,
    };
  }

  if (/diagram|figure|circuit|picture|drawn|படம்/.test(lowerReason)) {
    return {
      correct: false,
      errorType: 'diagram',
      likelyPrerequisiteId: pickBestUnmasteredPrerequisite(directPrereqs, mastery),
      misconceptionNote: 'Learner reported difficulty reading the circuit diagram.',
      explanationEn: 'Let us walk through the circuit connections step by step and verify the foundational prerequisite.',
      explanationTa: 'மின்சுற்றின் இணைப்புகளைப் படிப்படியாகப் பார்த்து அடிப்படைக் கருத்தைச் சரிபார்ப்போம்.',
      needsClarification: true,
    };
  }

  if (/typo|slip|mistake|oops|forgot|misread|mental|கணக்கு/.test(lowerReason)) {
    return {
      correct: false,
      errorType: 'calculation',
      misconceptionNote: 'Likely arithmetic slip rather than a missing concept.',
      explanationEn: `That sounds like a small calculation slip. Double-check the arithmetic in: ${question.solution}. We can try one quick confirmation question without flagging a gap.`,
      explanationTa: `இது ஒரு சிறிய கணக்கிடும் பிழையாக இருக்கலாம். சரிபார்க்கப்பட்ட தீர்வைப் பார்க்கவும்: ${question.solution}.`,
      needsClarification: true,
    };
  }

  // Factor of 1000 unit scaling detection (mA / kΩ errors)
  if (
    isNumericallyEqual(submittedAnswer, question.answer * 1000) ||
    isNumericallyEqual(submittedAnswer, question.answer / 1000)
  ) {
    const unitPrereq = question.concept === 14 ? 6 : question.concept === 15 ? 7 : pickBestUnmasteredPrerequisite(directPrereqs, mastery);
    return {
      correct: false,
      errorType: 'mathematical',
      likelyPrerequisiteId: unitPrereq,
      misconceptionNote: 'Factor-of-1000 unit conversion error (mA ↔ A or kΩ ↔ Ω).',
      explanationEn: `Your answer is off by a factor of 1000, which points to a metric prefix conversion step. ${misconception?.check ?? ''}`,
      explanationTa: `உங்கள் விடை 1000 மடங்கு வேறுபடுகிறது; இது அலகு மாற்றம் (mA ↔ A அல்லது kΩ ↔ Ω) தொடர்பான பிழையாகும். ${misconception?.tamil ?? ''}`,
      needsClarification: false,
    };
  }

  // Empty reasoning on unfamiliar error -> ask for brief clarification or inspect direct prerequisite
  const unmasteredPrereq = pickBestUnmasteredPrerequisite(directPrereqs, mastery);

  if (unmasteredPrereq === undefined && directPrereqs.length === 0) {
    return {
      correct: false,
      errorType: reasoning.trim() ? 'conceptual' : 'insufficient_evidence',
      misconceptionNote: misconception?.possible_error ?? 'Foundational difficulty detected.',
      explanationEn: `${misconception?.check ?? 'Review the worked example and try again.'} (Solution: ${question.solution})`,
      explanationTa: `${misconception?.tamil ?? 'தீர்க்கப்பட்ட எடுத்துக்காட்டைப் பார்த்து மீண்டும் முயற்சிக்கவும்.'} (${question.solution})`,
      needsClarification: reasoning.trim().length === 0,
    };
  }

  return {
    correct: false,
    errorType: unmasteredPrereq ? 'conceptual' : 'insufficient_evidence',
    likelyPrerequisiteId: unmasteredPrereq,
    misconceptionNote: misconception?.possible_error ?? 'Prerequisite reinforcement recommended.',
    explanationEn: misconception
      ? `Possible misconception: ${misconception.possible_error}. ${misconception.check}`
      : 'Let us inspect the direct prerequisite so we have stronger evidence before moving on.',
    explanationTa: misconception
      ? `தவறான புரிதல் இருக்கலாம்: ${misconception.tamil}`
      : 'தொடர்வதற்கு முன் அடிப்படைக் கருத்தைச் சரிபார்ப்போம்.',
    needsClarification: !unmasteredPrereq,
  };
}

function pickBestUnmasteredPrerequisite(
  prereqIds: number[],
  mastery: Record<number, ConceptMasteryRecord>
): number | undefined {
  // Prioritize unassessed/gap prerequisites and skip mastered ones to prevent redundant assessment
  const candidates = prereqIds.filter((id) => mastery[id]?.status !== 'mastered');
  if (candidates.length === 0) return undefined;
  const gapFirst = candidates.find((id) => mastery[id]?.status === 'gap');
  return gapFirst ?? candidates[0];
}

export function createDiagnosticSession(
  targetConceptId: number,
  isDemoScenario = false
): ActiveDiagnosticState {
  const sessionId = `diag-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const targetTitle = getNodeById(targetConceptId)?.title ?? `Concept ${targetConceptId}`;
  return {
    originalTargetId: targetConceptId,
    activeConceptId: targetConceptId,
    stack: [
      {
        conceptId: targetConceptId,
        reason: isDemoScenario
          ? 'Demonstration scenario: Series current (24 V, 4 Ω & 2 Ω)'
          : `Primary learning objective: ${targetTitle}`,
        questionLevel: isDemoScenario ? 1 : 2,
      },
    ],
    askedQuestionIds: [],
    awaitingClarification: false,
    isDemoScenario,
    demoQuestion: isDemoScenario ? DEMO_SERIES_CURRENT_QUESTION : undefined,
    sessionId,
  };
}

export function selectNextDiagnosticQuestion(state: ActiveDiagnosticState): QuestionItem | null {
  if (
    state.isDemoScenario &&
    state.demoQuestion &&
    state.activeConceptId === state.demoQuestion.concept &&
    !state.askedQuestionIds.includes(state.demoQuestion.id)
  ) {
    return state.demoQuestion;
  }

  const allQuestions = getDiagnosticQuestionsForConcept(state.activeConceptId);
  if (allQuestions.length === 0) return null;

  // Prefer unasked questions, progressively simpler (level 1) when drilling down prerequisites
  const unasked = allQuestions.filter((q) => !state.askedQuestionIds.includes(q.id));
  if (unasked.length === 0) return null;

  const currentFrame = state.stack[state.stack.length - 1];
  const preferredLevel = currentFrame?.questionLevel ?? 1;
  const exact = unasked.find((q) => q.level === preferredLevel);
  return exact ?? unasked[0];
}

export function selectNextReassessmentQuestion(
  conceptId: number,
  alreadyAskedIds: string[]
): QuestionItem | null {
  const pool = getReassessmentQuestionsForConcept(conceptId);
  if (pool.length === 0) return null;
  const unasked = pool.filter((q) => !alreadyAskedIds.includes(q.id));
  if (unasked.length > 0) return unasked[0];
  return pool[alreadyAskedIds.length % pool.length];
}

export function pushPrerequisiteOnStack(
  state: ActiveDiagnosticState,
  prerequisiteId: number,
  reason: string
): ActiveDiagnosticState {
  // Prevent infinite loops: do not push a concept already on the stack
  if (state.stack.some((f) => f.conceptId === prerequisiteId)) {
    return state;
  }
  return {
    ...state,
    activeConceptId: prerequisiteId,
    stack: [
      ...state.stack,
      {
        conceptId: prerequisiteId,
        reason,
        questionLevel: 1, // Ask progressively simpler targeted question
      },
    ],
    awaitingClarification: false,
  };
}

export function popDiagnosticStack(state: ActiveDiagnosticState): ActiveDiagnosticState {
  if (state.stack.length <= 1) {
    return {
      ...state,
      awaitingClarification: false,
    };
  }
  const nextStack = state.stack.slice(0, -1);
  const top = nextStack[nextStack.length - 1];
  return {
    ...state,
    activeConceptId: top.conceptId,
    stack: nextStack,
    awaitingClarification: false,
  };
}

export function shouldMarkMastered(independentCorrectCount: number): boolean {
  return independentCorrectCount >= MASTERY_REQUIRED_INDEPENDENT_CORRECT;
}

export function createGapFinding(
  originalConceptId: number,
  prerequisiteConceptId: number,
  errorType: ErrorClassification,
  evidence: string,
  misconception: string,
  confidence: 'high' | 'medium' | 'needs_clarification' = 'medium'
): GapFinding {
  return {
    id: `gap-${originalConceptId}-${prerequisiteConceptId}-${Date.now()}`,
    originalConceptId,
    prerequisiteConceptId,
    errorType,
    evidence,
    misconception,
    confidence,
    resolved: false,
    detectedAt: new Date().toISOString(),
  };
}
