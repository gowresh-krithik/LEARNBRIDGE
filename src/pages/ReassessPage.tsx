import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  MessageCircle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { CorrectBurst, SpringCheckIcon } from '../components/ui/MicroAnimations';
import { ProgressMeter, Surface } from '../components/ui/Primitives';
import { CONCEPT_FORMULA_MAP, getNodeById } from '../data/dataset';
import { buildMCQOptions, getSubjectForConcept } from '../data/subjects';
import { getLocalizedTitle } from '../data/translations';
import { MASTERY_REQUIRED_INDEPENDENT_CORRECT } from '../core/diagnosticEngine';
import { useLearnBridge } from '../context/LearnBridgeContext';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ReassessPage() {
  const {
    state,
    getNextReassessQuestion,
    submitReassessmentAnswer,
    openLearnSession,
    startDiagnostic,
    openTutorDrawer,
    toggleBookmarkQuestion,
    speak,
    navigate,
  } = useLearnBridge();

  const conceptId =
    state.activeReassessConceptId ??
    state.activeLearnConceptId ??
    state.gaps.find((g) => !g.resolved)?.prerequisiteConceptId ??
    state.targetConceptId;

  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [assisted, setAssisted] = useState(false);
  const [solutionExpanded, setSolutionExpanded] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [lastResult, setLastResult] = useState<{
    correct: boolean;
    masteredNow: boolean;
    explanationEn: string;
    explanationTa: string;
  } | null>(null);

  const lang = state.preferences.language;
  const node = getNodeById(conceptId);
  const mod = getSubjectForConcept(conceptId);
  const formulaInfo = CONCEPT_FORMULA_MAP[conceptId];
  const rec = state.mastery[conceptId];
  const indepCount = rec?.independentReassessmentCorrect ?? 0;
  const question = getNextReassessQuestion(conceptId, askedIds);
  const mcqOptions = useMemo(() => (question ? buildMCQOptions(question) : []), [question]);
  const isBookmarked = question ? (state.bookmarkedQuestionIds ?? []).includes(question.id) : false;

  useEffect(() => {
    setSelectedValue(null);
    setElapsedSeconds(0);
    setSolutionExpanded(true);
  }, [question?.id]);

  useEffect(() => {
    if (!question || lastResult) return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [question?.id, lastResult]);

  const handleSubmit = () => {
    if (!question || selectedValue === null || lastResult) return;
    const res = submitReassessmentAnswer(conceptId, question, selectedValue, question.unit, assisted);
    setLastResult(res);
  };

  const handleNext = () => {
    if (!lastResult) {
      handleSubmit();
      return;
    }
    if (lastResult.masteredNow) {
      startDiagnostic(state.targetConceptId, state.targetConceptId === 17);
      return;
    }
    if (question) setAskedIds((prev) => [...prev, question.id]);
    setSelectedValue(null);
    setAssisted(false);
    setLastResult(null);
  };

  return (
    <div className="max-w-3xl mx-auto pb-28 space-y-5">
      {/* Top Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => openLearnSession(conceptId)}
            aria-label="Back to lesson"
            className="p-2 -ml-1 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-xs font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              Check {Math.min(indepCount, MASTERY_REQUIRED_INDEPENDENT_CORRECT)} / {MASTERY_REQUIRED_INDEPENDENT_CORRECT}
            </p>
            <p className={`text-[11px] font-medium truncate ${mod.badgeTextClass}`}>
              {node ? getLocalizedTitle(node.id, node.title, lang) : `Concept #${conceptId}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] text-xs font-mono font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {formatTimer(elapsedSeconds)}
          </span>
          {question && (
            <button
              type="button"
              onClick={() => toggleBookmarkQuestion(question.id)}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
              aria-pressed={isBookmarked}
              className={`p-2 rounded-xl border transition-colors ${
                isBookmarked
                  ? 'bg-amber-500/12 border-amber-500/30 text-amber-500'
                  : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <ProgressMeter
        value={indepCount}
        max={MASTERY_REQUIRED_INDEPENDENT_CORRECT}
        label="Independent mastery checks completed"
        colorClass="bg-emerald-500"
        slim
      />

      {question && (
        <Surface className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
              {question.id} · Mastery check (Level {question.level})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => speak(lang === 'ta' ? question.ta : question.en)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'ta' ? 'வாசி' : 'Read aloud'}
              </button>
              <button
                type="button"
                onClick={() =>
                  openTutorDrawer(conceptId, `Help me think through: ${question.en}`)
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Hint
              </button>
            </div>
          </div>

          <h1 className="text-lg sm:text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
            {lang === 'ta' ? question.ta : question.en}
          </h1>

          {formulaInfo && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9]">
              <span className="text-[#64748B]">Formula:</span>
              <span className="font-semibold">{formulaInfo.formula}</span>
            </div>
          )}

          <div className="space-y-3" role="radiogroup" aria-label="Answer options">
            {mcqOptions.map((opt) => {
              const isSelected = selectedValue === opt.value;
              const isCorrectOption = Math.abs(opt.value - question.answer) < 1e-4;
              const reveal = Boolean(lastResult);

              let cardClass =
                'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#141821] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/60';
              let badgeClass =
                'bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] text-[#475569] dark:text-[#94A3B8]';

              if (reveal && isCorrectOption) {
                cardClass = 'border-emerald-500 bg-emerald-500/12';
                badgeClass = 'bg-emerald-500 border-emerald-500 text-white';
              } else if (reveal && isSelected && !isCorrectOption) {
                cardClass = 'border-red-500 bg-red-500/12';
                badgeClass = 'bg-red-500 border-red-500 text-white';
              } else if (!reveal && isSelected) {
                cardClass = 'border-blue-600 dark:border-blue-500 bg-blue-500/10';
                badgeClass = 'bg-blue-600 border-blue-600 text-white';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={reveal}
                  onClick={() => setSelectedValue(opt.value)}
                  className={`lb-tactile-btn w-full flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl border-2 text-left ${cardClass}`}
                >
                  <span className="flex items-center gap-3.5">
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${badgeClass}`}>
                      {opt.id}
                    </span>
                    <span className="font-mono text-base font-semibold tabular-nums">{opt.label}</span>
                  </span>
                  {reveal && isCorrectOption && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {lastResult?.correct && isSelected ? (
                        <CorrectBurst triggerKey={`${question.id}-${opt.id}`} />
                      ) : (
                        <SpringCheckIcon size={18} className="text-emerald-500" />
                      )}
                      Correct
                    </span>
                  )}
                  {reveal && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      Incorrect
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {!lastResult && (
            <label className="flex items-start gap-2.5 text-xs text-[#64748B] dark:text-[#94A3B8] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={assisted}
                onChange={(e) => setAssisted(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-blue-600"
              />
              <span>
                {lang === 'ta'
                  ? 'குறிப்புகள் அல்லது உதவியைப் பயன்படுத்தினேன்'
                  : 'I used hints or notes for this attempt (practice only)'}
              </span>
            </label>
          )}
        </Surface>
      )}

      {lastResult && question && (
        <div role="status" aria-live="polite" className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] overflow-hidden">
          <button
            type="button"
            onClick={() => setSolutionExpanded((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
          >
            <span className="flex items-center gap-2.5">
              {lastResult.masteredNow ? (
                <CorrectBurst triggerKey={`mastered-${question.id}`} />
              ) : lastResult.correct ? (
                <CorrectBurst triggerKey={`reass-${question.id}`} />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" aria-hidden="true" />
              )}
              <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {lastResult.masteredNow
                  ? 'Mastery verified · Explanation'
                  : lastResult.correct
                  ? 'Correct · 1 more independent check to master'
                  : 'Explanation & Solution'}
              </span>
            </span>
            {solutionExpanded ? <ChevronUp className="w-4 h-4 text-[#64748B]" /> : <ChevronDown className="w-4 h-4 text-[#64748B]" />}
          </button>
          {solutionExpanded && (
            <div className="px-5 pb-5 pt-2 border-t border-[#E2E8F0] dark:border-[#2A3142] space-y-3">
              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {lang === 'ta' ? lastResult.explanationTa : lastResult.explanationEn}
              </p>
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] p-3.5 text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Answer: {question.answer} {question.unit}
                </span>
                <p className="mt-1">{question.solution}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-[60px] lg:bottom-0 left-0 right-0 lg:left-[var(--lb-sidebar-w)] transition-[left] duration-200 ease-out z-20 bg-white/95 dark:bg-[#141821]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-[#2A3142] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => openLearnSession(conceptId)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Lesson</span>
          </button>

          {!lastResult ? (
            <button
              type="button"
              disabled={selectedValue === null}
              onClick={handleSubmit}
              className="lb-tactile-btn flex-1 sm:flex-initial sm:min-w-[180px] py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-sm font-semibold"
            >
              Check / Submit
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="lb-tactile-btn flex-1 sm:flex-initial sm:min-w-[180px] inline-flex items-center justify-center gap-1.5 py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
            >
              {lastResult.masteredNow ? `Return to #${state.targetConceptId}` : 'Next Question'}
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('graph')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
          >
            <span className="hidden sm:inline">Map</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
