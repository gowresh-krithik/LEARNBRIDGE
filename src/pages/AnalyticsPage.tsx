import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Award, CheckCircle2, Target, TrendingUp } from 'lucide-react';
import { FlickeringFlame, SpringCheckIcon } from '../components/ui/MicroAnimations';
import { ProgressMeter, Surface } from '../components/ui/Primitives';
import { getNodeById } from '../data/dataset';
import { getLocalizedTitle } from '../data/translations';
import {
  computeAccuracyPercent,
  computeDailyGoalProgress,
  computeDailyStreak,
  computeMilestones,
  computeWeeklySummary,
} from '../core/milestones';
import { useLearnBridge } from '../context/LearnBridgeContext';

const CHART_COLORS = ['#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#10B981'];

export function AnalyticsPage() {
  const { state, updatePreferences } = useLearnBridge();
  const lang = state.preferences.language;
  const isDark = state.preferences.theme === 'dark';

  const metrics = useMemo(() => {
    const diag = state.history.filter((h) => h.phase === 'diagnostic');
    const reass = state.history.filter((h) => h.phase === 'reassess');
    const diagPct = diag.length ? Math.round((diag.filter((h) => h.correct).length / diag.length) * 100) : 0;
    const reassPct = reass.length ? Math.round((reass.filter((h) => h.correct).length / reass.length) * 100) : 0;
    const indep = reass.filter((h) => h.correct && !h.assisted).length;
    const gapsOpen = state.gaps.filter((g) => !g.resolved).length;
    const gapsResolved = state.gaps.filter((g) => g.resolved).length;
    const mastered = Object.values(state.mastery).filter((m) => m.status === 'mastered').length;
    const accuracy = computeAccuracyPercent(state);
    const streak = computeDailyStreak(state);

    const errorCounts = new Map<string, number>();
    for (const h of state.history) {
      if (!h.correct && h.errorType) {
        errorCounts.set(h.errorType, (errorCounts.get(h.errorType) ?? 0) + 1);
      }
    }
    const errorData = Array.from(errorCounts.entries()).map(([name, value]) => ({
      name: name.replace('_', ' '),
      value,
    }));

    return {
      diagPct,
      reassPct,
      delta: reass.length && diag.length ? reassPct - diagPct : 0,
      indep,
      gapsOpen,
      gapsResolved,
      mastered,
      accuracy,
      streak,
      diagCount: diag.length,
      reassCount: reass.length,
      errorData,
    };
  }, [state]);

  const milestones = useMemo(() => computeMilestones(state), [state]);
  const dailyGoal = useMemo(() => computeDailyGoalProgress(state), [state]);
  const weekly = useMemo(() => computeWeeklySummary(state), [state]);
  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  const compareData = [
    { stage: 'Diagnostic', accuracy: metrics.diagPct },
    { stage: 'Reassessment', accuracy: metrics.reassPct },
  ];

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    borderRadius: 12,
    border: isDark ? '1px solid #2A3142' : '1px solid #E2E8F0',
    backgroundColor: isDark ? '#1A1F2B' : '#FFFFFF',
    color: isDark ? '#F1F5F9' : '#0F172A',
    fontSize: 12,
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {lang === 'ta' ? 'பகுப்பாய்வு' : 'Analytics'}
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          {lang === 'ta'
            ? 'உங்கள் உண்மையான பயிற்சி முயற்சிகளிலிருந்து கணக்கிடப்பட்ட முடிவுகள்.'
            : 'Real performance metrics calculated strictly from your recorded attempts.'}
        </p>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Questions solved',
            value: String(state.history.length),
            icon: CheckCircle2,
            bg: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
          },
          {
            label: 'Overall accuracy',
            value: state.history.length > 0 ? `${metrics.accuracy}%` : '—',
            icon: TrendingUp,
            bg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
          },
          {
            label: 'Current streak',
            value: `${metrics.streak}d`,
            icon: null,
            isFlame: true,
            bg: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
          },
          {
            label: 'Mastered',
            value: `${metrics.mastered}/30`,
            icon: Award,
            bg: 'bg-purple-500/12 text-purple-600 dark:text-purple-400',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Surface key={item.label} className="lb-card-lift p-4 flex items-center gap-3.5">
              <span className={`lb-icon-wiggle w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}>
                {'isFlame' in item && item.isFlame ? (
                  <FlickeringFlame active={metrics.streak > 0} size={20} />
                ) : Icon ? (
                  <Icon className="w-5 h-5" aria-hidden="true" />
                ) : null}
              </span>
              <div className="min-w-0">
                <p className="text-xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {item.value}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{item.label}</p>
              </div>
            </Surface>
          );
        })}
      </div>

      {/* Top Row: Weekly Reflection + Daily Goal */}
      <div className="grid lg:grid-cols-12 gap-5">
        <Surface tone="blue" className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
              Last 7 days summary
            </p>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {weekly.attemptsLast7Days === 0
                ? 'Ready whenever you want to begin'
                : `${weekly.correctLast7Days} of ${weekly.attemptsLast7Days} checks answered accurately`}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-blue-200 dark:border-blue-500/25 tabular-nums">
            <div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Mastered</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">{metrics.mastered} / 30</p>
            </div>
            <div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Gaps closed</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {metrics.gapsResolved} / {metrics.gapsOpen + metrics.gapsResolved}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Milestones</p>
              <p className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {unlockedCount} / {milestones.length}
              </p>
            </div>
          </div>
        </Surface>

        <Surface className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Daily target
              </p>
              <p className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-1 tabular-nums">
                {dailyGoal.completedToday} / {dailyGoal.target} checks today
              </p>
            </div>
            {dailyGoal.goalMet && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Goal met</span>
            )}
          </div>
          <ProgressMeter
            value={dailyGoal.completedToday}
            max={dailyGoal.target}
            label="Daily learning goal progress"
            colorClass={dailyGoal.goalMet ? 'bg-emerald-500' : 'bg-blue-500'}
          />
          <div className="space-y-1.5">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Choose your daily pace:</p>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 5].map((goal) => {
                const active = (state.preferences.dailyGoal ?? 2) === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => updatePreferences({ dailyGoal: goal })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/40'
                    }`}
                  >
                    {goal} / day
                  </button>
                );
              })}
            </div>
          </div>
        </Surface>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Surface className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Diagnostic vs Reassessment Accuracy
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {metrics.diagCount && metrics.reassCount
                ? `Accuracy shifted by ${metrics.delta >= 0 ? '+' : ''}${metrics.delta} percentage points after reviewing prerequisites.`
                : 'Complete a diagnostic and a reassessment check to compare before and after.'}
            </p>
          </div>
          {metrics.diagCount === 0 && metrics.reassCount === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] py-14 text-center">
              Your before-and-after chart will appear once you complete your first check.
            </p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compareData}>
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: axisColor }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="accuracy" fill="#3B82F6" radius={[8, 8, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>

        <Surface className="p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Types of slips encountered
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Separating concept gaps from small arithmetic slips helps you focus where it matters.
            </p>
          </div>
          {metrics.errorData.length === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] py-14 text-center">
              No incorrect attempts recorded yet. Patterns appear here after diagnostic checks.
            </p>
          ) : (
            <div className="h-56 flex items-center gap-4">
              <div className="flex-1 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.errorData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={46}
                      outerRadius={78}
                      isAnimationActive={false}
                    >
                      {metrics.errorData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] shrink-0">
                {metrics.errorData.map((d, idx) => (
                  <li key={d.name} className="flex items-center gap-2 capitalize">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                    {d.name}: <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">{d.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Surface>
      </div>

      {/* Real Milestones */}
      <Surface className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
            {lang === 'ta' ? 'கற்றல் மைல்கற்கள்' : 'Learning milestones'}
          </h2>
          <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {unlockedCount} of {milestones.length} earned
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`lb-card-lift p-4 rounded-xl border space-y-2 ${
                m.unlocked
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/25'
                  : 'bg-[#F8FAFC] dark:bg-[#141821] border-[#E2E8F0] dark:border-[#2A3142]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === 'ta' ? m.titleTa : m.titleEn}
                </p>
                {m.unlocked && (
                  <SpringCheckIcon size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                {lang === 'ta' ? m.descriptionTa : m.descriptionEn}
              </p>
              <div className="pt-1 space-y-1">
                <ProgressMeter
                  value={m.progressCurrent}
                  max={m.progressTarget}
                  label={lang === 'ta' ? m.titleTa : m.titleEn}
                  colorClass={m.unlocked ? 'bg-emerald-500' : 'bg-blue-500'}
                  slim
                />
                <p className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                  {m.progressCurrent} / {m.progressTarget}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Surface>

      {/* Attempt log */}
      <Surface className="p-6">
        <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
          Recent activity log
        </h2>
        {state.history.length === 0 ? (
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">No recorded attempts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[#2A3142]">
                  <th className="pb-2">Concept</th>
                  <th className="pb-2">Phase</th>
                  <th className="pb-2">Submitted</th>
                  <th className="pb-2">Mode</th>
                  <th className="pb-2 text-right">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#2A3142]">
                {state.history.slice(0, 15).map((h) => {
                  const n = getNodeById(h.conceptId);
                  return (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {n ? getLocalizedTitle(n.id, n.title, lang) : `#${h.conceptId}`}
                      </td>
                      <td className="py-2.5 pr-3 capitalize text-[#64748B] dark:text-[#94A3B8]">{h.phase}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {h.submittedAnswer ?? '—'} {h.unitEntered}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {h.assisted ? 'Assisted' : 'Independent'}
                      </td>
                      <td
                        className={`py-2.5 text-right text-xs font-semibold ${
                          h.correct
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {h.correct ? 'Correct' : h.errorType ?? 'Incorrect'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Surface>
    </div>
  );
}
