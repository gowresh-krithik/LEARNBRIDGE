import type { AppState } from '../types/learnbridge';

export interface LearningMilestone {
  id: string;
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  category: 'journey' | 'mastery' | 'habits';
}

export interface DailyGoalProgress {
  target: number;
  completedToday: number;
  percent: number;
  goalMet: boolean;
}

export interface WeeklySummary {
  attemptsLast7Days: number;
  correctLast7Days: number;
  masteredLast7Days: number;
  gapsResolvedLast7Days: number;
}

export function computeDailyGoalProgress(state: AppState, now = new Date()): DailyGoalProgress {
  const target = Math.max(1, Math.min(10, state.preferences.dailyGoal ?? 2));
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const startMs = startOfDay.getTime();

  const completedToday = state.history.filter((entry) => {
    const t = new Date(entry.timestamp).getTime();
    return Number.isFinite(t) && t >= startMs;
  }).length;

  const percent = Math.min(100, Math.round((completedToday / target) * 100));
  return {
    target,
    completedToday,
    percent,
    goalMet: completedToday >= target,
  };
}

export function computeWeeklySummary(state: AppState, now = new Date()): WeeklySummary {
  const cutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const recentHistory = state.history.filter((h) => {
    const t = new Date(h.timestamp).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });

  const masteredLast7Days = Object.values(state.mastery).filter((m) => {
    if (m.status !== 'mastered' || !m.masteredAt) return false;
    const t = new Date(m.masteredAt).getTime();
    return Number.isFinite(t) && t >= cutoff;
  }).length;

  const gapsResolvedLast7Days = state.gaps.filter((g) => {
    if (!g.resolved || !g.resolvedAt) return false;
    const t = new Date(g.resolvedAt).getTime();
    return Number.isFinite(t) && t >= cutoff;
  }).length;

  return {
    attemptsLast7Days: recentHistory.length,
    correctLast7Days: recentHistory.filter((h) => h.correct).length,
    masteredLast7Days,
    gapsResolvedLast7Days,
  };
}

/** Real consecutive-day learning streak derived strictly from recorded attempt timestamps. */
export function computeDailyStreak(state: AppState, now = new Date()): number {
  if (state.history.length === 0) return 0;
  const dayKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const activeDays = new Set<string>();
  for (const h of state.history) {
    const dt = new Date(h.timestamp);
    if (Number.isFinite(dt.getTime())) {
      activeDays.add(dayKey(dt));
    }
  }
  if (activeDays.size === 0) return 0;

  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);
  if (!activeDays.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDays.has(dayKey(cursor))) return 0;
  }

  let streak = 0;
  while (activeDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeAccuracyPercent(state: AppState): number {
  if (state.history.length === 0) return 0;
  const correct = state.history.filter((h) => h.correct).length;
  return Math.round((correct / state.history.length) * 100);
}

export function computeMilestones(state: AppState): LearningMilestone[] {
  const records = Object.values(state.mastery);
  const masteredCount = records.filter((r) => r.status === 'mastered').length;
  const independentReassessCount = state.history.filter(
    (h) => h.phase === 'reassess' && h.correct && !h.assisted
  ).length;
  const gapsDetected = state.gaps.length;
  const gapsResolved = state.gaps.filter((g) => g.resolved).length;
  const foundationsMastered = [1, 2, 3, 4, 5].filter(
    (id) => state.mastery[id]?.status === 'mastered'
  ).length;
  const unitsMastered = [6, 7, 8, 9, 10].filter(
    (id) => state.mastery[id]?.status === 'mastered'
  ).length;
  const totalAttempts = state.history.length;

  return [
    {
      id: 'first_check',
      titleEn: 'First Step',
      titleTa: 'முதல் படி',
      descriptionEn: 'Complete your first diagnostic or practice question.',
      descriptionTa: 'உங்கள் முதல் கண்டறிதல் அல்லது பயிற்சிக் கேள்வியை நிறைவு செய்யுங்கள்.',
      unlocked: totalAttempts >= 1,
      progressCurrent: Math.min(1, totalAttempts),
      progressTarget: 1,
      category: 'journey',
    },
    {
      id: 'gap_finder',
      titleEn: 'Root Cause Finder',
      titleTa: 'காரணத்தைக் கண்டறிந்தவர்',
      descriptionEn: 'Uncover a missing prerequisite through diagnostic reflection.',
      descriptionTa: 'கண்டறிதல் ஆய்வின் மூலம் விடுபட்ட அடிப்படைக் கருத்தைக் கண்டறியுங்கள்.',
      unlocked: gapsDetected >= 1,
      progressCurrent: Math.min(1, gapsDetected),
      progressTarget: 1,
      category: 'journey',
    },
    {
      id: 'bridge_builder',
      titleEn: 'Bridge Builder',
      titleTa: 'பாலம் அமைப்பாளர்',
      descriptionEn: 'Resolve a prerequisite gap and return stronger.',
      descriptionTa: 'ஒரு முன்னறிவுக் குறைபாட்டைச் சரிசெய்து முன்னேறுங்கள்.',
      unlocked: gapsResolved >= 1,
      progressCurrent: Math.min(1, gapsResolved),
      progressTarget: 1,
      category: 'mastery',
    },
    {
      id: 'first_mastery',
      titleEn: 'Verified Mastery',
      titleTa: 'உறுதியான தேர்ச்சி',
      descriptionEn: 'Master your first concept with 2 independent correct checks.',
      descriptionTa: '2 சுயாதீன சரியான விடைகளுடன் முதல் கருத்தில் தேர்ச்சி பெறுங்கள்.',
      unlocked: masteredCount >= 1,
      progressCurrent: Math.min(1, masteredCount),
      progressTarget: 1,
      category: 'mastery',
    },
    {
      id: 'independent_thinker',
      titleEn: 'Independent Solver',
      titleTa: 'சுயாதீன தீர்வாளர்',
      descriptionEn: 'Answer 4 reassessment questions correctly without hints.',
      descriptionTa: 'குறிப்புகள் இன்றி 4 மறுமதிப்பீட்டுக் கேள்விகளுக்குச் சரியாகப் பதிலளியுங்கள்.',
      unlocked: independentReassessCount >= 4,
      progressCurrent: Math.min(4, independentReassessCount),
      progressTarget: 4,
      category: 'mastery',
    },
    {
      id: 'five_mastered',
      titleEn: 'Steady Momentum',
      titleTa: 'சீரான முன்னேற்றம்',
      descriptionEn: 'Verify mastery across 5 DC circuits concepts.',
      descriptionTa: '5 DC சுற்றுக் கருத்துக்களில் தேர்ச்சி பெறுங்கள்.',
      unlocked: masteredCount >= 5,
      progressCurrent: Math.min(5, masteredCount),
      progressTarget: 5,
      category: 'habits',
    },
    {
      id: 'foundations_group',
      titleEn: 'Math Foundations',
      titleTa: 'கணித அடித்தளம்',
      descriptionEn: 'Master all 5 arithmetic and equation concepts (#1–#5).',
      descriptionTa: 'அடிப்படைக் கணிதக் கருத்துக்கள் (#1–#5) அனைத்திலும் தேர்ச்சி பெறுங்கள்.',
      unlocked: foundationsMastered >= 5,
      progressCurrent: foundationsMastered,
      progressTarget: 5,
      category: 'mastery',
    },
    {
      id: 'units_group',
      titleEn: 'Unit Fluency',
      titleTa: 'அலகுகளில் தெளிவு',
      descriptionEn: 'Master all 5 unit conversion & charge concepts (#6–#10).',
      descriptionTa: 'அலகு மாற்றம் மற்றும் மின்னூட்டக் கருத்துக்களில் (#6–#10) தேர்ச்சி பெறுங்கள்.',
      unlocked: unitsMastered >= 5,
      progressCurrent: unitsMastered,
      progressTarget: 5,
      category: 'mastery',
    },
  ];
}
