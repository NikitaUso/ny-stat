<template>
  <ExerciseSession title="Sortera i grupper" description="Välj ett kort och en kategori, eller dra kortet till kategorin." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>
        <p class="sort-instruction">
          {{ selectedCard ? `Valt kort: ${selectedCard.text}. Välj en kategori.` : 'Placera alla kort. Du kan flytta ett placerat kort före rättning.' }}
        </p>

        <div class="card-pool">
          <h3>Kort att sortera</h3>
          <div class="card-list">
            <button
              v-for="card in unplacedCards(task)"
              :key="card.id"
              class="sort-card"
              :class="{ selected: selectedCardId === card.id }"
              type="button"
              draggable="true"
              :disabled="hasSubmitted"
              @click="selectCard(card)"
              @dragstart="startDragging($event, card)"
            >
              {{ card.text }}
            </button>
            <p v-if="!unplacedCards(task).length" class="empty-pool">Alla kort är placerade.</p>
          </div>
        </div>

        <div class="category-grid">
          <section
            v-for="category in task.categories"
            :key="category.id"
            class="category-bin"
            :class="{ 'bin-targeted': selectedCardId && !hasSubmitted }"
            @dragover.prevent
            @drop.prevent="dropIntoCategory($event, category.id, hasSubmitted)"
          >
            <button
              class="category-heading"
              type="button"
              :disabled="hasSubmitted"
              @click="assignToCategory(category.id, hasSubmitted)"
            >
              {{ category.label }}
              <span>{{ cardsInCategory(task, category.id).length }}</span>
            </button>
            <div class="placed-cards">
              <button
                v-for="card in cardsInCategory(task, category.id)"
                :key="card.id"
                class="sort-card placed-card"
                :class="{
                  selected: selectedCardId === card.id,
                  'card-correct': hasSubmitted && card.categoryId === category.id,
                  'card-incorrect': hasSubmitted && card.categoryId !== category.id
                }"
                type="button"
                draggable="true"
                :disabled="hasSubmitted"
                @click="selectCard(card)"
                @dragstart="startDragging($event, card)"
              >
                {{ card.text }}
              </button>
              <p v-if="!cardsInCategory(task, category.id).length" class="empty-bin">Släpp eller placera kort här</p>
            </div>
          </section>
        </div>

        <button
          v-if="!hasSubmitted"
          class="primary-btn"
          :disabled="assignedCount(task) !== task.cards.length"
          @click="checkGroups(task, submit)"
        >
          Rätta sorteringen
        </button>

        <div v-if="hasSubmitted" class="card-feedback-list" aria-live="polite">
          <p v-if="answerCorrect" class="success-summary">Alla kort hamnade rätt.</p>
          <p v-else class="incorrect-summary">Några kort ligger i fel kategori. Läs återkopplingen och försök igen.</p>
          <p v-for="card in task.cards" :key="card.id" class="card-explanation" :class="placements[card.id] === card.categoryId ? 'correct-text' : 'incorrect-text'">
            <strong>{{ card.text }}</strong> · Rätt kategori: {{ categoryLabel(task, card.categoryId) }}. {{ card.explanation }}
          </p>
          <button v-if="!answerCorrect" class="secondary-btn" @click="tryAgain">Försök igen</button>
        </div>
        <button v-if="hasSubmitted && answerCorrect" class="primary-btn" @click="goNext(task, nextQuestion)">
          Nästa uppgift
        </button>
      </article>
    </template>
  </ExerciseSession>
</template>

<script setup>
import { computed, ref } from 'vue';
import ExerciseSession from './ExerciseSession.vue';
import { sortGroupTasks } from '../data/extraExercises.js';
import { groupsAreCorrect } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...sortGroupTasks, ...createRecommendedTaskSets().sortGroupTasks];
const placements = ref({});
const selectedCard = ref(null);
const selectedCardId = computed(() => selectedCard.value?.id ?? '');

function unplacedCards(task) {
  return task.cards.filter(card => !placements.value[card.id]);
}

function cardsInCategory(task, categoryId) {
  return task.cards.filter(card => placements.value[card.id] === categoryId);
}

function assignedCount(task) {
  return Object.keys(placements.value).filter(cardId => task.cards.some(card => card.id === cardId)).length;
}

function selectCard(card) {
  selectedCard.value = selectedCard.value?.id === card.id ? null : card;
}

function startDragging(event, card) {
  selectedCard.value = card;
  event.dataTransfer?.setData('text/plain', card.id);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
}

function assignToCategory(categoryId, hasSubmitted) {
  if (hasSubmitted || !selectedCardId.value) return;
  placements.value[selectedCardId.value] = categoryId;
  selectedCard.value = null;
}

function dropIntoCategory(event, categoryId, hasSubmitted) {
  if (hasSubmitted) return;
  const cardId = event.dataTransfer?.getData('text/plain') || selectedCardId.value;
  if (!cardId) return;
  placements.value[cardId] = categoryId;
  selectedCard.value = null;
}

function checkGroups(task, submit) {
  const allPlaced = task.cards.every(card => placements.value[card.id]);
  submit(allPlaced && groupsAreCorrect(task, placements.value));
}

function categoryLabel(task, categoryId) {
  return task.categories.find(category => category.id === categoryId)?.label ?? categoryId;
}

function goNext(task, nextQuestion) {
  placements.value = {};
  selectedCard.value = null;
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .85rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.sort-instruction { color: #758096; font-size: .83rem; }
.card-pool, .category-bin { padding: .85rem; border: 1px solid #e6e9f1; border-radius: 13px; background: #fafbfe; }
.card-pool h3 { margin: 0 0 .6rem; color: #606b81; font-size: .76rem; letter-spacing: .08em; text-transform: uppercase; }
.card-list, .placed-cards { display: flex; flex-wrap: wrap; gap: .5rem; min-height: 43px; align-items: flex-start; }
.sort-card { min-height: 40px; padding: .55rem .75rem; border: 1px solid #dfe2ec; border-radius: 10px; background: #fff; color: #39445a; font: inherit; font-size: .83rem; font-weight: 700; cursor: grab; }
.sort-card:hover:not(:disabled), .sort-card.selected { border-color: #9289e6; background: #f3f1ff; color: #5145b8; }
.sort-card:active { cursor: grabbing; }
.empty-pool, .empty-bin { align-self: center; padding: .55rem .2rem; color: #9aa2b3; font-size: .78rem; }
.category-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: .75rem; }
.category-bin { min-height: 130px; transition: border-color .15s ease, background .15s ease; }
.category-bin.bin-targeted { border-color: #c3bdf1; background: #f7f6ff; }
.category-heading { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .65rem; padding: 0; border: 0; background: transparent; color: #5145b8; font: inherit; font-size: .88rem; font-weight: 800; text-align: left; cursor: pointer; }
.category-heading span { display: grid; min-width: 24px; height: 24px; place-items: center; border-radius: 999px; background: #eeecff; font-size: .7rem; }
.placed-card { cursor: pointer; }
.card-correct { border-color: #8fc89c; background: #e5f5e9; color: #347248; }
.card-incorrect { border-color: #df9b96; background: #fdeceb; color: #a44c48; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.card-feedback-list { display: grid; gap: .45rem; padding: .9rem; border: 1px solid #e6e9f1; border-radius: 12px; background: #fbfbfe; }
.success-summary, .incorrect-summary { font-size: .88rem; font-weight: 800; }
.success-summary, .correct-text { color: #347248; }
.incorrect-summary, .incorrect-text { color: #a44c48; }
.card-explanation { font-size: .81rem; line-height: 1.5; }
</style>
