<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Övning</p>
      <h1>Quiz</h1>
      <p>Träna på begreppen från kursmaterialet och boken.</p>
    </header>

    <div class="filter-card">
      <div class="filter-heading">
        <div>
          <p class="eyebrow">Inställningar</p>
          <h2>Välj ditt fokus</h2>
        </div>
        <span class="term-count">{{ filteredTerms.length }} begrepp</span>
      </div>
      <div class="filter-controls">
        <label class="filter-field">
          Område
          <select v-model="selectedCategory" @change="onCategoryChange">
            <option value="all">Alla områden</option>
            <option v-for="category in studyCategories" :key="category.name" :value="category.name">
              {{ category.name }}
            </option>
          </select>
        </label>
        <label class="filter-field">
          Underkategori
          <select v-model="selectedSubcategory" @change="resetQuiz">
            <option value="all">Alla underkategorier</option>
            <option v-for="subcategory in subcategories" :key="subcategory.id" :value="subcategory.id">
              {{ selectedCategory === 'all' ? `${subcategory.category} · ${subcategory.name}` : subcategory.name }}
            </option>
          </select>
        </label>
        <button v-if="!quizStarted" class="primary-btn" :disabled="filteredTerms.length === 0" @click="startQuiz">
          Starta quiz <span aria-hidden="true">→</span>
        </button>
        <button v-else class="text-btn" @click="resetQuiz">Ändra urval</button>
      </div>
    </div>

    <div v-if="!quizStarted" class="intro-card">
      <div class="intro-copy">
        <span class="hero-label">Lär genom att testa</span>
        <h2>Redo att testa dina kunskaper?</h2>
        <p>En definition i taget. Välj begreppet som passar bäst och se hur många du kan.</p>
      </div>
      <div class="hero-number">
        <strong>{{ filteredTerms.length }}</strong>
        <span>begrepp<br>att öva på</span>
      </div>
    </div>

    <div v-else-if="showResults" class="quiz-card result-card">
      <p class="eyebrow">Klart!</p>
      <h2>Ditt resultat</h2>
      <div class="result-score">{{ correctAnswers }}<span> / {{ questions.length }}</span></div>
      <p class="muted">{{ Math.round((correctAnswers / questions.length) * 100) }} % rätt</p>
      <button class="primary-btn" @click="startQuiz">Gör om quizet</button>
    </div>

    <article v-else-if="currentQuestion" class="quiz-card">
      <div class="question-meta">
        <span>Fråga {{ currentIndex + 1 }} av {{ questions.length }}</span>
        <span>{{ correctAnswers }} rätt hittills</span>
      </div>
      <div class="progress-track"><div class="progress-fill" :style="{ width: progress + '%' }"></div></div>

      <p class="question-label">Vilket begrepp beskrivs?</p>
      <h2 class="definition">{{ currentQuestion.definition }}</h2>

      <div class="options">
        <button
          v-for="option in currentQuestion.options"
          :key="option.id"
          class="option"
          :class="{
            correct: hasAnswered && option.id === currentQuestion.id,
            incorrect: hasAnswered && option.id === selectedOptionId && option.id !== currentQuestion.id,
          }"
          :disabled="hasAnswered"
          @click="answer(option)"
        >
          {{ option.term }}
        </button>
      </div>

      <p v-if="hasAnswered" class="answer-feedback" :class="{ success: selectedOptionId === currentQuestion.id }">
        {{ selectedOptionId === currentQuestion.id ? 'Rätt svar!' : `Rätt svar: ${currentQuestion.term}` }}
      </p>
      <button class="primary-btn next-btn" :disabled="!hasAnswered" @click="nextQuestion">
        {{ currentIndex === questions.length - 1 ? 'Visa resultat' : 'Nästa fråga' }}
      </button>
    </article>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { filterStudyTerms, getSubcategories, studyCategories } from '../data/studyData.js';

const selectedCategory = ref('all');
const selectedSubcategory = ref('all');
const questions = ref([]);
const currentIndex = ref(0);
const correctAnswers = ref(0);
const selectedOptionId = ref(null);
const hasAnswered = ref(false);
const quizStarted = ref(false);
const showResults = ref(false);

const subcategories = computed(() => getSubcategories(selectedCategory.value));
const filteredTerms = computed(() => filterStudyTerms(selectedCategory.value, selectedSubcategory.value));
const currentQuestion = computed(() => questions.value[currentIndex.value]);
const progress = computed(() => questions.value.length ? ((currentIndex.value + 1) / questions.value.length) * 100 : 0);

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function resetQuiz() {
  questions.value = [];
  currentIndex.value = 0;
  correctAnswers.value = 0;
  selectedOptionId.value = null;
  hasAnswered.value = false;
  quizStarted.value = false;
  showResults.value = false;
}

function onCategoryChange() {
  selectedSubcategory.value = 'all';
  resetQuiz();
}

function startQuiz() {
  const terms = shuffle(filteredTerms.value);
  questions.value = terms.map(term => {
    const distractors = shuffle(filteredTerms.value.filter(candidate => candidate.id !== term.id))
      .slice(0, 3)
      .map(candidate => ({ id: candidate.id, term: candidate.term }));

    return {
      ...term,
      options: shuffle([{ id: term.id, term: term.term }, ...distractors]),
    };
  });
  currentIndex.value = 0;
  correctAnswers.value = 0;
  selectedOptionId.value = null;
  hasAnswered.value = false;
  quizStarted.value = true;
  showResults.value = false;
}

function answer(option) {
  if (hasAnswered.value) return;
  selectedOptionId.value = option.id;
  hasAnswered.value = true;
  if (option.id === currentQuestion.value.id) correctAnswers.value++;
}

function nextQuestion() {
  if (currentIndex.value === questions.value.length - 1) {
    showResults.value = true;
    return;
  }
  currentIndex.value++;
  selectedOptionId.value = null;
  hasAnswered.value = false;
}
</script>

<style scoped>
.page-shell {
  width: min(960px, 100%);
  margin: 0 auto;
  color: #172033;
  text-align: left;
}

.page-heading {
  margin: 0 0 1.8rem;
}

.eyebrow {
  margin: 0 0 .45rem;
  color: #6558d9;
  font-size: .74rem;
  font-weight: 800;
  letter-spacing: .14em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #172033;
  font-size: clamp(2.15rem, 5vw, 3.25rem);
  font-weight: 750;
  letter-spacing: -.055em;
  line-height: 1.08;
}

.page-heading > p:last-child,
.muted {
  margin: .7rem 0 0;
  color: #758096;
  font-size: 1rem;
}

.filter-card,
.quiz-card,
.intro-card {
  border: 1px solid #e7eaf2;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 16px 42px rgba(32, 39, 67, .065);
}

.filter-card {
  padding: 1.35rem;
  margin-bottom: 1.1rem;
}

.filter-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.filter-heading .eyebrow {
  margin-bottom: .25rem;
  font-size: .67rem;
}

.filter-heading h2 {
  margin: 0;
  color: #222b40;
  font-size: 1.05rem;
  font-weight: 750;
}

.term-count {
  padding: .45rem .7rem;
  border: 1px solid #e8e7fb;
  border-radius: 999px;
  background: #f6f5ff;
  color: #6258bd;
  font-size: .78rem;
  font-weight: 700;
  white-space: nowrap;
}

.filter-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: .8rem;
}

.filter-field {
  display: grid;
  min-width: 0;
  gap: .4rem;
  color: #606b81;
  font-size: .76rem;
  font-weight: 700;
}

select {
  width: 100%;
  min-height: 46px;
  padding: 0 .85rem;
  border: 1px solid #e0e4ed;
  border-radius: 11px;
  outline: none;
  background: #fff;
  color: #293348;
  font: inherit;
  font-size: .86rem;
  transition: border-color .16s ease, box-shadow .16s ease;
}

select:focus {
  border-color: #9289e6;
  box-shadow: 0 0 0 3px rgba(101, 88, 217, .12);
}

.primary-btn,
.text-btn {
  display: inline-flex;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  gap: .55rem;
  padding: 0 1.15rem;
  border: 0;
  border-radius: 11px;
  font: inherit;
  font-size: .86rem;
  font-weight: 750;
  cursor: pointer;
  white-space: nowrap;
  transition: transform .16s ease, background .16s ease, box-shadow .16s ease;
}

.primary-btn {
  background: #6558d9;
  box-shadow: 0 6px 14px rgba(101, 88, 217, .2);
  color: #fff;
}

.primary-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background: #5348c3;
  box-shadow: 0 8px 18px rgba(101, 88, 217, .25);
}

.primary-btn:disabled {
  opacity: .5;
  cursor: not-allowed;
}

.text-btn {
  background: #f1f0ff;
  color: #5145b8;
}

.intro-card {
  display: flex;
  min-height: 280px;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  overflow: hidden;
  padding: clamp(1.5rem, 5vw, 3.5rem);
  background:
    radial-gradient(circle at 88% 20%, rgba(255,255,255,.17), transparent 25%),
    linear-gradient(118deg, #282452 0%, #5145a4 55%, #766be0 100%);
  color: #fff;
}

.intro-copy {
  max-width: 570px;
}

.hero-label {
  display: inline-flex;
  margin-bottom: 1rem;
  padding: .4rem .65rem;
  border: 1px solid rgba(255,255,255,.25);
  border-radius: 999px;
  color: #e3e0ff;
  font-size: .7rem;
  font-weight: 750;
  letter-spacing: .1em;
  text-transform: uppercase;
}

.intro-card h2 {
  margin: 0;
  color: #fff;
  font-size: clamp(1.55rem, 3.8vw, 2.4rem);
  font-weight: 750;
  letter-spacing: -.04em;
  line-height: 1.15;
}

.intro-card p {
  max-width: 490px;
  margin: .8rem 0 0;
  color: rgba(255,255,255,.76);
  font-size: .98rem;
  line-height: 1.65;
}

.hero-number {
  display: grid;
  width: 142px;
  height: 142px;
  flex: 0 0 142px;
  align-content: center;
  justify-items: center;
  border: 1px solid rgba(255,255,255,.27);
  border-radius: 50%;
  background: rgba(255,255,255,.1);
  box-shadow: inset 0 0 0 9px rgba(255,255,255,.035);
  text-align: center;
}

.hero-number strong {
  color: #fff;
  font-size: 2.4rem;
  font-weight: 800;
  letter-spacing: -.06em;
  line-height: 1;
}

.hero-number span {
  margin-top: .5rem;
  color: rgba(255,255,255,.75);
  font-size: .72rem;
  line-height: 1.35;
}

.quiz-card {
  padding: clamp(1.25rem, 4vw, 2.5rem);
}

.question-meta {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  color: #758096;
  font-size: .8rem;
  font-weight: 650;
}

.progress-track {
  height: 7px;
  margin: .75rem 0 2rem;
  overflow: hidden;
  border-radius: 99px;
  background: #eff0f5;
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #6558d9, #9d93ff);
  transition: width .25s ease;
}

.question-label {
  margin: 0 0 .65rem;
  color: #6558d9;
  font-size: .77rem;
  font-weight: 800;
  letter-spacing: .08em;
  text-transform: uppercase;
}

.definition {
  max-width: 790px;
  margin: 0 0 1.5rem;
  color: #202a3f;
  font-size: clamp(1.2rem, 3vw, 1.65rem);
  font-weight: 650;
  letter-spacing: -.02em;
  line-height: 1.5;
}

.options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: .7rem;
}

.option {
  min-height: 64px;
  padding: .9rem 1rem;
  border: 1px solid #e2e6ef;
  border-radius: 13px;
  background: #fff;
  color: #293348;
  font: inherit;
  font-size: .9rem;
  font-weight: 650;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, background .15s ease, transform .15s ease;
}

.option:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: #aaa3ec;
  background: #faf9ff;
}

.option:disabled { cursor: default; }
.option.correct { border-color: #7ac79a; background: #edf9f1; color: #22653d; }
.option.incorrect { border-color: #e49a9a; background: #fff2f2; color: #9e3e3e; }
.answer-feedback { margin: 1rem 0 0; color: #a94343; font-size: .9rem; font-weight: 700; }
.answer-feedback.success { color: #26804b; }
.next-btn { display: flex; min-width: 150px; margin: 1.25rem 0 0 auto; }
.result-card { display: grid; min-height: 340px; align-content: center; justify-items: center; text-align: center; }
.result-card h2 { margin: .2rem 0; color: #202a3f; font-size: 1.6rem; }
.result-score { margin-top: .5rem; color: #6558d9; font-size: 3.5rem; font-weight: 800; letter-spacing: -.06em; }
.result-score span { color: #a0a6b4; font-size: 1.5rem; font-weight: 600; }
.result-card .muted { margin: .2rem 0 0; }
.result-card .primary-btn { margin-top: 1.5rem; }

@media (max-width: 680px) {
  .filter-controls { grid-template-columns: 1fr; }
  .filter-controls .primary-btn,
  .filter-controls .text-btn { width: 100%; }
  .intro-card { min-height: 260px; gap: 1rem; padding: 1.5rem; }
  .hero-number { width: 100px; height: 100px; flex-basis: 100px; }
  .hero-number strong { font-size: 1.9rem; }
  .hero-number span { font-size: .65rem; }
  .options { grid-template-columns: 1fr; }
  .question-meta { font-size: .75rem; }
}

@media (max-width: 430px) {
  .intro-card { align-items: flex-start; flex-direction: column; }
  .hero-number { width: 85px; height: 85px; flex-basis: 85px; }
  .hero-number span { display: none; }
}
</style>
