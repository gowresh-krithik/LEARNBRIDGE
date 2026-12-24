import React from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { EmptyNotice, StatusIndicator, Surface } from '../components/ui/Primitives';
import { getNodeById } from '../data/dataset';
import { HIGH_WEIGHTAGE_CONCEPT_IDS } from '../data/subjects';
import { getLocalizedTitle } from '../data/translations';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function RevisionPage() {
  const {
    state,
    openLearnSession,
    openReassessment,
    startDiagnostic,
    navigate,
    setSelectedModuleFilter,
  } = useLearnBridge();
  const lang = state.preferences.language;

  const records = Object.values(state.mastery);
  const needsRevision = records.filter((r) => r.status === 'needs_revision' || r.status === 'gap');
  const mastered = records.filter((r) => r.status === 'mastered');
  const weakConceptId = needsRevision[0]?.conceptId ?? 17;
  const highWeightageTarget = Array.from(HIGH_WEIGHTAGE_CONCEPT_IDS)[0] ?? 11;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'பயிற்சி & தேர்வுகள்' : 'Practice'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            {lang === 'ta'
              ? 'கவனம் தேவைப்படும் தலைப்புகளை மீண்டும் பயிற்சி செய்யவும்.'
              : 'Focused, distraction-free question sets tailored to your progress.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startDiagnostic(state.targetConceptId, state.targetConceptId === 17)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          {lang === 'ta' ? 'விரைவுப் பயிற்சி' : 'Start quick check'}
        </button>
      </div>

      {/* Practice Launch Cards */}
      <section className="grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => startDiagnostic(17, true)}
          className="text-left rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 hover:border-amber-500/50 transition-colors space-y-3"
        >
          <span className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {lang === 'ta' ? '24 V மாதிரிச் சோதனை' : '24 V Guided Check'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {lang === 'ta' ? 'தொடர் சுற்று அடிப்படைச் சரிபார்ப்பு' : 'Classic series current diagnostic'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => startDiagnostic(weakConceptId, weakConceptId === 17)}
          className="text-left rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 hover:border-red-500/50 transition-colors space-y-3"
        >
          <span className="w-10 h-10 rounded-xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {lang === 'ta' ? 'பலவீனப் பகுதிப் பயிற்சி' : 'Weak Areas Drill'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
              {needsRevision.length > 0
                ? `${needsRevision.length} concept${needsRevision.length > 1 ? 's' : ''} queued`
                : lang === 'ta'
                ? 'புதிய சரிபார்ப்பைத் தொடங்கு'
                : 'Spot missing foundations early'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedModuleFilter('All');
            startDiagnostic(highWeightageTarget, false);
          }}
          className="text-left rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 hover:border-purple-500/50 transition-colors space-y-3"
        >
          <span className="w-10 h-10 rounded-xl bg-purple-500/12 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {lang === 'ta' ? 'முக்கியத் தலைப்புகள்' : 'High Weightage Set'}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
              {HIGH_WEIGHTAGE_CONCEPT_IDS.size} core exam concepts
            </p>
          </div>
        </button>
      </section>

      {records.length === 0 ? (
        <EmptyNotice
          title={lang === 'ta' ? 'பயிற்சிப் பட்டியல் காலியாக உள்ளது' : 'No revision history yet'}
          description={
            lang === 'ta'
              ? 'ஒரு சில கேள்விகளை முயற்சிக்கவும் — கூடுதல் பயிற்சி தேவைப்படும் கருத்துக்கள் இங்கே தானாகச் சேர்க்கப்படும்.'
              : 'Complete a diagnostic check or pick any chapter, and LearnBridge will track weak areas and mastered refreshers here.'
          }
          actionLabel={lang === 'ta' ? 'தொகுதிகளைப் பார்' : 'Browse modules'}
          onAction={() => navigate('topics')}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          <Surface className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {lang === 'ta' ? `முக்கியப் பயிற்சி (${needsRevision.length})` : `Needs practice (${needsRevision.length})`}
            </h2>
            {needsRevision.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ta'
                  ? 'தற்போது கூடுதல் பயிற்சி தேவைப்படும் கருத்துகள் இல்லை.'
                  : 'All caught up — no concepts are currently flagged for review.'}
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#2A3142]">
                {needsRevision.map((r) => {
                  const node = getNodeById(r.conceptId);
                  return (
                    <li key={r.conceptId} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          #{r.conceptId} {node ? getLocalizedTitle(node.id, node.title, lang) : ''}
                        </p>
                        <StatusIndicator status={r.status} language={lang} />
                      </div>
                      <button
                        type="button"
                        onClick={() => openLearnSession(r.conceptId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold shrink-0 hover:bg-blue-500 transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        Review
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Surface>

          <Surface className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {lang === 'ta' ? `நினைவுகூரல் (${mastered.length})` : `Keep it sharp (${mastered.length})`}
            </h2>
            {mastered.length === 0 ? (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                {lang === 'ta'
                  ? 'இன்னும் தேர்ச்சி பெற்ற கருத்துக்கள் இல்லை.'
                  : 'Mastered concepts will appear here so you can refresh them anytime.'}
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0] dark:divide-[#2A3142]">
                {mastered.map((r) => {
                  const node = getNodeById(r.conceptId);
                  return (
                    <li key={r.conceptId} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          #{r.conceptId} {node ? getLocalizedTitle(node.id, node.title, lang) : ''}
                        </p>
                        <p className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {r.independentReassessmentCorrect} independent correct
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openReassessment(r.conceptId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] shrink-0 hover:border-blue-500/40"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Quick check
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Surface>
        </div>
      )}
    </div>
  );
}
