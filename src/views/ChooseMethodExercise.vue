<template>
  <ExerciseSession title="Välj metod" description="Välj den bästa metoden och markera ledtråden som avgör valet." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>

        <fieldset class="answer-group">
          <legend>1. Välj statistisk metod</legend>
          <button
            v-for="method in task.methodOptions ?? methodOptions"
            :key="method.id"
            class="choice-button"
            :class="{
              selected: selectedMethodId === method.id,
              'choice-correct': hasSubmitted && method.id === task.methodId,
              'choice-incorrect': hasSubmitted && selectedMethodId === method.id && method.id !== task.methodId
            }"
            type="button"
            :disabled="hasSubmitted"
            @click="selectedMethodId = method.id"
          >
            {{ method.label }}
          </button>
        </fieldset>

        <fieldset class="answer-group">
          <legend>2. Markera den avgörande ledtråden</legend>
          <button
            v-for="clue in task.clueOptions"
            :key="clue.id"
            class="choice-button clue-button"
            :class="{
              selected: selectedClueId === clue.id,
              'choice-correct': hasSubmitted && clue.correct,
              'choice-incorrect': hasSubmitted && selectedClueId === clue.id && !clue.correct
            }"
            type="button"
            :disabled="hasSubmitted"
            @click="selectedClueId = clue.id"
          >
            {{ clue.text }}
          </button>
        </fieldset>

        <button
          v-if="!hasSubmitted"
          class="primary-btn"
          :disabled="!selectedMethodId || !selectedClueId"
          @click="submit(selectedMethodId === task.methodId && task.clueOptions.find(clue => clue.id === selectedClueId)?.correct === true)"
        >
          Kontrollera svar
        </button>

        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p>Metod: <strong>{{ selectedMethodId === task.methodId ? 'rätt' : 'inte rätt' }}</strong>.</p>
          <p>Ledtråd: <strong>{{ task.clueOptions.find(clue => clue.id === selectedClueId)?.correct ? 'rätt' : 'inte rätt' }}</strong>.</p>
          <p v-if="answerCorrect">{{ task.explanation }}</p>
          <p v-else>{{ task.wrongExplanation ?? 'Kontrollera både syftet, variabeltypen och om observationerna hör ihop.' }}</p>
          <button v-if="!answerCorrect" class="secondary-btn" @click="retry(tryAgain)">Försök igen</button>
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
import { chooseMethodTasks, methodOptions } from '../data/extraExercises.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...chooseMethodTasks, ...createRecommendedTaskSets().chooseMethodTasks];
const selectedMethodId = ref('');
const selectedClueId = ref('');

function retry(tryAgain) {
  selectedMethodId.value = '';
  selectedClueId.value = '';
  tryAgain();
}

function goNext(nextQuestion) {
  selectedMethodId.value = '';
  selectedClueId.value = '';
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: 1rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.6; }
.answer-group { display: flex; flex-wrap: wrap; gap: .55rem; padding: 0; border: 0; }
.answer-group legend { width: 100%; margin-bottom: .15rem; color: #606b81; font-size: .82rem; font-weight: 800; }
.choice-button { min-height: 42px; padding: .6rem .8rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #465168; font: inherit; font-size: .84rem; text-align: left; cursor: pointer; }
.choice-button:hover:not(:disabled), .choice-button.selected { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.choice-correct { border-color: #8fc89c !important; background: #e5f5e9 !important; color: #347248 !important; }
.choice-incorrect { border-color: #df9b96 !important; background: #fdeceb !important; color: #a44c48 !important; }
.clue-button { flex: 1 1 220px; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.answer-feedback { padding: .9rem 1rem; border-radius: 12px; font-size: .87rem; line-height: 1.55; }
.answer-feedback p + p { margin-top: .25rem; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
</style>
