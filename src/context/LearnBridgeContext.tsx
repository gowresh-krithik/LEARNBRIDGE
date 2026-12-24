import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  clearLocalState,
  createInitialAppState,
  deleteCloudUserData,
  loadLocalState,
  loadPreferencesFromCloud,
  saveLocalState,
  saveProfileToCloud,
} from '../core/storage';
import { auth, signInWithGooglePopup, signOutUser, testFirestoreConnection } from '../core/firebase';
import { fetchAIStatus, type AIStatusResponse } from '../core/aiClient';
import {
  classifyAttempt,
  createDiagnosticSession,
  createGapFinding,
  popDiagnosticStack,
  pushPrerequisiteOnStack,
  selectNextDiagnosticQuestion,
  selectNextReassessmentQuestion,
  shouldMarkMastered,
} from '../core/diagnosticEngine';
import { getNodeById, type ConceptCategory } from '../data/dataset';
import { playAudioCue, speakText, stopSpeaking } from '../core/speech';
import type {
  AccessibilitySettings,
  AppState,
  ConceptMasteryRecord,
  HistoryEntry,
  Language,
  LearnerPreferences,
  PageRoute,
  QuestionItem,
  UploadedDocumentRecord,
} from '../types/learnbridge';

interface LearnBridgeContextValue {
  state: AppState;
  route: PageRoute;
  navigate: (next: PageRoute) => void;
  user: User | null;
  authReady: boolean;
  isOnline: boolean;
  aiStatus: AIStatusResponse;
  isSpeaking: boolean;
  speak: (text: string, overrideLang?: Language) => void;
  stopSpeech: () => void;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updatePreferences: (patch: Partial<LearnerPreferences>) => void;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  setTargetConcept: (conceptId: number) => void;
  startDiagnostic: (conceptId: number, isDemo?: boolean) => void;
  submitDiagnosticAnswer: (
    question: QuestionItem,
    answer: number,
    unit: string,
    reasoning: string
  ) => void;
  advanceToPrerequisite: (conceptId: number) => void;
  returnToParentConcept: () => void;
  openLearnSession: (conceptId: number) => void;
  openReassessment: (conceptId: number) => void;
  submitReassessmentAnswer: (
    conceptId: number,
    question: QuestionItem,
    answer: number,
    unit: string,
    assisted: boolean
  ) => { correct: boolean; masteredNow: boolean; explanationEn: string; explanationTa: string };
  recordPracticeAttempt: (
    conceptId: number,
    question: QuestionItem,
    answer: number,
    unit: string,
    assisted: boolean
  ) => boolean;
  addDocument: (doc: UploadedDocumentRecord) => void;
  selectDocument: (docId: string) => void;
  removeDocument: (docId: string) => void;
  resetAllData: () => Promise<void>;
  getActiveDiagnosticQuestion: () => QuestionItem | null;
  getNextReassessQuestion: (conceptId: number, askedIds: string[]) => QuestionItem | null;
  tutorOpen: boolean;
  tutorContextConceptId: number | null;
  tutorInitialPrompt: string;
  openTutorDrawer: (conceptId?: number, initialPrompt?: string) => void;
  closeTutorDrawer: () => void;
  toggleBookmarkQuestion: (questionId: string) => void;
  toggleBookmarkConcept: (conceptId: number) => void;
  recordRecentConcept: (conceptId: number) => void;
  selectedModuleFilter: ConceptCategory | 'All';
  setSelectedModuleFilter: (mod: ConceptCategory | 'All') => void;
}

const LearnBridgeContext = createContext<LearnBridgeContextValue | null>(null);

const VALID_ROUTES: PageRoute[] = [
  'landing',
  'auth',
  'onboarding',
  'dashboard',
  'topics',
  'diagnostic',
  'graph',
  'coach',
  'gaps',
  'learn',
  'reassess',
  'documents',
  'revision',
  'analytics',
  'bookmarks',
  'accessibility',
  'profile',
];

function getInitialRoute(): PageRoute {
  if (typeof window === 'undefined') return 'landing';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'dashboard';
  const hash = window.location.hash.replace('#/', '').replace('#', '').trim() as PageRoute;
  return VALID_ROUTES.includes(hash) ? hash : 'landing';
}

function updateMasteryRecord(
  prev: ConceptMasteryRecord | undefined,
  conceptId: number,
  patch: Partial<ConceptMasteryRecord>
): ConceptMasteryRecord {
  const base: ConceptMasteryRecord = prev ?? {
    conceptId,
    status: 'learning',
    diagnosticAttempts: 0,
    diagnosticCorrect: 0,
    reassessmentAttempts: 0,
    reassessmentCorrect: 0,
    independentReassessmentCorrect: 0,
    assistedAttempts: 0,
    lastUpdated: new Date().toISOString(),
  };
  return { ...base, ...patch, lastUpdated: new Date().toISOString() };
}

export function LearnBridgeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [route, setRoute] = useState<PageRoute>(() => getInitialRoute());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [aiStatus, setAIStatus] = useState<AIStatusResponse>({ configured: false, provider: 'none', model: 'curated' });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorContextConceptId, setTutorContextConceptId] = useState<number | null>(null);
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState('');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<ConceptCategory | 'All'>('All');

  // Sync DOM theme, font scale, contrast, visually challenged mode, and motion classes
  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-font-scale', state.accessibility.fontScale);
    root.classList.toggle('high-contrast', state.accessibility.highContrast);
    root.classList.toggle('visually-challenged-mode', Boolean(state.accessibility.visuallyChallengedMode));
    root.classList.toggle('dyslexia-font', Boolean(state.accessibility.dyslexiaFont));
    root.classList.toggle('reduced-motion', state.accessibility.reducedMotion || state.accessibility.lowBandwidth);
    root.lang = state.preferences.language;
  }, [
    state.preferences.theme,
    state.preferences.language,
    state.accessibility.fontScale,
    state.accessibility.highContrast,
    state.accessibility.visuallyChallengedMode,
    state.accessibility.dyslexiaFont,
    state.accessibility.reducedMotion,
    state.accessibility.lowBandwidth,
  ]);

  // Persist local state
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Hash routing sync
  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace('#/', '').replace('#', '').trim() as PageRoute;
      if (VALID_ROUTES.includes(hash)) {
        setRoute(hash);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Online / offline status & AI status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    fetchAIStatus().then(setAIStatus);
    testFirestoreConnection().catch(() => {});
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Firebase Auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const remote = await loadPreferencesFromCloud(nextUser.uid);
          if (remote?.preferences || remote?.accessibility) {
            setState((prev) => ({
              ...prev,
              preferences: {
                ...prev.preferences,
                ...(remote.preferences ?? {}),
                displayName: prev.preferences.displayName || nextUser.displayName || '',
              },
              accessibility: {
                ...prev.accessibility,
                ...(remote.accessibility ?? {}),
              },
            }));
          } else if (nextUser.displayName) {
            setState((prev) => ({
              ...prev,
              preferences: {
                ...prev.preferences,
                displayName: prev.preferences.displayName || nextUser.displayName || '',
              },
            }));
          }
        } catch {
          // Local-first fallback remains active if offline or permission denied
        }
      }
    });
    return unsub;
  }, []);

  // Debounced cloud sync for signed-in users
  useEffect(() => {
    if (!authReady || !user || !isOnline) return;
    const timer = setTimeout(() => {
      saveProfileToCloud(user.uid, state).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [authReady, user, isOnline, state.targetConceptId, state.sessionsCount, state.history.length, state.preferences, state.accessibility]);

  const navigate = useCallback((next: PageRoute) => {
    stopSpeaking();
    setIsSpeaking(false);
    setRoute(next);
    if (typeof window !== 'undefined') {
      window.location.hash = `#/${next}`;
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const speak = useCallback(
    (text: string, overrideLang?: Language) => {
      const lang = overrideLang ?? state.preferences.language;
      setIsSpeaking(true);
      const started = speakText(text, lang, state.accessibility.speechRate, () => setIsSpeaking(false));
      if (!started) setIsSpeaking(false);
    },
    [state.preferences.language, state.accessibility.speechRate]
  );

  const stopSpeech = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithGooglePopup();
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    navigate('landing');
  }, [navigate]);

  const updatePreferences = useCallback((patch: Partial<LearnerPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const updateAccessibility = useCallback((patch: Partial<AccessibilitySettings>) => {
    setState((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, language: lang },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const setTargetConcept = useCallback((conceptId: number) => {
    setState((prev) => ({
      ...prev,
      targetConceptId: conceptId,
    }));
  }, []);

  const recordRecentConcept = useCallback((conceptId: number) => {
    setState((prev) => {
      const current = prev.recentConceptIds ?? [];
      const next = [conceptId, ...current.filter((id) => id !== conceptId)].slice(0, 8);
      return { ...prev, recentConceptIds: next };
    });
  }, []);

  const toggleBookmarkQuestion = useCallback((questionId: string) => {
    setState((prev) => {
      const current = prev.bookmarkedQuestionIds ?? [];
      const exists = current.includes(questionId);
      const next = exists ? current.filter((id) => id !== questionId) : [questionId, ...current];
      return { ...prev, bookmarkedQuestionIds: next };
    });
  }, []);

  const toggleBookmarkConcept = useCallback((conceptId: number) => {
    setState((prev) => {
      const current = prev.bookmarkedConceptIds ?? [];
      const exists = current.includes(conceptId);
      const next = exists ? current.filter((id) => id !== conceptId) : [conceptId, ...current];
      return { ...prev, bookmarkedConceptIds: next };
    });
  }, []);

  const startDiagnostic = useCallback(
    (conceptId: number, isDemo = false) => {
      const diag = createDiagnosticSession(conceptId, isDemo);
      setState((prev) => {
        const recent = [conceptId, ...(prev.recentConceptIds ?? []).filter((id) => id !== conceptId)].slice(0, 8);
        return {
          ...prev,
          targetConceptId: conceptId,
          activeDiagnostic: diag,
          recentConceptIds: recent,
          sessionsCount: prev.sessionsCount + 1,
          lastActivityAt: new Date().toISOString(),
          mastery: {
            ...prev.mastery,
            [conceptId]: updateMasteryRecord(prev.mastery[conceptId], conceptId, {
              status: prev.mastery[conceptId]?.status === 'mastered' ? 'mastered' : 'learning',
            }),
          },
        };
      });
      navigate('diagnostic');
    },
    [navigate]
  );

  const submitDiagnosticAnswer = useCallback(
    (question: QuestionItem, answer: number, unit: string, reasoning: string) => {
      setState((prev) => {
        if (!prev.activeDiagnostic) return prev;
        const evalRes = classifyAttempt(question, answer, unit, reasoning, prev.mastery);
        const now = new Date().toISOString();

        if (prev.accessibility.audioFeedback) {
          playAudioCue(evalRes.correct ? 'correct' : 'hint');
        }

        const entry: HistoryEntry = {
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          conceptId: question.concept,
          phase: 'diagnostic',
          questionId: question.id,
          submittedAnswer: answer,
          expectedAnswer: question.answer,
          unitEntered: unit,
          correct: evalRes.correct,
          assisted: false,
          reasoning: reasoning.trim() || undefined,
          errorType: evalRes.errorType,
          misconceptionNote: evalRes.misconceptionNote,
          timestamp: now,
        };

        const currentRec = prev.mastery[question.concept];
        const nextMasteryRec = updateMasteryRecord(currentRec, question.concept, {
          diagnosticAttempts: (currentRec?.diagnosticAttempts ?? 0) + 1,
          diagnosticCorrect: (currentRec?.diagnosticCorrect ?? 0) + (evalRes.correct ? 1 : 0),
          lastErrorType: evalRes.correct ? currentRec?.lastErrorType : evalRes.errorType,
          status: evalRes.correct
            ? currentRec?.status === 'mastered'
              ? 'mastered'
              : 'learning'
            : evalRes.likelyPrerequisiteId
            ? 'gap'
            : 'needs_revision',
        });

        const nextMastery = { ...prev.mastery, [question.concept]: nextMasteryRec };
        let nextGaps = [...prev.gaps];
        let nextJourneys = [...prev.journeys];
        let nextDiag = {
          ...prev.activeDiagnostic,
          askedQuestionIds: prev.activeDiagnostic.askedQuestionIds.includes(question.id)
            ? prev.activeDiagnostic.askedQuestionIds
            : [...prev.activeDiagnostic.askedQuestionIds, question.id],
          awaitingClarification: evalRes.needsClarification,
        };

        if (evalRes.correct) {
          const isTarget = question.concept === prev.activeDiagnostic.originalTargetId;
          nextDiag.lastFeedback = {
            correct: true,
            messageEn: evalRes.explanationEn,
            messageTa: evalRes.explanationTa,
            expectedAnswer: question.answer,
            expectedUnit: question.unit,
            nextAction: isTarget ? 'mastered' : 'continue_target',
            recommendedConceptId: isTarget
              ? question.concept
              : prev.activeDiagnostic.stack.length > 1
              ? prev.activeDiagnostic.stack[prev.activeDiagnostic.stack.length - 2].conceptId
              : prev.activeDiagnostic.originalTargetId,
            submittedQuestion: question,
          };
          // Mark prerequisite gap as moving toward verification
          if (isTarget) {
            nextGaps = nextGaps.map((g) =>
              g.originalConceptId === question.concept && !g.resolved
                ? { ...g, resolved: true, resolvedAt: now }
                : g
            );
            nextMastery[question.concept] = updateMasteryRecord(nextMasteryRec, question.concept, {
              status: 'mastered',
              masteredAt: now,
            });
          }
        } else {
          const prereqId = evalRes.likelyPrerequisiteId;
          if (prereqId) {
            const prereqTitle = getNodeById(prereqId)?.title ?? `Concept ${prereqId}`;
            const existingOpen = nextGaps.find(
              (g) =>
                g.originalConceptId === prev.activeDiagnostic!.originalTargetId &&
                g.prerequisiteConceptId === prereqId &&
                !g.resolved
            );
            if (!existingOpen) {
              nextGaps.unshift(
                createGapFinding(
                  prev.activeDiagnostic.originalTargetId,
                  prereqId,
                  evalRes.errorType ?? 'conceptual',
                  `Answered ${answer}${unit ? ` ${unit}` : ''} instead of ${question.answer}${question.unit ? ` ${question.unit}` : ''} on ${question.id}.`,
                  evalRes.misconceptionNote ?? `Prerequisite check suggested for ${prereqTitle}.`,
                  evalRes.needsClarification ? 'needs_clarification' : 'high'
                )
              );
              nextJourneys.unshift({
                id: `jrn-${Date.now()}`,
                originalConceptId: prev.activeDiagnostic.originalTargetId,
                originalDifficulty: `${question.en} (Answered ${answer} ${unit})`,
                identifiedPrerequisiteId: prereqId,
                reassessmentCorrect: 0,
                reassessmentTotal: 0,
                status: 'diagnosing',
                createdAt: now,
              });
            }
            nextMastery[prereqId] = updateMasteryRecord(prev.mastery[prereqId], prereqId, {
              status: prev.mastery[prereqId]?.status === 'mastered' ? 'mastered' : 'gap',
              lastErrorType: evalRes.errorType,
            });
          }

          nextDiag.lastFeedback = {
            correct: false,
            errorType: evalRes.errorType,
            messageEn: evalRes.explanationEn,
            messageTa: evalRes.explanationTa,
            expectedAnswer: question.answer,
            expectedUnit: question.unit,
            nextAction: prereqId ? 'check_prereq' : evalRes.needsClarification ? 'clarify' : 'teach',
            recommendedConceptId: prereqId ?? question.concept,
            submittedQuestion: question,
          };
        }

        if (prev.accessibility.readAloud) {
          const msg = prev.preferences.language === 'ta' ? nextDiag.lastFeedback.messageTa : nextDiag.lastFeedback.messageEn;
          speakText(msg, prev.preferences.language, prev.accessibility.speechRate);
        }

        return {
          ...prev,
          mastery: nextMastery,
          history: [entry, ...prev.history],
          gaps: nextGaps,
          journeys: nextJourneys,
          activeDiagnostic: nextDiag,
          lastActivityAt: now,
        };
      });
    },
    []
  );

  const advanceToPrerequisite = useCallback((conceptId: number) => {
    setState((prev) => {
      if (!prev.activeDiagnostic) return prev;
      const title = getNodeById(conceptId)?.title ?? `Concept ${conceptId}`;
      const pushed = pushPrerequisiteOnStack(
        prev.activeDiagnostic,
        conceptId,
        `Checking prerequisite "${title}" because the previous response indicated a possible gap.`
      );
      return {
        ...prev,
        activeDiagnostic: {
          ...pushed,
          lastFeedback: undefined,
        },
      };
    });
  }, []);

  const returnToParentConcept = useCallback(() => {
    setState((prev) => {
      if (!prev.activeDiagnostic) return prev;
      const popped = popDiagnosticStack(prev.activeDiagnostic);
      return {
        ...prev,
        activeDiagnostic: {
          ...popped,
          lastFeedback: undefined,
        },
      };
    });
  }, []);

  const openLearnSession = useCallback(
    (conceptId: number) => {
      setState((prev) => {
        const recent = [conceptId, ...(prev.recentConceptIds ?? []).filter((id) => id !== conceptId)].slice(0, 8);
        return {
          ...prev,
          activeLearnConceptId: conceptId,
          recentConceptIds: recent,
          mastery: {
            ...prev.mastery,
            [conceptId]: updateMasteryRecord(prev.mastery[conceptId], conceptId, {
              status: prev.mastery[conceptId]?.status === 'mastered' ? 'mastered' : 'learning',
            }),
          },
          journeys: prev.journeys.map((j) =>
            j.identifiedPrerequisiteId === conceptId && j.status === 'diagnosing'
              ? { ...j, status: 'bridging' }
              : j
          ),
          lastActivityAt: new Date().toISOString(),
        };
      });
      navigate('learn');
    },
    [navigate]
  );

  const openReassessment = useCallback(
    (conceptId: number) => {
      setState((prev) => {
        const recent = [conceptId, ...(prev.recentConceptIds ?? []).filter((id) => id !== conceptId)].slice(0, 8);
        return {
          ...prev,
          activeReassessConceptId: conceptId,
          recentConceptIds: recent,
          journeys: prev.journeys.map((j) =>
            j.identifiedPrerequisiteId === conceptId && (j.status === 'diagnosing' || j.status === 'bridging')
              ? { ...j, status: 'reassessing', interventionCompletedAt: new Date().toISOString() }
              : j
          ),
          lastActivityAt: new Date().toISOString(),
        };
      });
      navigate('reassess');
    },
    [navigate]
  );

  const submitReassessmentAnswer = useCallback(
    (conceptId: number, question: QuestionItem, answer: number, unit: string, assisted: boolean) => {
      const evalRes = classifyAttempt(question, answer, unit, '', state.mastery);
      const currentRec = state.mastery[conceptId];
      const nextIndep =
        (currentRec?.independentReassessmentCorrect ?? 0) + (evalRes.correct && !assisted ? 1 : 0);
      const masteredNow = shouldMarkMastered(nextIndep);
      const now = new Date().toISOString();

      if (state.accessibility.audioFeedback) {
        playAudioCue(evalRes.correct ? 'correct' : 'hint');
      }

      setState((prev) => {
        const prevRec = prev.mastery[conceptId];
        const indepCount =
          (prevRec?.independentReassessmentCorrect ?? 0) + (evalRes.correct && !assisted ? 1 : 0);
        const nowMastered = shouldMarkMastered(indepCount);

        const entry: HistoryEntry = {
          id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          conceptId,
          phase: 'reassess',
          questionId: question.id,
          submittedAnswer: answer,
          expectedAnswer: question.answer,
          unitEntered: unit,
          correct: evalRes.correct,
          assisted,
          errorType: evalRes.errorType,
          timestamp: now,
        };

        const updatedMastery = updateMasteryRecord(prevRec, conceptId, {
          reassessmentAttempts: (prevRec?.reassessmentAttempts ?? 0) + 1,
          reassessmentCorrect: (prevRec?.reassessmentCorrect ?? 0) + (evalRes.correct ? 1 : 0),
          independentReassessmentCorrect: indepCount,
          assistedAttempts: (prevRec?.assistedAttempts ?? 0) + (assisted ? 1 : 0),
          status: nowMastered ? 'mastered' : evalRes.correct ? 'learning' : 'needs_revision',
          masteredAt: nowMastered ? now : prevRec?.masteredAt,
        });

        const updatedGaps = nowMastered
          ? prev.gaps.map((g) =>
              g.prerequisiteConceptId === conceptId && !g.resolved
                ? { ...g, resolved: true, resolvedAt: now }
                : g
            )
          : prev.gaps;

        const updatedJourneys = prev.journeys.map((j) =>
          j.identifiedPrerequisiteId === conceptId && j.status !== 'resolved'
            ? {
                ...j,
                reassessmentTotal: j.reassessmentTotal + 1,
                reassessmentCorrect: j.reassessmentCorrect + (evalRes.correct ? 1 : 0),
                status: nowMastered ? ('resolved' as const) : ('reassessing' as const),
              }
            : j
        );

        return {
          ...prev,
          mastery: { ...prev.mastery, [conceptId]: updatedMastery },
          history: [entry, ...prev.history],
          gaps: updatedGaps,
          journeys: updatedJourneys,
          lastActivityAt: now,
        };
      });

      return {
        correct: evalRes.correct,
        masteredNow,
        explanationEn: evalRes.explanationEn,
        explanationTa: evalRes.explanationTa,
      };
    },
    [state.mastery, state.accessibility.audioFeedback]
  );

  const recordPracticeAttempt = useCallback(
    (conceptId: number, question: QuestionItem, answer: number, unit: string, assisted: boolean) => {
      const evalRes = classifyAttempt(question, answer, unit, '', state.mastery);
      const now = new Date().toISOString();
      setState((prev) => {
        const rec = prev.mastery[conceptId];
        return {
          ...prev,
          mastery: {
            ...prev.mastery,
            [conceptId]: updateMasteryRecord(rec, conceptId, {
              assistedAttempts: (rec?.assistedAttempts ?? 0) + (assisted ? 1 : 0),
            }),
          },
          history: [
            {
              id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              conceptId,
              phase: 'practice',
              questionId: question.id,
              submittedAnswer: answer,
              expectedAnswer: question.answer,
              unitEntered: unit,
              correct: evalRes.correct,
              assisted,
              timestamp: now,
            },
            ...prev.history,
          ],
          lastActivityAt: now,
        };
      });
      return evalRes.correct;
    },
    [state.mastery]
  );

  const addDocument = useCallback((docRecord: UploadedDocumentRecord) => {
    setState((prev) => ({
      ...prev,
      documents: [docRecord, ...prev.documents],
      activeDocumentId: docRecord.id,
      lastActivityAt: new Date().toISOString(),
    }));
  }, []);

  const selectDocument = useCallback((docId: string) => {
    setState((prev) => ({
      ...prev,
      activeDocumentId: docId,
    }));
  }, []);

  const removeDocument = useCallback((docId: string) => {
    setState((prev) => {
      const nextDocs = prev.documents.filter((d) => d.id !== docId);
      return {
        ...prev,
        documents: nextDocs,
        activeDocumentId: prev.activeDocumentId === docId ? nextDocs[0]?.id ?? null : prev.activeDocumentId,
      };
    });
  }, []);

  const resetAllData = useCallback(async () => {
    clearLocalState();
    if (user) {
      try {
        await deleteCloudUserData(user.uid);
      } catch {
        // Ignore if offline
      }
    }
    setState(createInitialAppState());
    navigate('landing');
  }, [user, navigate]);

  const getActiveDiagnosticQuestion = useCallback((): QuestionItem | null => {
    if (!state.activeDiagnostic) return null;
    return selectNextDiagnosticQuestion(state.activeDiagnostic);
  }, [state.activeDiagnostic]);

  const getNextReassessQuestion = useCallback(
    (conceptId: number, askedIds: string[]) => selectNextReassessmentQuestion(conceptId, askedIds),
    []
  );

  const openTutorDrawer = useCallback((conceptId?: number, initialPrompt = '') => {
    setTutorContextConceptId(conceptId ?? null);
    setTutorInitialPrompt(initialPrompt);
    setTutorOpen(true);
  }, []);

  const closeTutorDrawer = useCallback(() => {
    setTutorOpen(false);
  }, []);

  const value = useMemo<LearnBridgeContextValue>(
    () => ({
      state,
      route,
      navigate,
      user,
      authReady,
      isOnline,
      aiStatus,
      isSpeaking,
      speak,
      stopSpeech,
      signInGoogle,
      signOut,
      updatePreferences,
      updateAccessibility,
      setLanguage,
      toggleTheme,
      setTargetConcept,
      startDiagnostic,
      submitDiagnosticAnswer,
      advanceToPrerequisite,
      returnToParentConcept,
      openLearnSession,
      openReassessment,
      submitReassessmentAnswer,
      recordPracticeAttempt,
      addDocument,
      selectDocument,
      removeDocument,
      resetAllData,
      getActiveDiagnosticQuestion,
      getNextReassessQuestion,
      tutorOpen,
      tutorContextConceptId,
      tutorInitialPrompt,
      openTutorDrawer,
      closeTutorDrawer,
      toggleBookmarkQuestion,
      toggleBookmarkConcept,
      recordRecentConcept,
      selectedModuleFilter,
      setSelectedModuleFilter,
    }),
    [
      state,
      route,
      navigate,
      user,
      authReady,
      isOnline,
      aiStatus,
      isSpeaking,
      speak,
      stopSpeech,
      signInGoogle,
      signOut,
      updatePreferences,
      updateAccessibility,
      setLanguage,
      toggleTheme,
      setTargetConcept,
      startDiagnostic,
      submitDiagnosticAnswer,
      advanceToPrerequisite,
      returnToParentConcept,
      openLearnSession,
      openReassessment,
      submitReassessmentAnswer,
      recordPracticeAttempt,
      addDocument,
      selectDocument,
      removeDocument,
      resetAllData,
      getActiveDiagnosticQuestion,
      getNextReassessQuestion,
      tutorOpen,
      tutorContextConceptId,
      tutorInitialPrompt,
      openTutorDrawer,
      closeTutorDrawer,
      toggleBookmarkQuestion,
      toggleBookmarkConcept,
      recordRecentConcept,
      selectedModuleFilter,
    ]
  );

  return <LearnBridgeContext.Provider value={value}>{children}</LearnBridgeContext.Provider>;
}

export function useLearnBridge(): LearnBridgeContextValue {
  const ctx = useContext(LearnBridgeContext);
  if (!ctx) {
    throw new Error('useLearnBridge must be used inside LearnBridgeProvider');
  }
  return ctx;
}
