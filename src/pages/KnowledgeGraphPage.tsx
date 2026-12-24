import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  useReactFlow,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowRight,
  BookOpen,
  List,
  MessageCircle,
  Network,
  Route,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import {
  CONCEPT_FORMULA_MAP,
  KNOWLEDGE_GRAPH,
  getLearningContent,
  getNodeById,
} from '../data/dataset';
import { getFriendlyStatusLabel, getLocalizedTitle } from '../data/translations';
import {
  computeDepthLevels,
  getEffectiveNodeStatus,
  getPersonalizedLearningPath,
  validateKnowledgeGraph,
} from '../core/graphEngine';
import {
  StatusIndicator,
  Surface,
} from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';
import type { ConceptStatus } from '../types/learnbridge';

const LIGHT_NODE_STYLE: Record<ConceptStatus, { bg: string; border: string; text: string }> = {
  unassessed: { bg: '#FFFFFF', border: '#CBD5E1', text: '#0F172A' },
  learning: { bg: '#EFF6FF', border: '#3B82F6', text: '#1E3A8A' },
  gap: { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B' },
  needs_revision: { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E' },
  mastered: { bg: '#ECFDF5', border: '#10B981', text: '#065F46' },
  objective: { bg: '#8B5CF6', border: '#7C3AED', text: '#FFFFFF' },
};

const DARK_NODE_STYLE: Record<ConceptStatus, { bg: string; border: string; text: string }> = {
  unassessed: { bg: '#1A1F2B', border: '#2A3142', text: '#F1F5F9' },
  learning: { bg: '#172554', border: '#3B82F6', text: '#DBEAFE' },
  gap: { bg: '#450A0A', border: '#EF4444', text: '#FECACA' },
  needs_revision: { bg: '#451A03', border: '#F59E0B', text: '#FDE68A' },
  mastered: { bg: '#064E3B', border: '#10B981', text: '#D1FAE5' },
  objective: { bg: '#7C3AED', border: '#A78BFA', text: '#FFFFFF' },
};

function FitGraphView({ trigger }: { trigger: string }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    const id = window.setTimeout(() => {
      fitView({ padding: 0.04, duration: 200 });
    }, 80);
    return () => window.clearTimeout(id);
  }, [fitView, trigger]);
  return null;
}

type GraphViewMode = 'graph' | 'path' | 'list';

export function KnowledgeGraphPage() {
  const { state, startDiagnostic, openLearnSession, setTargetConcept, openTutorDrawer, speak } =
    useLearnBridge();
  const [selectedId, setSelectedId] = useState<number>(state.targetConceptId);
  const [viewMode, setViewMode] = useState<GraphViewMode>(
    state.accessibility.screenReaderMode || state.accessibility.visuallyChallengedMode
      ? 'list'
      : 'graph'
  );
  const [highlightPath, setHighlightPath] = useState(true);

  const lang = state.preferences.language;
  const isDark = state.preferences.theme === 'dark';
  const palette = isDark ? DARK_NODE_STYLE : LIGHT_NODE_STYLE;

  const validation = useMemo(() => validateKnowledgeGraph(), []);
  const depthMap = useMemo(() => computeDepthLevels(), []);
  const orderedPath = useMemo(
    () => getPersonalizedLearningPath(state.targetConceptId, state.mastery),
    [state.targetConceptId, state.mastery]
  );
  const pathSet = useMemo(() => new Set(orderedPath), [orderedPath]);

  const { flowNodes, flowEdges } = useMemo(() => {
    const columns = new Map<number, number[]>();
    for (const node of KNOWLEDGE_GRAPH.nodes) {
      const depth = depthMap.get(node.id) ?? 0;
      if (!columns.has(depth)) columns.set(depth, []);
      columns.get(depth)!.push(node.id);
    }

    const activeStroke = '#3B82F6';
    const mutedStroke = isDark ? '#334155' : '#94A3B8';

    const nodes: Node[] = [];
    for (const node of KNOWLEDGE_GRAPH.nodes) {
      const depth = depthMap.get(node.id) ?? 0;
      const colItems = columns.get(depth) ?? [];
      const rowIndex = colItems.indexOf(node.id);
      const hasOpenGap = state.gaps.some((g) => !g.resolved && g.prerequisiteConceptId === node.id);
      const status = getEffectiveNodeStatus(node.id, state.targetConceptId, state.mastery, hasOpenGap);
      const styleDef = palette[status];
      const onPath = pathSet.has(node.id);

      nodes.push({
        id: String(node.id),
        position: { x: depth * 194, y: rowIndex * 74 },
        data: { label: `${node.id}. ${getLocalizedTitle(node.id, node.title, lang)}` },
        style: {
          background: styleDef.bg,
          color: styleDef.text,
          border: `${selectedId === node.id ? 3 : onPath && highlightPath ? 2.5 : 1.5}px solid ${
            selectedId === node.id ? (isDark ? '#60A5FA' : '#2563EB') : styleDef.border
          }`,
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 600,
          width: 174,
          padding: '9px 11px',
          opacity: highlightPath && !onPath && status === 'unassessed' ? 0.56 : 1,
          boxShadow: selectedId === node.id ? '0 4px 14px rgba(32,43,40,0.16)' : 'none',
        },
      });
    }

    const edges: Edge[] = [];
    for (const node of KNOWLEDGE_GRAPH.nodes) {
      for (const reqId of node.requires) {
        const edgeHighlighted = highlightPath && pathSet.has(node.id) && pathSet.has(reqId);
        edges.push({
          id: `e-${reqId}-${node.id}`,
          source: String(reqId),
          target: String(node.id),
          animated: edgeHighlighted && !state.accessibility.reducedMotion && !state.accessibility.lowBandwidth,
          style: {
            stroke: edgeHighlighted ? activeStroke : mutedStroke,
            strokeWidth: edgeHighlighted ? 2.3 : 1.25,
            opacity: highlightPath && !edgeHighlighted ? 0.35 : 0.9,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: edgeHighlighted ? activeStroke : mutedStroke,
          },
        });
      }
    }

    return { flowNodes: nodes, flowEdges: edges };
  }, [
    depthMap,
    state.mastery,
    state.gaps,
    state.targetConceptId,
    selectedId,
    highlightPath,
    pathSet,
    lang,
    isDark,
    palette,
    state.accessibility.reducedMotion,
    state.accessibility.lowBandwidth,
  ]);

  const selectedNode = getNodeById(selectedId);
  const selectedMastery = state.mastery[selectedId];
  const selectedContent = getLearningContent(selectedId);
  const selectedFormula = CONCEPT_FORMULA_MAP[selectedId];
  const selectedHasGap = state.gaps.some((g) => !g.resolved && g.prerequisiteConceptId === selectedId);
  const selectedStatus = getEffectiveNodeStatus(selectedId, state.targetConceptId, state.mastery, selectedHasGap);
  const dependentNodes = useMemo(
    () => KNOWLEDGE_GRAPH.nodes.filter((n) => n.requires.includes(selectedId)),
    [selectedId]
  );

  const legendItems: { status: ConceptStatus; label: string }[] = [
    { status: 'mastered', label: getFriendlyStatusLabel('mastered', lang) },
    { status: 'learning', label: getFriendlyStatusLabel('learning', lang) },
    { status: 'gap', label: getFriendlyStatusLabel('gap', lang) },
    { status: 'objective', label: getFriendlyStatusLabel('objective', lang) },
    { status: 'unassessed', label: getFriendlyStatusLabel('unassessed', lang) },
  ];

  const speakNode = (nodeId: number) => {
    const node = getNodeById(nodeId);
    if (!node) return;
    const hasGap = state.gaps.some((g) => !g.resolved && g.prerequisiteConceptId === node.id);
    const status = getEffectiveNodeStatus(node.id, state.targetConceptId, state.mastery, hasGap);
    const title = getLocalizedTitle(node.id, node.title, lang);
    const friendly = getFriendlyStatusLabel(status, lang);
    const reqNames = node.requires
      .map((r) => {
        const rn = getNodeById(r);
        return rn ? getLocalizedTitle(rn.id, rn.title, lang) : `#${r}`;
      })
      .join(', ');
    const f = CONCEPT_FORMULA_MAP[node.id];
    const spoken =
      lang === 'ta'
        ? `கருத்து ${node.id}: ${title}. நிலை: ${friendly}. முன்னறிவுகள்: ${reqNames || 'எதுவும் இல்லை'}. ${f?.spokenTa ?? ''}`
        : `Concept ${node.id}: ${title}. Status: ${friendly}. Prerequisites: ${reqNames || 'None, this is a starting foundation'}. ${f?.spokenEn ?? ''}`;
    speak(spoken, lang);
  };

  return (
    <div className="space-y-5 max-w-[1360px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-1 tabular-nums">
            {validation.nodeCount} concepts · {validation.edgeCount} prerequisite links ·{' '}
            {validation.cycles.length === 0 ? 'verified order' : `${validation.cycles.length} cycle warning`}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta'
              ? 'கற்றல் பயணம் & அறிவு வரைபடம்'
              : 'Learning Map'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
            {lang === 'ta'
              ? 'வரைபடம், எளிய பாதை அல்லது அணுகல்தன்மை பட்டியல் — உங்களுக்கு வசதியான முறையைத் தேர்ந்தெடுக்கவும்.'
              : 'Explore how concepts connect, follow a simple step-by-step path, or browse an audio-ready list.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'graph' && (
            <button
              type="button"
              onClick={() => setHighlightPath((p) => !p)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                highlightPath
                  ? 'bg-blue-500/12 border-blue-500/40 text-blue-600 dark:text-blue-400'
                  : 'bg-white dark:bg-[#1A1F2B] border-[#E2E8F0] dark:border-[#2A3142] text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              {highlightPath ? 'Path highlight: On' : 'Path highlight: Off'}
            </button>
          )}

          <div
            className="flex items-center p-1 rounded-xl bg-white dark:bg-[#1A1F2B] border border-[#E2E8F0] dark:border-[#2A3142]"
            role="group"
            aria-label="Learning journey view mode"
          >
            {(
              [
                { id: 'graph', label: lang === 'ta' ? 'வரைபடம்' : 'Graph', icon: Network },
                { id: 'path', label: lang === 'ta' ? 'கற்றல் பாதை' : 'Learning Path', icon: Route },
                { id: 'list', label: lang === 'ta' ? 'பட்டியல்' : 'Accessible List', icon: List },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* State Legend */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
        {legendItems.map((item) => (
          <span key={item.status} className="inline-flex items-center gap-1.5 font-medium">
            <span
              aria-hidden="true"
              className="w-3 h-3 rounded-sm inline-block border"
              style={{
                backgroundColor: palette[item.status].bg,
                borderColor:
                  item.status === 'mastered' && !isDark
                    ? '#94A3B8'
                    : palette[item.status].border,
              }}
            />
            {item.label}
          </span>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 min-w-0">
          {viewMode === 'graph' && (
            <div className="h-[540px] rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F1F5F9] dark:bg-[#0D1117] overflow-hidden">
              <ReactFlow
                nodes={flowNodes}
                edges={flowEdges}
                onNodeClick={(_evt, node) => setSelectedId(Number(node.id))}
                fitView
                minZoom={0.2}
                maxZoom={1.5}
                fitViewOptions={{ padding: 0.04 }}
              >
                <FitGraphView trigger={`${viewMode}-${lang}-${isDark}-${flowNodes.length}`} />
                <Background gap={24} size={1} color={isDark ? '#1E2330' : '#E2E8F0'} />
                <Controls />
              </ReactFlow>
            </div>
          )}

          {viewMode === 'path' && (
            <Surface className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#334155]">
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {lang === 'ta'
                      ? `இலக்கு #${state.targetConceptId} வரை உங்கள் எளிய வழி`
                      : `Step-by-step path to goal #${state.targetConceptId}`}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {orderedPath.length}{' '}
                    {lang === 'ta' ? 'படிகள் மீதமுள்ளன (தேர்ச்சி பெற்றவை தவிர்க்கப்பட்டுள்ளன)' : 'remaining steps (already mastered foundations are skipped)'}
                  </p>
                </div>
              </div>

              {orderedPath.length === 0 ? (
                <p className="text-sm text-emerald-600 dark:text-emerald-400 py-6">
                  All concepts on the path to your current goal are already mastered.
                </p>
              ) : (
                <ol className="relative space-y-3">
                  {orderedPath.map((conceptId, idx) => {
                    const node = getNodeById(conceptId);
                    if (!node) return null;
                    const hasGap = state.gaps.some((g) => !g.resolved && g.prerequisiteConceptId === node.id);
                    const status = getEffectiveNodeStatus(node.id, state.targetConceptId, state.mastery, hasGap);
                    const isSelected = selectedId === node.id;
                    const isNext = idx === 0;
                    return (
                      <li key={node.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(node.id)}
                          className={`w-full text-left p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isSelected
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/12'
                              : 'border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#141821] hover:border-blue-500/40'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 mt-0.5 ${
                                isNext
                                  ? 'bg-blue-600 text-white font-bold'
                                  : 'bg-blue-500/12 text-blue-600 dark:text-blue-400'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                {getLocalizedTitle(node.id, node.title, lang)}
                                {isNext && (
                                  <span className="ml-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                                    {lang === 'ta' ? '(அடுத்த படி)' : '(Next up)'}
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 font-mono">
                                {CONCEPT_FORMULA_MAP[node.id]?.formula ?? `Concept #${node.id}`}
                              </p>
                            </div>
                          </div>
                          <StatusIndicator status={status} language={lang} />
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Surface>
          )}

          {viewMode === 'list' && (
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] divide-y divide-[#E2E8F0] dark:divide-[#2A3142] max-h-[540px] overflow-y-auto">
              {KNOWLEDGE_GRAPH.nodes.map((node) => {
                const hasGap = state.gaps.some((g) => !g.resolved && g.prerequisiteConceptId === node.id);
                const status = getEffectiveNodeStatus(node.id, state.targetConceptId, state.mastery, hasGap);
                const isSelected = selectedId === node.id;
                return (
                  <div
                    key={node.id}
                    className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-blue-50 dark:bg-blue-500/12' : 'hover:bg-[#F8FAFC] dark:hover:bg-[#141821]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        #{node.id} {getLocalizedTitle(node.id, node.title, lang)}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        {lang === 'ta' ? 'முன்னறிவுகள்: ' : 'Requires: '}
                        {node.requires.length > 0
                          ? node.requires
                              .map((r) => {
                                const rn = getNodeById(r);
                                return rn ? getLocalizedTitle(rn.id, rn.title, lang) : `#${r}`;
                              })
                              .join(', ')
                          : lang === 'ta'
                          ? 'இல்லை (அடிப்படைக் கருத்து)'
                          : 'None (starting foundation)'}
                      </p>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusIndicator status={status} language={lang} />
                      <button
                        type="button"
                        onClick={() => speakNode(node.id)}
                        aria-label={`Read aloud concept ${node.id}: ${getLocalizedTitle(node.id, node.title, lang)}`}
                        className="p-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Concept Inspector Panel */}
        <aside className="lg:col-span-4">
          <Surface className="p-5 sm:p-6 space-y-4">
            {selectedNode && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
                      Concept #{selectedNode.id}
                    </span>
                    <StatusIndicator status={selectedStatus} language={lang} />
                  </div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {getLocalizedTitle(selectedNode.id, selectedNode.title, lang)}
                  </h2>
                  {selectedContent && (
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed pt-1">
                      {lang === 'ta'
                        ? selectedContent.ta
                        : selectedContent.en}
                    </p>
                  )}
                  {selectedFormula && (
                    <p className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 pt-1">
                      {selectedFormula.formula}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#334155] space-y-2 text-xs">
                  <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {lang === 'ta'
                      ? `முன்னறிவுகள் (${selectedNode.requires.length})`
                      : `Builds on (${selectedNode.requires.length})`}
                  </p>
                  {selectedNode.requires.length === 0 ? (
                    <p className="text-[#475569] dark:text-[#94A3B8]">
                      {lang === 'ta'
                        ? 'இது ஒரு அடிப்படைத் தொடக்கக் கருத்து.'
                        : 'Starting foundation — no prior concept required.'}
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {selectedNode.requires.map((reqId) => {
                        const req = getNodeById(reqId);
                        return (
                          <li key={reqId}>
                            <button
                              type="button"
                              onClick={() => setSelectedId(reqId)}
                              className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 hover:underline font-medium text-left"
                            >
                              <span>
                                #{reqId} {req ? getLocalizedTitle(req.id, req.title, lang) : ''}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                {dependentNodes.length > 0 && (
                  <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#334155] space-y-2 text-xs">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {lang === 'ta'
                        ? `அடுத்ததாகத் திறக்கும் கருத்துகள் (${dependentNodes.length})`
                        : `Prepares you for (${dependentNodes.length})`}
                    </p>
                    <ul className="space-y-1.5">
                      {dependentNodes.slice(0, 4).map((dep) => (
                        <li key={dep.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(dep.id)}
                            className="inline-flex items-center gap-1 text-[#64748B] dark:text-[#94A3B8] hover:text-blue-600 dark:hover:text-blue-400 text-left"
                          >
                            <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>
                              #{dep.id} {getLocalizedTitle(dep.id, dep.title, lang)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#334155] text-xs space-y-1 tabular-nums text-[#475569] dark:text-[#94A3B8]">
                  <p>Diagnostic checks: {selectedMastery?.diagnosticAttempts ?? 0}</p>
                  <p>
                    Reassessments: {selectedMastery?.reassessmentCorrect ?? 0} /{' '}
                    {selectedMastery?.reassessmentAttempts ?? 0} correct (
                    {selectedMastery?.independentReassessmentCorrect ?? 0} independent)
                  </p>
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetConcept(selectedNode.id);
                      startDiagnostic(selectedNode.id, selectedNode.id === 17);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                  >
                    <Stethoscope className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ta' ? 'மதிப்பீட்டைத் தொடங்கு' : 'Check readiness'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openLearnSession(selectedNode.id)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#141821] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:border-blue-500/40 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ta' ? 'பாடத்தைத் திற' : 'Open lesson'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openTutorDrawer(
                        selectedNode.id,
                        `Explain ${selectedNode.title} simply and tell me why it connects to its prerequisites.`
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-purple-600 dark:text-purple-400 text-xs font-semibold hover:bg-purple-500/10 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {lang === 'ta' ? 'வழிகாட்டியிடம் கேள்' : 'Ask AI Tutor'}
                  </button>
                </div>
              </>
            )}
          </Surface>
        </aside>
      </div>
    </div>
  );
}
