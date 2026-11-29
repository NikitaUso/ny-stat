<template>
  <ExerciseSession title="Förutsäg och testa" description="Gör en förutsägelse först. Därefter låses reglaget upp så att du kan testa den." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion }">
      <article class="task-card">
        <p class="task-prompt">{{ task.prompt }}</p>
        <dl v-if="task.dataValues" class="facts">
          <div>
            <dt>Observationer</dt>
            <dd>{{ task.dataValues.join(', ') }}</dd>
          </div>
        </dl>
        <fieldset class="prediction-options">
          <legend>Vad tror du händer?</legend>
          <button
            v-for="option in task.predictionOptions"
            :key="option.id"
            class="prediction-option"
            :class="{
              selected: predictionFor(task) === option.id,
              'choice-correct': hasSubmitted && option.id === task.predictionAnswer,
              'choice-incorrect': hasSubmitted && predictionFor(task) === option.id && option.id !== task.predictionAnswer
            }"
            type="button"
            :disabled="hasSubmitted"
            @click="choosePrediction(task, option.id, submit)"
          >
            {{ option.label }}
          </button>
        </fieldset>

        <section v-if="hasPredicted(task)" class="simulation-panel">
          <label class="slider-label" :for="`slider-${task.id}`">
            <span>{{ task.slider.label }}</span>
            <strong>{{ formatNumber(sliderDisplay(task, sliderFor(task))) }}</strong>
          </label>
          <input
            :id="`slider-${task.id}`"
            class="simulation-slider"
            type="range"
            :min="task.slider.min"
            :max="task.slider.max"
            :step="task.slider.step"
            :value="sliderFor(task)"
            @input="setSlider(task, $event.target.value)"
          >
          <div class="slider-bounds">
            <span>{{ formatNumber(sliderDisplay(task, task.slider.min)) }}</span>
            <span>{{ formatNumber(sliderDisplay(task, task.slider.max)) }}</span>
          </div>

          <div class="metric-cards">
            <div v-for="metric in currentMetrics(task)" :key="metric.label" class="metric-card">
              <span>{{ metric.label }}</span>
              <strong>{{ metric.value }}</strong>
            </div>
          </div>

          <svg
            v-if="task.kind === 'slope'"
            class="simulation-chart"
            viewBox="0 0 400 190"
            role="img"
            aria-label="Regressionslinje som ändras med lutningen"
          >
            <line x1="42" y1="150" x2="375" y2="150" class="axis-line" />
            <line x1="42" y1="20" x2="42" y2="150" class="axis-line" />
            <line
              x1="42"
              :y1="slopeY(task, task.intercept)"
              x2="375"
              :y2="slopeY(task, task.intercept + sliderFor(task) * 6)"
              class="dynamic-regression-line"
            />
            <text x="205" y="180" class="axis-label" text-anchor="middle">X</text>
            <text x="17" y="85" class="axis-label" text-anchor="middle" transform="rotate(-90 17 85)">Y</text>
          </svg>
          <svg v-else class="simulation-chart" viewBox="0 0 400 155" role="img" aria-label="Diagram över hur resultatet ändras med reglaget">
            <line x1="35" y1="125" x2="380" y2="125" class="axis-line" />
            <line x1="35" y1="18" x2="35" y2="125" class="axis-line" />
            <polyline
              v-for="series in graphSeries(task)"
              :key="series.label"
              :points="series.points"
              fill="none"
              :class="series.className"
            />
            <circle
              v-for="point in currentGraphPoints(task)"
              :key="point.label"
              :cx="point.x"
              :cy="point.y"
              r="5"
              :class="point.className"
            />
            <text x="205" y="148" class="axis-label" text-anchor="middle">{{ task.slider.label }}</text>
          </svg>
          <p class="chart-note">Värdena och figuren uppdateras från reglagets aktuella värde.</p>
        </section>

        <p v-else class="locked-note">Reglaget låses upp när du har svarat.</p>

        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p v-if="answerCorrect">{{ explanationFor(task) }}</p>
          <template v-else>
            <p>{{ task.wrongExplanation ?? 'Förutsägelsen stämde inte. Testa reglaget och försök sedan igen.' }}</p>
            <button class="secondary-btn" @click="retry(task, tryAgain)">Försök igen</button>
          </template>
        </div>
        <button v-if="hasSubmitted && answerCorrect" class="primary-btn" @click="nextQuestion">
          Nästa uppgift
        </button>
      </article>
    </template>
  </ExerciseSession>
</template>

<script setup>
import { ref } from 'vue';
import ExerciseSession from './ExerciseSession.vue';
import { predictionTasks } from '../data/extraExercises.js';
import { calculatePredictionMetrics } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...predictionTasks, ...createRecommendedTaskSets().predictionTasks];
const sliderValues = ref({});
const predictions = ref({});
const unlockedTaskIds = ref([]);

function sliderFor(task) {
  return sliderValues.value[task.id] ?? task.slider.start;
}

function sliderDisplay(task, value) {
  return task.slider.values?.[Math.round(value)] ?? value;
}

function explanationFor(task) {
  return task.explanationFor?.(sliderFor(task)) ?? task.explanation;
}

function setSlider(task, value) {
  sliderValues.value[task.id] = Number(value);
}

function predictionFor(task) {
  return predictions.value[task.id] ?? '';
}

function hasPredicted(task) {
  return unlockedTaskIds.value.includes(task.id);
}

function choosePrediction(task, optionId, submit) {
  predictions.value[task.id] = optionId;
  if (!unlockedTaskIds.value.includes(task.id)) unlockedTaskIds.value.push(task.id);
  submit(optionId === task.predictionAnswer);
}

function retry(task, tryAgain) {
  delete predictions.value[task.id];
  tryAgain();
}

function currentMetrics(task) {
  return calculatePredictionMetrics(task, sliderFor(task)).map(metric => ({
    label: metric.label,
    value: formatNumber(metric.value),
  }));
}

function sliderSamples(task) {
  if (task.kind === 'sd-remove') {
    return task.dataValues.map((_, index) => index);
  }
  return Array.from({ length: 11 }, (_, index) =>
    task.slider.min + ((task.slider.max - task.slider.min) * index) / 10
  );
}

function graphSeries(task) {
  const samples = sliderSamples(task);
  const allMetrics = samples.map(value => calculatePredictionMetrics(task, value));
  const labels = allMetrics[0].map(metric => metric.label);
  const flatValues = allMetrics.flat().map(metric => metric.value);
  const minimum = Math.min(...flatValues);
  const maximum = Math.max(...flatValues);
  const range = maximum - minimum || 1;
  return labels.map((label, seriesIndex) => ({
    label,
    className: seriesIndex === 0 ? 'series-line' : 'series-line secondary-series',
    points: allMetrics.map((metrics, index) => {
      const x = 35 + (index / (samples.length - 1)) * 345;
      const y = 125 - ((metrics[seriesIndex].value - minimum) / range) * 95;
      return `${x},${y}`;
    }).join(' '),
  }));
}

function currentGraphPoints(task) {
  const samples = sliderSamples(task);
  const metrics = samples.map(value => calculatePredictionMetrics(task, value));
  const flatValues = metrics.flat().map(metric => metric.value);
  const minimum = Math.min(...flatValues);
  const maximum = Math.max(...flatValues);
  const range = maximum - minimum || 1;
  const sliderRange = task.slider.max - task.slider.min || 1;
  return calculatePredictionMetrics(task, sliderFor(task)).map((metric, seriesIndex) => ({
    label: metric.label,
    x: 35 + ((sliderFor(task) - task.slider.min) / sliderRange) * 345,
    y: 125 - ((metric.value - minimum) / range) * 95,
    className: seriesIndex === 0 ? 'current-point' : 'current-point secondary-point',
  }));
}

function slopeY(task, yValue) {
  const minimum = task.intercept;
  const maximum = task.intercept + task.slider.max * 6;
  return 150 - ((yValue - minimum) / (maximum - minimum || 1)) * 120;
}

function formatNumber(value) {
  return Number(value).toLocaleString('sv-SE', { maximumFractionDigits: 2 });
}
</script>

<style scoped>
.task-card { display: grid; gap: .9rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.facts { display: grid; gap: .35rem; padding: .8rem 1rem; border: 1px solid #e6e9f1; border-radius: 12px; background: #fafbfe; }
.facts div { display: flex; justify-content: space-between; gap: 1rem; }
.facts dt { color: #758096; font-size: .84rem; }
.facts dd { margin: 0; color: #293348; font-size: .85rem; font-weight: 800; text-align: right; }
.prediction-options { display: flex; flex-wrap: wrap; gap: .55rem; padding: 0; border: 0; }
.prediction-options legend { width: 100%; margin-bottom: .15rem; color: #606b81; font-size: .82rem; font-weight: 800; }
.prediction-option { min-height: 42px; padding: .6rem .8rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #465168; font: inherit; font-size: .84rem; cursor: pointer; }
.prediction-option.selected, .prediction-option:hover:not(:disabled) { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.choice-correct { border-color: #8fc89c !important; background: #e5f5e9 !important; color: #347248 !important; }
.choice-incorrect { border-color: #df9b96 !important; background: #fdeceb !important; color: #a44c48 !important; }
.locked-note { padding: .85rem; border: 1px dashed #c9cddd; border-radius: 11px; color: #758096; font-size: .84rem; text-align: center; }
.simulation-panel { display: grid; gap: .25rem; padding: 1rem; border: 1px solid #e2e4f0; border-radius: 14px; background: #fafaff; }
.slider-label { display: flex; justify-content: space-between; gap: 1rem; color: #465168; font-size: .82rem; font-weight: 700; }
.slider-label strong { color: #5145b8; font-size: .95rem; }
.simulation-slider { width: 100%; margin: .7rem 0 0; accent-color: #6558d9; cursor: pointer; }
.slider-bounds { display: flex; justify-content: space-between; color: #969caf; font-size: .7rem; }
.metric-cards { display: flex; flex-wrap: wrap; gap: .55rem; margin-top: .75rem; }
.metric-card { display: grid; min-width: 125px; gap: .15rem; padding: .6rem .75rem; border: 1px solid #e5e3fb; border-radius: 10px; background: #fff; }
.metric-card span { color: #758096; font-size: .7rem; }
.metric-card strong { color: #5145b8; font-size: 1rem; }
.simulation-chart { display: block; width: min(100%, 560px); height: auto; margin: .4rem auto 0; border-radius: 8px; background: #fff; }
.axis-line { stroke: #b6bdcc; stroke-width: 1.5; }
.axis-label { fill: #758096; font-size: 11px; }
.series-line { stroke: #6558d9; stroke-width: 3; }
.secondary-series { stroke: #e79a49; }
.current-point { fill: #6558d9; stroke: #fff; stroke-width: 2; }
.secondary-point { fill: #e79a49; }
.dynamic-regression-line { stroke: #6558d9; stroke-width: 4; }
.chart-note { color: #758096; font-size: .75rem; text-align: center; }
.answer-feedback { padding: .8rem .9rem; border-radius: 11px; font-size: .86rem; line-height: 1.55; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
.primary-btn, .secondary-btn { min-height: 43px; padding: 0 .95rem; border: 0; border-radius: 10px; font: inherit; font-size: .84rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
</style>
