import React from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Play } from 'lucide-react';
import {
  ContextualBackLink,
  EmptyNotice,
  Surface,
} from '../components/ui/Primitives';
import { getNodeById } from '../data/dataset';
import { getLocalizedTitle } from '../data/translations';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function GapsPage() {
  const { state, startDiagnostic, openLearnSession, openReassessment, navigate } = useLearnBridge();
  const lang = state.preferences.language;

  const openGaps = state.gaps.filter((g) => !g.resolved);
  const resolvedGaps = state.gaps.filter((g) => g.resolved);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <ContextualBackLink
        label={lang === 'ta' ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}
        onClick={() => navigate('dashboard')}
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'கவனப் பகுதிகள்' : 'Focus Areas'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-xl">
            {lang === 'ta'
              ? 'நீங்கள் எங்கு கூடுதல் பயிற்சி பெறலாம் என்பதை இங்கே அமைதியாகப் பார்க்கலாம்.'
              : 'Foundations worth strengthening next, based strictly on your actual diagnostic checks — never guesswork.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startDiagnostic(17, true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          {lang === 'ta' ? '24 V மாதிரியை இயக்கு' : 'Try 24 V guided check'}
        </button>
      </div>

      {openGaps.length === 0 && resolvedGaps.length === 0 ? (
        <EmptyNotice
          title={lang === 'ta' ? 'இன்னும் கவனப் பகுதிகள் எதுவும் இல்லை' : 'Nothing flagged to focus on yet'}
          description={
            lang === 'ta'
              ? 'கண்டறிதல் சோதனையைத் தொடங்கவும் — தவறுகள் ஏற்படும்போது அவை எந்த அடிப்படைக் கருத்திலிருந்து வருகின்றன என்பதை LearnBridge இங்கே காண்பிக்கும்.'
              : 'Take a short diagnostic check (for example, try entering 6 A in the 24 V series circuit check) to see how LearnBridge traces a slip back to the underlying concept.'
          }
          actionLabel={lang === 'ta' ? 'கண்டறிதலைத் தொடங்கு' : 'Start 24 V Demo Check'}
          onAction={() => startDiagnostic(17, true)}
        />
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {lang === 'ta' ? `இப்போது கவனம் செலுத்த வேண்டியவை (${openGaps.length})` : `Needs practice (${openGaps.length})`}
            </h2>
            {openGaps.length === 0 ? (
              <Surface tone="sage" className="p-5 text-sm text-emerald-700 dark:text-emerald-400">
                {lang === 'ta'
                  ? 'கண்டறியப்பட்ட அனைத்து அடிப்படைக் கருத்துகளும் வலுப்படுத்தப்பட்டுவிட்டன.'
                  : 'Every focus area you uncovered so far has been strengthened and verified.'}
              </Surface>
            ) : (
              <div className="space-y-3">
                {openGaps.map((g) => {
                  const orig = getNodeById(g.originalConceptId);
                  const prereq = getNodeById(g.prerequisiteConceptId);
                  return (
                    <Surface
                      key={g.id}
                      tone="amber"
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          {g.errorType.replace('_', ' ')} · confidence: {g.confidence}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          <span>
                            {orig ? getLocalizedTitle(orig.id, orig.title, lang) : `#${g.originalConceptId}`}
                          </span>
                          <ArrowRight className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                          <span className="text-red-600 dark:text-red-400">
                            {prereq ? getLocalizedTitle(prereq.id, prereq.title, lang) : `#${g.prerequisiteConceptId}`}
                          </span>
                        </div>
                        <p className="text-sm text-[#334155] dark:text-[#CBD5E1]">{g.misconception}</p>
                        <p className="text-xs font-mono text-amber-700 dark:text-amber-400">{g.evidence}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openLearnSession(g.prerequisiteConceptId)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          {lang === 'ta' ? 'கற்றுக்கொள்' : 'Review foundation'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openReassessment(g.prerequisiteConceptId)}
                          className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 transition-colors"
                        >
                          {lang === 'ta' ? 'சரிபார்' : 'Check mastery'}
                        </button>
                      </div>
                    </Surface>
                  );
                })}
              </div>
            )}
          </section>

          {resolvedGaps.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {lang === 'ta' ? `வலுப்படுத்தப்பட்டவை (${resolvedGaps.length})` : `Strengthened (${resolvedGaps.length})`}
              </h2>
              <div className="space-y-2">
                {resolvedGaps.map((g) => {
                  const prereq = getNodeById(g.prerequisiteConceptId);
                  return (
                    <Surface
                      key={g.id}
                      tone="sage"
                      className="p-4 flex items-center gap-3 text-sm"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {prereq ? getLocalizedTitle(prereq.id, prereq.title, lang) : `#${g.prerequisiteConceptId}`}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 ml-auto">
                        {lang === 'ta' ? 'தேர்ச்சி உறுதி' : 'Mastered'}
                      </span>
                    </Surface>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
