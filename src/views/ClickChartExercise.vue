<template>
  <ExerciseSession title="Klicka i diagrammet" description="Välj rätt del av figuren. Träffytorna fungerar även på små skärmar." :tasks="tasks">
    <template #default="{ task, hasSubmitted, answerCorrect, submit, tryAgain, nextQuestion, recordFirstTryMiss }">
      <article class="task-card">
        <p class="task-prompt">{{ task.predictBeforeChart && !predictionRevealed ? task.predictionPrompt : task.chartPrompt ?? task.prompt }}</p>

        <fieldset v-if="task.predictBeforeChart && !predictionRevealed" class="prediction-options">
          <legend>Förutsäg fördelningens form innan histogrammet visas:</legend>
          <button
            v-for="option in task.predictionOptions"
            :key="option.id"
            class="prediction-option"
            :class="{ selected: selectedPredictionId === option.id }"
            type="button"
            @click="selectedPredictionId = option.id"
          >
            {{ option.label }}
          </button>
          <button class="primary-btn" :disabled="!selectedPredictionId" @click="revealChart(task, recordFirstTryMiss)">
            Visa histogram
          </button>
        </fieldset>

        <svg
          v-if="(!task.predictBeforeChart || predictionRevealed) && task.chart.type === 'boxplot'"
          class="chart"
          viewBox="0 0 560 250"
          role="group"
          aria-label="Interaktivt låddiagram"
        >
          <line x1="60" y1="190" x2="520" y2="190" class="axis-line" />
          <g v-for="tick in boxTicks(task.chart)" :key="tick">
            <line :x1="boxX(tick, task.chart)" y1="190" :x2="boxX(tick, task.chart)" y2="196" class="axis-line" />
            <text :x="boxX(tick, task.chart)" y="216" class="tick-label" text-anchor="middle">{{ tick }}</text>
          </g>
          <text x="290" y="242" class="axis-title" text-anchor="middle">Värde</text>

          <g
            :class="targetClasses('lowerWhisker', task, hasSubmitted)"
            role="button"
            tabindex="0"
            aria-label="Nedre whisker"
            @click="chooseTarget('lowerWhisker', task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget('lowerWhisker', task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget('lowerWhisker', task, submit, hasSubmitted)"
          >
            <line :x1="boxX(task.chart.min, task.chart)" y1="112" :x2="boxX(task.chart.q1, task.chart)" y2="112" class="whisker-line" />
            <line :x1="boxX(task.chart.min, task.chart)" y1="89" :x2="boxX(task.chart.min, task.chart)" y2="135" class="whisker-line" />
            <line :x1="boxX(task.chart.min, task.chart)" y1="112" :x2="boxX(task.chart.q1, task.chart)" y2="112" class="hit-line" />
            <line :x1="boxX(task.chart.min, task.chart)" y1="89" :x2="boxX(task.chart.min, task.chart)" y2="135" class="hit-line" />
          </g>

          <g
            :class="targetClasses('box', task, hasSubmitted)"
            role="button"
            tabindex="0"
            aria-label="Lådan mellan första och tredje kvartilen"
            @click="chooseTarget('box', task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget('box', task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget('box', task, submit, hasSubmitted)"
          >
            <rect :x="boxX(task.chart.q1, task.chart)" y="82" :width="boxX(task.chart.q3, task.chart) - boxX(task.chart.q1, task.chart)" height="60" class="box-shape" />
            <rect :x="boxX(task.chart.q1, task.chart)" y="76" :width="boxX(task.chart.q3, task.chart) - boxX(task.chart.q1, task.chart)" height="72" class="box-hit" />
          </g>

          <g
            :class="targetClasses('q3', task, hasSubmitted)"
            role="button"
            tabindex="0"
            aria-label="Övre kvartil Q3"
            @click="chooseTarget('q3', task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget('q3', task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget('q3', task, submit, hasSubmitted)"
          >
            <line :x1="boxX(task.chart.q3, task.chart)" y1="82" :x2="boxX(task.chart.q3, task.chart)" y2="142" class="quartile-line" />
            <line :x1="boxX(task.chart.q3, task.chart)" y1="74" :x2="boxX(task.chart.q3, task.chart)" y2="150" class="hit-line" />
          </g>

          <g
            :class="targetClasses('median', task, hasSubmitted)"
            role="button"
            tabindex="0"
            aria-label="Medianlinje"
            @click="chooseTarget('median', task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget('median', task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget('median', task, submit, hasSubmitted)"
          >
            <line :x1="boxX(task.chart.median, task.chart)" y1="82" :x2="boxX(task.chart.median, task.chart)" y2="142" class="median-line" />
            <line :x1="boxX(task.chart.median, task.chart)" y1="72" :x2="boxX(task.chart.median, task.chart)" y2="152" class="hit-line" />
          </g>

          <g
            :class="targetClasses('upperWhisker', task, hasSubmitted)"
            role="button"
            tabindex="0"
            aria-label="Övre whisker"
            @click="chooseTarget('upperWhisker', task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget('upperWhisker', task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget('upperWhisker', task, submit, hasSubmitted)"
          >
            <line :x1="boxX(task.chart.q3, task.chart)" y1="112" :x2="boxX(task.chart.max, task.chart)" y2="112" class="whisker-line" />
            <line :x1="boxX(task.chart.max, task.chart)" y1="89" :x2="boxX(task.chart.max, task.chart)" y2="135" class="whisker-line" />
            <line :x1="boxX(task.chart.q3, task.chart)" y1="112" :x2="boxX(task.chart.max, task.chart)" y2="112" class="hit-line" />
            <line :x1="boxX(task.chart.max, task.chart)" y1="89" :x2="boxX(task.chart.max, task.chart)" y2="135" class="hit-line" />
          </g>

          <g
            v-for="(outlier, index) in task.chart.outliers"
            :key="`outlier-${index}`"
            :class="targetClasses(`outlier-${index}`, task, hasSubmitted)"
            role="button"
            tabindex="0"
            :aria-label="`Extremvärde ${outlier}`"
            @click="chooseTarget(`outlier-${index}`, task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget(`outlier-${index}`, task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget(`outlier-${index}`, task, submit, hasSubmitted)"
          >
            <circle :cx="boxX(outlier, task.chart)" cy="112" r="5" class="outlier-dot" />
            <circle :cx="boxX(outlier, task.chart)" cy="112" r="16" class="point-hit" />
          </g>
        </svg>

        <svg
          v-else-if="(!task.predictBeforeChart || predictionRevealed) && task.chart.type === 'histogram'"
          class="chart"
          viewBox="0 0 560 250"
          role="group"
          aria-label="Histogram över de visade pendlingsdata"
        >
          <line x1="60" y1="180" x2="520" y2="180" class="axis-line" />
          <line x1="60" y1="35" x2="60" y2="180" class="axis-line" />
          <g v-for="(bin, index) in task.chart.bins" :key="bin.id" :class="targetClasses(bin.id, task, hasSubmitted)">
            <rect
              :x="histogramX(index, task.chart)"
              :y="histogramY(bin, task.chart)"
              :width="histogramBarWidth(task.chart)"
              :height="histogramBarHeight(bin, task.chart)"
              class="histogram-bar"
              role="button"
              tabindex="0"
              :aria-label="`Intervall ${bin.label}, ${bin.count} observationer`"
              @click="chooseTarget(bin.id, task, submit, hasSubmitted)"
              @keydown.enter.prevent="chooseTarget(bin.id, task, submit, hasSubmitted)"
              @keydown.space.prevent="chooseTarget(bin.id, task, submit, hasSubmitted)"
            />
            <text :x="histogramX(index, task.chart) + histogramBarWidth(task.chart) / 2" y="199" class="tick-label" text-anchor="middle">
              {{ bin.label }}
            </text>
          </g>
          <text x="290" y="232" class="axis-title" text-anchor="middle">Pendlingstid (minuter)</text>
          <text x="19" y="108" class="axis-title" text-anchor="middle" transform="rotate(-90 19 108)">Antal resor</text>
        </svg>

        <svg
          v-else-if="!task.predictBeforeChart || predictionRevealed"
          class="chart"
          viewBox="0 0 560 280"
          role="group"
          aria-label="Interaktivt spridningsdiagram med regressionslinje"
        >
          <line x1="60" y1="220" x2="520" y2="220" class="axis-line" />
          <line x1="60" y1="35" x2="60" y2="220" class="axis-line" />
          <text x="290" y="260" class="axis-title" text-anchor="middle">X</text>
          <text x="19" y="125" class="axis-title" text-anchor="middle" transform="rotate(-90 19 125)">Y</text>
          <line
            :x1="scatterX(task.chart.xMin, task.chart)"
            :y1="scatterY(task.chart.intercept + task.chart.slope * task.chart.xMin, task.chart)"
            :x2="scatterX(task.chart.xMax, task.chart)"
            :y2="scatterY(task.chart.intercept + task.chart.slope * task.chart.xMax, task.chart)"
            class="regression-line"
          />
          <g
            v-for="point in task.chart.points"
            :key="point.id"
            :class="targetClasses(point.id, task, hasSubmitted)"
            role="button"
            tabindex="0"
            :aria-label="`Punkt x ${point.x}, y ${point.y}`"
            @click="chooseTarget(point.id, task, submit, hasSubmitted)"
            @keydown.enter.prevent="chooseTarget(point.id, task, submit, hasSubmitted)"
            @keydown.space.prevent="chooseTarget(point.id, task, submit, hasSubmitted)"
          >
            <circle :cx="scatterX(point.x, task.chart)" :cy="scatterY(point.y, task.chart)" r="6" class="scatter-point" />
            <circle :cx="scatterX(point.x, task.chart)" :cy="scatterY(point.y, task.chart)" r="17" class="point-hit" />
          </g>
        </svg>

        <p v-if="!task.predictBeforeChart || predictionRevealed" class="chart-instruction">
          Välj en del i diagrammet. Du kan klicka eller fokusera med tangentbordet och trycka Enter.
        </p>
        <p v-if="task.predictBeforeChart && predictionRevealed" class="prediction-feedback">
          Din förutsägelse: {{ task.predictionOptions.find(option => option.id === selectedPredictionId)?.label }}.
          Histogrammet visar observationerna som användes för att beräkna medelvärdet och standardavvikelsen.
        </p>
        <div v-if="hasSubmitted" class="answer-feedback" :class="answerCorrect ? 'success' : 'incorrect'" aria-live="polite">
          <p v-if="answerCorrect">{{ task.explanation }}</p>
          <template v-else>
            <p>{{ task.wrongExplanation ?? 'Inte riktigt. Den gröna markeringen visar rätt del av diagrammet.' }}</p>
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
import { chartTasks } from '../data/extraExercises.js';
import { correctChartTarget } from '../data/exerciseCalculations.js';
import { createRecommendedTaskSets } from '../data/recommendedExercises.js';

const tasks = [...chartTasks, ...createRecommendedTaskSets().chartTasks];
const selectedTargetId = ref('');
const selectedPredictionId = ref('');
const predictionRevealed = ref(false);

function boxX(value, chart) {
  return 60 + ((value - chart.axisMin) / (chart.axisMax - chart.axisMin)) * 440;
}

function boxTicks(chart) {
  return Array.from({ length: 5 }, (_, index) => chart.axisMin + ((chart.axisMax - chart.axisMin) * index) / 4);
}

function scatterX(value, chart) {
  return 60 + ((value - chart.xMin) / (chart.xMax - chart.xMin)) * 460;
}

function scatterY(value, chart) {
  return 220 - ((value - chart.yMin) / (chart.yMax - chart.yMin)) * 185;
}

function histogramX(index, chart) {
  return 60 + (index * 440) / chart.bins.length;
}

function histogramBarWidth(chart) {
  return 440 / chart.bins.length - 2;
}

function histogramBarHeight(bin, chart) {
  const maximum = Math.max(...chart.bins.map(item => item.count), 1);
  return (bin.count / maximum) * 125;
}

function histogramY(bin, chart) {
  return 180 - histogramBarHeight(bin, chart);
}

function targetClasses(id, task, hasSubmitted) {
  const correctId = correctChartTarget(task);
  return {
    'chart-hit': true,
    'chart-selected': selectedTargetId.value === id && !hasSubmitted,
    'chart-correct': hasSubmitted && id === correctId,
    'chart-incorrect': hasSubmitted && selectedTargetId.value === id && id !== correctId,
  };
}

function chooseTarget(id, task, submit, hasSubmitted) {
  if (hasSubmitted) return;
  selectedTargetId.value = id;
  submit(id === correctChartTarget(task));
}

function revealChart(task, recordFirstTryMiss) {
  if (!selectedPredictionId.value) return;
  if (selectedPredictionId.value !== task.predictionAnswer) recordFirstTryMiss();
  predictionRevealed.value = true;
}

function retry(tryAgain) {
  selectedTargetId.value = '';
  tryAgain();
}

function goNext(nextQuestion) {
  selectedTargetId.value = '';
  selectedPredictionId.value = '';
  predictionRevealed.value = false;
  nextQuestion();
}
</script>

<style scoped>
.task-card { display: grid; gap: .85rem; }
.task-prompt { color: #293348; font-size: 1rem; font-weight: 700; line-height: 1.55; }
.chart { display: block; width: 100%; max-height: 340px; border: 1px solid #e6e9f1; border-radius: 14px; background: #fff; touch-action: manipulation; }
.axis-line { stroke: #9aa2b3; stroke-width: 1.5; }
.tick-label { fill: #758096; font-size: 12px; }
.axis-title { fill: #59647a; font-size: 14px; font-weight: 700; }
.whisker-line, .quartile-line { stroke: #6558d9; stroke-width: 3; }
.box-shape { fill: #e8e5ff; stroke: #6558d9; stroke-width: 2; }
.median-line { stroke: #5145b8; stroke-width: 4; }
.hit-line { stroke: transparent; stroke-width: 24; pointer-events: stroke; }
.box-hit { fill: transparent; pointer-events: all; }
.outlier-dot { fill: #6558d9; stroke: #fff; stroke-width: 2; }
.point-hit { fill: transparent; pointer-events: all; }
.regression-line { stroke: #6558d9; stroke-width: 3; }
.histogram-bar { fill: #9289e6; stroke: #6558d9; stroke-width: 1.5; cursor: pointer; }
.chart-correct .histogram-bar { fill: #72b77f; stroke: #347248; stroke-width: 3; }
.chart-incorrect .histogram-bar { fill: #eaa09a; stroke: #a44c48; stroke-width: 3; }
.scatter-point { fill: #6558d9; stroke: #fff; stroke-width: 2; }
.chart-hit { cursor: pointer; }
.chart-hit:focus { outline: none; }
.chart-hit:focus .box-shape, .chart-hit:focus .scatter-point { stroke: #2f277c; stroke-width: 4; }
.chart-selected .box-shape, .chart-selected .scatter-point, .chart-selected .outlier-dot { stroke: #5145b8; stroke-width: 4; }
.chart-correct .box-shape { fill: #e5f5e9; stroke: #347248; stroke-width: 4; }
.chart-correct .median-line, .chart-correct .quartile-line, .chart-correct .whisker-line { stroke: #347248; stroke-width: 5; }
.chart-correct .scatter-point, .chart-correct .outlier-dot { fill: #4a9b5e; stroke: #26733b; stroke-width: 4; }
.chart-incorrect .box-shape, .chart-incorrect .scatter-point, .chart-incorrect .outlier-dot { fill: #fdeceb; stroke: #a44c48; stroke-width: 4; }
.chart-instruction { color: #758096; font-size: .82rem; }
.prediction-options { display: flex; flex-wrap: wrap; gap: .55rem; padding: 0; border: 0; }
.prediction-options legend { width: 100%; margin-bottom: .15rem; color: #606b81; font-size: .82rem; font-weight: 800; }
.prediction-option { min-height: 42px; padding: .6rem .8rem; border: 1px solid #e1e4ed; border-radius: 10px; background: #fff; color: #465168; font: inherit; font-size: .84rem; cursor: pointer; }
.prediction-option.selected { border-color: #9289e6; background: #f5f3ff; color: #5145b8; }
.prediction-feedback { color: #606b81; font-size: .82rem; }
.answer-feedback { padding: .8rem .9rem; border-radius: 11px; font-size: .86rem; line-height: 1.55; }
.answer-feedback p { margin: 0; }
.answer-feedback.success { border: 1px solid #b7dfc1; background: #f2faf4; color: #347248; }
.answer-feedback.incorrect { border: 1px solid #edc3c0; background: #fff7f6; color: #a44c48; }
.primary-btn, .secondary-btn { min-height: 43px; padding: 0 .95rem; border: 0; border-radius: 10px; font: inherit; font-size: .84rem; font-weight: 750; cursor: pointer; }
.primary-btn { background: #6558d9; color: #fff; }
.secondary-btn { border: 1px solid #e1e4ed; background: #fff; color: #465168; }
</style>
