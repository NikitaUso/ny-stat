<template>
  <ExerciseSession title="Bygg formeln" description="Välj symboler och placera dem i formelns tomma platser." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>

        <div class="formula-display" aria-label="Formel att bygga">
          <template v-if="task.layout === 'fraction'">
            <span class="formula-prefix">{{ task.prefix }}</span>
            <span class="fraction">
              <button class="formula-slot" :class="slotClass(task, 'numerator', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('numerator', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'numerator', task)">
                {{ symbolLabel(task, placements.numerator) ?? 'Täljare' }}
              </button>
              <span class="fraction-bar"></span>
              <button class="formula-slot" :class="slotClass(task, 'denominator', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('denominator', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'denominator', task)">
                {{ symbolLabel(task, placements.denominator) ?? 'Nämnare' }}
              </button>
            </span>
          </template>

          <template v-else-if="task.layout === 'fraction-difference'">
            <span class="formula-prefix">{{ task.prefix }}</span>
            <span class="fraction">
              <span class="fraction-top">
                <span>(</span>
                <button class="formula-slot" :class="slotClass(task, 'num-left', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('num-left', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'num-left', task)">
                  {{ symbolLabel(task, placements['num-left']) ?? '?' }}
                </button>
                <span>−</span>
                <button class="formula-slot" :class="slotClass(task, 'num-right', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('num-right', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'num-right', task)">
                  {{ symbolLabel(task, placements['num-right']) ?? '?' }}
                </button>
                <span>)</span>
              </span>
              <span class="fraction-bar"></span>
              <button class="formula-slot" :class="slotClass(task, 'denominator', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('denominator', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'denominator', task)">
                {{ symbolLabel(task, placements.denominator) ?? 'Nämnare' }}
              </button>
            </span>
          </template>

          <template v-else-if="task.layout === 'fraction-product'">
            <span class="formula-prefix">{{ task.prefix }}</span>
            <span class="fraction">
              <span class="fraction-top">
                <button class="formula-slot" :class="slotClass(task, 'num-left', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('num-left', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'num-left', task)">
                  {{ symbolLabel(task, placements['num-left']) ?? '?' }}
                </button>
                <span>×</span>
                <button class="formula-slot" :class="slotClass(task, 'num-right', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('num-right', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'num-right', task)">
                  {{ symbolLabel(task, placements['num-right']) ?? '?' }}
                </button>
              </span>
              <span class="fraction-bar"></span>
              <button class="formula-slot" :class="slotClass(task, 'denominator', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('denominator', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'denominator', task)">
                {{ symbolLabel(task, placements.denominator) ?? 'Nämnare' }}
              </button>
            </span>
          </template>

          <template v-else-if="task.layout === 'single'">
            <span class="formula-prefix">{{ task.prefix }}</span>
            <button class="formula-slot" :class="slotClass(task, 'value', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('value', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'value', task)">
              {{ symbolLabel(task, placements.value) ?? '?' }}
            </button>
          </template>

          <template v-else>
            <span class="formula-prefix">{{ task.prefix }}</span>
            <button class="formula-slot" :class="slotClass(task, 'left', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('left', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'left', task)">
              {{ symbolLabel(task, placements.left) ?? '?' }}
            </button>
            <span>−</span>
            <button class="formula-slot" :class="slotClass(task, 'right', hasSubmitted, answerCorrect)" :disabled="hasSubmitted" @click="placeInSlot('right', task)" @dragover.prevent @drop.prevent="dropInSlot($event, 'right', task)">
              {{ symbolLabel(task, placements.right) ?? '?' }}
            </button>
          </template>
        </div>

        <p class="instruction">Dra en symbol till en plats eller klicka på symbolen och sedan på platsen.</p>
        <div class="symbol-bank" aria-label="Tillgängliga symboler">
          <button
            v-for="symbol in task.symbols.filter(item => !Object.values(placements).includes(item.id))"
            :key="symbol.id"
            class="symbol-token"
            :class="{ selected: selectedSymbolId === symbol.id }"
            type="button"
            draggable="true"
            :disabled="hasSubmitted"
            @click="selectSymbol(symbol.id)"
            @dragstart="startDragging($event, symbol.id)"
          >
            {{ symbol.label }}
          </button>
        </div>

        <button v-if="!hasSubmitted" class="primary-btn" :disabled="!allSlotsFilled(task)" @click="checkFormula(task, submit)">
          Kontrollera formel
        </button>
        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p v-if="answerCorrect">{{ task.explanation }}</p>
          <template v-else>
            <p>Minst en symbol ligger fel. Kontrollera vad som ska stå i täljaren och nämnaren.</p>
            <button class="secondary-btn" @click="tryAgain">Försök igen</button>
          </template>
        </div>
        <button v-if="hasSubmitted && answerCorrect" class="primary-btn" @click="goNext(task, nextQuestion)">
          Nästa uppgift
        </button>
      </article>
    </template>
  </ExerciseSession>
</template>

<script setup>
import { ref } from 'vue';
import ExerciseSession from './ExerciseSession.vue';
import { formulaTasks } from '../data/extraExercises.js';
import { formulaIsCorrect } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...formulaTasks, ...createRecommendedTaskSets().formulaTasks];
const placements = ref({});
const selectedSymbolId = ref('');

function symbolLabel(task, symbolId) {
  return task.symbols.find(symbol => symbol.id === symbolId)?.label;
}

function selectSymbol(symbolId) {
  selectedSymbolId.value = selectedSymbolId.value === symbolId ? '' : symbolId;
}

function startDragging(event, symbolId) {
  selectedSymbolId.value = symbolId;
  event.dataTransfer?.setData('text/plain', symbolId);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
}

function placeInSlot(slotId, task) {
  if (!selectedSymbolId.value) {
    delete placements.value[slotId];
    return;
  }
  for (const [otherSlotId, symbolId] of Object.entries(placements.value)) {
    if (symbolId === selectedSymbolId.value && otherSlotId !== slotId) delete placements.value[otherSlotId];
  }
  placements.value[slotId] = selectedSymbolId.value;
  selectedSymbolId.value = '';
}

function dropInSlot(event, slotId, task) {
  selectedSymbolId.value = event.dataTransfer?.getData('text/plain') || selectedSymbolId.value;
  placeInSlot(slotId, task);
}

function allSlotsFilled(task) {
  return task.slots.every(slot => placements.value[slot.id]);
}

function checkFormula(task, submit) {
  submit(formulaIsCorrect(task, placements.value));
}

function slotClass(task, slotId, hasSubmitted, answerCorrect) {
  if (!hasSubmitted) return '';
  const slot = task.slots.find(item => item.id === slotId);
  return answerCorrect || placements.value[slotId] === slot?.correct ? 'slot-correct' : 'slot-incorrect';
}

function goNext(task, nextQuestion) {
  placements.value = {};
  selectedSymbolId.value = '';
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .9rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.formula-display { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .6rem; min-height: 120px; padding: 1.2rem; border: 1px solid #e6e9f1; border-radius: 14px; background: #fafbfe; color: #293348; font-size: 1.2rem; font-weight: 750; }
.formula-prefix { margin-right: .25rem; }
.fraction { display: inline-flex; min-width: 125px; flex-direction: column; align-items: stretch; gap: .2rem; }
.fraction-top { display: flex; align-items: center; justify-content: center; gap: .25rem; }
.fraction-bar { height: 2px; background: #465168; }
.formula-slot { min-width: 68px; min-height: 38px; padding: .35rem .55rem; border: 1px dashed #9aa2b3; border-radius: 8px; background: #fff; color: #5145b8; font: inherit; font-size: .92rem; font-weight: 800; cursor: pointer; }
.formula-slot:hover:not(:disabled) { border-color: #6558d9; background: #f2f0ff; }
.slot-correct { border-style: solid; border-color: #8fc89c; background: #e5f5e9; color: #347248; }
.slot-incorrect { border-style: solid; border-color: #df9b96; background: #fdeceb; color: #a44c48; }
.instruction { color: #758096; font-size: .82rem; }
.symbol-bank { display: flex; flex-wrap: wrap; gap: .55rem; }
.symbol-token { min-width: 52px; min-height: 44px; padding: .55rem .85rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #39445a; font: inherit; font-size: .95rem; font-weight: 800; cursor: grab; }
.symbol-token:hover, .symbol-token.selected { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.symbol-token:disabled { opacity: .6; cursor: not-allowed; }
.primary-btn, .secondary-btn { min-height: 44px; padding: 0 1rem; border: 0; border-radius: 10px; font: inherit; font-size: .85rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
.answer-feedback { padding: .9rem 1rem; border-radius: 12px; font-size: .87rem; line-height: 1.55; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
@media (max-width: 520px) { .formula-display { gap: .4rem; padding: .8rem; font-size: 1rem; } .fraction { min-width: 106px; } }
</style>
