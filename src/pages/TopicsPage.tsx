import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Play,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  CONCEPT_FORMULA_MAP,
  KNOWLEDGE_GRAPH,
  getConceptCategory,
  type ConceptCategory,
} from '../data/dataset';
import {
  HIGH_WEIGHTAGE_CONCEPT_IDS,
  SUBJECT_MODULES,
  getQuestionCountForConcept,
  getSubjectForConcept,
} from '../data/subjects';
import { getLocalizedTitle } from '../data/translations';
import { CuteEmptyIcon } from '../components/ui/MicroAnimations';
import { ProgressMeter } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';

type StatusFilter = 'all' | 'weak' | 'high_weightage' | 'completed' | 'not_started';

const STATUS_FILTERS: { id: StatusFilter; en: string; ta: string }[] = [
  { id: 'all', en: 'All', ta: 'அனைத்தும்' },
  { id: 'weak', en: 'Weak Areas', ta: 'பலவீனமானவை' },
  { id: 'high_weightage', en: 'High Weightage', ta: 'முக்கிய தலைப்புகள்' },
  { id: 'completed', en: 'Completed', ta: 'முடிந்தவை' },
  { id: 'not_started', en: 'Not Started', ta: 'தொடங்காதவை' },
];

export function TopicsPage() {
  const {
    state,
    startDiagnostic,
    openLearnSession,
    setTargetConcept,
    toggleBookmarkConcept,
    selectedModuleFilter,
    setSelectedModuleFilter,
  } = useLearnBridge();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const lang = state.preferences.language;
  const bookmarkedIds = state.bookmarkedConceptIds ?? [];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KNOWLEDGE_GRAPH.nodes.filter((node) => {
      const cat = getConceptCategory(node.id);
      if (selectedModuleFilter !== 'All' && cat !== selectedModuleFilter) return false;

      const status = state.mastery[node.id]?.status;
      if (statusFilter === 'weak' && status !== 'gap' && status !== 'needs_revision') return false;
      if (statusFilter === 'high_weightage' && !HIGH_WEIGHTAGE_CONCEPT_IDS.has(node.id)) return false;
      if (statusFilter === 'completed' && status !== 'mastered') return false;
      if (statusFilter === 'not_started' && status && status !== 'unassessed') return false;

      if (!q) return true;
      const taTitle = getLocalizedTitle(node.id, node.title, 'ta').toLowerCase();
      return (
        node.title.toLowerCase().includes(q) ||
        taTitle.includes(q) ||
        String(node.id) === q ||
        (CONCEPT_FORMULA_MAP[node.id]?.formula.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, selectedModuleFilter, statusFilter, state.mastery]);

  const activeModuleMeta =
    selectedModuleFilter !== 'All'
      ? SUBJECT_MODULES.find((m) => m.id === selectedModuleFilter)
      : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {activeModuleMeta
              ? lang === 'ta'
                ? activeModuleMeta.titleTa
                : activeModuleMeta.titleEn
              : lang === 'ta'
              ? 'பாடத் தொகுதிகள்'
              : 'Modules & Chapters'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
            {filtered.length} / 30 {lang === 'ta' ? 'பாடங்கள் காண்பிக்கப்படுகின்றன' : 'chapters shown'}
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'ta' ? 'தலைப்பு அல்லது சூத்திரம்...' : 'Search chapters or formulas...'}
            aria-label="Search chapters"
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      {/* Single Compact Filter Bar (status pills + module selector, no double stacking) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 min-w-0"
          role="tablist"
          aria-label="Chapter filters"
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(f.id)}
                className={`lb-tactile-btn shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-[#1A1F2B] border-[#E2E8F0] dark:border-[#2A3142] text-[#475569] dark:text-[#94A3B8] hover:border-blue-500/40 hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {lang === 'ta' ? f.ta : f.en}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 shrink-0">
          <span className="sr-only">{lang === 'ta' ? 'பாடத் தொகுதி' : 'Filter by module'}</span>
          <select
            value={selectedModuleFilter}
            onChange={(e) => setSelectedModuleFilter(e.target.value as 'All' | ConceptCategory)}
            aria-label={lang === 'ta' ? 'பாடத் தொகுதி வடிகட்டி' : 'Filter by module'}
            className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
          >
            <option value="All">
              {lang === 'ta' ? 'அனைத்து தொகுதிகள்' : 'All Modules'}
            </option>
            {SUBJECT_MODULES.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {lang === 'ta' ? mod.titleTa : mod.titleEn}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Clean Vertical Chapter Row List */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] space-y-3">
          <CuteEmptyIcon variant="book" className="mb-1" />
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'ta'
              ? 'இந்த வடிகட்டிக்குப் பொருந்தும் பாடங்கள் எதுவும் இல்லை.'
              : 'No chapters match this filter right now.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
              setSelectedModuleFilter('All');
            }}
            className="lb-tactile-btn px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500"
          >
            {lang === 'ta' ? 'வடிகட்டிகளை நீக்கு' : 'Reset filters'}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((node) => {
            const mastery = state.mastery[node.id];
            const status = mastery?.status ?? 'unassessed';
            const mod = getSubjectForConcept(node.id);
            const formula = CONCEPT_FORMULA_MAP[node.id]?.formula;
            const totalQ = getQuestionCountForConcept(node.id);
            const doneQ = new Set(
              state.history.filter((h) => h.conceptId === node.id && h.correct).map((h) => h.questionId)
            ).size;
            const completedCount = Math.min(totalQ, doneQ);
            const isBookmarked = bookmarkedIds.includes(node.id);
            const isHighWeightage = HIGH_WEIGHTAGE_CONCEPT_IDS.has(node.id);

            return (
              <div
                key={node.id}
                className="lb-card-lift rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] p-4 sm:p-5 hover:border-blue-500/40"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Index Square + Info */}
                  <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                    <span
                      className={`lb-icon-wiggle w-10 h-10 rounded-xl ${mod.iconBgClass} ${mod.iconTextClass} flex items-center justify-center font-mono text-sm font-bold shrink-0 tabular-nums`}
                    >
                      {String(node.id).padStart(2, '0')}
                    </span>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {getLocalizedTitle(node.id, node.title, lang)}
                        </h2>
                        {isHighWeightage && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            {lang === 'ta' ? 'முக்கியம்' : 'Key'}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {formula && (
                          <span className="font-mono text-[#64748B] dark:text-[#94A3B8]">
                            {formula}
                          </span>
                        )}
                        <span className="text-[#94A3B8] tabular-nums">
                          {completedCount}/{totalQ} {lang === 'ta' ? 'முடிந்தது' : 'done'}
                        </span>
                        {status === 'mastered' && (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {lang === 'ta' ? 'தேர்ச்சி' : 'Mastered'}
                          </span>
                        )}
                        {(status === 'gap' || status === 'needs_revision') && (
                          <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {lang === 'ta' ? 'கவனம் தேவை' : 'Weak area'}
                          </span>
                        )}
                      </div>

                      <div className="max-w-md">
                        <ProgressMeter
                          value={status === 'mastered' ? totalQ : completedCount}
                          max={Math.max(1, totalQ)}
                          label={`${node.title} completion`}
                          colorClass={status === 'mastered' ? 'bg-emerald-500' : mod.barClass}
                          slim
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 sm:shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2E8F0] dark:border-[#2A3142]">
                    <button
                      type="button"
                      onClick={() => toggleBookmarkConcept(node.id)}
                      aria-label={isBookmarked ? `Remove bookmark for ${node.title}` : `Bookmark ${node.title}`}
                      aria-pressed={isBookmarked}
                      className={`p-2 rounded-xl border transition-colors ${
                        isBookmarked
                          ? 'bg-amber-500/12 border-amber-500/30 text-amber-500'
                          : 'border-[#E2E8F0] dark:border-[#2A3142] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openLearnSession(node.id)}
                      className="lb-tactile-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1F5F9] dark:bg-[#1E2330] hover:bg-blue-600 hover:text-white text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
                    >
                      <BookOpen className="lb-icon-wiggle w-3.5 h-3.5" aria-hidden="true" />
                      {lang === 'ta' ? 'பாடம்' : 'Learn'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetConcept(node.id);
                        startDiagnostic(node.id, node.id === 17);
                      }}
                      className="lb-tactile-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Play className="lb-icon-wiggle w-3 h-3 fill-current" aria-hidden="true" />
                      {lang === 'ta' ? 'பயிற்சி' : 'Practice'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
