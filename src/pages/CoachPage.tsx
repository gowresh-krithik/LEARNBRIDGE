import React, { useState } from 'react';
import { Mic, Send, Volume2 } from 'lucide-react';
import { PixelDotLoader } from '../components/ui/MicroAnimations';
import { Surface } from '../components/ui/Primitives';
import { getMisconception, getNodeById } from '../data/dataset';
import { getLocalizedTitle, UI_TEXT } from '../data/translations';
import { askLearningCoach, type CoachStructuredReply } from '../core/aiClient';
import { isSpeechRecognitionSupported, startVoiceInput } from '../core/speech';
import { useLearnBridge } from '../context/LearnBridgeContext';

interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text?: string;
  reply?: CoachStructuredReply;
}

export function CoachPage() {
  const { state, aiStatus, speak } = useLearnBridge();
  const lang = state.preferences.language;
  const t = UI_TEXT[lang];

  const conceptId =
    state.activeLearnConceptId ??
    state.gaps.find((g) => !g.resolved)?.prerequisiteConceptId ??
    state.targetConceptId;
  const node = getNodeById(conceptId);
  const misconception = getMisconception(conceptId);
  const recentAttempt = state.history.find((h) => h.conceptId === conceptId);

  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'doubt' | 'simplify' | 'example' | 'translate' | 'summary' | 'diagram'>('doubt');
  const [loading, setLoading] = useState(false);

  const handleSend = async (customPrompt?: string, customMode?: typeof mode) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;
    const activeMode = customMode ?? mode;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    if (!customPrompt) setPrompt('');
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
        mode: activeMode,
      });
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', reply }]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoice = () => {
    if (!isSpeechRecognitionSupported()) return;
    startVoiceInput(lang, (transcript) => {
      setPrompt(transcript);
    });
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-1">
            {aiStatus.configured ? `${t.common.aiConnected} (${aiStatus.model})` : t.common.curatedMode}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'வழிகாட்டியிடம் கேளுங்கள்' : 'Ask Tutor'}
          </h1>
        </div>
        <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Focus: #{conceptId} {node ? getLocalizedTitle(node.id, node.title, lang) : ''}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 flex flex-col bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] rounded-2xl overflow-hidden min-h-[520px]">
          {/* Mode selector */}
          <div className="p-3 border-b border-[#E2E8F0] dark:border-[#2A3142] flex flex-wrap gap-1.5 bg-[#F8FAFC] dark:bg-[#121620]">
            {(
              [
                ['doubt', 'Resolve doubt'],
                ['simplify', 'Simplify'],
                ['example', 'Another example'],
                ['translate', 'Translate'],
                ['summary', 'Summary'],
                ['diagram', 'Diagram guide'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === key
                    ? 'bg-purple-600 text-white'
                    : 'bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:border-purple-500/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Conversation feed */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[430px]">
            {messages.length === 0 ? (
                  <div className="space-y-4 py-4">
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                  {aiStatus.configured
                    ? 'Ask anything about your current concept, a tricky step, or a circuit diagram. Answers follow your curriculum structure and avoid guessing.'
                    : 'External AI is not connected right now, so replies come directly from the verified DC Circuits curriculum.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Why is 6 A wrong for 24 V with 4 Ω and 2 Ω in series?',
                    'Explain series resistance simply with an analogy.',
                    'Read the formula for this concept in plain English.',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q, 'doubt')}
                      className="text-left text-xs px-3.5 py-2 rounded-xl border border-purple-500/25 bg-purple-500/5 dark:bg-purple-500/10 hover:bg-purple-500/15 text-[#0F172A] dark:text-[#F1F5F9] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  {m.role === 'user' ? (
                    <div className="max-w-lg px-4 py-2.5 rounded-2xl bg-purple-600 text-white font-medium text-sm">
                      {m.text}
                    </div>
                  ) : m.reply ? (
                    <div className="max-w-2xl p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#0D1117] border border-[#E2E8F0] dark:border-[#2A3142] space-y-3 text-sm">
                      <div className="flex items-center justify-between gap-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span>
                          {m.reply.source === 'gemini'
                            ? `AI Tutor (${m.reply.model ?? 'connected'})`
                            : 'Verified curriculum guide'}
                        </span>
                        <button
                          type="button"
                          onClick={() => speak(`${m.reply!.explanation} ${m.reply!.formulaSpoken}`)}
                          className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Read
                        </button>
                      </div>
                      <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                        {m.reply.explanation}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Analogy:</strong> {m.reply.analogy}
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#334155] dark:text-[#CBD5E1] font-mono">
                        {m.reply.keySteps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Spoken formula:</strong> {m.reply.formulaSpoken}
                      </p>
                      <p className="text-xs text-purple-600 dark:text-purple-400">
                        <strong>Quick check:</strong> {m.reply.checkQuestion}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] border-t border-[#E2E8F0] dark:border-[#2A3142] pt-2">
                        {m.reply.confidenceNote}
                      </p>
                    </div>
                  ) : null}
                </div>
              ))
            )}
            {loading && (
              <div className="px-4 py-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#0D1117] border border-[#E2E8F0] dark:border-[#2A3142] w-fit">
                <PixelDotLoader label="Thinking through your question..." />
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-[#E2E8F0] dark:border-[#2A3142] flex gap-2 bg-[#F8FAFC] dark:bg-[#121620]"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={lang === 'ta' ? 'உங்கள் சந்தேகத்தை இங்கே கேட்கவும்...' : 'Ask a question about DC circuits...'}
              aria-label="Ask the learning tutor"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#94A3B8] focus:outline-none focus:border-purple-500"
            />
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={handleVoice}
                aria-label="Voice input"
                className="px-3 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:bg-purple-500/10 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              Send
            </button>
          </form>
        </div>

        {/* Context Sidebar */}
        <aside className="lg:col-span-4">
          <Surface className="p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Tutor context
            </h2>
            <div className="space-y-2 text-[#475569] dark:text-[#94A3B8]">
              <p>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Topic:</strong> #{conceptId}{' '}
                {node ? getLocalizedTitle(node.id, node.title, lang) : ''}
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Goal:</strong> #{state.targetConceptId}{' '}
                {getNodeById(state.targetConceptId)?.title ?? ''}
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Language:</strong>{' '}
                {lang === 'ta' ? 'Tamil (தமிழ்)' : 'English'}
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Focus areas:</strong>{' '}
                {state.gaps.filter((g) => !g.resolved).length}
              </p>
              {misconception && (
                <p>
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Common slip watched:</strong>{' '}
                  {misconception.possible_error}
                </p>
              )}
              <p>
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Source:</strong>{' '}
                {aiStatus.configured ? `Server AI (${aiStatus.model})` : 'Verified local curriculum'}
              </p>
            </div>
          </Surface>
        </aside>
      </div>
    </div>
  );
}
