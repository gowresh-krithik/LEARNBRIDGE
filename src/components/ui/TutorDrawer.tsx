import React, { useEffect, useState } from 'react';
import { Mic, Send, Volume2, X, Sparkles } from 'lucide-react';
import { getMisconception, getNodeById } from '../../data/dataset';
import { getLocalizedTitle } from '../../data/translations';
import { askLearningCoach, type CoachStructuredReply } from '../../core/aiClient';
import { isSpeechRecognitionSupported, startVoiceInput } from '../../core/speech';
import { useLearnBridge } from '../../context/LearnBridgeContext';
import { PixelDotLoader } from './MicroAnimations';

interface DrawerMsg {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  reply?: CoachStructuredReply;
}

export function TutorDrawer() {
  const {
    state,
    aiStatus,
    speak,
    tutorOpen,
    tutorContextConceptId,
    tutorInitialPrompt,
    closeTutorDrawer,
  } = useLearnBridge();

  const lang = state.preferences.language;
  const conceptId =
    tutorContextConceptId ??
    state.activeLearnConceptId ??
    state.gaps.find((g) => !g.resolved)?.prerequisiteConceptId ??
    state.targetConceptId;
  const node = getNodeById(conceptId);
  const misconception = getMisconception(conceptId);
  const recentAttempt = state.history.find((h) => h.conceptId === conceptId);

  const [messages, setMessages] = useState<DrawerMsg[]>([]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'doubt' | 'simplify' | 'example' | 'translate' | 'summary' | 'diagram'>('doubt');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tutorOpen && tutorInitialPrompt) {
      setInput(tutorInitialPrompt);
    }
  }, [tutorOpen, tutorInitialPrompt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && tutorOpen) closeTutorDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutorOpen, closeTutorDrawer]);

  if (!tutorOpen) return null;

  const handleAsk = async (customText?: string, customMode?: typeof mode) => {
    const text = (customText ?? input).trim();
    if (!text) return;
    const chosenMode = customMode ?? mode;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    if (!customText) setInput('');
    setLoading(true);
    try {
      const reply = await askLearningCoach({
        prompt: text,
        conceptId,
        conceptTitle: node?.title,
        language: lang,
        difficulty: state.preferences.explanationDifficulty,
        misconception: misconception?.possible_error,
        recentAttemptSummary: recentAttempt
          ? `Answered ${recentAttempt.submittedAnswer} ${recentAttempt.unitEntered} (expected ${recentAttempt.expectedAnswer})`
          : undefined,
        documentContext: state.documents[0]?.pages[1]?.content,
        mode: chosenMode,
      });
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', reply }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ta' ? 'கற்றல் துணைவர்' : 'Ask your learning companion'}
    >
      <button
        type="button"
        aria-label="Close tutor panel"
        onClick={closeTutorDrawer}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md bg-[#F8FAFC] dark:bg-[#0D1117] border-l border-[#E2E8F0] dark:border-[#2A3142] flex flex-col h-full shadow-2xl">
        <header className="px-5 py-4 bg-white dark:bg-[#1A1F2B] border-b border-[#E2E8F0] dark:border-[#2A3142] flex items-start justify-between gap-3">
          <div className="min-w-0 flex items-start gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-purple-500/12 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {lang === 'ta' ? 'கற்றல் துணைவர்' : 'AI Tutor'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 truncate">
                {node ? `${getLocalizedTitle(node.id, node.title, lang)}` : `Concept ${conceptId}`} ·{' '}
                {aiStatus.configured ? 'Connected' : 'Curated guide'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeTutorDrawer}
            aria-label="Close tutor"
            className="p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="px-5 py-2.5 border-b border-[#E2E8F0] dark:border-[#2A3142] bg-white/80 dark:bg-[#141821] flex flex-wrap gap-1.5">
          {(
            [
              ['doubt', 'Explain doubt'],
              ['simplify', 'Simpler'],
              ['example', 'Example'],
              ['diagram', 'Diagram help'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                mode === k
                  ? 'bg-purple-600 text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8] bg-[#F1F5F9] dark:bg-[#1E2330] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4">
              <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                {lang === 'ta'
                  ? 'என்ன புரியவில்லை என்பதைச் சொல்லுங்கள். எளிய எடுத்துக்காட்டு அல்லது படிப்படியான விளக்கத்துடன் உதவுகிறேன்.'
                  : 'Ask for a real-world analogy, step-by-step derivation, or plain-language explanation without leaving your lesson.'}
              </p>
              <div className="space-y-2">
                {[
                  lang === 'ta' ? 'இந்தக் கருத்தை ஒரு எளிய ஒப்பீட்டுடன் விளக்கவும்.' : 'Can you explain this with a real-world analogy?',
                  lang === 'ta' ? 'இதைச் சற்று எளிமையாகப் படிப்படியாகக் கூறுங்கள்.' : 'Walk me through this step by step.',
                  lang === 'ta' ? 'சூத்திரத்தை எளிய வார்த்தைகளில் படித்துக் காட்டுங்கள்.' : 'Read the formula in plain language.',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAsk(q, 'doubt')}
                    className="w-full text-left text-xs px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-purple-500/50 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                {m.role === 'user' ? (
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl bg-purple-600 text-white text-sm">
                    {m.text}
                  </div>
                ) : m.reply ? (
                  <div className="w-full p-4 rounded-2xl bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <span>{m.reply.source === 'gemini' ? `AI Tutor (${m.reply.model ?? 'verified'})` : 'Curated local guide'}</span>
                      <button
                        type="button"
                        onClick={() => speak(`${m.reply!.explanation} ${m.reply!.formulaSpoken}`)}
                        className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Listen
                      </button>
                    </div>
                    <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{m.reply.explanation}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Analogy:</strong> {m.reply.analogy}
                    </p>
                    {m.reply.keySteps.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1 text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9]">
                        {m.reply.keySteps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                    )}
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] border-t border-[#E2E8F0] dark:border-[#2A3142] pt-2">
                      {m.reply.confidenceNote}
                    </p>
                  </div>
                ) : null}
              </div>
            ))
          )}
          {loading && (
            <div className="px-4 py-3 rounded-2xl bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] w-fit">
              <PixelDotLoader label="Thinking through a clear explanation..." />
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="p-4 bg-white dark:bg-[#1A1F2B] border-t border-[#E2E8F0] dark:border-[#2A3142] flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'ta' ? 'உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்...' : 'Ask a question...'}
            aria-label="Ask the tutor"
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-purple-500/40"
          />
          {isSpeechRecognitionSupported() && (
            <button
              type="button"
              onClick={() => startVoiceInput(lang, (txt) => setInput(txt))}
              aria-label="Voice input"
              className="p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2330]"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            aria-label="Send question"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
