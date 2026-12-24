export type Language = 'en' | 'ta';

export type ThemeMode = 'light' | 'dark';

export type FontScale = 'small' | 'normal' | 'large' | 'xlarge';

export type ConceptStatus =
  | 'unassessed'
  | 'learning'
  | 'gap'
  | 'needs_revision'
  | 'mastered'
  | 'objective';

export type ErrorClassification =
  | 'conceptual'
  | 'mathematical'
  | 'language'
  | 'diagram'
  | 'calculation'
  | 'insufficient_evidence';

export type PageRoute =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'topics'
  | 'diagnostic'
  | 'graph'
  | 'coach'
  | 'gaps'
  | 'learn'
  | 'reassess'
  | 'documents'
  | 'revision'
  | 'analytics'
  | 'bookmarks'
  | 'accessibility'
  | 'profile';

export interface KnowledgeNode {
  id: number;
  title: string;
  requires: number[];
}

export interface KnowledgeGraphData {
  nodes: KnowledgeNode[];
  meaning: string;
}

export interface QuestionItem {
  id: string;
  concept: number;
  level: number;
  en: string;
  ta: string;
  answer: number;
  unit: string;
  solution: string;
}

export interface LearningContentItem {
  concept: number;
  en: string;
  ta: string;
  example: QuestionItem;
}

export interface MisconceptionItem {
  concept: number;
  possible_error: string;
  check: string;
  tamil: string;
}

export interface RawLearnerProfile {
  language: Language;
  target: number;
  history: HistoryEntry[];
  mastery: Record<string, ConceptMasteryRecord>;
  accessibility: {
    readAloud: boolean;
    lowBandwidth: boolean;
  };
  version: number;
}

export interface ConceptMasteryRecord {
  conceptId: number;
  status: ConceptStatus;
  diagnosticAttempts: number;
  diagnosticCorrect: number;
  reassessmentAttempts: number;
  reassessmentCorrect: number;
  independentReassessmentCorrect: number;
  assistedAttempts: number;
  lastErrorType?: ErrorClassification;
  lastUpdated: string;
  masteredAt?: string;
}

export interface HistoryEntry {
  id: string;
  conceptId: number;
  phase: 'diagnostic' | 'learn' | 'reassess' | 'practice';
  questionId: string;
  submittedAnswer: number | null;
  expectedAnswer: number;
  unitEntered: string;
  correct: boolean;
  assisted: boolean;
  reasoning?: string;
  errorType?: ErrorClassification;
  misconceptionNote?: string;
  timestamp: string;
}

export interface AccessibilitySettings {
  readAloud: boolean;
  speechRate: number;
  voiceGuided: boolean;
  highContrast: boolean;
  fontScale: FontScale;
  reducedMotion: boolean;
  lowBandwidth: boolean;
  audioFeedback: boolean;
  screenReaderMode: boolean;
  visuallyChallengedMode?: boolean;
  dyslexiaFont?: boolean;
}

export interface LearnerPreferences {
  displayName: string;
  educationLevel: 'high_school' | 'diploma' | 'undergraduate' | 'self_learner' | '';
  language: Language;
  explanationDifficulty: 'simple' | 'standard' | 'detailed';
  learningStyle: 'visual' | 'step_by_step' | 'audio' | 'mixed';
  theme: ThemeMode;
  onboardingCompleted: boolean;
  dailyGoal?: number;
}

export interface GapFinding {
  id: string;
  originalConceptId: number;
  prerequisiteConceptId: number;
  errorType: ErrorClassification;
  evidence: string;
  misconception: string;
  confidence: 'high' | 'medium' | 'needs_clarification';
  resolved: boolean;
  detectedAt: string;
  resolvedAt?: string;
}

export interface TraversalFrame {
  conceptId: number;
  reason: string;
  questionLevel: number;
}

export interface ActiveDiagnosticState {
  originalTargetId: number;
  activeConceptId: number;
  stack: TraversalFrame[];
  askedQuestionIds: string[];
  awaitingClarification: boolean;
  clarificationPrompt?: { en: string; ta: string };
  lastFeedback?: {
    correct: boolean;
    errorType?: ErrorClassification;
    messageEn: string;
    messageTa: string;
    expectedAnswer?: number;
    expectedUnit?: string;
    nextAction: 'continue_target' | 'check_prereq' | 'teach' | 'clarify' | 'mastered';
    recommendedConceptId?: number;
    submittedQuestion?: QuestionItem;
  };
  isDemoScenario: boolean;
  demoQuestion?: QuestionItem;
  sessionId: string;
}

export interface LearningJourneyRecord {
  id: string;
  originalConceptId: number;
  originalDifficulty: string;
  identifiedPrerequisiteId: number;
  interventionCompletedAt?: string;
  reassessmentCorrect: number;
  reassessmentTotal: number;
  status: 'diagnosing' | 'bridging' | 'reassessing' | 'resolved';
  createdAt: string;
}

export interface DocumentPage {
  pageNumber: number;
  heading: string;
  content: string;
  formulas: string[];
}

export interface UploadedDocumentRecord {
  id: string;
  title: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'text';
  pageCount: number;
  pages: DocumentPage[];
  topics: string[];
  suggestedPrerequisites: { from: string; to: string; note: string }[];
  source: 'built_in' | 'uploaded_local' | 'uploaded_ai';
  uploadedAt: string;
}

export interface AppState {
  version: number;
  targetConceptId: number;
  preferences: LearnerPreferences;
  accessibility: AccessibilitySettings;
  mastery: Record<number, ConceptMasteryRecord>;
  history: HistoryEntry[];
  gaps: GapFinding[];
  journeys: LearningJourneyRecord[];
  documents: UploadedDocumentRecord[];
  activeDiagnostic: ActiveDiagnosticState | null;
  activeLearnConceptId: number | null;
  activeReassessConceptId: number | null;
  activeDocumentId: string | null;
  sessionsCount: number;
  lastActivityAt: string | null;
  bookmarkedQuestionIds?: string[];
  bookmarkedConceptIds?: number[];
  recentConceptIds?: number[];
}
