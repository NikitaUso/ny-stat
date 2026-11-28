<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Övning</p>
      <h1>Para ihop</h1>
      <p>Matcha varje begrepp med rätt definition.</p>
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
          <select v-model="selectedSubcategory" @change="onSubcategoryChange">
            <option value="all">Alla underkategorier</option>
            <option v-for="subcategory in subcategories" :key="subcategory.id" :value="subcategory.id">
              {{ selectedCategory === 'all' ? `${subcategory.category} · ${subcategory.name}` : subcategory.name }}
            </option>
          </select>
        </label>
        <label class="filter-field">
          Antal kort
          <select v-model.number="cardCount" @change="resetRound">
            <option v-for="count in 6" :key="count" :value="count + 4" :disabled="count + 4 > filteredTerms.length">
              {{ count + 4 }} kort
            </option>
          </select>
        </label>
        <button v-if="!matches.length" class="primary-btn" :disabled="!canStart" @click="startRound">
          Starta övning <span aria-hidden="true">→</span>
        </button>
        <button v-else class="text-btn" @click="resetRound">Ändra urval</button>
      </div>
      <p v-if="filteredTerms.length < 5" class="availability-note">
        Det behövs minst 5 begrepp i urvalet för att starta.
      </p>
    </div>

    <div v-if="!matches.length" class="intro-card">
      <div class="intro-copy">
        <span class="hero-label">Träna på kopplingarna</span>
        <h2>Vilket begrepp hör till vilken definition?</h2>
        <p>Begrepp och definitioner blandas var för sig. Välj ett begrepp och klicka på en definition, eller dra begreppet dit.</p>
      </div>
      <div class="hero-number">
        <strong>{{ cardCount }}</strong>
        <span>kort i<br>varje runda</span>
      </div>
    </div>

    <section v-else class="exercise-card" aria-labelledby="exercise-title">
      <header class="exercise-heading">
        <div>
          <p class="eyebrow">Matcha korten</p>
          <h2 id="exercise-title">Placera begreppen vid rätt definition</h2>
        </div>
        <span class="round-count">
          {{ feedbackVisible ? `${correctCount} av ${matches.length} rätt` : `${assignedCount} av ${matches.length} placerade` }}
        </span>
      </header>

      <div class="exercise-controls">
        <label class="auto-check">
          <input v-model="autoCheck" type="checkbox">
          Autorätta
        </label>
        <div class="action-buttons">
          <button class="secondary-btn" :disabled="!assignedCount" @click="checkAnswers">Rätta</button>
          <button class="primary-btn" @click="startRound">Blanda om</button>
        </div>
      </div>

      <p v-if="selectedTerm" class="selection-hint" aria-live="polite">
        Valt begrepp: <strong>{{ selectedTerm.term }}</strong>. Välj en definition.
      </p>
      <p v-else class="instruction-hint">
        Klicka på ett begrepp och sedan på en definition, eller dra begreppet dit. Klicka på en placering för att ta bort den.
      </p>

      <div class="match-grid">
        <section class="term-column" aria-label="Begrepp att matcha">
          <h3>Begrepp</h3>
          <button
            v-for="term in availableTerms"
            :key="term.id"
            class="term-option"
            :class="{ 'term-selected': selectedTermId === term.id }"
            type="button"
            draggable="true"
            @click="selectTerm(term)"
            @dragstart="startDragging($event, term)"
          >
            <span>{{ term.term }}</span>
          </button>
          <p v-if="!availableTerms.length" class="empty-terms">Alla begrepp är placerade.</p>
        </section>

        <section class="definition-column" aria-label="Definitioner">
          <h3>Definitioner</h3>
          <article
            v-for="match in matches"
            :key="match.id"
            class="definition-row"
            :class="{
              'match-correct': feedbackVisible && match.assignedTermId === match.id,
              'match-incorrect': feedbackVisible && match.assignedTermId && match.assignedTermId !== match.id,
              'match-unanswered': feedbackVisible && !match.assignedTermId
            }"
          >
            <p>{{ match.definition }}</p>
            <button
              class="match-slot"
              :class="{ 'match-slot-filled': matchedTerm(match) }"
              type="button"
              aria-label="Placera eller ändra matchning"
              @click="handleDefinitionClick(match)"
              @dragover.prevent
              @drop.prevent="dropOnMatch($event, match)"
            >
              <span>{{ matchedTerm(match)?.term ?? 'Placera ett begrepp här' }}</span>
            </button>
          </article>
        </section>
      </div>

      <p v-if="feedbackVisible" class="feedback-message" aria-live="polite">
        {{ correctCount }} av {{ matches.length }} rätt.
        <span v-if="assignedCount < matches.length"> Matcha de återstående definitionerna också.</span>
      </p>
    </section>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { filterStudyTerms, getSubcategories, studyCategories } from '../data/studyData.js';

const selectedCategory = ref('all');
const selectedSubcategory = ref('all');
const cardCount = ref(5);
const terms = ref([]);
const matches = ref([]);
const selectedTermId = ref(null);
const autoCheck = ref(false);
const hasChecked = ref(false);

const subcategories = computed(() => getSubcategories(selectedCategory.value));
const filteredTerms = computed(() => filterStudyTerms(selectedCategory.value, selectedSubcategory.value));
const canStart = computed(() => filteredTerms.value.length >= cardCount.value);
const availableTerms = computed(() => terms.value.filter(term => !isPlaced(term.id)));
const selectedTerm = computed(() => terms.value.find(term => term.id === selectedTermId.value));
const assignedCount = computed(() => matches.value.filter(match => match.assignedTermId).length);
const correctCount = computed(() => matches.value.filter(match => match.assignedTermId === match.id).length);
const feedbackVisible = computed(() => autoCheck.value || hasChecked.value);

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function resetRound() {
  terms.value = [];
  matches.value = [];
  selectedTermId.value = null;
  hasChecked.value = false;
}

function onCategoryChange() {
  selectedSubcategory.value = 'all';
  resetRound();
  fitCardCount();
}

function onSubcategoryChange() {
  resetRound();
  fitCardCount();
}

function fitCardCount() {
  if (filteredTerms.value.length >= 5 && cardCount.value > filteredTerms.value.length) {
    cardCount.value = Math.min(10, filteredTerms.value.length);
  }
}

function startRound() {
  if (!canStart.value) return;

  const selectedItems = shuffle(filteredTerms.value).slice(0, cardCount.value);
  terms.value = shuffle(selectedItems.map(({ id, term }) => ({ id, term })));
  matches.value = shuffle(selectedItems).map(item => ({
    id: item.id,
    definition: item.definition,
    assignedTermId: null,
  }));
  selectedTermId.value = null;
  hasChecked.value = false;
}

function isPlaced(termId) {
  return matches.value.some(match => match.assignedTermId === termId);
}

function selectTerm(term) {
  selectedTermId.value = selectedTermId.value === term.id ? null : term.id;
}

function startDragging(event, term) {
  selectedTermId.value = term.id;
  event.dataTransfer?.setData('text/plain', term.id);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
}

function matchedTerm(match) {
  return terms.value.find(term => term.id === match.assignedTermId);
}

function handleDefinitionClick(match) {
  if (selectedTermId.value) {
    placeTerm(selectedTermId.value, match.id);
    return;
  }
  match.assignedTermId = null;
}

function dropOnMatch(event, match) {
  const termId = event.dataTransfer?.getData('text/plain') || selectedTermId.value;
  if (termId) placeTerm(termId, match.id);
}

function placeTerm(termId, matchId) {
  const targetMatch = matches.value.find(match => match.id === matchId);
  if (!targetMatch) return;

  if (targetMatch.assignedTermId === termId) {
    selectedTermId.value = null;
    return;
  }

  matches.value.forEach(match => {
    if (match.assignedTermId === termId) match.assignedTermId = null;
  });
  targetMatch.assignedTermId = termId;
  selectedTermId.value = null;
}

function checkAnswers() {
  if (!assignedCount.value) return;
  hasChecked.value = true;
}
</script>

<style scoped>
.page-shell { width: min(1040px, 100%); margin: 0 auto; color: #172033; text-align: left; }
.page-heading { margin: 0 0 1.8rem; }
.eyebrow { margin: 0 0 .45rem; color: #6558d9; font-size: .74rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; color: #172033; font-size: clamp(2.15rem, 5vw, 3.25rem); font-weight: 750; letter-spacing: -.055em; line-height: 1.08; }
.page-heading > p:last-child { margin: .7rem 0 0; color: #758096; font-size: 1rem; }
.filter-card, .intro-card, .exercise-card { border: 1px solid #e7eaf2; border-radius: 22px; background: #fff; box-shadow: 0 16px 42px rgba(32, 39, 67, .065); }
.filter-card { padding: 1.35rem; margin-bottom: 1.1rem; }
.filter-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.filter-heading .eyebrow { margin-bottom: .25rem; font-size: .67rem; }
.filter-heading h2 { margin: 0; color: #222b40; font-size: 1.05rem; font-weight: 750; }
.term-count, .round-count { padding: .45rem .7rem; border: 1px solid #e8e7fb; border-radius: 999px; background: #f6f5ff; color: #6258bd; font-size: .78rem; font-weight: 700; white-space: nowrap; }
.filter-controls { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(120px, .7fr) auto; align-items: end; gap: .8rem; }
.filter-field { display: grid; min-width: 0; gap: .4rem; color: #606b81; font-size: .76rem; font-weight: 700; }
select { width: 100%; min-height: 46px; padding: 0 .85rem; border: 1px solid #e0e4ed; border-radius: 11px; outline: none; background: #fff; color: #293348; font: inherit; font-size: .86rem; }
select:focus { border-color: #9289e6; box-shadow: 0 0 0 3px rgba(101, 88, 217, .12); }
.primary-btn, .text-btn, .secondary-btn { display: inline-flex; min-height: 46px; align-items: center; justify-content: center; gap: .55rem; padding: 0 1.15rem; border: 0; border-radius: 11px; font: inherit; font-size: .86rem; font-weight: 750; cursor: pointer; white-space: nowrap; transition: transform .16s ease, background .16s ease, box-shadow .16s ease; }
.primary-btn { background: #6558d9; box-shadow: 0 6px 14px rgba(101, 88, 217, .2); color: #fff; }
.primary-btn:hover:not(:disabled) { transform: translateY(-1px); background: #5348c3; }
.primary-btn:disabled, .secondary-btn:disabled { opacity: .45; cursor: not-allowed; }
.text-btn { background: #f1f0ff; color: #5145b8; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.secondary-btn:hover:not(:disabled) { border-color: #b7b1ee; color: #5145c0; }
.availability-note { margin: .85rem 0 0; color: #ad5a41; font-size: .82rem; }
.intro-card { display: flex; min-height: 280px; align-items: center; justify-content: space-between; gap: 2rem; overflow: hidden; padding: clamp(1.5rem, 5vw, 3.5rem); background: radial-gradient(circle at 88% 20%, rgba(255,255,255,.17), transparent 25%), linear-gradient(118deg, #282452 0%, #5145a4 55%, #766be0 100%); color: #fff; }
.intro-copy { max-width: 620px; }
.hero-label { display: inline-flex; margin-bottom: 1rem; padding: .4rem .65rem; border: 1px solid rgba(255,255,255,.25); border-radius: 999px; color: #e3e0ff; font-size: .7rem; font-weight: 750; letter-spacing: .1em; text-transform: uppercase; }
.intro-card h2 { margin: 0; color: #fff; font-size: clamp(1.55rem, 3.8vw, 2.4rem); font-weight: 750; letter-spacing: -.04em; line-height: 1.15; }
.intro-card p { max-width: 540px; margin: .8rem 0 0; color: rgba(255,255,255,.76); font-size: .98rem; line-height: 1.65; }
.hero-number { display: grid; width: 142px; height: 142px; flex: 0 0 142px; align-content: center; justify-items: center; border: 1px solid rgba(255,255,255,.27); border-radius: 50%; background: rgba(255,255,255,.1); text-align: center; }
.hero-number strong { color: #fff; font-size: 2.4rem; font-weight: 800; line-height: 1; }
.hero-number span { margin-top: .5rem; color: rgba(255,255,255,.75); font-size: .72rem; line-height: 1.35; }
.exercise-card { padding: clamp(1rem, 3vw, 1.6rem); }
.exercise-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
.exercise-heading .eyebrow { margin-bottom: .3rem; font-size: .67rem; }
.exercise-heading h2 { margin: 0; color: #222b40; font-size: clamp(1.1rem, 2.5vw, 1.4rem); }
.exercise-controls { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 1.2rem 0; padding: .85rem 0; border-top: 1px solid #edf0f5; border-bottom: 1px solid #edf0f5; }
.auto-check { display: inline-flex; align-items: center; gap: .55rem; color: #465168; font-size: .86rem; font-weight: 700; cursor: pointer; }
.auto-check input { width: 18px; height: 18px; accent-color: #6558d9; }
.action-buttons { display: flex; gap: .6rem; }
.selection-hint, .instruction-hint { margin: 0 0 1rem; color: #758096; font-size: .85rem; }
.selection-hint { color: #5145b8; }
.match-grid { display: grid; grid-template-columns: minmax(200px, .72fr) minmax(0, 1.5fr); align-items: start; gap: 1rem; }
.term-column, .definition-column { display: grid; gap: .65rem; }
.term-column h3, .definition-column h3 { margin: 0 0 .15rem; color: #606b81; font-size: .76rem; letter-spacing: .08em; text-transform: uppercase; }
.empty-terms { margin: 0; padding: .8rem; border: 1px dashed #c9cddd; border-radius: 12px; color: #758096; font-size: .82rem; }
.term-option { display: flex; width: 100%; min-height: 52px; align-items: center; justify-content: space-between; gap: .6rem; padding: .7rem .8rem; border: 1px solid #e2e5ef; border-radius: 12px; background: #fff; color: #293348; font: inherit; font-size: .9rem; font-weight: 700; text-align: left; cursor: grab; transition: border-color .16s ease, background .16s ease, transform .16s ease; }
.term-option:hover { border-color: #b7b1ee; transform: translateY(-1px); }
.term-option:active { cursor: grabbing; }
.term-option.term-selected { border-color: #6558d9; background: #f2f0ff; box-shadow: 0 0 0 3px rgba(101, 88, 217, .1); }
.definition-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(155px, .5fr); align-items: center; gap: .9rem; min-height: 82px; padding: .85rem; border: 1px solid #e6e9f1; border-radius: 13px; background: #fff; transition: border-color .16s ease, background .16s ease; }
.definition-row p { margin: 0; color: #465168; font-size: .88rem; line-height: 1.55; }
.match-slot { min-height: 46px; padding: .55rem .7rem; border: 1px dashed #c9cddd; border-radius: 10px; background: #f8f9fc; color: #81899b; font: inherit; font-size: .84rem; font-weight: 700; text-align: center; cursor: pointer; }
.match-slot-filled { border-style: solid; border-color: #9e96e7; background: #f1efff; color: #5145b8; font-weight: 800; }
.match-slot:hover { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.match-correct { border-color: #b7dfc1; background: #f2faf4; }
.match-correct .match-slot { border-style: solid; border-color: #b7dfc1; background: #e5f5e9; color: #347248; }
.match-incorrect { border-color: #edc3c0; background: #fff7f6; }
.match-incorrect .match-slot { border-style: solid; border-color: #edc3c0; background: #fdeceb; color: #a44c48; }
.match-unanswered .match-slot { border-color: #ead9a9; background: #fffaf0; color: #96743a; }
.feedback-message { margin: 1.1rem 0 0; color: #5145b8; font-size: .9rem; font-weight: 700; }
.feedback-message span { color: #758096; font-weight: 500; }
@media (max-width: 800px) {
  .filter-controls { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filter-controls > button { width: 100%; }
  .match-grid { grid-template-columns: 1fr; }
  .term-column { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .term-column h3 { grid-column: 1 / -1; }
}
@media (max-width: 560px) {
  .filter-controls { grid-template-columns: 1fr; }
  .filter-controls > button { width: 100%; }
  .intro-card { min-height: 250px; gap: 1rem; padding: 1.5rem; }
  .hero-number { width: 100px; height: 100px; flex-basis: 100px; }
  .hero-number strong { font-size: 2rem; }
  .exercise-heading { align-items: flex-start; flex-direction: column; }
  .exercise-controls { align-items: flex-start; flex-direction: column; }
  .action-buttons { width: 100%; }
  .action-buttons button { flex: 1; }
  .term-column { grid-template-columns: 1fr; }
  .term-column h3 { grid-column: auto; }
  .definition-row { grid-template-columns: 1fr; gap: .65rem; }
}
@media (max-width: 430px) {
  .intro-card { align-items: flex-start; flex-direction: column; }
}
</style>
