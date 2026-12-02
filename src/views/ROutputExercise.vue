<template>
  <ExerciseSession title="Tolka R-utskrifter" description="Läs enbart R-utskriften och välj den slutsats som stöds av resultatet." :tasks="rOutputTasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>
        <section class="output-panel" aria-label="R-utskrift">
          <pre><code>{{ task.output }}</code></pre>
        </section>

        <fieldset class="answer-options">
          <legend>Välj tolkning:</legend>
          <button
            v-for="option in task.options"
            :key="option.id"
            class="answer-option"
            :class="{
              selected: selectedOptionId === option.id,
              'choice-correct': hasSubmitted && option.id === task.answerId,
              'choice-incorrect': hasSubmitted && selectedOptionId === option.id && option.id !== task.answerId
            }"
            type="button"
            :disabled="hasSubmitted"
            :aria-pressed="selectedOptionId === option.id"
            @click="selectedOptionId = option.id"
          >
            {{ option.label }}
          </button>
        </fieldset>

        <button v-if="!hasSubmitted" class="primary-btn" :disabled="!selectedOptionId" @click="submit(selectedOptionId === task.answerId)">
          Kontrollera svar
        </button>

        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p>{{ task.explanation }}</p>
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
import { rOutputTasks } from '../data/extraExercises.js';

const selectedOptionId = ref('');

function retry(tryAgain) {
  selectedOptionId.value = '';
  tryAgain();
}

function goNext(nextQuestion) {
  selectedOptionId.value = '';
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .9rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.output-panel { min-width: 0; overflow: hidden; border: 1px solid #dfe5e6; border-radius: 8px; background: #f5f8f7; }
.output-panel pre { max-width: 100%; margin: 0; padding: .9rem 1rem; overflow-x: auto; color: #203437; font: .78rem/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; tab-size: 4; white-space: pre; }
.answer-options { display: grid; gap: .5rem; padding: 0; border: 0; }
.answer-options legend { margin-bottom: .15rem; color: #606b81; font-size: .82rem; font-weight: 800; }
.answer-option { width: 100%; min-height: 44px; padding: .65rem .8rem; border: 1px solid #e1e4ed; border-radius: 8px; background: #fff; color: #39445a; font: inherit; font-size: .84rem; line-height: 1.5; text-align: left; cursor: pointer; }
.answer-option:hover:not(:disabled), .answer-option.selected { border-color: #537f79; background: #eff6f4; color: #285d56; }
.choice-correct { border-color: #8fc89c !important; background: #e5f5e9 !important; color: #347248 !important; }
.choice-incorrect { border-color: #df9b96 !important; background: #fdeceb !important; color: #a44c48 !important; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 8px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #28645c; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.answer-feedback { display: grid; gap: .65rem; padding: .9rem 1rem; border-radius: 8px; font-size: .87rem; line-height: 1.55; }
.answer-feedback p { margin: 0; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
</style>