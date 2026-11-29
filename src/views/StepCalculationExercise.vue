<template>
  <ExerciseSession title="Räkna stegvis" description="Gör en delberäkning i taget. Rätta delsteget innan du går vidare." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, nextQuestion, recordFirstTryMiss }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>

        <table v-if="task.table" class="contingency-table">
          <thead>
            <tr>
              <th></th>
              <th v-for="column in task.table.columns" :key="column">{{ column }}</th>
              <th>Radsumma</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, rowIndex) in task.table.cells" :key="task.table.rows[rowIndex]">
              <th>{{ task.table.rows[rowIndex] }}</th>
              <td
                v-for="(value, columnIndex) in row"
                :key="columnIndex"
                :class="{ 'target-cell': rowIndex === 0 && columnIndex === 0 }"
              >
                {{ value }}
              </td>
              <td>{{ rowTotal(task.table, rowIndex) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th>Kolumnsumma</th>
              <td v-for="(column, columnIndex) in task.table.columns" :key="column">
                {{ columnTotal(task.table, columnIndex) }}
              </td>
              <td>{{ grandTotal(task.table) }}</td>
            </tr>
          </tfoot>
        </table>

        <dl v-else-if="task.facts" class="facts">
          <div v-for="fact in task.facts" :key="fact[0]">
            <dt>{{ fact[0] }}</dt>
            <dd>{{ fact[1] }}</dd>
          </div>
        </dl>

        <ol v-if="completedSteps.length" class="completed-steps" aria-label="Redan lösta delsteg">
          <li v-for="(step, index) in completedSteps" :key="index">
            <span>{{ step.prompt }}</span>
            <strong>{{ step.answer }}</strong>
            <span class="done-label">Rätt</span>
          </li>
        </ol>

        <section v-if="!hasSubmitted" class="step-panel" aria-live="polite">
          <p class="step-count">Delsteg {{ stepIndex + 1 }} av {{ task.steps.length }}</p>
          <h3>{{ currentStep(task).prompt }}</h3>

          <div v-if="currentStep(task).options" class="step-options">
            <button
              v-for="option in currentStep(task).options"
              :key="option.id"
              class="step-option"
              :class="{ selected: selectedOptionId === option.id }"
              type="button"
              @click="selectedOptionId = option.id"
            >
              {{ option.label }}
            </button>
          </div>
          <label v-else class="number-field">
            <span>Svar</span>
            <input v-model="stepInput" type="text" inputmode="decimal" autocomplete="off" aria-label="Svar för delsteget">
          </label>

          <button v-if="stepStatus !== 'correct'" class="primary-btn" :disabled="!canCheck(task)" @click="checkStep(task, recordFirstTryMiss)">
            Kontrollera delsteg
          </button>
          <p v-if="stepStatus === 'correct'" class="step-feedback success">
            Rätt! {{ stepIndex < task.steps.length - 1 ? 'Fortsätt till nästa delsteg.' : 'Beräkningen är klar.' }}
          </p>
          <p v-else-if="stepStatus === 'incorrect'" class="step-feedback incorrect">
            Inte riktigt. {{ currentStep(task).hint }}
          </p>
          <div class="step-actions">
            <button v-if="stepStatus === 'incorrect'" class="secondary-btn" @click="retryStep">Försök igen</button>
            <button v-if="stepStatus === 'correct'" class="primary-btn" @click="continueSteps(task, submit)">
              {{ stepIndex < task.steps.length - 1 ? 'Nästa delsteg' : 'Visa förklaring' }}
            </button>
          </div>
        </section>

        <div v-else class="answer-feedback success" aria-live="polite">
          <p>{{ task.explanation }}</p>
          <button class="primary-btn" @click="goNext(nextQuestion)">Nästa uppgift</button>
        </div>
      </article>
    </template>
  </ExerciseSession>
</template>

<script setup>
import { ref } from 'vue';
import ExerciseSession from './ExerciseSession.vue';
import { stepCalculationTasks } from '../data/extraExercises.js';
import { matchesNumericAnswer } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...stepCalculationTasks, ...createRecommendedTaskSets().stepCalculationTasks];
const stepIndex = ref(0);
const stepInput = ref('');
const selectedOptionId = ref('');
const stepStatus = ref('');
const completedSteps = ref([]);

function currentStep(task) {
  return task.steps[stepIndex.value];
}

function canCheck(task) {
  return currentStep(task).options ? Boolean(selectedOptionId.value) : Boolean(stepInput.value.trim());
}

function checkStep(task, recordFirstTryMiss) {
  const step = currentStep(task);
  let correct;
  if (step.options) {
    correct = selectedOptionId.value === step.answerId;
  } else {
    correct = matchesNumericAnswer(stepInput.value, step.answer, step.tolerance ?? 0.01);
  }
  stepStatus.value = correct ? 'correct' : 'incorrect';
  if (!correct) recordFirstTryMiss();
}

function retryStep() {
  stepStatus.value = '';
  stepInput.value = '';
  selectedOptionId.value = '';
}

function continueSteps(task, submit) {
  const step = currentStep(task);
  const answer = step.options
    ? step.options.find(option => option.id === selectedOptionId.value)?.label
    : stepInput.value;
  completedSteps.value.push({ prompt: step.prompt, answer });

  if (stepIndex.value === task.steps.length - 1) {
    submit(true);
    return;
  }
  stepIndex.value++;
  stepInput.value = '';
  selectedOptionId.value = '';
  stepStatus.value = '';
}

function rowTotal(table, rowIndex) {
  return table.cells[rowIndex].reduce((sum, value) => sum + value, 0);
}

function columnTotal(table, columnIndex) {
  return table.cells.reduce((sum, row) => sum + row[columnIndex], 0);
}

function grandTotal(table) {
  return table.cells.flat().reduce((sum, value) => sum + value, 0);
}

function goNext(nextQuestion) {
  stepIndex.value = 0;
  stepInput.value = '';
  selectedOptionId.value = '';
  stepStatus.value = '';
  completedSteps.value = [];
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .9rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.contingency-table { width: 100%; border-collapse: collapse; overflow: hidden; border-radius: 12px; font-size: .85rem; text-align: center; }
.contingency-table th, .contingency-table td { padding: .6rem .5rem; border: 1px solid #e4e7ef; }
.contingency-table th { background: #f5f6fa; color: #59647a; font-weight: 750; }
.contingency-table td { color: #293348; }
.contingency-table .target-cell { outline: 2px solid #6558d9; outline-offset: -2px; background: #f1efff; font-weight: 850; }
.facts { display: grid; gap: .35rem; padding: .8rem 1rem; border: 1px solid #e6e9f1; border-radius: 12px; background: #fafbfe; }
.facts div { display: flex; justify-content: space-between; gap: 1rem; }
.facts dt { color: #758096; font-size: .84rem; }
.facts dd { margin: 0; color: #293348; font-size: .85rem; font-weight: 800; text-align: right; }
.completed-steps { display: grid; gap: .35rem; padding: 0; list-style: none; }
.completed-steps li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: .65rem; padding: .55rem .7rem; border: 1px solid #b7dfc1; border-radius: 9px; background: #f2faf4; font-size: .77rem; }
.completed-steps li > span:first-child { color: #465168; }
.completed-steps strong { color: #347248; }
.done-label { color: #347248; font-size: .67rem; font-weight: 800; text-transform: uppercase; }
.step-panel { display: grid; gap: .75rem; padding: 1rem; border: 1px solid #e6e9f1; border-radius: 14px; background: #fbfbfe; }
.step-count { color: #6558d9; font-size: .72rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
.step-panel h3 { margin: 0; color: #293348; font-size: .98rem; line-height: 1.5; }
.number-field { display: grid; max-width: 240px; gap: .35rem; color: #606b81; font-size: .8rem; font-weight: 700; }
.number-field input { min-height: 44px; padding: .5rem .7rem; border: 1px solid #dfe2ec; border-radius: 9px; font: inherit; }
.step-options { display: grid; gap: .5rem; }
.step-option { padding: .65rem .8rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #465168; font: inherit; font-size: .85rem; text-align: left; cursor: pointer; }
.step-option.selected { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.primary-btn, .secondary-btn { min-height: 42px; padding: 0 .9rem; border: 0; border-radius: 10px; font: inherit; font-size: .84rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.step-feedback, .answer-feedback { padding: .75rem .85rem; border-radius: 10px; font-size: .85rem; line-height: 1.5; }
.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
.answer-feedback { display: grid; gap: .7rem; }
.step-actions { display: flex; justify-content: flex-end; gap: .5rem; }
@media (max-width: 500px) { .contingency-table { font-size: .72rem; } .contingency-table th, .contingency-table td { padding: .48rem .3rem; } }
</style>
