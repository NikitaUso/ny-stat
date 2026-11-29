<template>
  <ExerciseSession title="Tolka resultat" description="Läs av resultatet och fyll i talet och tolkningen som saknas." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>
        <dl class="result-table">
          <div v-for="row in task.resultRows" :key="row[0]">
            <dt>{{ row[0] }}</dt>
            <dd>{{ row[1] }}</dd>
          </div>
        </dl>

        <p class="answer-sentence">
          <span>{{ task.numberBefore }}</span>
          <input
            v-model="numberInput"
            class="number-input"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            :disabled="hasSubmitted"
            aria-label="Saknat tal"
          >
          <span v-if="task.numberUnit" class="unit">{{ task.numberUnit }}</span>
          <span>{{ task.numberAfter }}</span>
        </p>

        <fieldset class="word-choice">
          <legend>{{ task.wordBefore }}</legend>
          <button
            v-for="option in task.wordOptions"
            :key="option.id"
            class="choice-button"
            :class="{
              selected: selectedWordId === option.id,
              'choice-correct': hasSubmitted && option.id === task.wordAnswer,
              'choice-incorrect': hasSubmitted && selectedWordId === option.id && option.id !== task.wordAnswer
            }"
            type="button"
            :disabled="hasSubmitted"
            @click="selectedWordId = option.id"
          >
            {{ option.label }}
          </button>
        </fieldset>

        <button
          v-if="!hasSubmitted"
          class="primary-btn"
          :disabled="!numberInput.trim() || !selectedWordId"
          @click="checkAnswer(submit, task)"
        >
          Kontrollera svar
        </button>

        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p v-if="answerCorrect">{{ task.explanation }}</p>
          <template v-else>
            <p>Talet: {{ isNumberCorrect(task) ? 'rätt' : 'inte rätt' }}. Tolkningen: {{ isWordCorrect(task) ? 'rätt' : 'inte rätt' }}.</p>
            <p>{{ task.wrongExplanation ?? 'Kontrollera både uträkningen och vilken variabel eller slutsats talet gäller.' }}</p>
            <button class="secondary-btn" @click="retry(tryAgain)">Försök igen</button>
          </template>
        </div>
        <button v-if="hasSubmitted && answerCorrect" class="primary-btn" @click="goNext(nextQuestion)">
          Nästa uppgift
        </button>
      </article>
    </template>
  </ExerciseSession>
</template>

<script setup>
import { ref } from 'vue';
import ExerciseSession from './ExerciseSession.vue';
import { interpretResultTasks } from '../data/extraExercises.js';
import { matchesNumericAnswer } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...interpretResultTasks, ...createRecommendedTaskSets().interpretResultTasks];
const numberInput = ref('');
const selectedWordId = ref('');

function isNumberCorrect(task) {
  return matchesNumericAnswer(numberInput.value, task.numberAnswer, task.tolerance ?? 0.001);
}

function isWordCorrect(task) {
  return selectedWordId.value === task.wordAnswer;
}

function checkAnswer(submit, task) {
  submit(isNumberCorrect(task) && isWordCorrect(task));
}

function retry(tryAgain) {
  numberInput.value = '';
  selectedWordId.value = '';
  tryAgain();
}

function goNext(nextQuestion) {
  numberInput.value = '';
  selectedWordId.value = '';
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .9rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.result-table { display: grid; gap: .35rem; padding: .8rem 1rem; border: 1px solid #e6e9f1; border-radius: 12px; background: #fafbfe; }
.result-table div { display: flex; justify-content: space-between; gap: 1rem; padding: .25rem 0; }
.result-table dt { color: #758096; font-size: .83rem; }
.result-table dd { margin: 0; color: #293348; font-size: .85rem; font-weight: 800; text-align: right; }
.answer-sentence { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; color: #293348; font-size: .95rem; line-height: 1.7; }
.number-input { width: 96px; min-height: 42px; padding: .35rem .55rem; border: 1px solid #dfe2ec; border-radius: 9px; color: #293348; font: inherit; font-weight: 800; text-align: center; }
.number-input:focus { outline: 3px solid rgba(101, 88, 217, .14); border-color: #9289e6; }
.unit { font-weight: 750; }
.word-choice { display: flex; flex-wrap: wrap; gap: .5rem; border: 0; padding: 0; }
.word-choice legend { width: 100%; margin-bottom: .15rem; color: #606b81; font-size: .82rem; font-weight: 800; }
.choice-button { min-height: 40px; padding: .5rem .75rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #465168; font: inherit; font-size: .83rem; cursor: pointer; }
.choice-button.selected, .choice-button:hover:not(:disabled) { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.choice-correct { border-color: #8fc89c !important; background: #e5f5e9 !important; color: #347248 !important; }
.choice-incorrect { border-color: #df9b96 !important; background: #fdeceb !important; color: #a44c48 !important; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.answer-feedback { padding: .9rem 1rem; border-radius: 12px; font-size: .87rem; line-height: 1.55; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
</style>
