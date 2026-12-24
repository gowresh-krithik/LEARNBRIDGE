import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Play,
  Trash2,
} from 'lucide-react';
import { CONCEPT_FORMULA_MAP, getNodeById } from '../data/dataset';
import {
  findQuestionById,
  getQuestionCountForConcept,
  getSubjectForConcept,
} from '../data/subjects';
import { getLocalizedTitle } from '../data/translations';
import { EmptyNotice, ProgressMeter } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';

export function BookmarksPage() {
  const {
    state,
    navigate,
    openLearnSession,
    startDiagnostic,
    toggleBookmarkQuestion,
    toggleBookmarkConcept,
  } = useLearnBridge();

  const [tab, setTab] = useState<'questions' | 'chapters'>('questions');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const lang = state.preferences.language;

  const savedQuestionIds = state.bookmarkedQuestionIds ?? [];
  const savedConceptIds = state.bookmarkedConceptIds ?? [];

  const savedQuestions = savedQuestionIds
    .map((id) => findQuestionById(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const savedConcepts = savedConceptIds
    .map((id) => getNodeById(id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'சேமித்தவை' : 'Bookmarks'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {savedQuestions.length}{' '}
            {lang === 'ta' ? 'கேள்விகள்' : savedQuestions.length === 1 ? 'question' : 'questions'} ·{' '}
            {savedConcepts.length}{' '}
            {lang === 'ta' ? 'பாடங்கள்' : savedConcepts.length === 1 ? 'chapter' : 'chapters'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'questions'
                ? 'bg-blue-600 text-white'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {lang === 'ta' ? 'கேள்விகள்' : 'Questions'} ({savedQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('chapters')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'chapters'
                ? 'bg-blue-600 text-white'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {lang === 'ta' ? 'பாடங்கள்' : 'Chapters'} ({savedConcepts.length})
          </button>
        </div>
      </div>

      {tab === 'questions' ? (
        savedQuestions.length === 0 ? (
          <EmptyNotice
            variant="bookmark"
            title={lang === 'ta' ? 'சேமித்த கேள்விகள் இல்லை' : 'No saved questions yet'}
            description={
              lang === 'ta'
                ? 'பயிற்சி செய்யும் போது புக்மார்க் சின்னத்தைத் தட்டி முக்கியமான கேள்விகளை இங்கே சேமிக்கலாம்.'
                : 'Tap the bookmark icon while practicing to save tricky problems for quick revision later.'
            }
            actionLabel={lang === 'ta' ? 'பயிற்சியைத் தொடங்கு' : 'Start practicing'}
            onAction={() => startDiagnostic(17, true)}
          />
        ) : (
          <div className="space-y-3">
            {savedQuestions.map((q) => {
              const mod = getSubjectForConcept(q.concept);
              const node = getNodeById(q.concept);
              const isOpen = expandedId === q.id;
              return (
                <div
                  key={q.id}
                  className="lb-card-lift rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-5 space-y-3 hover:border-blue-500/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${mod.badgeTextClass}`}>
                          {lang === 'ta' ? mod.titleTa : mod.titleEn}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">{q.id}</span>
                      </div>
                      <p className="text-sm sm:text-base font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        {lang === 'ta' ? q.ta : q.en}
                      </p>
                      {node && (
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          #{node.id} {getLocalizedTitle(node.id, node.title, lang)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmarkQuestion(q.id)}
                      aria-label={`Remove bookmark for ${q.id}`}
                      className="p-2 rounded-xl text-[#94A3B8] hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#2A3142]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : q.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {isOpen ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          {lang === 'ta' ? 'விடையை மறை' : 'Hide solution'}
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          {lang === 'ta' ? 'விடையைக் காட்டு' : 'Show solution'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => startDiagnostic(q.concept, q.id === 'DEMO-17-1')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F1F5F9] dark:bg-[#1E2330] hover:bg-blue-600 hover:text-white text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                      {lang === 'ta' ? 'பயிற்சி' : 'Practice'}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 p-3.5 space-y-1">
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                        {lang === 'ta' ? 'விடை' : 'Answer'}: {q.answer} {q.unit}
                      </p>
                      <p className="text-xs text-[#334155] dark:text-[#CBD5E1] font-mono leading-relaxed">
                        {q.solution}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : savedConcepts.length === 0 ? (
        <EmptyNotice
          variant="book"
          title={lang === 'ta' ? 'சேமித்த பாடங்கள் இல்லை' : 'No bookmarked chapters yet'}
          description={
            lang === 'ta'
              ? 'தொகுதிகள் பக்கத்தில் உள்ள புக்மார்க் சின்னத்தைத் தட்டி முக்கியப் பாடங்களைச் சேமிக்கலாம்.'
              : 'Bookmark chapters from the Modules list to keep your priority topics handy here.'
          }
          actionLabel={lang === 'ta' ? 'தொகுதிகளைப் பார்' : 'Browse modules'}
          onAction={() => navigate('topics')}
        />
      ) : (
        <div className="space-y-2.5">
          {savedConcepts.map((node) => {
            const mod = getSubjectForConcept(node.id);
            const formula = CONCEPT_FORMULA_MAP[node.id]?.formula;
            const totalQ = getQuestionCountForConcept(node.id);
            const doneQ = new Set(
              state.history.filter((h) => h.conceptId === node.id && h.correct).map((h) => h.questionId)
            ).size;
            return (
              <div
                key={node.id}
                className="lb-card-lift rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-blue-500/40"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl ${mod.iconBgClass} ${mod.iconTextClass} flex items-center justify-center font-mono text-sm font-bold shrink-0`}
                  >
                    {String(node.id).padStart(2, '0')}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {getLocalizedTitle(node.id, node.title, lang)}
                    </h2>
                    <div className="flex items-center gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {formula && <span className="font-mono">{formula}</span>}
                      <span className="tabular-nums">{Math.min(doneQ, totalQ)}/{totalQ} done</span>
                    </div>
                    <div className="max-w-xs">
                      <ProgressMeter
                        value={Math.min(doneQ, totalQ)}
                        max={Math.max(1, totalQ)}
                        label={`${node.title} completion`}
                        colorClass={mod.barClass}
                        slim
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleBookmarkConcept(node.id)}
                    aria-label={`Remove bookmark for ${node.title}`}
                    className="p-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-500 hover:bg-amber-500/20 transition-colors"
                  >
                    <Bookmark className="w-4 h-4 fill-current" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openLearnSession(node.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ta' ? 'பாடம்' : 'Learn'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startDiagnostic(node.id, node.id === 17)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                    {lang === 'ta' ? 'பயிற்சி' : 'Practice'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
