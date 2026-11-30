<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Övningstenta</p>
      <h1>Tentagenerator</h1>
      <p>Skapa en ny tenta med frågor och data som varierar mellan försöken.</p>
    </header>

    <section v-if="screen === 'start'" class="intro-card">
      <div class="intro-copy">
        <span class="hero-label">Statistik · 30 poäng</span>
        <h2>Träna på en ny tenta</h2>
        <p>15 kryssfrågor och 3 längre uppgifter. Du får facit och återkoppling efter inlämning.</p>
        <p class="privacy-note">Dina skriftliga svar skickas till Google Gemini för återkoppling.</p>
      </div>
      <div class="hero-number" aria-label="15 kryssfrågor, 3 längre uppgifter">
        <strong>15 + 3</strong>
        <span>frågor<br>30 poäng</span>
      </div>
      <div class="start-actions">
        <button class="primary-btn" :disabled="busy === 'generating'" @click="generateNewExam">
          {{ busy === 'generating' ? 'Genererar tenta…' : pendingGenerationKey ? 'Hämta tentan' : 'Generera ny tenta' }}
        </button>
        <button
          v-if="savedAttempt?.phase === 'in_progress'"
          class="secondary-btn"
          @click="continueSavedExam"
        >
          Fortsätt tentan
        </button>
        <button
          v-if="savedAttempt?.phase === 'submission_pending'"
          class="secondary-btn"
          @click="continueSavedExam"
        >
          Fortsätt inlämningen
        </button>
        <button
          v-if="savedAttempt?.result"
          class="secondary-btn"
          @click="openSavedResult"
        >
          Visa senaste resultatet
        </button>
      </div>
    </section>

    <div v-if="healthMessage" class="notice" role="status">{{ healthMessage }}</div>
    <div v-if="storageMessage" class="notice error-notice" role="alert">{{ storageMessage }}</div>
    <div v-if="errorMessage" class="notice error-notice" role="alert">{{ errorMessage }}</div>

    <section v-if="screen === 'exam' && currentQuestion" class="exam-card">
      <div class="exam-overview">
        <div>
          <p class="eyebrow">{{ currentQuestion.kind === 'multipleChoice' ? 'Del A · Kryssfråga' : 'Del B · Längre uppgift' }}</p>
          <h2>Fråga {{ currentIndex + 1 }} av {{ questionSequence.length }}</h2>
        </div>
        <strong class="remaining-count">{{ remainingQuestions }} frågor återstår</strong>
      </div>
      <div class="progress-track" role="progressbar" :aria-valuenow="currentIndex + 1" :aria-valuemax="questionSequence.length">
        <div class="progress-fill" :style="{ width: `${((currentIndex + 1) / questionSequence.length) * 100}%` }"></div>
      </div>
      <nav class="question-index" aria-label="Gå till fråga">
        <button
          v-for="(question, index) in questionSequence"
          :key="question.id"
          type="button"
          :aria-label="`Fråga ${index + 1}${isQuestionAnswered(question) ? ', besvarad' : ', obesvarad'}`"
          :aria-current="index === currentIndex ? 'step' : undefined"
          :class="{ current: index === currentIndex, answered: isQuestionAnswered(question) }"
          @click="currentIndex = index"
        >
          {{ index + 1 }}
        </button>
      </nav>

      <article class="question-body">
        <template v-if="currentQuestion.kind === 'multipleChoice'">
          <p class="scenario">{{ currentQuestion.scenario }}</p>
          <dl v-if="currentQuestion.data.length" class="data-list">
            <div v-for="row in currentQuestion.data" :key="row.label">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }} {{ row.unit }}</dd>
            </div>
          </dl>
          <RMaterialBlock :material="currentQuestion.rMaterial" />
          <h3 class="question-prompt">{{ currentQuestion.prompt }}</h3>
          <fieldset class="answer-options">
            <legend>Välj ett svar · 1 poäng</legend>
            <label
              v-for="option in currentQuestion.options"
              :key="option.id"
              class="answer-option"
              :class="{ selected: selectedChoice(currentQuestion.id) === option.id }"
            >
              <input
                v-model="savedAttempt.answers.multipleChoice[currentQuestion.id]"
                type="radio"
                :name="currentQuestion.id"
                :value="option.id"
                :disabled="!canEditAnswers"
              >
              <span>{{ option.text }}</span>
            </label>
          </fieldset>
        </template>

        <template v-else>
          <p class="scenario">{{ currentQuestion.scenario }}</p>
          <dl v-if="currentQuestion.data.length" class="data-list">
            <div v-for="row in currentQuestion.data" :key="row.label">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }} {{ row.unit }}</dd>
            </div>
          </dl>
          <RMaterialBlock :material="currentQuestion.rMaterial" />
          <div class="subparts">
            <section v-for="part in currentQuestion.subparts" :key="part.id" class="subpart">
              <label class="subpart-prompt" :for="`answer-${currentQuestion.id}-${part.id}`">
                <span class="part-label">{{ part.label }})</span>
                <span>{{ part.prompt }}</span>
                <span class="part-points">{{ part.points }} p</span>
              </label>
              <input
                v-if="part.responseType === 'number'"
                :id="`answer-${currentQuestion.id}-${part.id}`"
                v-model="savedAttempt.answers.longTasks[currentQuestion.id][part.id]"
                class="text-answer number-answer"
                type="text"
                inputmode="decimal"
                autocomplete="off"
                :placeholder="part.unit ? `Svar i ${part.unit}` : 'Ditt svar'"
                :disabled="!canEditAnswers"
              >
              <textarea
                v-else
                :id="`answer-${currentQuestion.id}-${part.id}`"
                v-model="savedAttempt.answers.longTasks[currentQuestion.id][part.id]"
                class="text-answer"
                rows="3"
                placeholder="Skriv din motivering"
                :disabled="!canEditAnswers"
              />
            </section>
          </div>
        </template>
      </article>

      <p v-if="savedAttempt.phase === 'submission_pending'" class="notice error-notice" role="alert">
        Inlämningen kan ha tagits emot. Svaren är låsta för att undvika att de ändras efter inlämning.
        Försök hämta rättningen igen.
      </p>
      <div v-if="confirmUnanswered" class="confirm-card" role="alertdialog" aria-labelledby="unanswered-title">
        <h3 id="unanswered-title">Det finns {{ remainingQuestions }} obesvarade frågor</h3>
        <p>Vill du gå tillbaka och svara eller lämna in tentan ändå?</p>
        <div class="button-row">
          <button class="secondary-btn" @click="confirmUnanswered = false">Gå tillbaka</button>
          <button class="primary-btn" :disabled="Boolean(busy)" @click="submitAnswers">
            Lämna in ändå
          </button>
        </div>
      </div>

      <div class="exam-controls">
        <button class="secondary-btn" :disabled="currentIndex === 0" @click="currentIndex--">← Föregående</button>
        <button
          v-if="currentIndex < questionSequence.length - 1"
          class="secondary-btn"
          @click="currentIndex++"
        >
          Nästa →
        </button>
        <button
          v-if="savedAttempt.phase === 'submission_pending'"
          class="primary-btn"
          :disabled="Boolean(busy)"
          @click="submitAnswers"
        >
          {{ busy === 'submitting' ? 'Hämtar rättning…' : 'Försök hämta rättning' }}
        </button>
        <button
          v-else-if="currentIndex === questionSequence.length - 1"
          class="primary-btn"
          :disabled="Boolean(busy)"
          @click="requestSubmission"
        >
          {{ busy === 'submitting' ? 'Lämnar in…' : 'Lämna in tenta' }}
        </button>
      </div>
    </section>

    <section v-if="screen === 'result' && savedAttempt?.result" class="result-section">
      <article class="result-summary">
        <p class="eyebrow">{{ savedAttempt.phase === 'grading_pending' ? 'Delvis rättad' : 'Tentan är rättad' }}</p>
        <h2>Resultat</h2>
        <p class="result-score">
          {{ savedAttempt.result.gradedPoints }}
          <span>/ 30 poäng</span>
        </p>
        <p v-if="savedAttempt.result.pendingPoints" class="muted">
          {{ savedAttempt.result.pendingPoints }} poäng inväntar rättning av fritextsvar.
        </p>
        <p v-else class="muted">Alla delar är rättade. Resultatet visar poäng och återkoppling per fråga.</p>
        <p v-if="savedAttempt.result.gradingMessage" class="notice error-notice" role="status">
          {{ savedAttempt.result.gradingMessage }}
        </p>
        <button
          v-if="savedAttempt.phase === 'grading_pending'"
          class="primary-btn"
          :disabled="busy === 'submitting'"
          @click="retryGrading"
        >
          {{ busy === 'submitting' ? 'Försöker rätta…' : 'Försök rätta fritextsvaren igen' }}
        </button>
      </article>

      <article class="review-card">
        <h3>Del A · Kryssfrågor</h3>
        <section v-for="(question, index) in savedAttempt.exam.multipleChoice" :key="question.id" class="review-item">
          <h4>{{ index + 1 }}. {{ question.prompt }}</h4>
          <RMaterialBlock :material="question.rMaterial" />
          <p v-if="resultForChoice(question.id)?.topic" class="topic-label">{{ resultForChoice(question.id)?.topic }}</p>
          <p><strong>Ditt svar:</strong> {{ selectedOptionText(question, resultForChoice(question.id)?.studentAnswer) }}</p>
          <p><strong>Rätt svar:</strong> {{ selectedOptionText(question, resultForChoice(question.id)?.correctOptionId) }}</p>
          <p class="points-line">{{ resultForChoice(question.id)?.points ?? 0 }} / 1 poäng</p>
          <p>{{ resultForChoice(question.id)?.solution }}</p>
          <ul class="option-feedback">
            <li v-for="item in resultForChoice(question.id)?.optionFeedback ?? []" :key="item.id">
              <strong>{{ selectedOptionText(question, item.id) }}:</strong> {{ item.why }}
            </li>
          </ul>
        </section>
      </article>

      <article class="review-card">
        <h3>Del B · Längre uppgifter</h3>
        <section v-for="(task, taskIndex) in savedAttempt.exam.longTasks" :key="task.id" class="review-item">
          <h4>{{ taskIndex + 1 }}. {{ resultForTask(task.id)?.topic ?? 'Längre uppgift' }}</h4>
          <p class="scenario">{{ task.scenario }}</p>
          <RMaterialBlock :material="task.rMaterial" />
          <section v-for="part in task.subparts" :key="part.id" class="review-part">
            <h5>{{ part.label }}) {{ part.prompt }}</h5>
            <p><strong>Ditt svar:</strong> {{ resultForPart(task.id, part.id)?.studentAnswer || 'Ej besvarad' }}</p>
            <p v-if="resultForPart(task.id, part.id)?.status === 'graded'">
              <strong>Facit:</strong> {{ resultForPart(task.id, part.id)?.correctAnswer ?? resultForPart(task.id, part.id)?.solution }}
            </p>
            <p class="points-line" v-if="resultForPart(task.id, part.id)?.status === 'graded'">
              {{ resultForPart(task.id, part.id)?.points }} / {{ part.points }} poäng
            </p>
            <p v-if="resultForPart(task.id, part.id)?.feedback">
              {{ resultForPart(task.id, part.id)?.feedback }}
            </p>
            <ul v-if="resultForPart(task.id, part.id)?.matchedCriteria?.length" class="criteria-list">
              <li v-for="criterion in resultForPart(task.id, part.id).matchedCriteria" :key="criterion.id">
                +{{ criterion.points }} p · {{ criterion.description }}
              </li>
            </ul>
            <p v-if="resultForPart(task.id, part.id)?.reasoning" class="muted">
              {{ resultForPart(task.id, part.id)?.reasoning }}
            </p>
            <p v-if="resultForPart(task.id, part.id)?.status === 'pending'" class="muted">
              Fritextsvaret väntar på rättning.
            </p>
            <p class="solution">{{ resultForPart(task.id, part.id)?.solution }}</p>
          </section>
        </section>
      </article>

      <button class="primary-btn new-exam-btn" :disabled="Boolean(busy)" @click="generateNewExam">
        Generera ny tenta
      </button>
    </section>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { ExamApiError, generateExam, getExamApiHealth, submitExam as submitExamRequest } from '../services/examApi.js';
import RMaterialBlock from '../components/RMaterialBlock.vue';

const STORAGE_KEY = 'ny-stat-exam-attempt-v1';

function hasOnlyKeys(value, allowedKeys) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => allowedKeys.includes(key));
}

function isRMaterial(material) {
  if (!hasOnlyKeys(material, ['code', 'output'])) return false;
  const hasCode = typeof material.code === 'string' && material.code.length > 0 && material.code.length <= 8000;
  const hasOutput = typeof material.output === 'string' && material.output.length > 0 && material.output.length <= 8000;
  return (material.code === undefined || hasCode) &&
    (material.output === undefined || hasOutput) &&
    (hasCode || hasOutput);
}

function isPublicExam(exam) {
  if (!exam || !Array.isArray(exam.multipleChoice) || exam.multipleChoice.length !== 15 ||
      !Array.isArray(exam.longTasks) || exam.longTasks.length !== 3 || exam.maxPoints !== 30 ||
      !hasOnlyKeys(exam, ['id', 'createdAt', 'maxPoints', 'multipleChoice', 'longTasks'])) return false;
  const allIds = [];
  for (const question of exam.multipleChoice) {
    if (!hasOnlyKeys(question, ['id', 'scenario', 'prompt', 'data', 'points', 'options', 'rMaterial']) ||
        ('rMaterial' in question && !isRMaterial(question.rMaterial))) return false;
    allIds.push(question.id);
    if (!Array.isArray(question.options) || question.options.length !== 4 ||
        question.options.some(option => !hasOnlyKeys(option, ['id', 'text']))) return false;
    if (new Set(question.options.map(option => option.id)).size !== 4 ||
        question.options.some(option => 'why' in option || 'value' in option)) return false;
  }
  for (const task of exam.longTasks) {
    if (!hasOnlyKeys(task, ['id', 'scenario', 'data', 'points', 'subparts', 'rMaterial']) ||
        ('rMaterial' in task && !isRMaterial(task.rMaterial))) return false;
    allIds.push(task.id);
    if (!Array.isArray(task.subparts) || task.subparts.length < 3 || task.subparts.length > 4 ||
        Math.abs(task.subparts.reduce((sum, part) => sum + part.points, 0) - 5) > 0.001) return false;
    for (const part of task.subparts) {
      if (!hasOnlyKeys(part, ['id', 'label', 'prompt', 'responseType', 'points', 'unit', 'decimals'])) return false;
      allIds.push(`${task.id}:${part.id}`);
    }
  }
  for (const item of [...exam.multipleChoice, ...exam.longTasks].flatMap(question => question.data)) {
    if (!hasOnlyKeys(item, ['label', 'value', 'unit'])) return false;
  }
  return new Set(allIds).size === allIds.length;
}

function loadSavedState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return { attempt: null, generationKey: '' };
    const parsed = JSON.parse(stored);
    if (parsed.attempt && (!parsed.attempt.attemptId || !isPublicExam(parsed.attempt.exam))) {
      throw new Error('Det sparade tentaförsöket saknar en giltig offentlig tenta.');
    }
    return {
      attempt: parsed.attempt ?? null,
      generationKey: typeof parsed.generationKey === 'string' ? parsed.generationKey : '',
      currentIndex: Number.isInteger(parsed.currentIndex) ? parsed.currentIndex : 0,
    };
  } catch (error) {
    return { attempt: null, generationKey: '', error: error instanceof Error ? error.message : 'Sparade tentadata kunde inte läsas.' };
  }
}

const initialState = loadSavedState();
const savedAttempt = ref(initialState.attempt);
const pendingGenerationKey = ref(initialState.generationKey);
const currentIndex = ref(initialState.currentIndex ?? 0);
const screen = ref(savedAttempt.value?.phase === 'grading_pending' || savedAttempt.value?.phase === 'submitted' ? 'result' : 'start');
const busy = ref('');
const errorMessage = ref('');
const healthMessage = ref('');
const storageMessage = ref(initialState.error ?? '');
const confirmUnanswered = ref(false);
const health = ref(null);

const questionSequence = computed(() => {
  const exam = savedAttempt.value?.exam;
  if (!exam) return [];
  return [
    ...exam.multipleChoice.map(question => ({ ...question, kind: 'multipleChoice' })),
    ...exam.longTasks.map(task => ({ ...task, kind: 'longTask' })),
  ];
});
const currentQuestion = computed(() => questionSequence.value[currentIndex.value]);
const answeredCount = computed(() => questionSequence.value.filter(isQuestionAnswered).length);
const remainingQuestions = computed(() => questionSequence.value.length - answeredCount.value);
const canEditAnswers = computed(() => savedAttempt.value?.phase === 'in_progress');

function isQuestionAnswered(question) {
  if (!savedAttempt.value || !question) return false;
  if (question.kind === 'multipleChoice') {
    return Boolean(savedAttempt.value.answers.multipleChoice[question.id]);
  }
  const partAnswers = savedAttempt.value.answers.longTasks[question.id] ?? {};
  return question.subparts.every(part => String(partAnswers[part.id] ?? '').trim().length > 0);
}

function persistLocalState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      attempt: savedAttempt.value,
      generationKey: pendingGenerationKey.value,
      currentIndex: currentIndex.value,
    }));
    storageMessage.value = '';
  } catch {
    storageMessage.value = 'Tentan kan inte sparas i den här webbläsaren. Lämna inte sidan innan du har lämnat in.';
  }
}

watch([savedAttempt, pendingGenerationKey, currentIndex], persistLocalState, { deep: true, flush: 'sync' });

function createAnswerState(exam) {
  return {
    multipleChoice: Object.fromEntries(exam.multipleChoice.map(question => [question.id, ''])),
    longTasks: Object.fromEntries(exam.longTasks.map(task => [
      task.id,
      Object.fromEntries(task.subparts.map(part => [part.id, ''])),
    ])),
  };
}

function errorText(error) {
  if (error instanceof ExamApiError) {
    if (error.code === 'GEMINI_NOT_CONFIGURED') {
      return 'Gemini-nyckeln saknas. Lägg GEMINI_API_KEY i projektets .env-fil och starta om backend.';
    }
    return error.message;
  }
  return 'Ett tekniskt fel uppstod. Kontrollera backendanslutningen och försök igen.';
}

async function loadHealth() {
  try {
    health.value = await getExamApiHealth();
    healthMessage.value = health.value.configured
      ? ''
      : 'Gemini-nyckeln saknas på backend. Lägg GEMINI_API_KEY i .env och starta om backend innan du genererar en tenta.';
  } catch (error) {
    health.value = null;
    healthMessage.value = errorText(error);
  }
}

onMounted(loadHealth);

async function generateNewExam() {
  if (busy.value) return;
  if (savedAttempt.value && !window.confirm('En ny tenta ersätter det sparade försöket i den här webbläsaren. Vill du fortsätta?')) return;
  errorMessage.value = '';
  busy.value = 'generating';
  const generationKey = pendingGenerationKey.value || crypto.randomUUID();
  pendingGenerationKey.value = generationKey;
  persistLocalState();
  try {
    const generated = await generateExam(generationKey);
    if (!isPublicExam(generated.exam)) {
      throw new Error('Tentabackenden returnerade inte en fullständig tenta utan facit.');
    }
    savedAttempt.value = {
      attemptId: generated.attemptId,
      exam: generated.exam,
      answers: createAnswerState(generated.exam),
      phase: 'in_progress',
      result: null,
    };
    pendingGenerationKey.value = '';
    currentIndex.value = 0;
    screen.value = 'exam';
    healthMessage.value = '';
  } catch (error) {
    errorMessage.value = errorText(error);
    if (error instanceof ExamApiError && error.code === 'GEMINI_NOT_CONFIGURED') {
      healthMessage.value = errorText(error);
    }
  } finally {
    busy.value = '';
    persistLocalState();
  }
}

function continueSavedExam() {
  if (!savedAttempt.value) return;
  if (savedAttempt.value.phase === 'submission_pending') {
    currentIndex.value = 0;
  }
  screen.value = 'exam';
  errorMessage.value = '';
}

function openSavedResult() {
  if (!savedAttempt.value?.result) return;
  screen.value = 'result';
}

function selectedChoice(questionId) {
  return savedAttempt.value?.answers.multipleChoice[questionId] ?? '';
}

function requestSubmission() {
  if (remainingQuestions.value > 0) {
    confirmUnanswered.value = true;
    return;
  }
  submitAnswers();
}

async function submitAnswers() {
  if (!savedAttempt.value || busy.value) return;
  confirmUnanswered.value = false;
  errorMessage.value = '';
  busy.value = 'submitting';
  const startingPhase = savedAttempt.value.phase;
  if (savedAttempt.value.phase === 'in_progress') {
    savedAttempt.value.phase = 'submission_pending';
    persistLocalState();
  }
  try {
    const response = await submitExamRequest(savedAttempt.value.attemptId, savedAttempt.value.answers);
    savedAttempt.value.result = response.result;
    savedAttempt.value.phase = response.status;
    screen.value = 'result';
  } catch (error) {
    savedAttempt.value.phase = startingPhase === 'grading_pending' ? 'grading_pending' : 'submission_pending';
    errorMessage.value = errorText(error);
  } finally {
    busy.value = '';
    persistLocalState();
  }
}

function retryGrading() {
  if (savedAttempt.value?.phase !== 'grading_pending') return;
  submitAnswers();
}

function resultForChoice(id) {
  return savedAttempt.value?.result?.multipleChoice.find(item => item.id === id);
}

function resultForTask(id) {
  return savedAttempt.value?.result?.longTasks.find(item => item.id === id);
}

function selectedOptionText(question, optionId) {
  return question.options.find(option => option.id === optionId)?.text ?? 'Ej besvarad';
}

function resultForPart(taskId, partId) {
  return savedAttempt.value?.result?.longTasks.find(task => task.id === taskId)
    ?.subparts.find(part => part.id === partId);
}
</script>

<style scoped>
.page-shell { width: min(960px, 100%); margin: 0 auto; color: #172033; text-align: left; }
.page-heading { margin: 0 0 1.6rem; }
.eyebrow { margin: 0 0 .45rem; color: #6558d9; font-size: .74rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.page-heading h1 { margin: 0; color: #222b40; font-size: clamp(1.7rem, 5vw, 2.4rem); }
.page-heading > p:last-child { margin-top: .55rem; color: #758096; line-height: 1.55; }
.intro-card { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 1.5rem; padding: clamp(1.2rem, 4vw, 2.2rem); border: 1px solid #e6e8f3; border-radius: 20px; background: linear-gradient(135deg, #fff, #f8f7ff); box-shadow: 0 14px 36px rgba(32, 39, 67, .06); }
.intro-copy { display: grid; gap: .75rem; }
.hero-label { color: #6558d9; font-size: .72rem; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; }
.intro-copy h2 { color: #222b40; font-size: clamp(1.25rem, 3vw, 1.8rem); }
.intro-copy p { color: #657187; line-height: 1.55; }
.privacy-note { font-size: .82rem; }
.hero-number { display: grid; min-width: 130px; min-height: 130px; place-content: center; gap: .25rem; border-radius: 50%; background: #eceafd; color: #5145b8; text-align: center; }
.hero-number strong { font-size: 1.65rem; }
.hero-number span { font-size: .78rem; line-height: 1.4; }
.start-actions { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: .65rem; }
.primary-btn, .secondary-btn { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; padding: .6rem 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .86rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:hover:not(:disabled) { background: #5145b8; }
.primary-btn:disabled { opacity: .55; cursor: wait; }
.secondary-btn { border: 1px solid #dfe2ec; background: #fff; color: #465168; }
.secondary-btn:hover:not(:disabled) { border-color: #9289e6; background: #f7f6ff; }
.secondary-btn:disabled { opacity: .45; cursor: not-allowed; }
.notice { margin: 1rem 0; padding: .8rem 1rem; border: 1px solid #e5e3fb; border-radius: 11px; background: #f8f7ff; color: #5145b8; font-size: .86rem; line-height: 1.5; }
.error-notice { border-color: #edc3c0; background: #fff7f6; color: #a44c48; }
.exam-card, .result-summary, .review-card { padding: clamp(1rem, 3vw, 1.6rem); border: 1px solid #e6e9f1; border-radius: 18px; background: #fff; box-shadow: 0 12px 32px rgba(32, 39, 67, .055); }
.exam-overview { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.exam-overview h2, .result-summary h2 { color: #222b40; font-size: 1.35rem; }
.remaining-count { padding: .45rem .7rem; border-radius: 999px; background: #f1efff; color: #5145b8; font-size: .78rem; white-space: nowrap; }
.progress-track { height: 7px; margin: 1rem 0; overflow: hidden; border-radius: 999px; background: #eeedf8; }
.progress-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #6558d9, #968be9); transition: width .2s ease; }
.question-index { display: flex; flex-wrap: wrap; gap: .35rem; margin-bottom: 1.4rem; }
.question-index button { width: 34px; height: 34px; border: 1px solid #e1e4ed; border-radius: 9px; background: #fff; color: #758096; font: inherit; font-size: .75rem; font-weight: 700; cursor: pointer; }
.question-index button.answered { border-color: #a9d8b3; background: #f1faf3; color: #347248; }
.question-index button.current { outline: 2px solid #6558d9; outline-offset: 1px; color: #5145b8; }
.question-body { display: grid; gap: .9rem; }
.topic-label { color: #6558d9; font-size: .76rem; font-weight: 800; }
.scenario { color: #465168; line-height: 1.6; white-space: pre-line; }
.data-list { display: grid; gap: .25rem; padding: .8rem 1rem; border: 1px solid #e6e9f1; border-radius: 11px; background: #fafbfe; }
.data-list div { display: flex; justify-content: space-between; gap: 1rem; padding: .2rem 0; }
.data-list dt { color: #758096; font-size: .81rem; }
.data-list dd { margin: 0; color: #293348; font-size: .83rem; font-weight: 750; text-align: right; }
.question-prompt { color: #293348; font-size: 1rem; line-height: 1.55; }
.answer-options { display: grid; gap: .55rem; border: 0; padding: 0; }
.answer-options legend { margin-bottom: .15rem; color: #606b81; font-size: .8rem; font-weight: 800; }
.answer-option { display: flex; align-items: flex-start; gap: .65rem; padding: .75rem .85rem; border: 1px solid #e1e4ed; border-radius: 11px; color: #465168; line-height: 1.5; cursor: pointer; }
.answer-option.selected { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.answer-option input { margin-top: .18rem; accent-color: #6558d9; }
.subparts { display: grid; gap: 1rem; }
.subpart { display: grid; gap: .45rem; padding: .85rem; border: 1px solid #e6e9f1; border-radius: 11px; }
.subpart-prompt { display: flex; align-items: flex-start; gap: .45rem; color: #293348; font-size: .9rem; font-weight: 700; line-height: 1.5; }
.part-label { color: #6558d9; }
.part-points { margin-left: auto; color: #758096; font-size: .75rem; white-space: nowrap; }
.text-answer { width: 100%; min-height: 44px; padding: .65rem .75rem; border: 1px solid #dfe2ec; border-radius: 9px; color: #293348; font: inherit; font-size: .9rem; line-height: 1.5; resize: vertical; }
.number-answer { max-width: 250px; resize: none; }
.text-answer:focus { outline: 3px solid rgba(101, 88, 217, .14); border-color: #9289e6; }
.text-answer:disabled { background: #f5f6fa; color: #69758a; }
.exam-controls, .button-row { display: flex; justify-content: space-between; gap: .6rem; margin-top: 1.2rem; }
.confirm-card { margin-top: 1.1rem; padding: 1rem; border: 1px solid #e7d5a5; border-radius: 12px; background: #fffcf4; }
.confirm-card h3 { margin-bottom: .35rem; color: #554621; font-size: 1rem; }
.confirm-card p { color: #706443; font-size: .88rem; line-height: 1.5; }
.result-section { display: grid; gap: 1rem; }
.result-summary { text-align: center; }
.result-score { margin: .55rem 0; color: #5145b8; font-size: 2rem; font-weight: 850; }
.result-score span { font-size: 1rem; font-weight: 700; }
.muted { color: #758096; font-size: .85rem; line-height: 1.5; }
.review-card > h3 { margin-bottom: .8rem; color: #293348; font-size: 1.1rem; }
.review-item { display: grid; gap: .42rem; padding: 1rem 0; border-top: 1px solid #eceef4; }
.review-item h4 { color: #293348; font-size: .93rem; line-height: 1.5; }
.review-item p, .review-part p { color: #59647a; font-size: .84rem; line-height: 1.55; white-space: pre-line; overflow-wrap: anywhere; }
.review-part { display: grid; gap: .4rem; margin-top: .45rem; padding: .8rem; border-radius: 10px; background: #fafbfe; }
.review-part h5 { color: #293348; font-size: .86rem; line-height: 1.5; }
.points-line { color: #5145b8 !important; font-weight: 800; }
.option-feedback, .criteria-list { display: grid; gap: .3rem; padding-left: 1.2rem; color: #59647a; font-size: .8rem; line-height: 1.5; }
.solution { padding-top: .4rem; border-top: 1px dashed #dfe2ec; }
.new-exam-btn { justify-self: center; }
@media (max-width: 600px) {
  .intro-card { grid-template-columns: minmax(0, 1fr); }
  .hero-number { display: none; }
  .exam-overview { flex-direction: column; }
  .exam-controls { flex-wrap: wrap; }
  .exam-controls button { flex: 1 1 42%; }
  .data-list div { align-items: flex-start; }
}
</style>
