import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_SERIES_CURRENT_QUESTION,
  DIAGNOSTIC_QUESTIONS,
  KNOWLEDGE_GRAPH,
  LEARNING_CONTENT,
  MISCONCEPTIONS,
  REASSESSMENT_QUESTIONS,
} from '../data/dataset';
import {
  getAllAncestors,
  getPersonalizedLearningPath,
  validateKnowledgeGraph,
} from './graphEngine';
import {
  classifyAttempt,
  createDiagnosticSession,
  parseAnswerInput,
  pushPrerequisiteOnStack,
  selectNextDiagnosticQuestion,
  selectNextReassessmentQuestion,
  shouldMarkMastered,
} from './diagnosticEngine';
import { computeDailyGoalProgress, computeMilestones, computeWeeklySummary } from './milestones';
import { computeMagneticOffset, isMagneticEligible } from './magnetic';
import { createInitialAppState } from './storage';

test('dataset integrity matches 30 concepts, 56 edges, 90 diagnostic, 60 reassessment, 30 lessons, 30 misconceptions', () => {
  const report = validateKnowledgeGraph(KNOWLEDGE_GRAPH.nodes);
  assert.equal(report.nodeCount, 30);
  assert.equal(report.edgeCount, 56);
  assert.equal(report.missingReferences.length, 0);
  assert.equal(report.cycles.length, 0);
  assert.equal(report.isValid, true);
  assert.equal(DIAGNOSTIC_QUESTIONS.length, 90);
  assert.equal(REASSESSMENT_QUESTIONS.length, 60);
  assert.equal(LEARNING_CONTENT.length, 30);
  assert.equal(MISCONCEPTIONS.length, 30);
});

test('cycle detection flags circular dependencies', () => {
  const report = validateKnowledgeGraph([
    { id: 1, title: 'A', requires: [2] },
    { id: 2, title: 'B', requires: [1] },
  ]);
  assert.equal(report.isValid, false);
  assert.ok(report.cycles.length > 0);
});

test('demo scenario 24 V / (4 Ω + 2 Ω): 4 A is correct, 6 A diagnoses prerequisite 16', () => {
  const right = classifyAttempt(DEMO_SERIES_CURRENT_QUESTION, 4, 'A');
  assert.equal(right.correct, true);

  const wrong = classifyAttempt(DEMO_SERIES_CURRENT_QUESTION, 6, 'A', 'I used 24/4');
  assert.equal(wrong.correct, false);
  assert.equal(wrong.likelyPrerequisiteId, 16);
  assert.equal(wrong.errorType, 'conceptual');

  const wrongDivide = classifyAttempt(DEMO_SERIES_CURRENT_QUESTION, 6, 'A', 'I struggled with division');
  assert.equal(wrongDivide.correct, false);
  assert.equal(wrongDivide.likelyPrerequisiteId, 4);
  assert.equal(wrongDivide.errorType, 'mathematical');

  const wrongSlip = classifyAttempt(DEMO_SERIES_CURRENT_QUESTION, 5, 'A', 'Oops mental typo');
  assert.equal(wrongSlip.correct, false);
  assert.equal(wrongSlip.errorType, 'calculation');
});

test('unit mismatch is caught even when numeric magnitude matches', () => {
  const q15 = DIAGNOSTIC_QUESTIONS.find((q) => q.concept === 15)!; // expects mA
  const res = classifyAttempt(q15, q15.answer, 'A');
  assert.equal(res.correct, false);
  assert.equal(res.errorType, 'mathematical');
  assert.ok(res.unitWarning);
});

test('traversal stack prevents infinite loops and excludes mastered concepts from path', () => {
  const s1 = createDiagnosticSession(17, true);
  const s2 = pushPrerequisiteOnStack(s1, 16, 'Checking series resistance');
  assert.equal(s2.stack.length, 2);
  const s3 = pushPrerequisiteOnStack(s2, 16, 'Duplicate push');
  assert.equal(s3.stack.length, 2);

  const firstQ = selectNextDiagnosticQuestion(s1);
  assert.equal(firstQ?.id, 'DEMO-17-1');

  const ancestors = getAllAncestors(17);
  assert.ok(ancestors.includes(1));
  assert.ok(ancestors.includes(16));
  assert.ok(ancestors.includes(13));

  const path = getPersonalizedLearningPath(17, {
    1: {
      conceptId: 1,
      status: 'mastered',
      diagnosticAttempts: 1,
      diagnosticCorrect: 1,
      reassessmentAttempts: 2,
      reassessmentCorrect: 2,
      independentReassessmentCorrect: 2,
      assistedAttempts: 0,
      lastUpdated: new Date().toISOString(),
    },
  });
  assert.ok(!path.includes(1));
  assert.ok(path.includes(17));
});

test('reassessment requires 2 independent correct answers for mastery', () => {
  assert.equal(shouldMarkMastered(0), false);
  assert.equal(shouldMarkMastered(1), false);
  assert.equal(shouldMarkMastered(2), true);

  const r1 = selectNextReassessmentQuestion(16, []);
  assert.ok(r1);
  const r2 = selectNextReassessmentQuestion(16, [r1!.id]);
  assert.ok(r2);
  assert.notEqual(r1!.id, r2!.id);
});

test('parseAnswerInput handles units and decimals cleanly', () => {
  assert.deepEqual(parseAnswerInput('4 A'), { value: 4, unit: 'A' });
  assert.deepEqual(parseAnswerInput('0.6 mA'), { value: 0.6, unit: 'mA' });
  assert.deepEqual(parseAnswerInput(''), { value: null, unit: '' });
});



test('milestones and daily goal reflect real learner history only', () => {
  const empty = createInitialAppState();
  const emptyGoal = computeDailyGoalProgress(empty);
  assert.equal(emptyGoal.completedToday, 0);
  assert.equal(emptyGoal.goalMet, false);
  const emptyMilestones = computeMilestones(empty);
  assert.ok(emptyMilestones.every((m) => !m.unlocked));

  const now = new Date();
  const active = {
    ...empty,
    preferences: { ...empty.preferences, dailyGoal: 2 },
    history: [
      {
        id: '1',
        conceptId: 16,
        phase: 'reassess' as const,
        questionId: 'R16-4',
        submittedAnswer: 10,
        expectedAnswer: 10,
        unitEntered: 'Ω',
        correct: true,
        assisted: false,
        timestamp: now.toISOString(),
      },
      {
        id: '2',
        conceptId: 16,
        phase: 'reassess' as const,
        questionId: 'R16-5',
        submittedAnswer: 21,
        expectedAnswer: 21,
        unitEntered: 'Ω',
        correct: true,
        assisted: false,
        timestamp: now.toISOString(),
      },
    ],
    gaps: [
      {
        id: 'g1',
        originalConceptId: 17,
        prerequisiteConceptId: 16,
        errorType: 'conceptual' as const,
        evidence: 'Answered 6 A',
        misconception: 'Series resistance',
        confidence: 'high' as const,
        resolved: true,
        detectedAt: now.toISOString(),
        resolvedAt: now.toISOString(),
      },
    ],
    mastery: {
      16: {
        conceptId: 16,
        status: 'mastered' as const,
        diagnosticAttempts: 0,
        diagnosticCorrect: 0,
        reassessmentAttempts: 2,
        reassessmentCorrect: 2,
        independentReassessmentCorrect: 2,
        assistedAttempts: 0,
        lastUpdated: now.toISOString(),
        masteredAt: now.toISOString(),
      },
    },
  };

  const goal = computeDailyGoalProgress(active, now);
  assert.equal(goal.completedToday, 2);
  assert.equal(goal.goalMet, true);

  const weekly = computeWeeklySummary(active, now);
  assert.equal(weekly.masteredLast7Days, 1);
  assert.equal(weekly.gapsResolvedLast7Days, 1);

  const milestones = computeMilestones(active);
  assert.equal(milestones.find((m) => m.id === 'first_check')?.unlocked, true);
  assert.equal(milestones.find((m) => m.id === 'bridge_builder')?.unlocked, true);
  assert.equal(milestones.find((m) => m.id === 'first_mastery')?.unlocked, true);
  assert.equal(milestones.find((m) => m.id === 'foundations_group')?.unlocked, false);
});

test('magnetic offset pulls toward pointer, clamps cleanly, dampens on press, and skips huge elements', () => {
  const btn = { left: 100, top: 200, width: 140, height: 40 }; // center (170, 220)
  assert.deepEqual(computeMagneticOffset({ x: 170, y: 220 }, btn), { x: 0, y: 0 });

  const rightPull = computeMagneticOffset({ x: 200, y: 230 }, btn);
  assert.ok(rightPull.x > 0 && rightPull.x <= 5.5);
  assert.ok(rightPull.y > 0 && rightPull.y <= 4);

  const clamped = computeMagneticOffset({ x: 500, y: -500 }, btn);
  assert.deepEqual(clamped, { x: 5.5, y: -4 });

  const pressed = computeMagneticOffset({ x: 200, y: 220 }, btn, { pressed: true });
  const normal = computeMagneticOffset({ x: 200, y: 220 }, btn);
  assert.ok(pressed.x < normal.x && pressed.x > 0);

  assert.equal(isMagneticEligible(140, 40), true);
  assert.equal(isMagneticEligible(8, 8), false);
  assert.equal(isMagneticEligible(900, 600), false);
  assert.deepEqual(computeMagneticOffset({ x: 500, y: 400 }, { left: 0, top: 0, width: 900, height: 600 }), {
    x: 0,
    y: 0,
  });
});
