<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Studera</p>
      <h1>Flashcards</h1>
      <p>Repetera begreppen med kort från hela materialet.</p>
    </header>

    <div class="filter-card">
      <div class="filter-heading">
        <div>
          <p class="eyebrow">Inställningar</p>
          <h2>Välj din kortlek</h2>
        </div>
        <span class="term-count">{{ filteredTerms.length }} kort</span>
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
          <select v-model="selectedSubcategory" @change="resetCards">
            <option value="all">Alla underkategorier</option>
            <option v-for="subcategory in subcategories" :key="subcategory.id" :value="subcategory.id">
              {{ selectedCategory === 'all' ? `${subcategory.category} · ${subcategory.name}` : subcategory.name }}
            </option>
          </select>
        </label>
        <button v-if="!cards.length" class="primary-btn" :disabled="filteredTerms.length === 0" @click="startCards">
          Börja studera <span aria-hidden="true">→</span>
        </button>
        <button v-else class="text-btn" @click="resetCards">Ändra urval</button>
      </div>
    </div>

    <div v-if="!cards.length" class="intro-card">
      <div class="intro-copy">
        <span class="hero-label">Studera i din takt</span>
        <h2>Små kort. Stora framsteg.</h2>
        <p>Vänd på korten för att repetera begreppen och deras definitioner. Blanda dem när du vill börja om.</p>
      </div>
      <div class="card-illustration" aria-hidden="true">
        <span>Aa</span>
        <span>↻</span>
      </div>
    </div>

    <template v-else>
      <div class="study-meta">
        <span class="card-count">{{ currentIndex + 1 }} <i>/ {{ cards.length }}</i></span>
        <span class="category-name">{{ currentCard.category }} <b>·</b> {{ currentCard.subcategory }}</span>
      </div>

      <div class="card-stage">
        <button
          class="flashcard"
          :class="{ flipped: isFlipped }"
          :aria-label="isFlipped ? 'Visa begreppet' : 'Visa definitionen'"
          :aria-pressed="isFlipped"
          @click="isFlipped = !isFlipped"
        >
          <span class="flashcard-face flashcard-front" aria-hidden="true">
            <span class="card-label">Begrepp</span>
            <span class="card-content">{{ currentCard.term }}</span>
            <span class="card-hint">Klicka för att visa svaret</span>
          </span>
          <span class="flashcard-face flashcard-back" aria-hidden="true">
            <span class="card-label">Definition</span>
            <span class="card-content">{{ currentCard.definition }}</span>
            <span class="card-hint">Klicka för att vända tillbaka</span>
          </span>
        </button>
      </div>

      <div class="card-controls">
        <button class="secondary-btn" :disabled="currentIndex === 0" @click="previousCard">Föregående</button>
        <button class="secondary-btn" @click="shuffleCards">Blanda korten</button>
        <button class="primary-btn" :disabled="currentIndex === cards.length - 1" @click="nextCard">Nästa</button>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { filterStudyTerms, getSubcategories, studyCategories } from '../data/studyData.js';

const selectedCategory = ref('all');
const selectedSubcategory = ref('all');
const cards = ref([]);
const currentIndex = ref(0);
const isFlipped = ref(false);

const subcategories = computed(() => getSubcategories(selectedCategory.value));
const filteredTerms = computed(() => filterStudyTerms(selectedCategory.value, selectedSubcategory.value));
const currentCard = computed(() => cards.value[currentIndex.value]);

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function resetCards() {
  cards.value = [];
  currentIndex.value = 0;
  isFlipped.value = false;
}

function onCategoryChange() {
  selectedSubcategory.value = 'all';
  resetCards();
}

function startCards() {
  cards.value = shuffle(filteredTerms.value);
  currentIndex.value = 0;
  isFlipped.value = false;
}

function nextCard() {
  if (currentIndex.value < cards.value.length - 1) currentIndex.value++;
  isFlipped.value = false;
}

function previousCard() {
  if (currentIndex.value > 0) currentIndex.value--;
  isFlipped.value = false;
}

function shuffleCards() {
  const currentId = currentCard.value?.id;
  cards.value = shuffle(cards.value);
  currentIndex.value = Math.max(0, cards.value.findIndex(card => card.id === currentId));
  isFlipped.value = false;
}
</script>

<style scoped>
.page-shell { width: min(960px, 100%); margin: 0 auto; color: #172033; text-align: left; }
.page-heading { margin: 0 0 1.8rem; }
.eyebrow { margin: 0 0 .45rem; color: #6558d9; font-size: .74rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; color: #172033; font-size: clamp(2.15rem, 5vw, 3.25rem); font-weight: 750; letter-spacing: -.055em; line-height: 1.08; }
.page-heading > p:last-child { margin: .7rem 0 0; color: #758096; font-size: 1rem; }
.filter-card, .intro-card { border: 1px solid #e7eaf2; border-radius: 22px; background: #fff; box-shadow: 0 16px 42px rgba(32, 39, 67, .065); }
.filter-card { padding: 1.35rem; margin-bottom: 1.1rem; }
.filter-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.filter-heading .eyebrow { margin-bottom: .25rem; font-size: .67rem; }
.filter-heading h2 { margin: 0; color: #222b40; font-size: 1.05rem; font-weight: 750; }
.term-count { padding: .45rem .7rem; border: 1px solid #e8e7fb; border-radius: 999px; background: #f6f5ff; color: #6258bd; font-size: .78rem; font-weight: 700; white-space: nowrap; }
.filter-controls { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; align-items: end; gap: .8rem; }
.filter-field { display: grid; min-width: 0; gap: .4rem; color: #606b81; font-size: .76rem; font-weight: 700; }
select { width: 100%; min-height: 46px; padding: 0 .85rem; border: 1px solid #e0e4ed; border-radius: 11px; outline: none; background: #fff; color: #293348; font: inherit; font-size: .86rem; transition: border-color .16s ease, box-shadow .16s ease; }
select:focus { border-color: #9289e6; box-shadow: 0 0 0 3px rgba(101, 88, 217, .12); }
.primary-btn, .text-btn, .secondary-btn { display: inline-flex; min-height: 46px; align-items: center; justify-content: center; gap: .55rem; padding: 0 1.15rem; border: 0; border-radius: 11px; font: inherit; font-size: .86rem; font-weight: 750; cursor: pointer; white-space: nowrap; transition: transform .16s ease, background .16s ease, box-shadow .16s ease; }
.primary-btn { background: #6558d9; box-shadow: 0 6px 14px rgba(101, 88, 217, .2); color: #fff; }
.primary-btn:hover:not(:disabled) { transform: translateY(-1px); background: #5348c3; box-shadow: 0 8px 18px rgba(101, 88, 217, .25); }
.primary-btn:disabled, .secondary-btn:disabled { opacity: .45; cursor: not-allowed; }
.text-btn { background: #f1f0ff; color: #5145b8; }
.intro-card { display: flex; min-height: 280px; align-items: center; justify-content: space-between; gap: 2rem; overflow: hidden; padding: clamp(1.5rem, 5vw, 3.5rem); background: radial-gradient(circle at 88% 20%, rgba(255,255,255,.17), transparent 25%), linear-gradient(118deg, #282452 0%, #5145a4 55%, #766be0 100%); color: #fff; }
.intro-copy { max-width: 570px; }
.hero-label { display: inline-flex; margin-bottom: 1rem; padding: .4rem .65rem; border: 1px solid rgba(255,255,255,.25); border-radius: 999px; color: #e3e0ff; font-size: .7rem; font-weight: 750; letter-spacing: .1em; text-transform: uppercase; }
.intro-card h2 { margin: 0; color: #fff; font-size: clamp(1.6rem, 4vw, 2.5rem); font-weight: 750; letter-spacing: -.045em; line-height: 1.1; }
.intro-card p { max-width: 480px; margin: .8rem 0 0; color: rgba(255,255,255,.76); font-size: .98rem; line-height: 1.65; }
.card-illustration { position: relative; display: grid; width: 170px; height: 170px; flex: 0 0 170px; place-items: center; border: 1px solid rgba(255,255,255,.28); border-radius: 32px; background: rgba(255,255,255,.1); box-shadow: 0 20px 50px rgba(17, 15, 50, .18); transform: rotate(7deg); }
.card-illustration::before { position: absolute; inset: 12px -11px -11px 12px; z-index: -1; border: 1px solid rgba(255,255,255,.24); border-radius: 32px; background: rgba(255,255,255,.12); content: ''; }
.card-illustration span:first-child { color: #fff; font-size: 3.3rem; font-weight: 800; letter-spacing: -.08em; }
.card-illustration span:last-child { position: absolute; right: 16px; bottom: 12px; color: #d7d2ff; font-size: 1.5rem; }
.study-meta { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: .4rem .15rem 1rem; color: #788297; font-size: .82rem; }
.card-count { display: inline-flex; align-items: baseline; gap: .25rem; padding: .45rem .75rem; border: 1px solid #e5e3fb; border-radius: 999px; background: #fff; color: #5145b8; font-weight: 800; }
.card-count i { color: #969caf; font-size: .74rem; font-style: normal; font-weight: 600; }
.category-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.category-name b { margin: 0 .25rem; color: #b3b8c5; }
.card-stage { position: relative; width: min(820px, calc(100% - 28px)); margin: 0 auto; isolation: isolate; perspective: 1400px; }
.card-stage::before, .card-stage::after { position: absolute; inset: 9px -8px -8px 8px; z-index: -1; border: 1px solid #e4e3f7; border-radius: 25px; background: #eeedfb; content: ''; transform: rotate(1.2deg); }
.card-stage::after { inset: 5px -4px -4px 4px; background: #f7f6ff; transform: rotate(.5deg); }
.flashcard { position: relative; display: block; width: 100%; min-height: 390px; padding: 0; border: 0; border-radius: 25px; background: transparent; box-shadow: 0 24px 60px rgba(46, 38, 116, .2); color: inherit; font: inherit; text-align: center; cursor: pointer; transform-style: preserve-3d; transition: transform .68s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease; }
.flashcard:hover:not(.flipped) { transform: translateY(-3px); box-shadow: 0 30px 65px rgba(46, 38, 116, .25); }
.flashcard.flipped { transform: rotateY(180deg); }
.flashcard:focus-visible { outline: 3px solid #9188e7; outline-offset: 5px; }
.flashcard-face { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5rem; padding: clamp(1.5rem, 5vw, 3.5rem); border: 1px solid rgba(255,255,255,.18); border-radius: 25px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.flashcard-front { background: linear-gradient(140deg, #282452 0%, #5145a4 58%, #766be0 100%); color: #fff; }
.flashcard-back { transform: rotateY(180deg); border-color: #e8e6fa; background: linear-gradient(140deg, #fff 0%, #f8f7ff 100%); color: #222b40; }
.card-label { padding: .42rem .75rem; border: 1px solid rgba(255,255,255,.25); border-radius: 999px; background: rgba(255,255,255,.08); color: #dedbff; font-size: .72rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.flashcard-back .card-label { border-color: #e6e3ff; background: #f1efff; color: #6558d9; }
.card-content { max-width: 680px; color: inherit; font-size: clamp(1.35rem, 3.5vw, 2rem); font-weight: 700; letter-spacing: -.025em; line-height: 1.5; }
.card-hint { color: rgba(255,255,255,.68); font-size: .82rem; }
.flashcard-back .card-hint { color: #8a91a3; }
.card-controls { display: flex; justify-content: center; gap: .7rem; margin-top: 1.25rem; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.secondary-btn:hover:not(:disabled) { transform: translateY(-1px); border-color: #b7b1ee; color: #5145c0; }
@media (prefers-reduced-motion: reduce) { .flashcard { transition: none; } }
@media (max-width: 680px) {
  .filter-controls { grid-template-columns: 1fr; }
  .filter-controls .primary-btn, .filter-controls .text-btn { width: 100%; }
  .intro-card { min-height: 250px; gap: 1rem; padding: 1.5rem; }
  .card-illustration { width: 120px; height: 120px; flex-basis: 120px; border-radius: 24px; }
  .card-illustration::before { border-radius: 24px; }
  .card-illustration span:first-child { font-size: 2.6rem; }
  .flashcard { min-height: 340px; }
  .card-controls { flex-wrap: wrap; }
}
@media (max-width: 430px) {
  .intro-card { align-items: flex-start; flex-direction: column; }
  .card-illustration { width: 88px; height: 88px; flex-basis: 88px; border-radius: 19px; }
  .card-illustration::before { border-radius: 19px; }
  .card-illustration span:first-child { font-size: 2rem; }
  .card-illustration span:last-child { right: 9px; bottom: 4px; font-size: 1rem; }
  .study-meta { align-items: flex-start; flex-direction: column; gap: .5rem; }
}
</style>
