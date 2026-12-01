<template>
  <section class="exercise-session">
    <header class="session-heading">
      <p class="eyebrow">{{ title }}</p>
      <h2>{{ description }}</h2>
    </header>

    <section v-if="isComplete" class="session-results" aria-live="polite">
      <p class="eyebrow">Omgång klar</p>
      <h3>{{ reviewMode ? 'Repetitionen är klar' : 'Bra jobbat!' }}</h3>
      <p class="result-score">
        {{ questions.length - firstTryWrongIds.length }} av {{ questions.length }} rätt på första försöket
      </p>
      <p v-if="firstTryWrongIds.length" class="result-note">
        Repetera uppgifterna du missade, eller starta en ny omgång.
      </p>
      <div class="result-actions">
        <button v-if="firstTryWrongIds.length" class="secondary-btn" @click="retryMissed">
          Repetera {{ firstTryWrongIds.length }} missade
        </button>
        <button class="primary-btn" @click="startOver">Börja om med alla uppgifter</button>
      </div>
    </section>

    <template v-else-if="currentTask">
      <div class="question-meta">
        <span>Fråga {{ currentIndex + 1 }} av {{ questions.length }}</span>
        <span v-if="reviewMode" class="review-label">Repetition av missade</span>
      </div>
      <div class="progress-track" role="progressbar" :aria-valuenow="currentIndex + 1" :aria-valuemax="questions.length">
        <div class="progress-fill" :style="{ width: `${((currentIndex + 1) / questions.length) * 100}%` }"></div>
      </div>
      <slot
        :task="currentTask"
        :question-number="currentIndex + 1"
        :question-count="questions.length"
        :has-submitted="hasSubmitted"
        :answer-correct="answerCorrect"
        :submit="submit"
        :try-again="tryAgain"
        :next-question="nextQuestion"
        :record-first-try-miss="recordFirstTryMiss"
      />
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { shuffleExerciseTaskOptions } from '../data/extraExercises.js';

const props = defineProps({
  title: { type: String, required: true },
  description: { type: String, required: true },
  tasks: { type: Array, required: true },
});

function shuffle(items) {
  const remaining = [...items];
  for (let index = remaining.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [remaining[index], remaining[swapIndex]] = [remaining[swapIndex], remaining[index]];
  }
  const ordered = [];
  while (remaining.length) {
    const previous = ordered.at(-1);
    const previousObjective = previous?.objective ?? previous?.id;
    const nextIndex = remaining.findIndex(task => (task.objective ?? task.id) !== previousObjective);
    ordered.push(remaining.splice(nextIndex === -1 ? 0 : nextIndex, 1)[0]);
  }
  return ordered;
}

function prepareRoundTasks(tasks) {
  return tasks.map(task => shuffleExerciseTaskOptions(task));
}

const currentRoundTasks = ref(prepareRoundTasks(props.tasks));
const questions = ref(shuffle(currentRoundTasks.value));
const currentIndex = ref(0);
const hasSubmitted = ref(false);
const answerCorrect = ref(false);
const isComplete = ref(false);
const reviewMode = ref(false);
const firstTryWrongIds = ref([]);
const firstTryRecordedIds = ref([]);
const currentTask = computed(() => questions.value[currentIndex.value]);

function recordFirstTryMiss() {
  const taskId = currentTask.value?.id;
  if (!taskId || firstTryRecordedIds.value.includes(taskId)) return;
  firstTryRecordedIds.value.push(taskId);
  firstTryWrongIds.value.push(taskId);
}

function submit(isCorrect) {
  if (hasSubmitted.value || !currentTask.value) return;
  if (!firstTryRecordedIds.value.includes(currentTask.value.id)) {
    firstTryRecordedIds.value.push(currentTask.value.id);
    if (!isCorrect) firstTryWrongIds.value.push(currentTask.value.id);
  }
  answerCorrect.value = Boolean(isCorrect);
  hasSubmitted.value = true;
}

function tryAgain() {
  if (!hasSubmitted.value || answerCorrect.value) return;
  hasSubmitted.value = false;
  answerCorrect.value = false;
}

function nextQuestion() {
  if (!hasSubmitted.value || !answerCorrect.value) return;
  if (currentIndex.value === questions.value.length - 1) {
    isComplete.value = true;
    return;
  }
  currentIndex.value++;
  hasSubmitted.value = false;
  answerCorrect.value = false;
}

function startOver() {
  currentRoundTasks.value = prepareRoundTasks(props.tasks);
  questions.value = shuffle(currentRoundTasks.value);
  currentIndex.value = 0;
  hasSubmitted.value = false;
  answerCorrect.value = false;
  isComplete.value = false;
  reviewMode.value = false;
  firstTryWrongIds.value = [];
  firstTryRecordedIds.value = [];
}

function retryMissed() {
  const missedTasks = currentRoundTasks.value.filter(task => firstTryWrongIds.value.includes(task.id));
  if (!missedTasks.length) return;
  currentRoundTasks.value = prepareRoundTasks(missedTasks);
  questions.value = shuffle(currentRoundTasks.value);
  currentIndex.value = 0;
  hasSubmitted.value = false;
  answerCorrect.value = false;
  isComplete.value = false;
  reviewMode.value = true;
  firstTryWrongIds.value = [];
  firstTryRecordedIds.value = [];
}
</script>

<style scoped>
.exercise-session { width: 100%; padding: clamp(1rem, 3vw, 1.6rem); border: 1px solid #e7eaf2; border-radius: 22px; background: #fff; box-shadow: 0 16px 42px rgba(32, 39, 67, .065); color: #172033; text-align: left; }
.session-heading { margin-bottom: 1.1rem; }
.eyebrow { margin: 0 0 .35rem; color: #6558d9; font-size: .72rem; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.session-heading h2 { margin: 0; color: #222b40; font-size: clamp(1.05rem, 2.5vw, 1.35rem); line-height: 1.35; }
.question-meta { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .55rem; color: #758096; font-size: .8rem; font-weight: 700; }
.review-label { color: #5145b8; }
.progress-track { height: 7px; margin-bottom: 1.25rem; overflow: hidden; border-radius: 999px; background: #eeedf8; }
.progress-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #6558d9, #968be9); transition: width .2s ease; }
.session-results { padding: clamp(1rem, 4vw, 2rem); border: 1px solid #e7eaf2; border-radius: 16px; background: #fbfbfe; text-align: center; }
.session-results h3 { margin: 0; color: #222b40; font-size: 1.5rem; }
.result-score { margin: .8rem 0 0; color: #5145b8; font-size: 1.15rem; font-weight: 800; }
.result-note { margin: .55rem 0 0; color: #758096; font-size: .9rem; }
.result-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: .65rem; margin-top: 1.2rem; }
.primary-btn, .secondary-btn { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; padding: 0 1rem; border: 0; border-radius: 11px; font: inherit; font-size: .84rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.secondary-btn { border: 1px solid #dfe2ec; background: #fff; color: #465168; }
@media (max-width: 560px) {
  .question-meta { align-items: flex-start; }
  .result-actions { flex-direction: column; }
}
</style>
