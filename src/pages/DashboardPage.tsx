import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  FileText,
  GitFork,
  MessageCircle,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import { CONCEPT_FORMULA_MAP, getNodeById } from '../data/dataset';
import { SUBJECT_MODULES, getSubjectForConcept, getQuestionCountForConcept } from '../data/subjects';
import { getLocalizedTitle } from '../data/translations';
import { getPersonalizedLearningPath } from '../core/graphEngine';
import {
  computeAccuracyPercent,
  computeDailyGoalProgress,
  computeDailyStreak,
} from '../core/milestones';
import { FlickeringFlame } from '../components/ui/MicroAnimations';
import { ProgressMeter, StatusIndicator } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function DashboardPage() {
  const {
    state,
    navigate,
    startDiagnostic,
    openLearnSession,
    openTutorDrawer,
    setSelectedModuleFilter,
  } = useLearnBridge();
  const lang = state.preferences.language;

  const stats = useMemo(() => {
    const records = Object.values(state.mastery);
    const masteredCount = records.filter((r) => r.status === 'mastered').length;
    const openGaps = state.gaps.filter((g) => !g.resolved);
    const questionsSolved = state.history.length;
    const accuracy = computeAccuracyPercent(state);
    const streak = computeDailyStreak(state);
    const isFirstTime = questionsSolved === 0 && masteredCount === 0 && openGaps.length === 0;
    return { masteredCount, openGaps, questionsSolved, accuracy, streak, isFirstTime };
  }, [state]);

  const dailyGoal = useMemo(() => computeDailyGoalProgress(state), [state]);

  const recommendedPath = useMemo(
    () => getPersonalizedLearningPath(state.targetConceptId, state.mastery),
    [state.targetConceptId, state.mastery]
  );

  const continueItems = useMemo(() => {
    const orderedIds: number[] = [];
    const push = (id: number | undefined) => {
      if (id && id >= 1 && id <= 30 && !orderedIds.includes(id)) orderedIds.push(id);
    };
    for (const id of state.recentConceptIds ?? []) push(id);
    for (const g of stats.openGaps) push(g.prerequisiteConceptId);
    for (const id of recommendedPath) push(id);
    push(state.targetConceptId);
    push(17);
    push(11);
    push(1);
    return orderedIds.slice(0, 6);
  }, [state.recentConceptIds, stats.openGaps, recommendedPath, state.targetConceptId]);

  const moduleStats = useMemo(
    () =>
      SUBJECT_MODULES.map((mod) => {
        let mastered = 0;
        let inProgress = 0;
        const total = mod.range[1] - mod.range[0] + 1;
        for (let id = mod.range[0]; id <= mod.range[1]; id += 1) {
          const st = state.mastery[id]?.status;
          if (st === 'mastered') mastered += 1;
          else if (st === 'learning' || st === 'gap' || st === 'needs_revision') inProgress += 1;
        }
        const pct = Math.round((mastered / total) * 100);
        return { mod, mastered, inProgress, total, pct };
      }),
    [state.mastery]
  );

  const displayName = state.preferences.displayName;
  const greeting = displayName
    ? lang === 'ta'
      ? `வணக்கம், ${displayName}`
      : `Hey, ${displayName}`
    : lang === 'ta'
    ? 'மீண்டும் வருக'
    : 'Ready to learn';

  const targetNode = getNodeById(state.targetConceptId);
  const nextConceptId =
    stats.openGaps[0]?.prerequisiteConceptId ?? recommendedPath[0] ?? state.targetConceptId;

  const openModule = (cat: (typeof SUBJECT_MODULES)[number]['id']) => {
    setSelectedModuleFilter(cat);
    navigate('topics');
  };

  return (
    <div className="space-y-8">
      {/* Top Row: Greeting Card + Compact Daily Target Stats */}
      <section className="grid lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {lang === 'ta' ? 'தற்போதைய இலக்கு' : 'Active goal'} ·{' '}
                {targetNode ? getLocalizedTitle(targetNode.id, targetNode.title, lang) : 'Series current'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {greeting}
              </h1>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed max-w-lg">
                {stats.openGaps.length > 0
                  ? lang === 'ta'
                    ? 'ஒரு முக்கிய அடிப்படைக் கருத்து மீள்பார்வைக்குத் தயாராக உள்ளது.'
                    : `${stats.openGaps.length} prerequisite gap${stats.openGaps.length > 1 ? 's' : ''} ready to bridge with quick lessons.`
                  : stats.isFirstTime
                  ? lang === 'ta'
                    ? '24 V தொடர் சுற்று சரிபார்ப்புடன் தொடங்கவும் அல்லது ஒரு தொகுதியைத் தேர்ந்தெடுக்கவும்.'
                    : 'Start with the 24 V series check or pick any module below to begin.'
                  : lang === 'ta'
                  ? 'தொடர்ந்து சீராகப் பயிற்சி செய்யுங்கள். அடுத்த கேள்விக்குத் தயாரா?'
                  : 'Pick up right where you left off with focused, distraction-free practice.'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#475569] dark:text-[#94A3B8]">
                  {lang === 'ta' ? 'இன்றைய இலக்கு' : 'Daily target'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {dailyGoal.completedToday} / {dailyGoal.target}
                </span>
              </div>
              <ProgressMeter
                value={dailyGoal.completedToday}
                max={dailyGoal.target}
                label="Daily learning target"
                colorClass={dailyGoal.goalMet ? 'bg-emerald-500' : 'bg-blue-500'}
                slim
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  stats.openGaps.length > 0
                    ? openLearnSession(nextConceptId)
                    : startDiagnostic(stats.isFirstTime ? 17 : state.targetConceptId, stats.isFirstTime || state.targetConceptId === 17)
                }
                className="lb-tactile-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold whitespace-nowrap"
              >
                <Play className="lb-icon-wiggle w-4 h-4 fill-current" aria-hidden="true" />
                {stats.openGaps.length > 0
                  ? lang === 'ta'
                    ? 'அடிப்படையைப் படி'
                    : 'Bridge gap now'
                  : stats.isFirstTime
                  ? lang === 'ta'
                    ? '24 V சரிபார்ப்பு'
                    : 'Start 24 V check'
                  : lang === 'ta'
                  ? 'தொடர்ந்து பயிற்சி செய்'
                  : 'Continue practice'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedModuleFilter('All');
                  navigate('topics');
                }}
                className="lb-tactile-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#1E2330] hover:border-blue-500/40 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
              >
                {lang === 'ta' ? 'அனைத்து தொகுதிகள்' : 'All modules'}
              </button>
            </div>
          </div>
        </div>

        {/* Stat Pills */}
        <div className="lg:col-span-5 grid grid-cols-3 lg:grid-cols-1 gap-2.5 sm:gap-3">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-[18px] h-[18px] sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 w-full">
              <p className="text-lg sm:text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] leading-none">
                {stats.questionsSolved}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mt-1">
                <span className="sm:hidden">{lang === 'ta' ? 'தீர்த்தவை' : 'Solved'}</span>
                <span className="hidden sm:inline">{lang === 'ta' ? 'தீர்த்த கேள்விகள்' : 'Questions solved'}</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-[18px] h-[18px] sm:w-5 sm:h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 w-full">
              <p className="text-lg sm:text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] leading-none">
                {stats.questionsSolved > 0 ? `${stats.accuracy}%` : '—'}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mt-1">
                {lang === 'ta' ? 'துல்லியம்' : 'Accuracy'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-3 sm:p-4 flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-3.5 min-w-0">
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <FlickeringFlame active={stats.streak > 0} size={20} />
            </span>
            <div className="min-w-0 w-full">
              <p className="text-lg sm:text-2xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] leading-none">
                {stats.streak}
                <span className="text-[11px] sm:text-xs font-medium text-[#64748B] dark:text-[#94A3B8] ml-0.5 sm:ml-1">
                  <span className="sm:hidden">d</span>
                  <span className="hidden sm:inline">{stats.streak === 1 ? 'day' : 'days'}</span>
                </span>
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mt-1">
                <span className="sm:hidden">{lang === 'ta' ? 'தொடர்' : 'Streak'}</span>
                <span className="hidden sm:inline">{lang === 'ta' ? 'தொடர் நாட்கள்' : 'Current streak'}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Middle Section: Subject / Course Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              {lang === 'ta' ? 'பாடத் தொகுதிகள்' : 'Subject Modules'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
              {stats.masteredCount} / 30 {lang === 'ta' ? 'கருத்துக்களில் தேர்ச்சி' : 'chapters mastered'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedModuleFilter('All');
              navigate('topics');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            {lang === 'ta' ? 'அனைத்தும்' : 'View all'}
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {moduleStats.map(({ mod, mastered, total, pct }) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => openModule(mod.id)}
                className={`group lb-card-lift text-left rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 ${mod.ringClass} flex flex-col justify-between gap-4`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`lb-icon-wiggle w-11 h-11 rounded-xl ${mod.iconBgClass} ${mod.iconTextClass} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className={`text-xs font-mono font-semibold tabular-nums ${mod.badgeTextClass}`}>
                    {pct}%
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {lang === 'ta' ? mod.titleTa : mod.titleEn}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-1">
                    {lang === 'ta' ? mod.subtitleTa : mod.subtitleEn}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    <span>
                      {total} {lang === 'ta' ? 'பாடங்கள்' : 'chapters'}
                    </span>
                    <span>
                      {mastered} / {total} {lang === 'ta' ? 'முடிந்தது' : 'done'}
                    </span>
                  </div>
                  <ProgressMeter
                    value={mastered}
                    max={total}
                    label={`${mod.titleEn} mastery progress`}
                    colorClass={mod.barClass}
                    slim
                  />
                </div>
              </button>
            );
          })}

          {/* Compact Utility Card — Ask AI Tutor */}
          <button
            type="button"
            onClick={() => openTutorDrawer(nextConceptId)}
            className="group lb-card-lift text-left rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 hover:border-purple-500/50 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="lb-icon-wiggle w-11 h-11 rounded-xl bg-purple-500/12 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </span>
              <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-purple-500 transition-colors" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                {lang === 'ta' ? 'AI ஆசிரியர்' : 'AI Tutor'}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ta' ? 'உடனடி விளக்கங்கள் & ஒப்பீடுகள்' : 'Step-by-step hints & analogies'}
              </p>
            </div>
            <p className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
              {lang === 'ta' ? 'சந்தேகம் கேள்' : 'Ask a question'}
            </p>
          </button>
        </div>
      </section>

      {/* Quick Tools Strip */}
      <section aria-label="Quick tools" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: lang === 'ta' ? 'கற்றல் வரைபடம்' : 'Learning Map',
            icon: GitFork,
            iconClass: 'text-blue-600 dark:text-blue-400',
            onClick: () => navigate('graph'),
          },
          {
            label: lang === 'ta' ? 'பயிற்சித் தொகுப்பு' : 'Practice Sets',
            icon: Target,
            iconClass: 'text-amber-600 dark:text-amber-400',
            onClick: () => navigate('revision'),
          },
          {
            label: lang === 'ta' ? 'சேமித்தவை' : 'Bookmarks',
            icon: Bookmark,
            iconClass: 'text-purple-600 dark:text-purple-400',
            onClick: () => navigate('bookmarks'),
          },
          {
            label: lang === 'ta' ? 'குறிப்புகள்' : 'Materials',
            icon: FileText,
            iconClass: 'text-emerald-600 dark:text-emerald-400',
            onClick: () => navigate('documents'),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="lb-card-lift flex items-center gap-2.5 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] hover:border-blue-500/40 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <Icon className={`lb-icon-wiggle w-4 h-4 shrink-0 ${item.iconClass}`} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* Bottom Section: Continue Learning Horizontal Carousel */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'தொடர்ந்து கற்கவும்' : 'Continue Learning'}
          </h2>
          <button
            type="button"
            onClick={() => navigate('analytics')}
            className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors"
          >
            {lang === 'ta' ? 'பகுப்பாய்வு' : 'View analytics'}
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
          {continueItems.map((id) => {
            const node = getNodeById(id);
            if (!node) return null;
            const mod = getSubjectForConcept(id);
            const rec = state.mastery[id];
            const status = rec?.status ?? (id === state.targetConceptId ? 'objective' : 'unassessed');
            const totalQ = getQuestionCountForConcept(id);
            const doneQ = state.history.filter((h) => h.conceptId === id && h.correct).length;
            const uniqueDone = Math.min(totalQ, new Set(state.history.filter((h) => h.conceptId === id && h.correct).map((h) => h.questionId)).size);
            const formula = CONCEPT_FORMULA_MAP[id]?.formula;

            return (
              <div
                key={id}
                className="lb-card-lift shrink-0 w-[264px] rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-4 flex flex-col justify-between gap-3.5 hover:border-blue-500/40"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-semibold ${mod.badgeTextClass}`}>
                      {lang === 'ta' ? mod.titleTa : mod.titleEn}
                    </span>
                    <StatusIndicator status={status} language={lang} />
                  </div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] line-clamp-1">
                    #{String(id).padStart(2, '0')} {getLocalizedTitle(node.id, node.title, lang)}
                  </h3>
                  {formula && (
                    <p className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {formula}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    <span>
                      {uniqueDone}/{totalQ} {lang === 'ta' ? 'கேள்விகள்' : 'done'}
                    </span>
                    <span>{doneQ > 0 ? `${doneQ} solved` : 'Start'}</span>
                  </div>
                  <ProgressMeter
                    value={uniqueDone}
                    max={Math.max(1, totalQ)}
                    label={`Chapter ${id} completion`}
                    colorClass={mod.barClass}
                    slim
                  />
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openLearnSession(id)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-[#F1F5F9] dark:bg-[#1E2330] hover:bg-blue-600 hover:text-white text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] transition-colors"
                    >
                      {lang === 'ta' ? 'படி' : 'Open'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startDiagnostic(id, id === 17)}
                      className="py-1.5 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#2A3142] hover:border-blue-500/50 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors"
                    >
                      {lang === 'ta' ? 'பயிற்சி' : 'Practice'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
