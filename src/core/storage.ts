import { doc, getDoc, serverTimestamp, setDoc, deleteDoc } from 'firebase/firestore';
import { INITIAL_RAW_PROFILE } from '../data/dataset';
import { BUILT_IN_DC_CIRCUITS_DOC } from '../data/sampleDocument';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { AppState } from '../types/learnbridge';

const STORAGE_KEY = 'learnbridge_state_v1';

export function createInitialAppState(): AppState {
  return {
    version: INITIAL_RAW_PROFILE.version || 1,
    targetConceptId: INITIAL_RAW_PROFILE.target || 17,
    preferences: {
      displayName: '',
      educationLevel: '',
      language: INITIAL_RAW_PROFILE.language || 'en',
      explanationDifficulty: 'standard',
      learningStyle: 'mixed',
      theme: 'dark',
      onboardingCompleted: false,
      dailyGoal: 2,
    },
    accessibility: {
      readAloud: INITIAL_RAW_PROFILE.accessibility?.readAloud ?? false,
      speechRate: 1.0,
      voiceGuided: false,
      highContrast: false,
      fontScale: 'normal',
      reducedMotion: false,
      lowBandwidth: INITIAL_RAW_PROFILE.accessibility?.lowBandwidth ?? false,
      audioFeedback: true,
      screenReaderMode: false,
      visuallyChallengedMode: false,
      dyslexiaFont: false,
    },
    mastery: {},
    history: [],
    gaps: [],
    journeys: [],
    documents: [BUILT_IN_DC_CIRCUITS_DOC],
    activeDiagnostic: null,
    activeLearnConceptId: null,
    activeReassessConceptId: null,
    activeDocumentId: BUILT_IN_DC_CIRCUITS_DOC.id,
    sessionsCount: 0,
    lastActivityAt: null,
    bookmarkedQuestionIds: [],
    bookmarkedConceptIds: [],
    recentConceptIds: [],
  };
}

export function loadLocalState(): AppState {
  if (typeof window === 'undefined') return createInitialAppState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialAppState();
    return {
      ...base,
      ...parsed,
      preferences: {
        ...base.preferences,
        ...(parsed.preferences ?? {}),
        language: parsed.preferences?.language === 'ta' ? 'ta' : 'en',
      },
      accessibility: { ...base.accessibility, ...(parsed.accessibility ?? {}) },
      mastery: parsed.mastery ?? {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
      gaps: Array.isArray(parsed.gaps) ? parsed.gaps : [],
      journeys: Array.isArray(parsed.journeys) ? parsed.journeys : [],
      documents:
        Array.isArray(parsed.documents) && parsed.documents.length > 0
          ? parsed.documents
          : [BUILT_IN_DC_CIRCUITS_DOC],
      bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
        ? parsed.bookmarkedQuestionIds.filter((id): id is string => typeof id === 'string')
        : [],
      bookmarkedConceptIds: Array.isArray(parsed.bookmarkedConceptIds)
        ? parsed.bookmarkedConceptIds.filter((id): id is number => typeof id === 'number')
        : [],
      recentConceptIds: Array.isArray(parsed.recentConceptIds)
        ? parsed.recentConceptIds.filter((id): id is number => typeof id === 'number')
        : [],
    };
  } catch {
    return createInitialAppState();
  }
}

export function saveLocalState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully in offline demo
  }
}

export function clearLocalState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function safeFirestoreId(uid: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(uid);
}

export async function saveProfileToCloud(uid: string, state: AppState): Promise<void> {
  if (!safeFirestoreId(uid)) return;
  const profilePath = `learnerProfiles/${uid}`;
  const prefsPath = `preferences/${uid}`;
  try {
    await setDoc(doc(db, 'learnerProfiles', uid), {
      userId: uid,
      displayName: state.preferences.displayName.slice(0, 80),
      educationLevel: state.preferences.educationLevel,
      targetConceptId: state.targetConceptId,
      sessionsCount: state.sessionsCount,
      masteredCount: Object.values(state.mastery).filter((m) => m.status === 'mastered').length,
      openGapsCount: state.gaps.filter((g) => !g.resolved).length,
      attemptsCount: state.history.length,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }, { merge: true });

    await setDoc(doc(db, 'preferences', uid), {
      userId: uid,
      language: state.preferences.language,
      explanationDifficulty: state.preferences.explanationDifficulty,
      learningStyle: state.preferences.learningStyle,
      theme: state.preferences.theme,
      onboardingCompleted: state.preferences.onboardingCompleted,
      readAloud: state.accessibility.readAloud,
      speechRate: state.accessibility.speechRate,
      highContrast: state.accessibility.highContrast,
      fontScale: state.accessibility.fontScale,
      reducedMotion: state.accessibility.reducedMotion,
      lowBandwidth: state.accessibility.lowBandwidth,
      dyslexiaFont: Boolean(state.accessibility.dyslexiaFont),
      updatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${profilePath} | ${prefsPath}`);
  }
}

export async function loadPreferencesFromCloud(uid: string): Promise<Partial<AppState> | null> {
  if (!safeFirestoreId(uid)) return null;
  const path = `preferences/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'preferences', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      preferences: {
        displayName: '',
        educationLevel: '',
        language: data.language === 'ta' ? 'ta' : 'en',
        explanationDifficulty:
          data.explanationDifficulty === 'simple' || data.explanationDifficulty === 'detailed'
            ? data.explanationDifficulty
            : 'standard',
        learningStyle: data.learningStyle ?? 'mixed',
        theme: data.theme === 'dark' ? 'dark' : 'light',
        onboardingCompleted: Boolean(data.onboardingCompleted),
        dailyGoal: typeof data.dailyGoal === 'number' ? data.dailyGoal : 2,
      },
      accessibility: {
        readAloud: Boolean(data.readAloud),
        speechRate: typeof data.speechRate === 'number' ? data.speechRate : 1.0,
        voiceGuided: false,
        highContrast: Boolean(data.highContrast),
        fontScale:
          data.fontScale === 'small' || data.fontScale === 'large' || data.fontScale === 'xlarge'
            ? data.fontScale
            : 'normal',
        reducedMotion: Boolean(data.reducedMotion),
        lowBandwidth: Boolean(data.lowBandwidth),
        audioFeedback: true,
        screenReaderMode: false,
        visuallyChallengedMode: Boolean(data.visuallyChallengedMode),
        dyslexiaFont: Boolean(data.dyslexiaFont),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteCloudUserData(uid: string): Promise<void> {
  if (!safeFirestoreId(uid)) return;
  try {
    await deleteDoc(doc(db, 'learnerProfiles', uid));
    await deleteDoc(doc(db, 'preferences', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `learnerProfiles/${uid}`);
  }
}
