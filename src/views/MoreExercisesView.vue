<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Övning</p>
      <h1>Fler övningar</h1>
      <p>Välj ett sätt att träna statistik och kvantitativ metod.</p>
    </header>

    <button v-if="activeMode" class="back-button" @click="activeMode = ''">
      <span aria-hidden="true">←</span> Alla övningstyper
    </button>

    <component v-if="activeComponent" :is="activeComponent" :key="activeMode" />

    <div v-else class="mode-grid" aria-label="Välj övningstyp">
      <button
        v-for="(mode, index) in exerciseModes"
        :key="mode.id"
        class="mode-card"
        type="button"
        @click="activeMode = mode.id"
      >
        <span class="mode-number">{{ String(index + 1).padStart(2, '0') }}</span>
        <span class="mode-copy">
          <strong>{{ mode.title }}</strong>
          <span>{{ mode.description }}</span>
        </span>
        <span class="mode-arrow" aria-hidden="true">→</span>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import {
  exerciseModes,
} from '../data/extraExercises.js';
import FindErrorExercise from './FindErrorExercise.vue';
import ChooseMethodExercise from './ChooseMethodExercise.vue';
import InterpretResultExercise from './InterpretResultExercise.vue';
import ROutputExercise from './ROutputExercise.vue';
import BuildFormulaExercise from './BuildFormulaExercise.vue';
import StepCalculationExercise from './StepCalculationExercise.vue';
import ClickChartExercise from './ClickChartExercise.vue';
import SortGroupsExercise from './SortGroupsExercise.vue';
import PredictTestExercise from './PredictTestExercise.vue';

const activeMode = ref('');
const exerciseComponents = {
  'find-error': FindErrorExercise,
  'choose-method': ChooseMethodExercise,
  'interpret-result': InterpretResultExercise,
  'interpret-r-output': ROutputExercise,
  'build-formula': BuildFormulaExercise,
  'step-calculation': StepCalculationExercise,
  'click-chart': ClickChartExercise,
  'sort-groups': SortGroupsExercise,
  'predict-test': PredictTestExercise,
};

const activeComponent = computed(() => exerciseComponents[activeMode.value] ?? null);
</script>

<style scoped>
.page-shell { width: min(1040px, 100%); margin: 0 auto; color: #172033; text-align: left; }
.page-heading { margin: 0 0 1.5rem; }
.eyebrow { margin: 0 0 .45rem; color: #6558d9; font-size: .74rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; color: #172033; font-size: clamp(2.15rem, 5vw, 3.25rem); font-weight: 750; letter-spacing: -.055em; line-height: 1.08; }
.page-heading > p:last-child { margin: .7rem 0 0; color: #758096; font-size: 1rem; }
.mode-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .85rem; }
.mode-card { display: grid; grid-template-columns: 42px minmax(0, 1fr) 22px; align-items: center; gap: .8rem; min-height: 112px; padding: 1rem; border: 1px solid #e7eaf2; border-radius: 17px; background: #fff; box-shadow: 0 10px 28px rgba(32, 39, 67, .045); color: #172033; text-align: left; cursor: pointer; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
.mode-card:hover, .mode-card:focus-visible { transform: translateY(-2px); border-color: #b7b1ee; box-shadow: 0 14px 34px rgba(46, 38, 116, .1); outline: none; }
.mode-number { display: grid; width: 40px; height: 40px; place-items: center; border-radius: 12px; background: #f0efff; color: #6258bd; font-size: .72rem; font-weight: 850; }
.mode-copy { display: grid; gap: .25rem; }
.mode-copy strong { color: #222b40; font-size: .94rem; }
.mode-copy > span { color: #758096; font-size: .78rem; line-height: 1.45; }
.mode-arrow { color: #8d84dc; font-size: 1.1rem; font-weight: 800; }
.back-button { display: inline-flex; min-height: 40px; align-items: center; gap: .45rem; margin: 0 0 .85rem; padding: 0 .8rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #5145b8; font: inherit; font-size: .82rem; font-weight: 750; cursor: pointer; }
.back-button:hover { border-color: #b7b1ee; background: #f6f5ff; }
@media (max-width: 700px) { .mode-grid { grid-template-columns: 1fr; gap: .65rem; } .mode-card { min-height: 92px; } }
</style>
