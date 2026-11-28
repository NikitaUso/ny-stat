import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chartTasks,
  chooseMethodTasks,
  exerciseModes,
  findErrorTasks,
  formulaTasks,
  interpretResultTasks,
  methodOptions,
  predictionTasks,
  sortGroupTasks,
  stepCalculationTasks,
} from '../src/data/extraExercises.js';
import {
  calculatePredictionMetrics,
  correctChartTarget,
  formulaIsCorrect,
  groupsAreCorrect,
  matchesNumericAnswer,
} from '../src/data/exerciseCalculations.js';

const taskSets = [
  findErrorTasks,
  chooseMethodTasks,
  interpretResultTasks,
  formulaTasks,
  stepCalculationTasks,
  chartTasks,
  sortGroupTasks,
  predictionTasks,
];

test('all eight exercise types have at least six uniquely identified tasks', () => {
  assert.equal(exerciseModes.length, 8);
  for (const tasks of taskSets) {
    assert.ok(tasks.length >= 6);
    assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length);
  }
});

test('error-spotting and method-choice tasks have one unambiguous correct answer', () => {
  for (const task of findErrorTasks) {
    assert.equal(task.fragments.filter(fragment => fragment.isError).length, 1);
    assert.equal(task.replacements.filter(option => option.correct).length, 1);
  }
  for (const task of chooseMethodTasks) {
    assert.ok(methodOptions.some(method => method.id === task.methodId));
    assert.equal(task.clueOptions.filter(clue => clue.correct).length, 1);
  }
});

test('numeric result answers accept decimal comma and reject wrong values', () => {
  assert.ok(matchesNumericAnswer('1,5', 1.5));
  assert.ok(matchesNumericAnswer('0,04', 0.04));
  assert.ok(matchesNumericAnswer('12', 12));
  assert.ok(!matchesNumericAnswer('1,6', 1.5));
  assert.ok(!matchesNumericAnswer('0,05', 0.04, 0.001));
  assert.ok(!matchesNumericAnswer('', 0));
  for (const task of interpretResultTasks) {
    assert.ok(matchesNumericAnswer(String(task.numberAnswer).replace('.', ','), task.numberAnswer));
    assert.ok(task.wordOptions.some(option => option.id === task.wordAnswer));
  }
});

test('formula tasks match their slot IDs and reject a misplaced symbol', () => {
  for (const task of formulaTasks) {
    const correct = Object.fromEntries(task.slots.map(slot => [slot.id, slot.correct]));
    assert.ok(formulaIsCorrect(task, correct), task.id);
    const wrong = { ...correct, [task.slots[0].id]: '__wrong__' };
    assert.ok(!formulaIsCorrect(task, wrong), task.id);
  }
});

test('expected cell count is calculated from the displayed contingency table', () => {
  const task = stepCalculationTasks.find(item => item.id === 'steps-expected-count');
  const rowTotal = task.table.cells[0].reduce((sum, value) => sum + value, 0);
  const columnTotal = task.table.cells.reduce((sum, row) => sum + row[0], 0);
  const grandTotal = task.table.cells.flat().reduce((sum, value) => sum + value, 0);
  assert.deepEqual([rowTotal, columnTotal, grandTotal], [40, 30, 100]);
  assert.equal((rowTotal * columnTotal) / grandTotal, 12);
});

test('diagram hit targets are calculated from the displayed data', () => {
  assert.equal(correctChartTarget(chartTasks[4]), 'p3');
  assert.equal(correctChartTarget(chartTasks[5]), 'b');
  for (const task of chartTasks) assert.ok(correctChartTarget(task));
});

test('group sorting accepts the correct placements and rejects an incorrect one', () => {
  for (const task of sortGroupTasks) {
    const correct = Object.fromEntries(task.cards.map(card => [card.id, card.categoryId]));
    assert.ok(groupsAreCorrect(task, correct), task.id);
    const firstCard = task.cards[0];
    const wrong = { ...correct, [firstCard.id]: task.categories.find(category => category.id !== firstCard.categoryId).id };
    assert.ok(!groupsAreCorrect(task, wrong), task.id);
  }
});

test('prediction calculations update from slider values', () => {
  const sem = predictionTasks.find(task => task.id === 'predict-sem-n');
  assert.equal(calculatePredictionMetrics(sem, 25)[0].value, 2);
  assert.equal(calculatePredictionMetrics(sem, 100)[0].value, 1);

  const confidence = predictionTasks.find(task => task.id === 'predict-confidence');
  const margin90 = calculatePredictionMetrics(confidence, 90)[0].value;
  const margin99 = calculatePredictionMetrics(confidence, 99)[0].value;
  assert.ok(Math.abs(margin90 - 3.2897) < 0.01);
  assert.ok(Math.abs(margin99 - 5.1517) < 0.01);
  assert.ok(margin99 > margin90);

  const regression = predictionTasks.find(task => task.id === 'predict-slope');
  assert.equal(calculatePredictionMetrics(regression, 0.5)[0].value, 12);
  assert.equal(calculatePredictionMetrics(regression, 2)[0].value, 18);

  const robust = predictionTasks.find(task => task.id === 'predict-mean-median');
  assert.equal(calculatePredictionMetrics(robust, 8)[1].value, 6);
  assert.equal(calculatePredictionMetrics(robust, 40)[1].value, 6);
  assert.ok(calculatePredictionMetrics(robust, 40)[0].value > calculatePredictionMetrics(robust, 8)[0].value);
});
