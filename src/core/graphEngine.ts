import { KNOWLEDGE_GRAPH, getNodeById } from '../data/dataset';
import type { ConceptMasteryRecord, ConceptStatus, KnowledgeNode } from '../types/learnbridge';

export interface GraphValidationReport {
  nodeCount: number;
  edgeCount: number;
  missingReferences: { nodeId: number; missingReqId: number }[];
  cycles: number[][];
  isValid: boolean;
  topologicalOrder: number[];
}

export function validateKnowledgeGraph(nodes: KnowledgeNode[] = KNOWLEDGE_GRAPH.nodes): GraphValidationReport {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const missingReferences: { nodeId: number; missingReqId: number }[] = [];
  let edgeCount = 0;

  const adjacency = new Map<number, number[]>();
  for (const node of nodes) {
    adjacency.set(node.id, []);
  }

  for (const node of nodes) {
    for (const reqId of node.requires) {
      edgeCount += 1;
      if (!nodeIds.has(reqId)) {
        missingReferences.push({ nodeId: node.id, missingReqId: reqId });
      } else {
        // Edge direction: reqId -> node.id (prerequisite points to dependent concept)
        adjacency.get(reqId)!.push(node.id);
      }
    }
  }

  // Cycle detection using DFS 3-color marking
  const state = new Map<number, 'unvisited' | 'visiting' | 'visited'>();
  const stack: number[] = [];
  const cycles: number[][] = [];
  const postOrder: number[] = [];

  for (const node of nodes) {
    state.set(node.id, 'unvisited');
  }

  function dfs(id: number) {
    state.set(id, 'visiting');
    stack.push(id);

    const neighbors = adjacency.get(id) ?? [];
    for (const nextId of neighbors) {
      const nextState = state.get(nextId);
      if (nextState === 'visiting') {
        const cycleStart = stack.indexOf(nextId);
        if (cycleStart >= 0) {
          cycles.push([...stack.slice(cycleStart), nextId]);
        }
      } else if (nextState === 'unvisited') {
        dfs(nextId);
      }
    }

    stack.pop();
    state.set(id, 'visited');
    postOrder.push(id);
  }

  for (const node of nodes) {
    if (state.get(node.id) === 'unvisited') {
      dfs(node.id);
    }
  }

  const topologicalOrder = postOrder.reverse();
  const isValid = missingReferences.length === 0 && cycles.length === 0;

  return {
    nodeCount: nodes.length,
    edgeCount,
    missingReferences,
    cycles,
    isValid,
    topologicalOrder,
  };
}

export function getDirectPrerequisites(conceptId: number): number[] {
  return getNodeById(conceptId)?.requires ?? [];
}

export function getDependentConcepts(conceptId: number): number[] {
  return KNOWLEDGE_GRAPH.nodes
    .filter((node) => node.requires.includes(conceptId))
    .map((node) => node.id);
}

export function getAllAncestors(conceptId: number): number[] {
  const visited = new Set<number>();
  const result: number[] = [];

  function walk(id: number) {
    const reqs = getDirectPrerequisites(id);
    for (const reqId of reqs) {
      if (!visited.has(reqId)) {
        visited.add(reqId);
        walk(reqId);
        result.push(reqId);
      }
    }
  }

  walk(conceptId);
  return result;
}

export function getPersonalizedLearningPath(
  targetId: number,
  mastery: Record<number, ConceptMasteryRecord>
): number[] {
  const ancestors = getAllAncestors(targetId);
  const path = [...ancestors, targetId].filter((id) => {
    const rec = mastery[id];
    return !rec || rec.status !== 'mastered';
  });
  return path;
}

export function getEffectiveNodeStatus(
  conceptId: number,
  targetConceptId: number,
  mastery: Record<number, ConceptMasteryRecord>,
  hasOpenGap: boolean
): ConceptStatus {
  const rec = mastery[conceptId];
  if (hasOpenGap && rec?.status !== 'mastered') return 'gap';
  if (rec?.status === 'mastered') return 'mastered';
  if (rec?.status === 'gap') return 'gap';
  if (rec?.status === 'needs_revision') return 'needs_revision';
  if (conceptId === targetConceptId) return 'objective';
  if (rec?.status === 'learning') return 'learning';
  return 'unassessed';
}

export function computeDepthLevels(nodes: KnowledgeNode[] = KNOWLEDGE_GRAPH.nodes): Map<number, number> {
  const memo = new Map<number, number>();
  const byId = new Map(nodes.map((n) => [n.id, n]));

  function depthOf(id: number, visiting = new Set<number>()): number {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const node = byId.get(id);
    if (!node || node.requires.length === 0) {
      memo.set(id, 0);
      return 0;
    }
    const maxParent = Math.max(...node.requires.map((r) => depthOf(r, visiting)));
    const depth = maxParent + 1;
    memo.set(id, depth);
    return depth;
  }

  for (const n of nodes) {
    depthOf(n.id);
  }
  return memo;
}
