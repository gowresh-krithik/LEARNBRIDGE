import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  HelpCircle,
  Keyboard,
  MessageCircle,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { CircuitDiagram } from '../components/CircuitDiagram';
import { CorrectBurst, SpringCheckIcon } from '../components/ui/MicroAnimations';
import { EmptyNotice, Surface } from '../components/ui/Primitives';
import { CONCEPT_FORMULA_MAP, getNodeById } from '../data/dataset';
import { buildMCQOptions, getQuestionCountForConcept, getSubjectForConcept } from '../data/subjects';
import { getLocalizedTitle, UI_TEXT } from '../data/translations';
import { parseAnswerInput } from '../core/diagnosticEngine';
import { isSpeechRecognitionSupported, startVoiceInput } from '../core/speech';
import { useLearnBridge } from '../context/LearnBridgeContext';

const REASONING_OPTIONS = [
  { id: 'one_resistor', en: 'Used only one resistor (24 ÷ 4 = 6)', ta: 'ஒரு மின்தடையை மட்டும் பயன்படுத்தினேன்' },
  { id: 'added_only', en: 'Added 4 + 2 = 6 and stopped', ta: '4 + 2 = 6 எனக் கூட்டி நிறுத்திவிட்டேன்' },
  { id: 'division', en: 'Struggled with division step', ta: 'வகுத்தல் செய்வதில் சிரமம்' },
  { id: 'diagram', en: 'Misread the circuit diagram', ta: 'வரைபடம் புரியவில்லை' },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DiagnosticPage() {
  const {
    state,
    startDiagnostic,
    getActiveDiagnosticQuestion,
    submitDiagnosticAnswer,
    advanceToPrerequisite,
    returnToParentConcept,
    openLearnSession,
    openReassessment,
    openTutorDrawer,
    toggleBookmarkQuestion,
    speak,
    navigate,
  } = useLearnBridge();

  const [selectedValue, setSelectedValue] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [reasoning, setReasoning] = useState('');
  const [inputError, setInputError] = useState('');
  const [showUnsureHelp, setShowUnsureHelp] = useState(false);
  const [solutionExpanded, setSolutionExpanded] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [listening, setListening] = useState(false);
  const [stopVoiceFn, setStopVoiceFn] = useState<(() => void) | null>(null);

  const lang = state.preferences.language;
  const t = UI_TEXT[lang];
  const diag = state.activeDiagnostic;
  const nextQuestion = getActiveDiagnosticQuestion();
  const question = diag?.lastFeedback?.submittedQuestion ?? nextQuestion;

  const mcqOptions = useMemo(
    () => (question ? buildMCQOptions(question) : []),
    [question]
  );

  // Reset per-question UI & restart subtle question timer
  useEffect(() => {
    setSelectedValue(null);
    setAnswerText('');
    setShowManualInput(false);
    setReasoning('');
    setInputError('');
    setShowUnsureHelp(false);
    setSolutionExpanded(true);
    setElapsedSeconds(0);
  }, [question?.id, diag?.activeConceptId]);

  useEffect(() => {
    if (!diag || !question || diag.lastFeedback) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [diag, question?.id, diag?.lastFeedback]);

  if (!diag || !question) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-5">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          {lang === 'ta' ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}
        </button>
        <EmptyNotice
          variant="circuit"
          title={lang === 'ta' ? 'பயிற்சியைத் தொடங்குங்கள்' : 'Start a focused practice session'}
          description={
            lang === 'ta'
              ? 'DC சுற்றுகளின் 24 V மாதிரியுடன் தொடங்கவும் அல்லது வேறு தலைப்பைத் தேர்ந்தெடுக்கவும்.'
              : 'Jump into the 24 V series circuit check or pick any chapter from the Modules tab.'
          }
          actionLabel={lang === 'ta' ? '24 V சரிபார்ப்பைத் தொடங்கு' : 'Start 24 V Check'}
          onAction={() => startDiagnostic(17, true)}
        />
      </div>
    );
  }

  const activeNode = getNodeById(diag.activeConceptId);
  const mod = getSubjectForConcept(diag.activeConceptId);
  const formulaInfo = CONCEPT_FORMULA_MAP[diag.activeConceptId];
  const feedback = diag.lastFeedback;
  const showCircuit = diag.activeConceptId >= 11 && diag.activeConceptId <= 27;
  const firstPrereq = activeNode?.requires[0] ? getNodeById(activeNode.requires[0]) : undefined;
  const isBookmarked = (state.bookmarkedQuestionIds ?? []).includes(question.id);
  const totalForConcept = Math.max(1, getQuestionCountForConcept(diag.activeConceptId));
  const questionIndex = Math.min(
    totalForConcept,
    Math.max(1, diag.askedQuestionIds.filter((id) => id.includes(`-${diag.activeConceptId}-`) || id === 'DEMO-17-1').length + (feedback ? 0 : 1))
  );

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (feedback) return;

    if (!showManualInput && selectedValue !== null) {
      setInputError('');
      setShowUnsureHelp(false);
      submitDiagnosticAnswer(question, selectedValue, question.unit, reasoning);
      return;
    }

    const parsed = parseAnswerInput(answerText);
    if (parsed.value === null) {
      setInputError(
        lang === 'ta'
          ? 'தயவுசெய்து ஒரு விடையைத் தேர்ந்தெடுக்கவும் அல்லது எண்ணை உள்ளிடவும்.'
          : 'Please pick an option above or enter a number to check your answer.'
      );
      return;
    }
    setInputError('');
    setShowUnsureHelp(false);
    submitDiagnosticAnswer(question, parsed.value, parsed.unit || question.unit, reasoning);
  };

  const handleToggleVoice = () => {
    if (listening && stopVoiceFn) {
      stopVoiceFn();
      setListening(false);
      setStopVoiceFn(null);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setInputError('Voice input is not supported in this browser.');
      return;
    }
    setShowManualInput(true);
    setListening(true);
    const stopper = startVoiceInput(
      lang,
      (transcript) => {
        setAnswerText(transcript.replace(/[^\d.\-a-zA-ZΩ ]/g, '').trim());
        setListening(false);
      },
      (err) => {
        setInputError(`Voice input error: ${err}`);
        setListening(false);
      }
    );
    setStopVoiceFn(() => stopper);
  };

  const handleNextAction = () => {
    if (!feedback) {
      handleSubmit();
      return;
    }
    if (!feedback.correct && feedback.nextAction === 'check_prereq' && feedback.recommendedConceptId) {
      advanceToPrerequisite(feedback.recommendedConceptId);
    } else if (feedback.correct && feedback.nextAction === 'continue_target') {
      returnToParentConcept();
    } else if (feedback.correct && feedback.nextAction === 'mastered') {
      navigate('dashboard');
    } else {
      openLearnSession(diag.activeConceptId);
    }
  };

  const nextButtonLabel = !feedback
    ? lang === 'ta'
      ? 'சரிபார்'
      : 'Check Answer'
    : !feedback.correct && feedback.nextAction === 'check_prereq' && feedback.recommendedConceptId
    ? lang === 'ta'
      ? `அடிப்படை #${feedback.recommendedConceptId} சரிபார்`
      : `Check Prerequisite #${feedback.recommendedConceptId}`
    : feedback.correct && feedback.nextAction === 'continue_target'
    ? lang === 'ta'
      ? 'இலக்குக் கேள்விக்குத் திரும்பு'
      : 'Return to Goal'
    : feedback.correct && feedback.nextAction === 'mastered'
    ? lang === 'ta'
      ? 'முடிந்தது · முகப்பு'
      : 'Finish'
    : lang === 'ta'
    ? 'பாடத்தைத் திற'
    : 'Open Lesson';

  const canGoPrev = diag.stack.length > 1;

  return (
    <div className="max-w-3xl mx-auto pb-28 space-y-5">
      {/* Distraction-Free Top Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('topics')}
            aria-label="Back to modules"
            className="p-2 -ml-1 rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="text-xs font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              Q {questionIndex} / {totalForConcept}
            </p>
            <p className={`text-[11px] font-medium truncate ${mod.badgeTextClass}`}>
              {activeNode ? getLocalizedTitle(activeNode.id, activeNode.title, lang) : `Concept #${diag.activeConceptId}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Subtle Timer */}
          <span
            aria-label={`Elapsed time ${formatTimer(elapsedSeconds)}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] text-xs font-mono font-semibold tabular-nums text-[#475569] dark:text-[#94A3B8]"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {formatTimer(elapsedSeconds)}
          </span>

          {/* Bookmark / Flag */}
          <button
            type="button"
            onClick={() => toggleBookmarkQuestion(question.id)}
            aria-label={isBookmarked ? 'Remove question bookmark' : 'Bookmark this question'}
            aria-pressed={isBookmarked}
            className={`p-2 rounded-xl border transition-colors ${
              isBookmarked
                ? 'bg-amber-500/12 border-amber-500/30 text-amber-500'
                : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Question Card */}
      <Surface className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            <span>{question.id}</span>
            <span>·</span>
            <span>Level {question.level}</span>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const text = `${lang === 'ta' ? question.ta : question.en} ${
                  formulaInfo ? (lang === 'ta' ? formulaInfo.spokenTa : formulaInfo.spokenEn) : ''
                }`;
                speak(text);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              {t.common.readAloud}
            </button>
            <button
              type="button"
              onClick={() =>
                openTutorDrawer(
                  diag.activeConceptId,
                  lang === 'ta'
                    ? `இந்தக் கேள்விக்கு ஒரு சிறிய குறிப்பு கொடுங்கள்: ${question.ta}`
                    : `Give me a gentle hint without spoiling the answer for: ${question.en}`
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'ta' ? 'ஆசிரியர்' : 'Hint'}
            </button>
          </div>
        </div>

        {/* Question Prompt */}
        <h1 className="text-lg sm:text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
          {lang === 'ta' ? question.ta : question.en}
        </h1>

        {formulaInfo && (
          <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9]">
            <span className="text-[#64748B] dark:text-[#94A3B8]">Formula:</span>
            <span className="font-semibold">{formulaInfo.formula}</span>
          </div>
        )}

        {showCircuit && (
          <div className="pt-1">
            <CircuitDiagram
              conceptId={diag.activeConceptId}
              variant={question.id === 'DEMO-17-1' ? 'series_demo' : undefined}
              language={lang}
              reducedMotion={state.accessibility.reducedMotion || state.accessibility.lowBandwidth}
              onSpeak={(txt) => speak(txt)}
            />
          </div>
        )}

        {/* Answer Options — Wide Tappable Rounded Cards */}
        {!showManualInput ? (
          <div className="space-y-3" role="radiogroup" aria-label="Answer options">
            {mcqOptions.map((opt) => {
              const isSelected = selectedValue === opt.value;
              const isCorrectOption = Math.abs(opt.value - question.answer) < 1e-4;
              const reveal = Boolean(feedback);

              let cardClass =
                'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#141821] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500/60 hover:bg-blue-500/5';
              let badgeClass =
                'bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] text-[#475569] dark:text-[#94A3B8]';

              if (reveal && isCorrectOption) {
                cardClass =
                  'border-emerald-500 bg-emerald-500/12 text-[#0F172A] dark:text-[#F1F5F9]';
                badgeClass = 'bg-emerald-500 border-emerald-500 text-white';
              } else if (reveal && isSelected && !isCorrectOption) {
                cardClass =
                  'border-red-500 bg-red-500/12 text-[#0F172A] dark:text-[#F1F5F9]';
                badgeClass = 'bg-red-500 border-red-500 text-white';
              } else if (!reveal && isSelected) {
                cardClass =
                  'border-blue-600 dark:border-blue-500 bg-blue-500/10 text-[#0F172A] dark:text-[#F1F5F9]';
                badgeClass = 'bg-blue-600 border-blue-600 text-white';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={reveal}
                  onClick={() => {
                    setSelectedValue(opt.value);
                    setInputError('');
                  }}
                  className={`lb-tactile-btn w-full flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl border-2 text-left ${cardClass} ${
                    reveal ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${badgeClass}`}
                    >
                      {opt.id}
                    </span>
                    <span className="font-mono text-base font-semibold tabular-nums">
                      {opt.label}
                    </span>
                  </span>

                  {reveal && isCorrectOption && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {feedback?.correct && isSelected ? (
                        <CorrectBurst triggerKey={`${question.id}-${opt.id}`} />
                      ) : (
                        <SpringCheckIcon size={18} className="text-emerald-500" />
                      )}
                      {lang === 'ta' ? 'சரி' : 'Correct'}
                    </span>
                  )}
                  {reveal && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400 shrink-0">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      {lang === 'ta' ? 'தவறு' : 'Incorrect'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="diag-manual-answer"
              className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {lang === 'ta' ? 'விடையை உள்ளிடவும்' : 'Type exact answer'}{' '}
              {question.unit && (
                <span className="text-[#64748B] dark:text-[#94A3B8]">({question.unit})</span>
              )}
            </label>
            <div className="flex gap-2">
              <input
                id="diag-manual-answer"
                type="text"
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder={question.unit ? `e.g. ${question.answer} ${question.unit}` : 'Enter number'}
                className="flex-1 min-w-0 px-4 py-3 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] font-mono text-base text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              {isSpeechRecognitionSupported() && (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-label={listening ? 'Stop voice input' : 'Use voice input'}
                  className={`px-3.5 rounded-xl border transition-colors ${
                    listening
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}
            </div>
          </form>
        )}

        {/* Secondary Diagnostic Helpers (compact) */}
        {!feedback && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowManualInput((v) => !v)}
                className="inline-flex items-center gap-1.5 font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                {showManualInput ? 'Use multiple choice' : 'Type exact answer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputError('');
                  setShowUnsureHelp((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                {lang === 'ta' ? 'உறுதியாகத் தெரியவில்லை' : "I'm not sure"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => startDiagnostic(diag.originalTargetId, diag.isDemoScenario)}
              className="inline-flex items-center gap-1 font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              {lang === 'ta' ? 'மீள்தொடக்கம்' : 'Restart'}
            </button>
          </div>
        )}

        {/* Optional Quick Reasoning Chip Row (only on 24V Demo before submit) */}
        {!feedback && diag.isDemoScenario && question.id === 'DEMO-17-1' && (
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#2A3142] space-y-2">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {lang === 'ta' ? 'உங்கள் சிந்தனையைப் பகிரலாம் (விருப்பம்):' : 'Optional reasoning (helps pinpoint the exact misconception):'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REASONING_OPTIONS.map((opt) => {
                const label = lang === 'ta' ? opt.ta : opt.en;
                const active = reasoning === label;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReasoning(active ? '' : label)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-blue-500/12 border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:border-blue-500/40'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {inputError && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl px-3.5 py-2.5"
          >
            {inputError}
          </p>
        )}
      </Surface>

      {/* "I'm not sure" supportive card */}
      {showUnsureHelp && !feedback && (
        <Surface tone="blue" className="p-5 space-y-3">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta'
              ? 'தெரியாமல் இருப்பது இயல்பானது — அடிப்படைக் கருத்திலிருந்து தொடங்கலாம்.'
              : "No stress — let's review the prerequisite idea or get a quick hint."}
          </p>
          <div className="flex flex-wrap gap-2">
            {firstPrereq && (
              <button
                type="button"
                onClick={() => advanceToPrerequisite(firstPrereq.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Check {firstPrereq.title}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openLearnSession(diag.activeConceptId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Open lesson
            </button>
          </div>
        </Surface>
      )}

      {/* Expandable Explanation / Solution Card */}
      {feedback && (
        <div role="status" aria-live="polite" className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] overflow-hidden">
          <button
            type="button"
            onClick={() => setSolutionExpanded((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {feedback.correct ? (
                <CorrectBurst triggerKey={`diag-fb-${question.id}`} />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" aria-hidden="true" />
              )}
              <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {feedback.correct
                  ? lang === 'ta'
                    ? 'சரியான விடை · விளக்கம்'
                    : 'Correct · Explanation & Solution'
                  : lang === 'ta'
                  ? 'தவறான விடை · விளக்கம்'
                  : 'Needs review · Explanation & Solution'}
              </span>
            </span>
            {solutionExpanded ? (
              <ChevronUp className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
            )}
          </button>

          {solutionExpanded && (
            <div className="px-5 pb-5 pt-1 space-y-4 border-t border-[#E2E8F0] dark:border-[#2A3142]">
              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {lang === 'ta' ? feedback.messageTa : feedback.messageEn}
              </p>

              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] p-3.5 space-y-1">
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                  {lang === 'ta' ? 'சரியான விடை' : 'Correct Answer'}: {question.answer} {question.unit}
                </p>
                <p className="text-xs font-mono text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {question.solution}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {!feedback.correct && feedback.nextAction === 'check_prereq' && feedback.recommendedConceptId && (
                  <button
                    type="button"
                    onClick={() => openLearnSession(feedback.recommendedConceptId!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ta' ? 'அடிப்படைப் பாடத்தைப் படி' : 'Study prerequisite'}
                  </button>
                )}
                {feedback.correct && feedback.nextAction === 'continue_target' && (
                  <button
                    type="button"
                    onClick={() => openReassessment(diag.activeConceptId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    Verify mastery
                  </button>
                )}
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
            disabled={!canGoPrev}
            onClick={() => returnToParentConcept()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{lang === 'ta' ? 'முந்தையது' : 'Previous'}</span>
          </button>

          {!feedback ? (
            <button
              type="button"
              onClick={() => handleSubmit()}
              className="lb-tactile-btn flex-1 sm:flex-initial sm:min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
            >
              {lang === 'ta' ? 'விடையைச் சரிபார்' : 'Check / Submit'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextAction}
              className="lb-tactile-btn flex-1 sm:flex-initial sm:min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
            >
              {nextButtonLabel}
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={handleNextAction}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330] transition-colors"
          >
            <span className="hidden sm:inline">{lang === 'ta' ? 'அடுத்தது' : 'Next'}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
