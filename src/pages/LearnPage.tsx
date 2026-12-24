import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Languages,
  Lightbulb,
  MessageCircle,
  Volume2,
} from 'lucide-react';
import { CircuitDiagram } from '../components/CircuitDiagram';
import { ProgressMeter, Surface } from '../components/ui/Primitives';
import {
  CONCEPT_ANALOGY_MAP,
  CONCEPT_FORMULA_MAP,
  getDiagnosticQuestionsForConcept,
  getLearningContent,
  getMisconception,
  getNodeById,
} from '../data/dataset';
import { getLocalizedTitle } from '../data/translations';
import { parseAnswerInput } from '../core/diagnosticEngine';
import { useLearnBridge } from '../context/LearnBridgeContext';

type ExplanationMode = 'simple' | 'standard' | 'analogy';
type LessonStep = 1 | 2 | 3;

export function LearnPage() {
  const {
    state,
    setLanguage,
    speak,
    openReassessment,
    recordPracticeAttempt,
    openTutorDrawer,
    navigate,
  } = useLearnBridge();

  const conceptId =
    state.activeLearnConceptId ??
    state.gaps.find((g) => !g.resolved)?.prerequisiteConceptId ??
    state.targetConceptId;

  const node = getNodeById(conceptId);
  const content = getLearningContent(conceptId);
  const misconception = getMisconception(conceptId);
  const formula = CONCEPT_FORMULA_MAP[conceptId];
  const analogy = CONCEPT_ANALOGY_MAP[conceptId];
  const practicePool = getDiagnosticQuestionsForConcept(conceptId);
  const guidedQ = practicePool[0];
  const independentQ = practicePool[1] ?? practicePool[0];

  const [step, setStep] = useState<LessonStep>(1);
  const [explainMode, setExplainMode] = useState<ExplanationMode>('standard');
  const [showFormulaDetail, setShowFormulaDetail] = useState(false);
  const [showWorkedSteps, setShowWorkedSteps] = useState(true);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedResult, setGuidedResult] = useState<'correct' | 'retry' | null>(null);
  const [indepInput, setIndepInput] = useState('');
  const [indepResult, setIndepResult] = useState<'correct' | 'retry' | null>(null);

  const lang = state.preferences.language;
  const altExample = practicePool[exampleIndex % Math.max(1, practicePool.length)] ?? content?.example;

  const handleGuidedCheck = () => {
    if (!guidedQ) return;
    const parsed = parseAnswerInput(guidedInput);
    if (parsed.value === null) return;
    const ok = recordPracticeAttempt(conceptId, guidedQ, parsed.value, parsed.unit || guidedQ.unit, true);
    setGuidedResult(ok ? 'correct' : 'retry');
  };

  const handleIndepCheck = () => {
    if (!independentQ) return;
    const parsed = parseAnswerInput(indepInput);
    if (parsed.value === null) return;
    const ok = recordPracticeAttempt(conceptId, independentQ, parsed.value, parsed.unit || independentQ.unit, false);
    setIndepResult(ok ? 'correct' : 'retry');
  };

  const explanationBody =
    explainMode === 'simple'
      ? lang === 'ta'
        ? `சுருக்கமாக: ${content?.ta} முதலில் கொடுத்த எண்களையும் அலகுகளையும் எழுதி, பின்னர் ${formula?.formula ?? 'அடிப்படை விதியை'}ப் பயன்படுத்துங்கள்.`
        : `In plain words: ${content?.en} Start by writing down the given numbers and their units before applying ${formula?.formula ?? 'the rule'}.`
      : explainMode === 'analogy'
      ? lang === 'ta'
        ? analogy?.ta ?? content?.ta
        : analogy?.en ?? content?.en
      : lang === 'ta'
      ? content?.ta
      : content?.en;

  const stepsMeta = [
    { num: 1 as const, label: lang === 'ta' ? 'புரிந்துகொள்' : 'Understand' },
    { num: 2 as const, label: lang === 'ta' ? 'வரைபடம் & உதாரணம்' : 'Example & visual' },
    { num: 3 as const, label: lang === 'ta' ? 'நீங்களே முயற்சிக்கவும்' : 'Quick check' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Lesson title & calm objective */}
      <header className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
            {lang === 'ta'
              ? 'பாலம் அமைக்கும் குறுகிய பாடம் (Bridge)'
              : 'Bridge lesson · one focused concept'}
          </p>
          <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'ta' ? `படி ${step} / 3` : `Step ${step} of 3`}
          </span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {node ? getLocalizedTitle(node.id, node.title, lang) : `Concept ${conceptId}`}
          </h1>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                speak(
                  `${explanationBody}. ${formula ? (lang === 'ta' ? formula.spokenTa : formula.spokenEn) : ''}`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-500/12 border border-blue-500/25 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 text-xs font-semibold transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'ta' ? 'சத்தமாகப் படி' : 'Listen'}
            </button>
            <button
              type="button"
              onClick={() => openTutorDrawer(conceptId)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/15 text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'ta' ? 'சந்தேகம் கேள்' : 'AI Tutor'}
            </button>
          </div>
        </div>
        <ProgressMeter value={step} max={3} label="Lesson progress" colorClass="bg-blue-500" slim />
      </header>

      {/* Step selector tabs */}
      <nav
        aria-label="Lesson stages"
        className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142]"
      >
        {stepsMeta.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            aria-current={step === s.num ? 'step' : undefined}
            className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap truncate ${
              step === s.num
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {s.num}. {s.label}
          </button>
        ))}
      </nav>

      {/* Stage 1: Understand */}
      {step === 1 && (
        <Surface className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#0F172A]" role="group" aria-label="Explanation style">
              {(
                [
                  ['simple', lang === 'ta' ? 'எளிய' : 'Simple'],
                  ['standard', lang === 'ta' ? 'நிலையான' : 'Standard'],
                  ['analogy', lang === 'ta' ? 'ஒப்பீடு' : 'Real-world analogy'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setExplainMode(key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    explainMode === key
                      ? 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] font-semibold shadow-sm'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLanguage(lang === 'en' ? 'ta' : 'en')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'en' ? 'Explain in Tamil' : 'Explain in English'}
            </button>
          </div>

          <p className="text-base sm:text-lg text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed reading-measure">
            {explanationBody}
          </p>

          {explainMode !== 'analogy' && analogy && (
            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 flex items-start gap-3">
              <Lightbulb className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                <strong className="font-semibold">{lang === 'ta' ? 'எளிமையான ஒப்பீடு: ' : 'Real-world picture: '}</strong>
                {lang === 'ta' ? analogy.ta : analogy.en}
              </p>
            </div>
          )}

          {formula && (
            <div className="border-t border-[#E2E8F0] dark:border-[#2A3142] pt-4">
              <button
                type="button"
                onClick={() => setShowFormulaDetail((v) => !v)}
                aria-expanded={showFormulaDetail}
                className="w-full flex items-center justify-between text-left text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <span>{lang === 'ta' ? 'சூத்திரத்தை விரிவாகப் பார்க்கவும்' : 'Show formula & plain-language reading'}</span>
                {showFormulaDetail ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showFormulaDetail && (
                <div className="mt-3 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] space-y-1.5">
                  <p className="font-mono text-lg font-semibold text-blue-600 dark:text-blue-400">{formula.formula}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    {lang === 'ta' ? formula.spokenTa : formula.spokenEn}
                  </p>
                </div>
              )}
            </div>
          )}

          {misconception && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-sm text-amber-900 dark:text-amber-300">
              <strong className="font-semibold">{lang === 'ta' ? 'கவனிக்க வேண்டிய பொதுவான தவறு: ' : 'Common trap to watch for: '}</strong>
              {lang === 'ta' ? misconception.tamil : misconception.possible_error}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              {lang === 'ta' ? 'அடுத்து: வரைபடம் & உதாரணம்' : 'Next: Example & diagram'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </Surface>
      )}

      {/* Stage 2: Example & Visual */}
      {step === 2 && (
        <div className="space-y-5">
          <CircuitDiagram
            conceptId={conceptId}
            language={lang}
            reducedMotion={state.accessibility.reducedMotion || state.accessibility.lowBandwidth}
            onSpeak={(txt) => speak(txt)}
          />

          {altExample && (
            <Surface className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === 'ta' ? 'தீர்க்கப்பட்ட எடுத்துக்காட்டு' : 'Worked example'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setExampleIndex((i) => i + 1);
                    setShowWorkedSteps(false);
                  }}
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {lang === 'ta' ? 'மற்றொரு எடுத்துக்காட்டு' : 'Try another example'}
                </button>
              </div>
              <p className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {lang === 'ta' ? altExample.ta : altExample.en}
              </p>

              {showWorkedSteps ? (
                <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#141821] border border-[#E2E8F0] dark:border-[#2A3142] font-mono text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                  {altExample.solution}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowWorkedSteps(true)}
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {lang === 'ta' ? 'படிப்படியான தீர்வைக் காட்டு' : 'Show step-by-step solution'}
                </button>
              )}
            </Surface>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {lang === 'ta' ? 'முந்தைய படி' : 'Back to explanation'}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              {lang === 'ta' ? 'அடுத்து: விரைவுப் பயிற்சி' : 'Next: Quick check'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Quick Understanding Check */}
      {step === 3 && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            {guidedQ && (
              <Surface className="p-5 space-y-3">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {lang === 'ta' ? 'வழிகாட்டப்பட்ட பயிற்சி (குறிப்புகளுடன்)' : 'Warm-up check (assisted)'}
                </p>
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {lang === 'ta' ? guidedQ.ta : guidedQ.en}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={guidedInput}
                    onChange={(e) => setGuidedInput(e.target.value)}
                    placeholder={guidedQ.unit || 'Answer'}
                    aria-label="Warm-up practice answer"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm font-mono text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={handleGuidedCheck}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold shrink-0"
                  >
                    Check
                  </button>
                </div>
                {guidedResult && (
                  <p className={`text-xs font-medium leading-relaxed ${guidedResult === 'correct' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {guidedResult === 'correct'
                      ? `Nice work! ${guidedQ.solution}`
                      : `Not quite. Try tracing: ${guidedQ.solution}`}
                  </p>
                )}
              </Surface>
            )}

            {independentQ && (
              <Surface className="p-5 space-y-3">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === 'ta' ? 'சுயாதீன முயற்சி' : 'Try on your own'}
                </p>
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {lang === 'ta' ? independentQ.ta : independentQ.en}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={indepInput}
                    onChange={(e) => setIndepInput(e.target.value)}
                    placeholder={independentQ.unit || 'Answer'}
                    aria-label="Independent practice answer"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm font-mono text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={handleIndepCheck}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold shrink-0"
                  >
                    Check
                  </button>
                </div>
                {indepResult && (
                  <p className={`text-xs font-medium leading-relaxed ${indepResult === 'correct' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {indepResult === 'correct'
                      ? "You've got the hang of it — ready to verify mastery!"
                      : 'Take another look at the worked example or ask your tutor for a hint.'}
                  </p>
                )}
              </Surface>
            )}
          </div>

          <Surface tone="sage" className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === 'ta' ? 'தேர்ச்சியை உறுதி செய்யத் தயாரா?' : 'Ready to verify mastery?'}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {lang === 'ta'
                    ? '2 புதிய கேள்விகளில் சுயாதீனமாகச் சரியான விடை அளித்தால் தேர்ச்சி உறுதி செய்யப்படும்.'
                    : 'Answer 2 fresh reassessment questions independently to mark this concept mastered.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openReassessment(conceptId)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {lang === 'ta' ? 'என் புரிதலைச் சோதி' : 'Test my understanding'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </Surface>
        </div>
      )}
    </div>
  );
}
