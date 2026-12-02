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
  rOutputTasks,
  shuffleExerciseTaskOptions,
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
import {
  buildPairingRound,
  buildQuizQuestions,
  filterStudyTerms,
  getQuizDistractors,
  getPairingGroups,
  getStudyClue,
  studyCategories,
  studyTerms,
} from '../src/data/studyData.js';
import {
  createRecommendedTaskSets,
  recommendedCoverage,
} from '../src/data/recommendedExercises.js';

const recommendedTasks = createRecommendedTaskSets(() => 0);
const taskSets = [
  [...findErrorTasks, ...recommendedTasks.findErrorTasks],
  [...chooseMethodTasks, ...recommendedTasks.chooseMethodTasks],
  [...interpretResultTasks, ...recommendedTasks.interpretResultTasks],
  rOutputTasks,
  [...formulaTasks, ...recommendedTasks.formulaTasks],
  [...stepCalculationTasks, ...recommendedTasks.stepCalculationTasks],
  [...chartTasks, ...recommendedTasks.chartTasks],
  [...sortGroupTasks, ...recommendedTasks.sortGroupTasks],
  [...predictionTasks, ...recommendedTasks.predictionTasks],
];

test('all nine exercise types have at least six uniquely identified tasks', () => {
  assert.equal(exerciseModes.length, 9);
  for (const tasks of taskSets) {
    assert.ok(tasks.length >= 6);
    assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length);
  }
});

test('all 17 recommended items have a course case and two independent variants', () => {
  const allTasks = taskSets.flat();
  const byId = new Map(allTasks.map(task => [task.id, task]));
  const expectedItems = ['1.2', '1.8', '2.4', '2.9', '3.16', '3.17', '3.19', '3.20', '3.21', '3.22', '3.23', '3.26', '3.27', '3.28', '3.29', '3.30', '3.34'];
  const requiredCoverage = recommendedCoverage.filter(item => expectedItems.includes(item.id));

  assert.deepEqual(requiredCoverage.map(item => item.id), expectedItems);
  for (const item of requiredCoverage) {
    assert.ok(item.taskIds.length >= 3, item.id);
    const mappedTasks = item.taskIds.map(id => byId.get(id));
    assert.ok(mappedTasks.every(Boolean), item.id);
    assert.equal(mappedTasks.filter(task => task.variantKind === 'course-case').length, 1, item.id);
    assert.ok(mappedTasks.some(task => task.variantKind === 'independent-variant' || task.variantKind === 'generated-template'), item.id);
    assert.ok(mappedTasks.filter(task => task.variantKind !== 'course-case').length >= 2, item.id);
    for (const id of item.additionalTaskIds ?? []) assert.ok(byId.has(id), `${item.id}: ${id}`);
  }
});

test('error-spotting and method-choice tasks have one unambiguous correct answer', () => {
  for (const task of taskSets[0]) {
    assert.equal(task.fragments.filter(fragment => fragment.isError).length, 1);
    assert.equal(task.replacements.filter(option => option.correct).length, 1);
  }
  for (const task of chooseMethodTasks) {
    assert.ok((task.methodOptions ?? methodOptions).some(method => method.id === task.methodId));
    assert.equal(task.clueOptions.filter(clue => clue.correct).length, 1);
  }
  for (const task of recommendedTasks.chooseMethodTasks) {
    assert.ok(task.methodOptions.some(method => method.id === task.methodId));
    assert.equal(task.clueOptions.filter(clue => clue.correct).length, 1);
  }
});

test('extra exercise answer choices are shuffled per round without changing their answers', () => {
  const task = {
    ...findErrorTasks[0],
    methodId: methodOptions[0].id,
    clueOptions: [{ id: 'right', correct: true }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    wordOptions: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    wordAnswer: 'right',
    options: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    answerId: 'right',
    predictionOptions: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    predictionAnswer: 'right',
    symbols: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    cards: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    categories: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }],
    steps: [{ options: [{ id: 'right' }, { id: 'wrong-a' }, { id: 'wrong-b' }], answerId: 'right' }],
  };
  const shuffled = shuffleExerciseTaskOptions(task, () => 0);

  for (const key of ['replacements', 'methodOptions', 'clueOptions', 'wordOptions', 'predictionOptions', 'options', 'symbols', 'cards', 'categories']) {
    const originalOptions = task[key] ?? (key === 'methodOptions' ? methodOptions : undefined);
    if (!originalOptions) continue;
    assert.notEqual(shuffled[key], originalOptions, key);
    assert.deepEqual(new Set(shuffled[key].map(option => option.id)), new Set(originalOptions.map(option => option.id)), key);
  }
  assert.equal(shuffled.replacements.find(option => option.correct).id, task.replacements.find(option => option.correct).id);
  assert.ok(shuffled.replacements.findIndex(option => option.correct) > 0);
  assert.equal(shuffled.methodOptions.findIndex(option => option.id === task.methodId), 5);
  assert.equal(shuffled.steps[0].options.findIndex(option => option.id === shuffled.steps[0].answerId), 2);
  assert.equal(task.replacements[0].id, findErrorTasks[0].replacements[0].id);
});

test('all visible answer choices are distinct and have one matching answer', () => {
  const normalize = value =>
    value.normalize('NFKC').toLocaleLowerCase('sv-SE').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const assertDistinct = (options, taskId) => {
    assert.equal(new Set(options.map(option => normalize(option.label ?? option.text))).size, options.length, taskId);
  };

  for (const task of taskSets[0]) assertDistinct(task.replacements, task.id);
  for (const task of taskSets[1]) {
    assertDistinct(task.methodOptions ?? methodOptions, task.id);
    assertDistinct(task.clueOptions, task.id);
  }
  for (const task of taskSets[2]) {
    assertDistinct(task.wordOptions, task.id);
    assert.equal(task.wordOptions.filter(option => option.id === task.wordAnswer).length, 1, task.id);
  }
  for (const task of rOutputTasks) {
    assert.ok(task.output);
    assert.ok(!('code' in task));
    assert.equal(task.options.filter(option => option.id === task.answerId).length, 1, task.id);
    assertDistinct(task.options, task.id);
  }
  for (const task of taskSets[5]) {
    for (const step of task.steps.filter(item => item.options)) {
      assertDistinct(step.options, task.id);
      assert.equal(step.options.filter(option => option.id === step.answerId).length, 1, task.id);
      if (step.options.some(option => 'correct' in option)) {
        assert.equal(step.options.filter(option => option.correct).length, 1, task.id);
      }
    }
  }
  for (const task of taskSets[8]) {
    assertDistinct(task.predictionOptions, task.id);
    assert.equal(task.predictionOptions.filter(option => option.id === task.predictionAnswer).length, 1, task.id);
  }
});

test('quiz alternatives are unique, correct, and drawn from the question topic', () => {
  const selections = [filterStudyTerms()];
  for (const category of studyCategories) {
    selections.push(filterStudyTerms(category.name));
    for (const subcategory of category.subcategories) {
      selections.push(filterStudyTerms(category.name, `${category.name}::${subcategory.name}`));
    }
  }

  for (const selection of selections) {
    const terms = selection.filter(term => term.tools.includes('quiz'));
    if (!terms.length) continue;

    const questions = buildQuizQuestions(terms, () => 0);
    assert.equal(questions.length, terms.length);
    const normalizeLabel = value =>
      value.normalize('NFKC').toLocaleLowerCase('sv-SE').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    for (const question of questions) {
      assert.equal(question.options.length, 4, question.term);
      assert.equal(new Set(question.options.map(option => option.id)).size, 4, question.term);
      assert.equal(new Set(question.options.map(option => normalizeLabel(option.term))).size, 4, question.term);
      assert.equal(question.options.filter(option => option.id === question.id).length, 1, question.term);
      assert.ok(question.options.findIndex(option => option.id === question.id) > 0, question.term);
      const distractorIds = new Set(getQuizDistractors(question, terms).map(term => term.id));
      for (const option of question.options) {
        const source = terms.find(term => term.id === option.id);
        assert.ok(source, option.term);
        assert.ok(
          (source.category === question.category && source.topic === question.topic) ||
          (question.quizDistractorGroup && source.quizDistractorGroup === question.quizDistractorGroup),
          option.term,
        );
        if (option.id !== question.id) assert.ok(distractorIds.has(option.id), option.term);
      }
    }
  }
});

test('quiz prompts distinguish specific measures from umbrella terms', () => {
  const questions = buildQuizQuestions(filterStudyTerms(), () => 0);
  const standardDeviation = questions.find(question => question.term === 'Standardavvikelse');
  const mean = questions.find(question => question.term === 'Medelvärde');

  assert.equal(standardDeviation.quizPrompt, 'Vilket specifikt spridningsmått beskrivs?');
  assert.deepEqual(
    new Set(standardDeviation.options.map(option => option.term)),
    new Set(['Standardavvikelse', 'Spridningsmått', 'Variationsbredd', 'Varians']),
  );
  assert.equal(standardDeviation.options.filter(option => option.id === standardDeviation.id).length, 1);
  assert.equal(mean.quizPrompt, 'Vilket specifikt centralmått beskrivs?');
});

test('definition clues do not repeat the answer terms', () => {
  const normalize = value =>
    ` ${value.normalize('NFKC').toLocaleLowerCase('sv-SE').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

  for (const term of studyTerms) {
    const answer = normalize(term.term);
    if (answer.trim().length < 4) continue;
    assert.ok(!normalize(getStudyClue(term)).includes(answer), term.term);
  }
});

test('quiz questions retain the full definition when a separate clue is supplied', () => {
  const term = studyTerms.find(item => item.tools.includes('quiz'));
  const clueTerm = { ...term, clue: 'En separat ledtråd.' };
  const scope = filterStudyTerms(term.category, `${term.category}::${term.subcategory}`)
    .map(item => item.id === term.id ? clueTerm : item);
  const question = buildQuizQuestions(scope, () => 0).find(item => item.id === term.id);

  assert.equal(question.clue, clueTerm.clue);
  assert.equal(question.definition, term.definition);
});

test('pairing rounds keep clues and visible terms within one eligible topic group', () => {
  const selections = [filterStudyTerms()];
  for (const category of studyCategories) {
    selections.push(filterStudyTerms(category.name));
    for (const subcategory of category.subcategories) {
      selections.push(filterStudyTerms(category.name, `${category.name}::${subcategory.name}`));
    }
  }

  for (const selection of selections) {
    const groups = getPairingGroups(selection);
    assert.ok(groups.some(group => group.length >= 5));
    for (let cardCount = 5; cardCount <= 10; cardCount++) {
      if (!groups.some(group => group.length >= cardCount)) continue;
      const round = buildPairingRound(selection, cardCount, () => 0);
      assert.equal(round.terms.length, cardCount);
      assert.equal(round.matches.length, cardCount);
      assert.equal(new Set(round.terms.map(term => term.id)).size, cardCount);
      assert.deepEqual(new Set(round.terms.map(term => term.id)), new Set(round.matches.map(match => match.id)));
      for (const match of round.matches) {
        assert.equal(match.definition, getStudyClue(selection.find(term => term.id === match.id)));
      }
      const visibleIds = new Set(round.terms.map(term => term.id));
      assert.ok(round.matches.every(match => visibleIds.has(match.id)));
    }
  }
});

test('numeric result answers accept decimal comma and reject wrong values', () => {
  assert.ok(matchesNumericAnswer('1,5', 1.5));
  assert.ok(matchesNumericAnswer('0,04', 0.04));
  assert.ok(matchesNumericAnswer('12', 12));
  assert.ok(!matchesNumericAnswer('1,6', 1.5));
  assert.ok(!matchesNumericAnswer('0,05', 0.04, 0.001));
  assert.ok(!matchesNumericAnswer('', 0));
  for (const task of taskSets[2]) {
    assert.ok(matchesNumericAnswer(String(task.numberAnswer).replace('.', ','), task.numberAnswer));
    assert.ok(task.wordOptions.some(option => option.id === task.wordAnswer));
  }
});

test('formula tasks match their slot IDs and reject a misplaced symbol', () => {
  for (const task of taskSets[4]) {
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
  for (const task of taskSets[6]) assert.ok(correctChartTarget(task));
});

test('group sorting accepts the correct placements and rejects an incorrect one', () => {
  for (const task of taskSets[7]) {
    const correct = Object.fromEntries(task.cards.map(card => [card.id, card.categoryId]));
    assert.ok(groupsAreCorrect(task, correct), task.id);
    const firstCard = task.cards[0];
    const wrong = { ...correct, [firstCard.id]: task.categories.find(category => category.id !== firstCard.categoryId).id };
    assert.ok(!groupsAreCorrect(task, wrong), task.id);
  }
});

test('recommended numeric templates use their displayed data and course methods', () => {
  const byId = new Map(taskSets.flat().map(task => [task.id, task]));
  const controlStats = byId.get('rec-3-19-course');
  assert.ok(Math.abs(controlStats.steps[0].answer - 267.43) < 0.01);
  assert.equal(controlStats.steps[1].answer, 203);
  assert.equal(controlStats.steps[2].answer, 378);
  assert.ok(Math.abs(controlStats.steps[3].answer - 170.78) < 0.01);

  const controlFive = byId.get('rec-3-20-course');
  assert.deepEqual(
    controlFive.steps.slice(0, 5).map(step => step.answer),
    [13, 25.5, 31, 36, 42],
  );
  assert.equal(controlFive.steps[5].answer, 10.5);
  assert.equal(controlFive.steps[6].answer, 30);
  assert.ok(Math.abs(controlFive.steps[7].answer - 9.01) < 0.01);

  const weighted = byId.get('rec-3-16-course-weighted');
  assert.equal(weighted.steps[1].answer, 48);
  assert.equal(weighted.steps[2].answer, 1298500);
  assert.ok(Math.abs(weighted.steps[3].answer - 27052.08) < 0.01);

  const empirical = byId.get('rec-3-23-course');
  const firstInterval = empirical.steps[0].options.find(option => option.correct).label.replace(/\s/g, '');
  const secondInterval = empirical.steps[1].options.find(option => option.correct).label.replace(/\s/g, '');
  const thirdInterval = empirical.steps[2].options.find(option => option.correct).label.replace(/\s/g, '');
  assert.equal(firstInterval, '51000–71000');
  assert.equal(secondInterval, '41000–81000');
  assert.equal(thirdInterval, '31000–91000');
  assert.equal(empirical.steps[3].answer, 3.9);

  const fences = byId.get('rec-3-34-course-fences');
  assert.deepEqual(fences.steps.slice(0, 3).map(step => step.answer), [82000, -31125, 296875]);
  assert.equal(fences.steps[3].options.filter(option => option.correct).length, 1);
  assert.equal(fences.steps[4].options.filter(option => option.correct).length, 1);
});

test('generated calculation and chart instances stay internally consistent', () => {
  const firstSet = createRecommendedTaskSets(() => 0);
  const secondSet = createRecommendedTaskSets(() => 0.5);
  const firstStats = firstSet.stepCalculationTasks.find(task => task.id === 'rec-3-19-variant-a');
  const secondStats = secondSet.stepCalculationTasks.find(task => task.id === 'rec-3-19-variant-a');
  assert.notDeepEqual(firstStats.values, secondStats.values);
  assert.ok(Math.abs(firstStats.steps[0].answer - firstStats.values.reduce((sum, value) => sum + value, 0) / firstStats.values.length) < 1e-10);

  for (const task of firstSet.chartTasks.filter(item => item.chart.type === 'histogram')) {
    assert.equal(task.chart.bins.reduce((sum, bin) => sum + bin.count, 0), task.chart.values.length);
    assert.equal(correctChartTarget(task), task.chart.targetId);
    assert.ok(task.chart.bins.find(bin => bin.id === task.targetId)?.count > 0);
  }
  for (const task of firstSet.chartTasks.filter(item => item.objective === '3.34')) {
    const { chart } = task;
    assert.ok(chart.values.includes(chart.min));
    assert.ok(chart.values.includes(chart.max));
    assert.ok(chart.min >= chart.lowerFence);
    assert.ok(chart.max <= chart.upperFence);
    assert.ok(chart.outliers.every(value => value < chart.lowerFence || value > chart.upperFence));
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

  for (const task of taskSets[8].filter(item => item.kind === 'sd-remove')) {
    const metrics = calculatePredictionMetrics(task, task.slider.start);
    const predicted = task.predictionOptions.find(option => option.id === task.predictionAnswer);
    assert.ok(predicted?.correct, task.id);
    const change = metrics[1].value < metrics[0].value ? 'decrease' : metrics[1].value > metrics[0].value ? 'increase' : 'same';
    assert.equal(change, task.predictionAnswer, task.id);
  }

  for (const task of taskSets[7].filter(item => item.kind === 'confidence-n')) {
    const narrow = calculatePredictionMetrics(task, task.slider.max)[0].value;
    const wide = calculatePredictionMetrics(task, task.slider.min)[0].value;
    assert.ok(narrow < wide, task.id);
  }
});
