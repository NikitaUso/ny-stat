<template>
  <ExerciseSession title="Hitta felet" description="Klicka på den felaktiga frasen och välj en korrekt ersättning." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion, recordFirstTryMiss }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>
        <p class="instruction">Klicka på den fras som är felaktig:</p>
        <div class="sentence">
          <button
            v-for="fragment in task.fragments"
            :key="fragment.id"
            class="phrase"
            :class="{
              'phrase-selected': selectedFragment?.id === fragment.id,
              'phrase-wrong': selectedFragment?.id === fragment.id && !fragment.isError,
              'phrase-right': hasSubmitted && answerCorrect && fragment.isError
            }"
            type="button"
            :disabled="hasSubmitted"
            @click="selectFragment(fragment, recordFirstTryMiss)"
          >
            {{ fragment.text }}
          </button>
        </div>
        <p v-if="phraseMessage" class="inline-feedback incorrect">{{ phraseMessage }}</p>

        <div v-if="selectedFragment?.isError && !hasSubmitted" class="replacement-panel">
          <p class="instruction">Välj en korrekt ersättning:</p>
          <button
            v-for="option in task.replacements"
            :key="option.id"
            class="answer-option"
            type="button"
            @click="chooseReplacement(option, submit)"
          >
            {{ option.text }}
          </button>
        </div>

        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <template v-if="answerCorrect">
            <strong>Rättad mening</strong>
            <p class="corrected-sentence">{{ task.correction }}</p>
            <p>{{ task.explanation }}</p>
          </template>
          <template v-else>
            <p>Den valda ersättningen stämmer inte. Försök igen.</p>
            <p v-if="task.wrongExplanation">{{ task.wrongExplanation }}</p>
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
import { findErrorTasks } from '../data/extraExercises.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...findErrorTasks, ...createRecommendedTaskSets().findErrorTasks];
const selectedFragment = ref(null);
const phraseMessage = ref('');

function selectFragment(fragment, recordFirstTryMiss) {
  selectedFragment.value = fragment;
  if (!fragment.isError) {
    phraseMessage.value = 'Inte den frasen. Leta efter påståendet som feltolkar resultatet.';
    recordFirstTryMiss();
    return;
  }
  phraseMessage.value = '';
}

function chooseReplacement(option, submit) {
  submit(Boolean(option.correct));
}

function retry(tryAgain) {
  tryAgain();
}

function goNext(nextQuestion) {
  selectedFragment.value = null;
  phraseMessage.value = '';
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .85rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.instruction { margin: 0; color: #758096; font-size: .85rem; font-weight: 650; }
.sentence { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem; padding: 1rem; border: 1px solid #e6e9f1; border-radius: 14px; background: #fafbfe; color: #293348; font-size: 1.05rem; line-height: 1.8; }
.phrase { padding: .08rem .18rem; border: 0; border-radius: 5px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.phrase:hover, .phrase-selected { background: #eeeaff; color: #5145b8; }
.phrase-wrong { background: #fdeceb; color: #a44c48; text-decoration: underline wavy; text-decoration-color: #d37870; }
.phrase-right { background: #e5f5e9; color: #347248; }
.inline-feedback { font-size: .86rem; font-weight: 700; }
.incorrect { color: #a44c48; }
.replacement-panel { display: grid; gap: .55rem; margin-top: .2rem; }
.answer-option { width: 100%; padding: .8rem .9rem; border: 1px solid #e2e5ef; border-radius: 11px; background: #fff; color: #39445a; font: inherit; font-size: .88rem; line-height: 1.5; text-align: left; cursor: pointer; }
.answer-option:hover { border-color: #9289e6; background: #f7f6ff; }
.answer-feedback { padding: 1rem; border-radius: 12px; font-size: .88rem; line-height: 1.6; }
.answer-feedback p { margin: .4rem 0 0; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; }
.corrected-sentence { font-weight: 750; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
</style>
