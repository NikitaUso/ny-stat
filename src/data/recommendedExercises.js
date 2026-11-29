import { fiveNumberSummary, mean, median, sampleStandardDeviation } from './statisticsCalculations.js';

const formatNumber = value => Number(value).toLocaleString('sv-SE', { maximumFractionDigits: 2 });
const metadata = (id, objective, variantKind) => ({ id, objective, variantKind });
const randomInteger = (random, min, max) => min + Math.floor(random() * (max - min + 1));
const shuffle = (items, random) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
};

function makeErrorTask({
  id, objective, variantKind, prompt, before, wrong, after, correction,
  alternatives, explanation, wrongExplanation,
}) {
  return {
    ...metadata(id, objective, variantKind),
    prompt,
    fragments: [
      { id: 'before', text: before },
      { id: 'error', text: wrong, isError: true },
      { id: 'after', text: after },
    ],
    replacements: [
      { id: `${id}-correct`, text: correction, correct: true },
      ...alternatives.map((text, index) => ({ id: `${id}-alt-${index + 1}`, text })),
    ],
    correction: `${before}${correction}${after}`,
    explanation,
    wrongExplanation,
  };
}

function makeSortTask(id, objective, variantKind, prompt, cards, categories) {
  return { ...metadata(id, objective, variantKind), prompt, categories, cards };
}

function makeNumericData(random, baseValues) {
  return shuffle(baseValues.map(value => value + randomInteger(random, -2, 2)), random);
}

function makeStatsTask(id, objective, variantKind, values, context) {
  const average = mean(values);
  const sorted = [...values].sort((a, b) => a - b);
  const range = sorted.at(-1) - sorted[0];
  const deviation = sampleStandardDeviation(values);
  return {
    ...metadata(id, objective, variantKind),
    prompt: `Beräkna medelvärde, median, variationsbredd och stickprovsstandardavvikelse för ${context}. Använd s med n − 1 och avrunda till två decimaler.`,
    facts: [['Observationer', values.join(', ')], ['Antal', values.length]],
    values,
    steps: [
      {
        prompt: 'Beräkna medelvärdet x̄. Avrunda till två decimaler.',
        answer: average,
        hint: `Summera värdena (${formatNumber(values.reduce((sum, value) => sum + value, 0))}) och dela med ${values.length}.`,
      },
      {
        prompt: 'Ange medianen. Avrunda till två decimaler om det behövs.',
        answer: median(values),
        hint: `Ordna värdena från minst till störst: ${sorted.join(', ')}.`,
      },
      {
        prompt: 'Beräkna variationsbredden.',
        answer: range,
        hint: `Ta största värdet ${sorted.at(-1)} minus minsta värdet ${sorted[0]}.`,
      },
      {
        prompt: 'Beräkna stickprovsstandardavvikelsen s. Dela summan av kvadrerade avvikelser med n − 1.',
        answer: deviation,
        hint: `Använd s = √(Σ(xᵢ − x̄)² / (n − 1)) med n = ${values.length}.`,
      },
    ],
    explanation: `Medelvärdet är ${formatNumber(average)}, medianen ${formatNumber(median(values))}, variationsbredden ${formatNumber(range)} och s ≈ ${formatNumber(deviation)}. Standardavvikelsen anges i samma enhet som observationerna.`,
  };
}

function makeFiveNumberTask(id, variantKind, values, context) {
  const summary = fiveNumberSummary(values);
  const average = mean(values);
  const deviation = sampleStandardDeviation(values);
  const iqr = summary.q3 - summary.q1;
  const sorted = [...values].sort((a, b) => a - b);
  return {
    ...metadata(id, '3.20', variantKind),
    prompt: `Använd kursens metod: Q₁ och Q₃ är medianerna av de två halvorna. Beräkna sammanfattningen för ${context}. Använd s med n − 1 och avrunda till två decimaler.`,
    facts: [['Observationer', values.join(', ')], ['Antal', values.length]],
    values,
    steps: [
      { prompt: 'Vad är minsta värdet?', answer: summary.min, hint: `Sortera först observationerna: ${sorted.join(', ')}.` },
      { prompt: 'Vad är Q₁, medianen av den nedre halvan?', answer: summary.q1, hint: `Nedre halvan är ${sorted.slice(0, Math.floor(sorted.length / 2)).join(', ')}.` },
      { prompt: 'Vad är medianen Q₂?', answer: summary.median, hint: 'Vid jämnt antal tar du medelvärdet av de två mittersta observationerna.' },
      { prompt: 'Vad är Q₃, medianen av den övre halvan?', answer: summary.q3, hint: `Övre halvan är ${sorted.slice(Math.ceil(sorted.length / 2)).join(', ')}.` },
      { prompt: 'Vad är största värdet?', answer: summary.max, hint: `Det största ordnade värdet är ${summary.max}.` },
      { prompt: 'Beräkna kvartilavståndet IQR = Q₃ − Q₁.', answer: iqr, hint: `Subtrahera Q₁ = ${summary.q1} från Q₃ = ${summary.q3}.` },
      { prompt: 'Beräkna medelvärdet. Avrunda till två decimaler.', answer: average, hint: `Summera observationerna och dela med ${values.length}.` },
      { prompt: 'Beräkna stickprovsstandardavvikelsen s med n − 1. Avrunda till två decimaler.', answer: deviation, hint: `Använd s = √(Σ(xᵢ − x̄)² / (${values.length} − 1)).` },
    ],
    explanation: `Femtalssammanfattningen är ${summary.min}; ${summary.q1}; ${summary.median}; ${summary.q3}; ${summary.max}. IQR = ${formatNumber(iqr)}, medelvärdet = ${formatNumber(average)} och s ≈ ${formatNumber(deviation)}.`,
  };
}

function makeWeightedTask(id, variantKind, groupA, groupB, context, equalSizes = false) {
  const totalN = groupA.n + groupB.n;
  const weightedSum = groupA.n * groupA.mean + groupB.n * groupB.mean;
  const combinedMean = weightedSum / totalN;
  const steps = [];
  if (equalSizes) {
    steps.push({
      prompt: 'Fungerar det enkla genomsnittet av gruppmedelvärdena i just det här fallet?',
      options: [
        { id: 'yes', label: 'Ja, grupperna är lika stora', correct: true },
        { id: 'no', label: 'Nej, gruppmedelvärden får aldrig genomsnittas' },
        { id: 'unknown', label: 'Det går inte att avgöra utan rådata' },
      ],
      answerId: 'yes',
      hint: 'Jämför gruppstorlekarna: de är lika stora.',
    });
  } else {
    steps.push({
      prompt: 'Kan du beräkna det gemensamma medelvärdet utan att känna till gruppstorlekarna?',
      options: [
        { id: 'need-sizes', label: 'Nej, gruppernas relativa storlek behövs', correct: true },
        { id: 'simple', label: 'Ja, ta alltid ett enkelt genomsnitt av gruppmedelvärdena' },
        { id: 'need-sd', label: 'Nej, standardavvikelsen i varje grupp behövs' },
      ],
      answerId: 'need-sizes',
      hint: 'Varje grupps medelvärde behöver viktas efter hur många personer gruppen innehåller.',
    });
  }
  steps.push(
    { prompt: 'Hur många personer ingår i grupperna tillsammans?', answer: totalN, hint: `Addera gruppstorlekarna ${groupA.n} + ${groupB.n}.` },
    { prompt: 'Beräkna summan av gruppernas värden: n₁x̄₁ + n₂x̄₂.', answer: weightedSum, hint: `Räkna ${groupA.n} × ${formatNumber(groupA.mean)} + ${groupB.n} × ${formatNumber(groupB.mean)}.` },
    { prompt: 'Dela den viktade summan med det totala antalet. Avrunda till två decimaler.', answer: combinedMean, hint: `Dela ${formatNumber(weightedSum)} med ${totalN}.` },
  );
  return {
    ...metadata(id, '3.16', variantKind),
    prompt: `${context} Grupp A har ${groupA.n} personer och medelvärdet ${formatNumber(groupA.mean)}. Grupp B har ${groupB.n} personer och medelvärdet ${formatNumber(groupB.mean)}.`,
    facts: [['Grupp A: antal', groupA.n], ['Grupp A: medelvärde', formatNumber(groupA.mean)], ['Grupp B: antal', groupB.n], ['Grupp B: medelvärde', formatNumber(groupB.mean)]],
    steps,
    explanation: `${groupA.n} × ${formatNumber(groupA.mean)} + ${groupB.n} × ${formatNumber(groupB.mean)} = ${formatNumber(weightedSum)}. Dividerat med ${totalN} blir det gemensamma medelvärdet ${formatNumber(combinedMean)}.${equalSizes ? ' Eftersom grupperna är lika stora fungerar det enkla genomsnittet av gruppmedelvärdena.' : ''}`,
  };
}

function makeEmpiricalRuleTask(id, variantKind, context, average, deviation, unusualValue) {
  const intervalOptions = (multiples, correct) => [
    { id: 'correct', label: correct, correct: true },
    { id: 'narrower', label: `${formatNumber(average - (multiples === 1 ? 2 : 1) * deviation)}–${formatNumber(average + (multiples === 1 ? 2 : 1) * deviation)}` },
    { id: 'wider', label: `${formatNumber(average - (multiples === 3 ? 2 : 3) * deviation)}–${formatNumber(average + (multiples === 3 ? 2 : 3) * deviation)}` },
  ];
  const z = (unusualValue - average) / deviation;
  return {
    ...metadata(id, '3.23', variantKind),
    prompt: `${context} Anta att fördelningen är ungefär klockformad. Avrunda intervallgränser till hela enheter.`,
    facts: [['Medelvärde', formatNumber(average)], ['Stickprovsstandardavvikelse s', formatNumber(deviation)], ['Observerat värde att bedöma', formatNumber(unusualValue)]],
    steps: [
      { prompt: 'Vilket intervall innehåller ungefär 68 % av värdena?', options: intervalOptions(1, `${formatNumber(average - deviation)}–${formatNumber(average + deviation)}`), answerId: 'correct', hint: 'Använd medelvärdet ± 1 standardavvikelse.' },
      { prompt: 'Vilket intervall innehåller ungefär 95 % av värdena?', options: intervalOptions(2, `${formatNumber(average - 2 * deviation)}–${formatNumber(average + 2 * deviation)}`), answerId: 'correct', hint: 'Använd medelvärdet ± 2 standardavvikelser.' },
      { prompt: 'Vilket intervall innehåller ungefär 99,7 % av värdena?', options: intervalOptions(3, `${formatNumber(average - 3 * deviation)}–${formatNumber(average + 3 * deviation)}`), answerId: 'correct', hint: 'Använd medelvärdet ± 3 standardavvikelser.' },
      { prompt: `Hur många standardavvikelser från medelvärdet ligger ${formatNumber(unusualValue)}? Avrunda till en decimal.`, answer: z, tolerance: 0.05, hint: 'Beräkna (värde − medelvärde) / standardavvikelse.' },
    ],
    explanation: `${formatNumber(unusualValue)} ligger ${formatNumber(z)} standardavvikelser från medelvärdet. Under antagandet om en ungefär klockformad fördelning är värdet ovanligt om det ligger så långt ut.`,
  };
}

function makeIqrFenceTask(id, variantKind, context, summary, expectedConclusion, conclusionText, shapeText, shapeId) {
  const iqr = summary.q3 - summary.q1;
  const lowerFence = summary.q1 - 1.5 * iqr;
  const upperFence = summary.q3 + 1.5 * iqr;
  const conclusionOptions = [
    { id: 'high', label: 'Minst ett högt extremvärde; sammanfattningen räcker inte för att räkna hur många.', correct: expectedConclusion === 'high' },
    { id: 'low', label: 'Minst ett lågt extremvärde; sammanfattningen räcker inte för att räkna hur många.', correct: expectedConclusion === 'low' },
    { id: 'none', label: 'Inget yttervärde ligger utanför gränserna.', correct: expectedConclusion === 'none' },
    { id: 'exact', label: 'Det finns exakt ett extremvärde eftersom ett yttervärde passerar gränsen.' },
  ];
  return {
    ...metadata(id, '3.34', variantKind),
    prompt: `${context} Använd regeln att ett värde är extremt om det är mindre än den nedre gränsen eller större än den övre.`,
    facts: [['Minimum', formatNumber(summary.min)], ['Q₁', formatNumber(summary.q1)], ['Median', formatNumber(summary.median)], ['Q₃', formatNumber(summary.q3)], ['Maximum', formatNumber(summary.max)]],
    steps: [
      { prompt: 'Beräkna IQR = Q₃ − Q₁.', answer: iqr, hint: `Räkna ${formatNumber(summary.q3)} − ${formatNumber(summary.q1)}.` },
      { prompt: 'Beräkna den nedre gränsen Q₁ − 1,5 × IQR.', answer: lowerFence, hint: `Räkna ${formatNumber(summary.q1)} − 1,5 × ${formatNumber(iqr)}.` },
      { prompt: 'Beräkna den övre gränsen Q₃ + 1,5 × IQR.', answer: upperFence, hint: `Räkna ${formatNumber(summary.q3)} + 1,5 × ${formatNumber(iqr)}.` },
      { prompt: 'Vad kan du dra för slutsats om extremvärden?', options: conclusionOptions, answerId: expectedConclusion, hint: 'Jämför minimum och maximum med gränserna. Ett värde exakt på gränsen räknas inte som extremt.' },
      { prompt: 'Vilken tolkning av fördelningens form är rimlig?', options: [
        { id: shapeId, label: shapeText, correct: true },
        { id: 'normal', label: 'Femtalssammanfattningen bevisar att fördelningen är normalfördelad.' },
        { id: 'exact-count', label: 'Sammanfattningen visar exakt hur många extremvärden det finns.' },
      ], answerId: shapeId, hint: 'En lång svans kan tyda på skevhet, men femtalssammanfattningen visar inte hela fördelningen.' },
    ],
    explanation: `IQR = ${formatNumber(iqr)}. Gränserna är ${formatNumber(lowerFence)} och ${formatNumber(upperFence)}. ${conclusionText}`,
  };
}

function makeInterpretDifferenceTask(id, objective, variantKind, prompt, rows, firstValue, secondValue, firstLabel, secondLabel, conclusion, explanation, alternativeConclusions, unit = 'enheter') {
  const gap = Math.abs(firstValue - secondValue);
  const direction = firstValue > secondValue ? 'first-higher' : firstValue < secondValue ? 'second-higher' : 'equal';
  return {
    ...metadata(id, objective, variantKind),
    prompt,
    resultRows: rows,
    numberBefore: 'Skillnaden mellan medelvärde och median är',
    numberAfter: '.',
    numberAnswer: gap,
    tolerance: 0.01,
    numberUnit: unit,
    wordBefore: 'Välj tolkning:',
    wordOptions: [
      { id: conclusion, label: explanation.conclusion },
      ...alternativeConclusions.map((label, index) => ({ id: `${id}-other-${index + 1}`, label })),
    ],
    wordAnswer: conclusion,
    explanation: explanation.text,
    wrongExplanation: `Jämför först de två måtten. ${firstLabel}: ${formatNumber(firstValue)}; ${secondLabel}: ${formatNumber(secondValue)}. ${explanation.text}`,
    comparisonDirection: direction,
  };
}

function makeGroupComparisonTask(id, variantKind, context, groupA, groupB) {
  const difference = groupA.mean - groupB.mean;
  const moreSpread = groupA.sd > groupB.sd ? 'A' : groupA.sd < groupB.sd ? 'B' : 'equal';
  const groupOptions = [
    { id: 'A', label: 'Grupp A', correct: moreSpread === 'A' },
    { id: 'B', label: 'Grupp B', correct: moreSpread === 'B' },
    { id: 'equal', label: 'Lika stor spridning', correct: moreSpread === 'equal' },
  ];
  return {
    ...metadata(id, '3.22', variantKind),
    prompt: `${context} Beräkna hur mycket grupp A:s medelvärde skiljer sig från grupp B:s, avrunda till två decimaler och avgör vilken grupp som har störst spridning.`,
    resultRows: [['Grupp A: medelvärde', formatNumber(groupA.mean)], ['Grupp A: stickprovsstandardavvikelse s', formatNumber(groupA.sd)], ['Grupp B: medelvärde', formatNumber(groupB.mean)], ['Grupp B: stickprovsstandardavvikelse s', formatNumber(groupB.sd)]],
    numberBefore: 'Skillnaden (A − B) i medelvärde är',
    numberAfter: 'poäng.',
    numberAnswer: difference,
    numberUnit: '',
    tolerance: 0.01,
    wordBefore: 'Vilken grupp har större spridning?',
    wordOptions: groupOptions,
    wordAnswer: moreSpread,
    explanation: `Grupp A:s medelvärde är ${formatNumber(difference)} poäng högre. Större stickprovsstandardavvikelse har ${moreSpread === 'equal' ? 'grupperna lika mycket' : `grupp ${moreSpread}`}. Nivå och spridning beskriver olika saker.`,
    wrongExplanation: `Medelvärdesskillnaden är ${formatNumber(difference)}. Jämför sedan s separat: A = ${formatNumber(groupA.sd)} och B = ${formatNumber(groupB.sd)}.`,
  };
}

function makeHistogram(values, binWidth = 10) {
  const maxValue = Math.ceil(Math.max(...values) / binWidth) * binWidth;
  const bins = Array.from({ length: Math.ceil(maxValue / binWidth) }, (_, index) => {
    const lower = index * binWidth;
    const upper = lower + binWidth;
    const count = values.filter(value => value >= lower && (value < upper || (index === Math.ceil(maxValue / binWidth) - 1 && value <= upper))).length;
    return { id: `bin-${index}`, lower, upper, count, label: `${lower}–${upper}` };
  });
  const lastNonEmpty = bins.findLast(bin => bin.count > 0);
  return { bins, targetId: lastNonEmpty.id, axisMax: maxValue, binWidth };
}

function makeBoxplot(values) {
  const summary = fiveNumberSummary(values);
  const iqr = summary.q3 - summary.q1;
  const lowerFence = summary.q1 - 1.5 * iqr;
  const upperFence = summary.q3 + 1.5 * iqr;
  const inside = values.filter(value => value >= lowerFence && value <= upperFence);
  const outsideLow = values.filter(value => value < lowerFence).sort((a, b) => a - b);
  const outsideHigh = values.filter(value => value > upperFence).sort((a, b) => a - b);
  const outliers = [...outsideLow, ...outsideHigh];
  const axisMin = Math.floor(Math.min(...values) / 10) * 10;
  const axisMax = Math.ceil(Math.max(...values) / 10) * 10 || 10;
  return {
    chart: {
      type: 'boxplot',
      min: Math.min(...inside),
      q1: summary.q1,
      median: summary.median,
      q3: summary.q3,
      max: Math.max(...inside),
      outliers,
      axisMin,
      axisMax: axisMax === axisMin ? axisMin + 10 : axisMax,
      lowerFence,
      upperFence,
      values,
    },
    summary,
    lowerFence,
    upperFence,
    outsideLow,
    outsideHigh,
  };
}

function makeQuartileChartTask(id, variantKind, values, context, targetId) {
  const { chart, summary } = makeBoxplot(values);
  return {
    ...metadata(id, '3.20', variantKind),
    prompt: `Läs femtalssammanfattningen för ${context}. Klicka på ${targetId === 'median' ? 'medianlinjen' : targetId === 'q1' ? 'Q₁ vid lådans vänstra kant' : 'Q₃ vid lådans högra kant'}.`,
    chart,
    targetId,
    explanation: `Med kursens metod är Q₁ = ${formatNumber(summary.q1)}, medianen ${formatNumber(summary.median)} och Q₃ = ${formatNumber(summary.q3)}.`,
  };
}

function makeModifiedBoxplotTask(id, variantKind, values, context, targetId) {
  const result = makeBoxplot(values);
  const { chart, outsideLow, outsideHigh, lowerFence, upperFence } = result;
  const targetValue = targetId === 'upperWhisker' ? chart.max : targetId === 'lowerWhisker' ? chart.min : chart.outliers[0];
  const prompt = targetId.startsWith('outlier')
    ? `Klicka på det höga eller låga extremvärdet i det modifierade låddiagrammet för ${context}.`
    : `Klicka på den faktiska observation som avslutar ${targetId === 'upperWhisker' ? 'den övre' : 'den nedre'} whiskern för ${context}.`;
  return {
    ...metadata(id, '3.34', variantKind),
    prompt,
    chart,
    targetId,
    explanation: `IQR = ${formatNumber(chart.q3 - chart.q1)}. Gränserna är ${formatNumber(lowerFence)} och ${formatNumber(upperFence)}. Whiskern slutar vid den faktiska observationen ${formatNumber(targetValue)} innanför gränsen. ${outsideLow.length + outsideHigh.length ? `Utanför ligger ${[...outsideLow, ...outsideHigh].join(', ')}.` : 'Värdet på gränsen räknas inte som extremvärde; regeln kräver ett värde utanför gränsen.'}`,
  };
}

function makeRemovalTask(id, variantKind, values, removedIndex, context) {
  const before = sampleStandardDeviation(values);
  const afterValues = values.filter((_, index) => index !== removedIndex);
  const after = sampleStandardDeviation(afterValues);
  const change = after > before ? 'increase' : after < before ? 'decrease' : 'same';
  const options = [
    { id: 'decrease', label: 'Stickprovsstandardavvikelsen minskar' },
    { id: 'increase', label: 'Stickprovsstandardavvikelsen ökar' },
    { id: 'same', label: 'Stickprovsstandardavvikelsen är oförändrad' },
  ].map(option => ({ ...option, correct: option.id === change }));
  return {
    ...metadata(id, '3.21', variantKind),
    prompt: `${context} Välj först vad som händer med s när observationen ${values[removedIndex]} tas bort.`,
    kind: 'sd-remove',
    dataValues: values,
    predictionOptions: options,
    predictionAnswer: change,
    slider: { label: 'Observation som tas bort', min: 0, max: values.length - 1, step: 1, start: removedIndex, values },
    explanationFor: index => {
      const currentValue = values[index];
      const currentAfter = sampleStandardDeviation(values.filter((_, valueIndex) => valueIndex !== index));
      const currentBefore = sampleStandardDeviation(values);
      return `När ${currentValue} tas bort ändras s från ${formatNumber(currentBefore)} till ${formatNumber(currentAfter)}. ${currentAfter < currentBefore ? 'Spridningen minskar eftersom värdet låg långt från medelvärdet.' : currentAfter > currentBefore ? 'Spridningen ökar eftersom värdet låg nära medelvärdet och de kvarvarande värdena blir mer utspridda i förhållande till sitt nya medelvärde.' : 'Spridningen blir oförändrad.'}`;
    },
  };
}

function makeRightSkewedData(random, baseValues) {
  return baseValues.map(value => Math.max(0, value + randomInteger(random, -2, 2)));
}

function makeHistogramTask(id, variantKind, values, context) {
  const histogram = makeHistogram(values);
  const average = mean(values);
  const deviation = sampleStandardDeviation(values);
  return {
    ...metadata(id, '3.30', variantKind),
    predictionPrompt: `${context} Tiderna har en nedre gräns vid noll. Innan du ser diagrammet: vilken form väntar du dig?`,
    chartPrompt: 'Histogrammet visar samma pendlingsdata. Klicka på intervallet längst ut i den högra svansen.',
    predictBeforeChart: true,
    predictionOptions: [
      { id: 'right', label: 'En lång svans åt höger' },
      { id: 'left', label: 'En lång svans åt vänster' },
      { id: 'symmetric', label: 'Ungefär symmetrisk form' },
    ],
    predictionAnswer: 'right',
    chart: { type: 'histogram', bins: histogram.bins, axisMin: 0, axisMax: histogram.axisMax, targetId: histogram.targetId, values },
    targetId: histogram.targetId,
    explanation: `I samma data är medelvärdet ${formatNumber(average)} minuter och s ≈ ${formatNumber(deviation)} minuter. Histogrammet har en lång högersvans. Pendlingstid kan inte vara negativ, medan några resor kan bli långa; sammanfattningsmåtten ensamma bestämmer dock inte formen.`,
    wrongExplanation: 'Tiderna kan inte gå under noll, men en del resor kan bli långa. Det gör högerskevhet rimlig att förvänta sig; histogrammet visar hur just dessa data faktiskt ser ut.',
  };
}

function makeConfidenceSampleSizeTask(id, variantKind, s, confidence, initialN) {
  return {
    ...metadata(id, 'extra-confidence-interval', variantKind),
    prompt: `Ett konfidensintervall för medelvärdet har konfidensgrad ${confidence} % och stickprovsstandardavvikelsen s = ${s}. Övriga förutsättningar hålls lika. Vad händer med intervallets bredd när stickprovet blir större?`,
    kind: 'confidence-n',
    predictionOptions: [
      { id: 'decrease', label: 'Intervallet blir smalare' },
      { id: 'increase', label: 'Intervallet blir bredare' },
      { id: 'same', label: 'Bredden ändras inte' },
    ],
    predictionAnswer: 'decrease',
    slider: { label: 'Stickprovsstorlek n', min: initialN, max: initialN * 4, step: 1, start: initialN },
    s,
    confidenceLevel: confidence,
    estimate: 50,
    wrongExplanation: `När n ökar minskar standardfelet s/√n. Med samma konfidensgrad minskar därför felmarginalen och intervallet blir smalare.`,
    explanation: `Med s = ${s} och konfidensgrad ${confidence} % hålls de övriga delarna lika. När n ökar från ${initialN} till ${initialN * 4} minskar standardfelet och intervallet blir smalare.`,
  };
}

function createFormulaTasks() {
  return [
    {
      ...metadata('rec-3-27-variance-formula', '3.27', 'course-case'),
      prompt: 'Bygg formeln för stickprovsvariansen. Skriv ut enheten i kvadrat när observationerna mäts i minuter.',
      prefix: 's² =',
      layout: 'fraction',
      slots: [{ id: 'numerator', correct: 'sum-squared' }, { id: 'denominator', correct: 'n-minus-one' }],
      symbols: [
        { id: 'sum-squared', label: 'Σ(xᵢ − x̄)²' },
        { id: 'n-minus-one', label: 'n − 1' },
        { id: 'n', label: 'n' },
        { id: 'sum-x', label: 'Σxᵢ' },
      ],
      explanation: 'Stickprovsvariansen är s² = Σ(xᵢ − x̄)²/(n − 1). Om tiderna mäts i minuter anges variansen i min².',
    },
    {
      ...metadata('rec-3-27-sd-from-variance', '3.27', 'independent-variant'),
      prompt: 'Bygg uttrycket för att få standardavvikelsen från variansen.',
      prefix: 's = √',
      layout: 'single',
      slots: [{ id: 'value', correct: 'variance' }],
      symbols: [
        { id: 'variance', label: 's²' },
        { id: 'sd', label: 's' },
        { id: 'mean', label: 'x̄' },
      ],
      explanation: 'Standardavvikelsen är kvadratroten ur variansen. Om variansen är 25 min² blir s = 5 min.',
    },
    {
      ...metadata('rec-3-27-variance-unit', '3.27', 'independent-variant'),
      prompt: 'En observation mäts i centimeter. Bygg enheten för variansen.',
      prefix: 'Enhet för varians =',
      layout: 'single',
      slots: [{ id: 'value', correct: 'cm-squared' }],
      symbols: [
        { id: 'cm-squared', label: 'cm²' },
        { id: 'cm', label: 'cm' },
        { id: 'cm-cubed', label: 'cm³' },
      ],
      explanation: 'Variansen bygger på kvadrerade avvikelser, så enheten blir cm². Standardavvikelsen skulle anges i cm.',
    },
  ];
}

function createFindErrorTasks() {
  return [
    makeErrorTask({
      id: 'rec-1-8-course', objective: '1.8', variantKind: 'course-case',
      prompt: '1 507 deltagare rapporterar motionsvanor. Andelarna i urvalet är 21,7 %, 39,1 %, 21,4 % och 17,8 %. En separat uppskattning för hela populationen är 12–18 % stillasittande.',
      before: 'Andelarna 21,7 %, 39,1 %, 21,4 % och 17,8 % beskriver ',
      wrong: 'hela populationen, medan intervallet 12–18 % bara beskriver deltagarna',
      after: '.',
      correction: 'deltagarna i urvalet; uppskattningen 12–18 % gäller hela populationen',
      alternatives: [
        'både deltagarna och hela populationen eftersom procentsatserna summerar till 100 %',
        'en konfidensgrad på 95 % för hela populationen',
      ],
      explanation: 'Andelarna är beskrivande statistik för de 1 507 deltagarna. Uppskattningen för hela populationen är inferentiell. Ingen konfidensgrad anges för intervallet.',
      wrongExplanation: 'Avgörande är vilken grupp påståendet gäller: de 1 507 deltagarna eller hela populationen. Uppgiften anger ingen konfidensgrad.',
    }),
    makeErrorTask({
      id: 'rec-1-8-workplace', objective: '1.8', variantKind: 'independent-variant',
      prompt: 'En arbetsplats frågar 240 av sina 1 200 anställda om restid. I urvalet har 35 % högst 20 minuters restid.',
      before: 'Andelen 35 % är ',
      wrong: 'en beskrivning av de 1 200 anställda eftersom urvalet kommer från arbetsplatsen',
      after: '.',
      correction: 'ett stickprovsmått för de 240 svarande; en slutsats om alla 1 200 anställda är inferentiell',
      alternatives: [
        'en populationsparameter för alla anställda eftersom 240 personer svarade',
        'ett mått som inte kan användas för att beskriva de svarande',
      ],
      explanation: '35 % beskriver dem som svarade. Att uppskatta andelen bland samtliga 1 200 anställda går utöver urvalet och är inferentiellt.',
      wrongExplanation: 'Att urvalet kommer från arbetsplatsen gör inte automatiskt urvalsandelen till en parameter för alla anställda.',
    }),
    makeErrorTask({
      id: 'rec-1-8-students', objective: '1.8', variantKind: 'independent-variant',
      prompt: 'En studentgrupp frågar 205 av 820 studenter om de cyklar till campus. 42 % av de tillfrågade svarar ja och 42 % av alla studenter gör det enligt en separat sammanställning.',
      before: 'Eftersom båda talen är 42 % betyder det att ',
      wrong: 'urvalsmåttet och populationsparametern är samma typ av mått',
      after: '.',
      correction: 'talen råkar vara lika, men det ena beskriver urvalet och det andra hela populationen',
      alternatives: [
        'urvalet måste innehålla alla 820 studenter',
        '42 % av de tillfrågade säkert är ett inferentiellt resultat',
      ],
      explanation: 'Samma tal kan förekomma för två olika grupper. Klassificeringen beror på vilken grupp talet beskriver, inte på om procentsatserna är lika.',
      wrongExplanation: 'Läs gruppen som varje tal gäller. Lika tal gör inte urvalet och populationen till samma grupp.',
    }),
    makeErrorTask({
      id: 'rec-3-17-course', objective: '3.17', variantKind: 'course-case',
      prompt: 'Medianutgiften är 2 350 kr i den ena gruppen och 866 kr i den andra. Responsvariabeln är utgift per person och den förklarande variabeln är grupptillhörighet, här kön.',
      before: 'De två gruppmedianerna kan vägas med gruppstorlekarna för att få ',
      wrong: 'den sammanlagda medianen för alla personer',
      after: '.',
      correction: 'gruppmedianerna räcker inte för att bestämma den sammanlagda medianen; rådata eller mer information om fördelningarna behövs',
      alternatives: [
        'den sammanlagda medianen så länge gruppstorlekarna är kända',
        'ett sammanlagt medelvärde utan att känna till gruppstorlekarna',
      ],
      explanation: 'Gruppernas medianer och storlekar räcker inte för att hitta medianen för de sammanslagna observationerna. Gruppmedianerna kan inte kombineras som gruppmedelvärden.',
      wrongExplanation: 'Att känna till gruppstorlekarna räcker inte för att väga ihop medianer. En median beror på observationernas ordning i hela den sammanslagna datamängden.',
    }),
    makeErrorTask({
      id: 'rec-3-17-small-data', objective: '3.17', variantKind: 'independent-variant',
      prompt: 'Grupp A har värden 0, 0 och 100. Grupp B har värden 40, 40 och 40. Båda grupperna har tre personer.',
      before: 'Gruppmedianerna är 0 och 40. Deras enkla genomsnitt är 20, så ',
      wrong: 'medianen för de sex personerna måste vara 20',
      after: '.',
      correction: 'den sammanslagna listan är 0, 0, 40, 40, 40, 100 och medianen är 40',
      alternatives: [
        'medianen för de sex personerna måste vara 0',
        'medianen kan räknas genom att summera gruppmedianerna och dela med sex',
      ],
      explanation: 'Medianen i den sammanslagna listan är medelvärdet av det tredje och fjärde värdet, alltså 40. Gruppmedianernas genomsnitt blir 20 och är fel.',
      wrongExplanation: 'Ordna alla sex observationer tillsammans. Gruppmedianerna tappar information om de övriga värdenas placering.',
    }),
    makeErrorTask({
      id: 'rec-3-17-means', objective: '3.17', variantKind: 'independent-variant',
      prompt: 'Två grupper har medelvärden 12 och 18. Grupp A har 10 personer och grupp B har 30.',
      before: 'Det gemensamma medelvärdet är ',
      wrong: '15 eftersom man alltid tar det enkla genomsnittet av gruppmedelvärdena',
      after: '.',
      correction: '16,5 eftersom grupp B innehåller fler personer och därför väger mer: (10×12 + 30×18)/40',
      alternatives: [
        '15, eftersom varje gruppmedelvärde alltid har samma vikt',
        '18, eftersom bara den större gruppen ska räknas',
      ],
      explanation: 'Det gemensamma medelvärdet är (10×12 + 30×18)/40 = 16,5. Gruppstorlekarna behövs för att vikta medelvärdena.',
      wrongExplanation: 'Det enkla genomsnittet ger grupperna lika stor vikt. Här innehåller grupp B tre gånger så många personer.',
    }),
    makeErrorTask({
      id: 'rec-3-27-minutes', objective: '3.27', variantKind: 'course-case',
      prompt: 'För en uppsättning tider i minuter har stickprovsvariansen beräknats till 25 min².',
      before: 'Variansen är 25 min², alltså är stickprovsstandardavvikelsen ',
      wrong: '25 minuter',
      after: '.',
      correction: '5 minuter eftersom standardavvikelsen är kvadratroten ur variansen',
      alternatives: [
        '625 minuter eftersom man kvadrerar variansen',
        '5 min² eftersom standardavvikelsen har samma enhet som variansen',
      ],
      explanation: '√25 min² = 5 min. Standardavvikelsen anges i samma enhet som observationerna; variansen anges i kvadrerade enheter.',
      wrongExplanation: 'Ta kvadratroten ur 25 och återgå från min² till minuter. Standardavvikelsen är 5 minuter.',
    }),
    makeErrorTask({
      id: 'rec-3-27-length', objective: '3.27', variantKind: 'independent-variant',
      prompt: 'En stickprovsstandardavvikelse för längd är s = 4 cm.',
      before: 'Variansen för dessa längder är ',
      wrong: '4 cm²',
      after: '.',
      correction: '16 cm² eftersom variansen är s²',
      alternatives: [
        '2 cm eftersom variansen är kvadratroten ur standardavvikelsen',
        '16 cm eftersom varians och standardavvikelse har samma enhet',
      ],
      explanation: 's² = 4² = 16 cm². När en längd mäts i centimeter får variansen enheten cm².',
      wrongExplanation: 'Kvadrera 4 cm: resultatet är 16 cm², inte 4 cm².',
    }),
    makeErrorTask({
      id: 'rec-3-27-conversion', objective: '3.27', variantKind: 'independent-variant',
      prompt: 'En maskin har en standardavvikelse på 0,5 timmar i drifttid.',
      before: 'Om tiden i stället uttrycks i minuter blir standardavvikelsen ',
      wrong: 'fortfarande 0,5',
      after: '.',
      correction: '30 minuter eftersom 0,5 timmar × 60 = 30 minuter',
      alternatives: [
        '0,5 minuter eftersom spridningen inte beror på enheten',
        '1 800 minuter eftersom man ska kvadrera omräkningsfaktorn',
      ],
      explanation: 'Standardavvikelsen följer samma omräkning som observationerna: 0,5 timmar är 30 minuter.',
      wrongExplanation: 'Byt enhet med samma faktor som tiden. En timme är 60 minuter, så 0,5 timmar är 30 minuter.',
    }),
    makeErrorTask({
      id: 'rec-3-29-course', objective: '3.29', variantKind: 'course-case',
      prompt: 'Elförbrukningen har medelvärde 10 449 kWh, standardavvikelse 7 489 kWh och maximum 336 240 kWh.',
      before: 'Sammanfattningen visar att det finns ',
      wrong: 'exakt en extrem observation och att fördelningen säkert är normalfördelad',
      after: '.',
      correction: 'ett mycket högt maximum som tyder på en lång högersvans; måtten räcker inte för att räkna extremvärden eller fastställa hela formen',
      alternatives: [
        'exakt 336 240 extremvärden',
        'en symmetrisk fördelning eftersom standardavvikelsen är mindre än medelvärdet',
      ],
      explanation: 'Maximum ligger långt över medelvärdet och tyder på en högersvans. Sammanfattningsmåtten visar inte exakt hur många extrema observationer som finns.',
      wrongExplanation: 'Ett högt maximum tyder på en lång högersvans, men utan hela datamaterialet kan vi inte räkna extremvärden eller slå fast exakt form.',
    }),
    makeErrorTask({
      id: 'rec-3-29-low-tail', objective: '3.29', variantKind: 'independent-variant',
      prompt: 'Kontosaldon har medelvärde 2 100 kr, standardavvikelse 800 kr och minimum −12 000 kr.',
      before: 'Minimum ligger långt under medelvärdet. Det ',
      wrong: 'bevisar att fördelningen har en lång högersvans',
      after: '.',
      correction: 'tyder på en lång vänstersvans, men sammanfattningsmåtten bestämmer inte fördelningens form säkert',
      alternatives: [
        'bevisar att exakt en person har ett extremvärde',
        'visar att alla saldon ligger nära medelvärdet',
      ],
      explanation: 'Ett mycket lågt minimum kan tyda på en lång svans åt vänster. Det är en rimlig tolkning, inte ett säkert bevis för hela fördelningens form.',
      wrongExplanation: 'Titta åt vilket håll det avvikande värdet ligger. Ett minimum långt under resten tyder på en vänstersvans.',
    }),
    makeErrorTask({
      id: 'rec-3-29-count', objective: '3.29', variantKind: 'independent-variant',
      prompt: 'En rapport visar medelvärde 48, median 40, standardavvikelse 15 och maximum 132.',
      before: 'Eftersom medelvärdet ligger över medianen kan vi säga att ',
      wrong: 'det finns exakt två extremvärden',
      after: '.',
      correction: 'högerskevhet är möjlig; sammanfattningsmåtten visar inte exakt antal extremvärden',
      alternatives: [
        'fördelningen måste vara symmetrisk',
        'maximum inte kan påverka medelvärdet',
      ],
      explanation: 'Medelvärdet över medianen och ett högt maximum kan tyda på högerskevhet. Exakt antal extremvärden kräver mer underlag.',
      wrongExplanation: 'Medelvärde, median, standardavvikelse och maximum räcker inte för att räkna hur många observationer som är extremvärden.',
    }),
    makeErrorTask({
      id: 'rec-extra-bias-voluntary', objective: 'extra-bias', variantKind: 'independent-variant',
      prompt: 'En kommun lägger ut en frivillig webbenkät om kollektivtrafik på sin webbplats. Personer med starka åsikter svarar oftare.',
      before: 'Resultatet kan behandlas som ett slumpmässigt urval eftersom ',
      wrong: 'alla kommuninvånare kunde öppna länken',
      after: '.',
      correction: 'deltagarna själva valde att svara; självselektion kan göra svaren mindre representativa',
      alternatives: [
        'webbenkäter alltid ger ett slumpmässigt urval',
        'antalet svar automatiskt tar bort snedvridning',
      ],
      explanation: 'Att länken är öppen för alla innebär inte att deltagarna valts slumpmässigt. Självselektion kan göra att vissa åsikter blir vanligare bland de svarande.',
      wrongExplanation: 'Skillnaden är hur personer hamnar i undersökningen. Frivilligt deltagande är inte samma sak som ett slumpmässigt urval.',
    }),
    makeErrorTask({
      id: 'rec-extra-bias-nonresponse', objective: 'extra-bias', variantKind: 'independent-variant',
      prompt: 'En myndighet väljer 800 personer slumpmässigt. Många av dem svarar inte på enkäten.',
      before: 'Det största problemet är självselektion eftersom ',
      wrong: 'de som inte svarar själva valde att ingå i urvalet',
      after: '.',
      correction: 'det kan uppstå bortfallsbias om de som svarar skiljer sig från dem som inte svarar',
      alternatives: [
        'slumpmässigt urval garanterar att alla svarar',
        'bortfall bara påverkar hur stort stickprovet är, aldrig slutsatsen',
      ],
      explanation: 'Personerna valdes slumpmässigt, men bortfallet kan ändå snedvrida resultatet om svarande och icke-svarande skiljer sig.',
      wrongExplanation: 'Urvalet var slumpmässigt. Problemet som uppstår när valda personer inte svarar kallas bortfallsbias.',
    }),
    makeErrorTask({
      id: 'rec-extra-bias-sensitive', objective: 'extra-bias', variantKind: 'independent-variant',
      prompt: 'Ett slumpmässigt urval får en känslig fråga om frånvaro. Några svarande tonar ned sin frånvaro.',
      before: 'Detta är självselektion eftersom ',
      wrong: 'några svarande inte berättar sanningen',
      after: '.',
      correction: 'svaren kan påverkas av mät- eller svarsbias även om urvalet drogs slumpmässigt',
      alternatives: [
        'alla känsliga frågor automatiskt ger bortfallsbias',
        'slumpmässigt urval gör svaren korrekta',
      ],
      explanation: 'Självselektion handlar om vilka som väljer att delta. Missvisande svar på en känslig fråga är i stället mät- eller svarsbias.',
      wrongExplanation: 'Urvalsmetoden och hur personer svarar är två skilda saker. Här gäller felet svarens tillförlitlighet.',
    }),
    makeErrorTask({
      id: 'rec-extra-ci-meaning', objective: 'extra-confidence-interval', variantKind: 'independent-variant',
      prompt: 'En metod används för att beräkna 95-procentiga konfidensintervall i många upprepade slumpmässiga urval.',
      before: '95 % betyder att ',
      wrong: 'det är 95 % sannolikhet att det sanna värdet ligger i just det redan beräknade intervallet',
      after: '.',
      correction: 'ungefär 95 % av intervallen från många upprepningar täcker det fasta sanna värdet',
      alternatives: [
        '95 % av observationerna alltid ligger i intervallet',
        'det sanna värdet rör sig mellan urvalen',
      ],
      explanation: 'Konfidensgraden beskriver hur metoden fungerar över upprepade urval. Den säger inte att 95 % av observationerna ligger i ett intervall.',
      wrongExplanation: 'Tänk på många upprepningar av samma metod: ungefär 95 % av de skapade intervallen täcker det fasta sanna värdet.',
    }),
    makeErrorTask({
      id: 'rec-3-30-course', objective: '3.30', variantKind: 'course-case',
      prompt: 'Pendlingstiden har medelvärde 19,8 minuter och standardavvikelse 13,6 minuter. Tiden kan inte vara negativ och vissa resor kan bli långa.',
      before: 'De två sammanfattningsmåtten visar ',
      wrong: 'att fördelningen säkert är normalfördelad och symmetrisk',
      after: '.',
      correction: 'inte formen entydigt; nollgränsen och möjliga långa resor gör högerskevhet rimlig att förvänta sig',
      alternatives: [
        'att exakt 68 % av resorna ligger mellan 6,2 och 33,4 minuter utan något fördelningsantagande',
        'att pendlingstiden kan vara negativ',
      ],
      explanation: 'Medelvärde och standardavvikelse bestämmer inte formen. En nedre gräns vid noll och en möjlighet till långa resor gör högerskevhet rimlig, men det är inte säkert utan att se data.',
      wrongExplanation: 'Medelvärde och standardavvikelse räcker inte för att fastställa formen. Tidsgränsen och långa resor gör högerskevhet rimlig att vänta sig.',
    }),
  ];
}

function createChooseMethodTasks() {
  const combinationOptions = [
    { id: 'weighted-mean', label: 'Vägt medelvärde' },
    { id: 'simple-mean', label: 'Enkelt medelvärde av gruppmedelvärdena' },
    { id: 'cannot-combine', label: 'Gruppmedelvärdena går inte att kombinera' },
  ];
  const makeTask = (id, variantKind, prompt, methodId, clueText, explanation) => ({
    ...metadata(id, '3.16', variantKind),
    prompt,
    methodId,
    methodOptions: combinationOptions,
    clueOptions: [
      { id: `${id}-key`, text: clueText, correct: true },
      { id: `${id}-distractor-1`, text: 'Gruppmedelvärdena har olika numeriska värden.' },
      { id: `${id}-distractor-2`, text: 'Uppgiften handlar om två grupper.' },
    ],
    explanation,
    wrongExplanation: 'Titta på gruppstorlekarna. Olika stora grupper ska väga olika tungt; lika stora grupper kan ge samma vikt.',
  });
  return [
    makeTask(
      'rec-3-16-course-method', 'course-case',
      'Två universitetsgrupper har 25 respektive 23 lärosäten. Hur ska deras medelavgifter kombineras för att få medelavgiften för alla 48?',
      'weighted-mean', 'Grupperna har olika storlek: 25 och 23.',
      'Vikta medelavgifterna med antalet universitet i respektive grupp.',
    ),
    makeTask(
      'rec-3-16-weighted-variant', 'independent-variant',
      'En grupp med 20 studenter har medelvärdet 60 poäng. En grupp med 30 studenter har medelvärdet 80. Vilken metod ger det gemensamma medelvärdet?',
      'weighted-mean', 'Den ena gruppen har 30 studenter och den andra 20.',
      'Använd (20×60 + 30×80)/50 = 72. Att ta (60+80)/2 ger lika vikt åt olika stora grupper.',
    ),
    makeTask(
      'rec-3-16-equal-variant', 'independent-variant',
      'Två lika stora grupper har medelvärdena 60 och 80 poäng. Vilken metod ger det gemensamma medelvärdet just här?',
      'simple-mean', 'Grupperna innehåller lika många personer.',
      'Det enkla genomsnittet fungerar här: (60+80)/2 = 70 eftersom gruppstorlekarna är lika.',
    ),
  ];
}

function createInterpretResultTasks(random) {
  const skew = [
    makeInterpretDifferenceTask(
      'rec-3-16-course-skew', '3.16', 'course-case',
      'Bland 25 privata universitet är medelavgiften 34 000 och medianen 32 500. Vad tyder jämförelsen på?',
      [['Medelavgift', '34 000'], ['Medianavgift', '32 500']],
      34000, 32500, 'medelavgiften', 'medianavgiften', 'right',
      { conclusion: 'Medelvärdet över medianen kan tyda på högerskevhet.', text: 'Medelvärdet ligger 1 500 över medianen. Det kan tyda på högerskevhet, men bevisar inte formen ensamt.' },
      ['Medelvärdet över medianen bevisar högerskevhet.', 'Medelvärdet över medianen kan tyda på vänsterskevhet.'],
      'kr',
    ),
    makeInterpretDifferenceTask(
      'rec-3-16-left-skew', '3.16', 'independent-variant',
      'En grupp har medelvärdet 42 och medianen 48. Vad tyder jämförelsen på?',
      [['Medelvärde', '42'], ['Median', '48']],
      42, 48, 'medelvärdet', 'medianen', 'left',
      { conclusion: 'Medelvärdet under medianen kan tyda på vänsterskevhet.', text: 'Medianen ligger 6 över medelvärdet. Det kan tyda på vänsterskevhet, men bevisar inte formen ensamt.' },
      ['Medelvärdet under medianen bevisar vänsterskevhet.', 'Medelvärdet under medianen kan tyda på högerskevhet.'],
    ),
    makeInterpretDifferenceTask(
      'rec-3-16-equal-shape', '3.16', 'independent-variant',
      'En grupp har medelvärdet 52 och medianen 52. Vad kan vi dra för slutsats om formen?',
      [['Medelvärde', '52'], ['Median', '52']],
      52, 52, 'medelvärdet', 'medianen', 'equal',
      { conclusion: 'Lika värden räcker inte ensamma för att avgöra fördelningens form.', text: 'Skillnaden är 0, men lika medelvärde och median bevisar inte att fördelningen är symmetrisk.' },
      ['Lika medelvärde och median bevisar att fördelningen är symmetrisk.', 'Lika medelvärde och median bevisar att fördelningen är skev.'],
    ),
  ];
  const groupAValues = [86, 89, 72, 77, 81, 85, 89, 73, 79, 83];
  const groupBValues = [32, 12, 11, 36, 22, 27, 12, 38];
  const generatedA = makeNumericData(random, [48, 50, 51, 53, 54, 55, 57, 59]);
  const generatedB = makeNumericData(random, [18, 30, 12, 38, 21, 33, 14, 36]);
  const sameMeanA = [12, 13, 14, 15, 16, 17];
  const sameMeanB = [2, 7, 12, 17, 22, 27];
  const comparisons = [
    makeGroupComparisonTask('rec-3-22-course', 'course-case', 'Fiktiva provpoäng i två grupper:', { mean: mean(groupAValues), sd: sampleStandardDeviation(groupAValues) }, { mean: mean(groupBValues), sd: sampleStandardDeviation(groupBValues) }),
    makeGroupComparisonTask('rec-3-22-higher-spread-a', 'generated-template', 'Fiktiva provpoäng i två grupper:', { mean: mean(generatedA), sd: sampleStandardDeviation(generatedA) }, { mean: mean(generatedB), sd: sampleStandardDeviation(generatedB) }),
    makeGroupComparisonTask('rec-3-22-same-mean', 'generated-template', 'Två träningsgrupper har samma medelvärde men olika spridning:', { mean: mean(sameMeanA), sd: sampleStandardDeviation(sameMeanA) }, { mean: mean(sameMeanB), sd: sampleStandardDeviation(sameMeanB) }),
  ];
  const percentiles = [
    {
      ...metadata('rec-extra-percentile-90', 'extra-normal-percentile', 'independent-variant'),
      prompt: 'En poäng ligger vid den 90:e percentilen. Hur stor andel ligger ungefär över poängen?',
      resultRows: [['Percentil', '90:e']],
      numberBefore: 'Andelen över poängen är ungefär',
      numberAfter: '',
      numberAnswer: 10,
      numberUnit: '%',
      wordBefore: 'Välj svans:',
      wordOptions: [{ id: 'above', label: 'Ovanför poängen' }, { id: 'below', label: 'Under poängen' }],
      wordAnswer: 'above',
      explanation: 'Ungefär 90 % ligger vid eller under den 90:e percentilen, så ungefär 10 % ligger över den.',
      wrongExplanation: 'Percentilen räknar andelen till vänster eller under värdet. 100 % − 90 % = ungefär 10 % ligger ovanför.',
    },
    {
      ...metadata('rec-extra-percentile-25', 'extra-normal-percentile', 'independent-variant'),
      prompt: 'En mättid ligger vid den 25:e percentilen. Hur stor andel ligger ungefär under respektive över mättiden?',
      resultRows: [['Percentil', '25:e']],
      numberBefore: 'Andelen under mättiden är ungefär',
      numberAfter: '',
      numberAnswer: 25,
      numberUnit: '%',
      wordBefore: 'Vilken andel ligger över mättiden?',
      wordOptions: [{ id: 'above-75', label: 'Ungefär 75 %' }, { id: 'above-25', label: 'Ungefär 25 %' }],
      wordAnswer: 'above-75',
      explanation: 'Ungefär 25 % ligger under den 25:e percentilen och 75 % ligger över den.',
      wrongExplanation: 'Percentilen anger andelen under värdet. Andelen ovanför blir ungefär 100 % − 25 % = 75 %.',
    },
    {
      ...metadata('rec-extra-percentile-75', 'extra-normal-percentile', 'independent-variant'),
      prompt: 'Ett provresultat ligger vid den 75:e percentilen. Välj rätt andel i den nedre svansen.',
      resultRows: [['Percentil', '75:e']],
      numberBefore: 'Andelen under resultatet är ungefär',
      numberAfter: '',
      numberAnswer: 75,
      numberUnit: '%',
      wordBefore: 'Rätt svans är:',
      wordOptions: [{ id: 'below', label: 'Den nedre svansen' }, { id: 'above', label: 'Den övre svansen' }],
      wordAnswer: 'below',
      explanation: 'Vid den 75:e percentilen ligger ungefär 75 % av värdena under eller vid resultatet.',
      wrongExplanation: 'Percentilen räknar andelen till vänster om värdet, inte andelen i den övre svansen.',
    },
  ];
  return { skew, comparisons, percentiles };
}

function createSortGroupTasks() {
  const scaleCategories = [
    { id: 'nominal', label: 'Nominal' },
    { id: 'ordinal', label: 'Ordinal' },
    { id: 'interval', label: 'Intervall' },
    { id: 'ratio', label: 'Kvot' },
  ];
  const variableTypeCategories = [
    { id: 'categorical', label: 'Kategorisk' },
    { id: 'discrete', label: 'Kvantitativ, diskret' },
    { id: 'continuous', label: 'Kvantitativ, kontinuerlig' },
  ];
  const possibleSdCategories = [
    { id: 'possible', label: 'Möjlig eller rimlig' },
    { id: 'impossible', label: 'Omöjlig under villkoren' },
  ];
  const tasks = [
    makeSortTask('rec-1-2-course', '1.2', 'course-case', 'Sortera varje del i rätt grupp: population, urval, stickprovsmått eller parameter.', [
      { id: 'fr-pop', text: 'Alla vuxna i Frankrike', categoryId: 'population', explanation: 'Detta är hela gruppen som undersökningen gäller.' },
      { id: 'fr-sample', text: '1 754 vuxna som tillfrågas', categoryId: 'sample', explanation: 'De tillfrågade utgör urvalet ur populationen.' },
      { id: 'fr-statistic', text: '43 % gifta bland de tillfrågade', categoryId: 'statistic', explanation: '43 % beräknas från urvalet och är ett stickprovsmått.' },
      { id: 'fr-parameter', text: '41 % gifta bland alla vuxna i Frankrike', categoryId: 'parameter', explanation: '41 % beskriver hela populationen och är en populationsparameter.' },
    ], [
      { id: 'population', label: 'Population' }, { id: 'sample', label: 'Urval' },
      { id: 'statistic', label: 'Stickprovsmått' }, { id: 'parameter', label: 'Parameter' },
    ]),
    makeSortTask('rec-1-2-workplace', '1.2', 'independent-variant', 'Sortera delarna i undersökningen av arbetsplatsen.', [
      { id: 'work-pop', text: 'Alla 2 400 anställda på företaget', categoryId: 'population', explanation: 'Detta är hela gruppen man vill beskriva.' },
      { id: 'work-sample', text: '300 slumpmässigt valda anställda', categoryId: 'sample', explanation: 'De 300 valda utgör urvalet.' },
      { id: 'work-stat', text: '58 % av de 300 uppger att de cyklar', categoryId: 'statistic', explanation: 'Andelen räknas från urvalet.' },
      { id: 'work-param', text: '54 % av samtliga 2 400 anställda cyklar', categoryId: 'parameter', explanation: 'Andelen gäller hela populationen.' },
    ], [
      { id: 'population', label: 'Population' }, { id: 'sample', label: 'Urval' },
      { id: 'statistic', label: 'Stickprovsmått' }, { id: 'parameter', label: 'Parameter' },
    ]),
    makeSortTask('rec-1-2-equal-percent', '1.2', 'independent-variant', 'Samma procenttal förekommer två gånger. Sortera efter vilken grupp talet gäller.', [
      { id: 'student-pop', text: 'Alla 820 studenter på campus', categoryId: 'population', explanation: 'Populationen omfattar samtliga 820 studenter.' },
      { id: 'student-sample', text: '205 slumpmässigt valda studenter', categoryId: 'sample', explanation: 'De 205 utvalda är stickprovet.' },
      { id: 'student-stat', text: '42 % av de 205 valda cyklar till campus', categoryId: 'statistic', explanation: 'Talet gäller endast de svarande i urvalet.' },
      { id: 'student-param', text: '42 % av alla 820 studenter cyklar till campus', categoryId: 'parameter', explanation: 'Samma procenttal gäller här hela populationen.' },
    ], [
      { id: 'population', label: 'Population' }, { id: 'sample', label: 'Urval' },
      { id: 'statistic', label: 'Stickprovsmått' }, { id: 'parameter', label: 'Parameter' },
    ]),
    makeSortTask('rec-2-4-course-scales', '2.4', 'course-case', 'Sortera kursens exempel efter mätskala. För formulärpoängen gäller antagandet att lika stora skillnader betyder lika stora förändringar och att noll inte är en verklig frånvaro av egenskapen.', [
      { id: 'scale-subject', text: 'Kursämne', categoryId: 'nominal', explanation: 'Ämnen är kategorier utan naturlig ordning.' },
      { id: 'scale-marital', text: 'Relationsstatus', categoryId: 'nominal', explanation: 'Statuskategorier har ingen given rangordning.' },
      { id: 'scale-climate', text: 'Oro för klimatet: låg, medel, hög', categoryId: 'ordinal', explanation: 'Nivåerna kan rangordnas men avstånden behöver inte vara lika.' },
      { id: 'scale-mental', text: 'Självskattad psykisk hälsa: dålig till mycket god', categoryId: 'ordinal', explanation: 'Svarsnivåerna har ordning.' },
      { id: 'scale-temp', text: 'Temperatur i °C', categoryId: 'interval', explanation: 'Grader Celsius har lika stora steg men noll betyder inte ingen temperatur.' },
      { id: 'scale-form', text: 'Arbetsengagemang, formulärpoäng 20–100 med antagandet ovan', categoryId: 'interval', explanation: 'Med lika poängsteg och utan verklig nollpunkt behandlas skalan som intervall.' },
      { id: 'scale-time', text: 'Exakt tid per försök i sekunder', categoryId: 'ratio', explanation: 'Noll sekunder betyder att ingen tid har gått.' },
      { id: 'scale-birth', text: 'Födelsetal per 1 000 invånare', categoryId: 'ratio', explanation: 'Ett födelsetal kan vara noll och kvoter kan jämföras.' },
      { id: 'scale-staff', text: 'Antal anställda', categoryId: 'ratio', explanation: 'Antalet har en meningsfull nollpunkt.' },
      { id: 'scale-books', text: 'Antal lästa böcker', categoryId: 'ratio', explanation: 'Noll böcker betyder inga lästa böcker.' },
      { id: 'scale-dropout', text: 'Avhoppsandel i procent', categoryId: 'ratio', explanation: 'Noll procent betyder inga avhopp; andelar har en meningsfull nollpunkt.' },
    ], scaleCategories),
    makeSortTask('rec-2-4-recording', '2.4', 'independent-variant', 'Samma egenskap kan registreras på olika skalor. Sortera korten.', [
      { id: 'record-time-seconds', text: 'Tid mätt exakt i sekunder', categoryId: 'ratio', explanation: 'Exakt tid har en meningsfull nollpunkt.' },
      { id: 'record-time-category', text: 'Tid kodad som kort, medellång eller lång', categoryId: 'ordinal', explanation: 'Kategorierna har ordning men okända avstånd.' },
      { id: 'record-temp-c', text: 'Temperatur i °C', categoryId: 'interval', explanation: 'Celsius har lika stora steg men saknar absolut nollpunkt.' },
      { id: 'record-temp-k', text: 'Temperatur i kelvin', categoryId: 'ratio', explanation: 'Kelvin har en absolut nollpunkt.' },
      { id: 'record-job', text: 'Yrkesgrupp', categoryId: 'nominal', explanation: 'Yrken är kategorier utan naturlig ordning.' },
      { id: 'record-rank', text: 'Placering i en tävling', categoryId: 'ordinal', explanation: 'Placeringar rangordnas men skillnaderna behöver inte vara lika.' },
    ], scaleCategories),
    makeSortTask('rec-2-4-own-examples', '2.4', 'independent-variant', 'Sortera nya exempel efter mätskala.', [
      { id: 'scale-eye', text: 'Ögonfärg', categoryId: 'nominal', explanation: 'Färger är kategorier utan ordning.' },
      { id: 'scale-pain', text: 'Smärta: ingen, mild, måttlig, stark', categoryId: 'ordinal', explanation: 'Nivåerna kan rangordnas.' },
      { id: 'scale-year', text: 'Kalenderår', categoryId: 'interval', explanation: 'Skillnader mellan år är meningsfulla, men år noll är inte frånvaro av tid.' },
      { id: 'scale-distance', text: 'Pendlingsavstånd i kilometer', categoryId: 'ratio', explanation: 'Noll kilometer betyder inget avstånd.' },
      { id: 'scale-salary', text: 'Månadslön i kronor', categoryId: 'ratio', explanation: 'Noll kronor betyder ingen lön och kvoter är meningsfulla.' },
      { id: 'scale-rating', text: 'Betygsnivå: underkänd till väl godkänd', categoryId: 'ordinal', explanation: 'Betygsnivåerna har ordning.' },
    ], scaleCategories),
    makeSortTask('rec-2-9-course', '2.9', 'course-case', 'Sortera variabler efter typ. Inkomst anges i kronor och ören och modelleras som en kontinuerlig summa.', [
      { id: 'type-education', text: 'Utbildningsnivå', categoryId: 'categorical', explanation: 'Nivåerna är kategorier med ordning.' },
      { id: 'type-music', text: 'Favoritmusikstil', categoryId: 'categorical', explanation: 'Musikstil är en kategori.' },
      { id: 'type-income', text: 'Årsinkomst i kronor och ören, modellerad kontinuerligt', categoryId: 'continuous', explanation: 'En summa med kronor och ören behandlas här som kontinuerlig.' },
      { id: 'type-religion', text: 'Religiös tillhörighet', categoryId: 'categorical', explanation: 'Tillhörighet anger kategori.' },
      { id: 'type-family', text: 'Antal familjemedlemmar', categoryId: 'discrete', explanation: 'Personer räknas i heltal.' },
      { id: 'type-marathon', text: 'Maratontid mätt i sekunder', categoryId: 'continuous', explanation: 'Tid kan mätas med godtycklig precision.' },
      { id: 'type-commute', text: 'Pendlingsdistans mätt exakt i kilometer', categoryId: 'continuous', explanation: 'Avstånd kan variera kontinuerligt.' },
    ], variableTypeCategories),
    makeSortTask('rec-2-9-contrast', '2.9', 'independent-variant', 'Avgör först om variabeln är kategorisk eller kvantitativ. Dela sedan upp de kvantitativa.', [
      { id: 'type-trips', text: 'Antal påbörjade resor under en vecka', categoryId: 'discrete', explanation: 'Resor räknas som heltal.' },
      { id: 'type-travel-time', text: 'Sammanlagd restid under en vecka, i minuter och sekunder', categoryId: 'continuous', explanation: 'Tid är kontinuerlig även om den avrundas vid registrering.' },
      { id: 'type-commute-mode', text: 'Vanligaste färdsätt till arbetet', categoryId: 'categorical', explanation: 'Färdsätt anger en kategori.' },
      { id: 'type-calls', text: 'Antal kundsamtal per dag', categoryId: 'discrete', explanation: 'Samtal räknas i heltal.' },
      { id: 'type-weight', text: 'Vikt i kilogram med decimaler', categoryId: 'continuous', explanation: 'Vikt kan anta värden inom ett intervall.' },
      { id: 'type-shift', text: 'Arbetsskift: dag, kväll eller natt', categoryId: 'categorical', explanation: 'Skift är en kategori.' },
    ], variableTypeCategories),
    makeSortTask('rec-2-9-own', '2.9', 'independent-variant', 'Sortera de nya exemplen. Inkomsten registreras som hela kronor i detta fall.', [
      { id: 'type-income-rounded', text: 'Årsinkomst avrundad till hela kronor', categoryId: 'discrete', explanation: 'Med den angivna registreringen antar värdet heltalssteg.' },
      { id: 'type-temperature', text: 'Temperatur i °C med decimaler', categoryId: 'continuous', explanation: 'Temperatur kan modelleras kontinuerligt.' },
      { id: 'type-books', text: 'Antal lästa böcker', categoryId: 'discrete', explanation: 'Böcker räknas som heltal.' },
      { id: 'type-language', text: 'Språk som talas hemma', categoryId: 'categorical', explanation: 'Språk är kategorier.' },
      { id: 'type-distance', text: 'Avstånd mätt med GPS', categoryId: 'continuous', explanation: 'Avstånd mäts kontinuerligt.' },
      { id: 'type-children', text: 'Antal barn i hushållet', categoryId: 'discrete', explanation: 'Barn räknas i heltal.' },
    ], variableTypeCategories),
    makeSortTask('rec-3-26-course', '3.26', 'course-case', 'Vilka standardavvikelser kan vara möjliga? Det finns 100 observationer, observerat minimum 25, observerat maximum 150 och medelvärde 92.', [
      { id: 'sd-0', text: '0', categoryId: 'impossible', explanation: 'Ett stickprov med observerat minimum 25 och maximum 150 har variation, så s kan inte vara 0.' },
      { id: 'sd-neg92', text: '−92', categoryId: 'impossible', explanation: 'En standardavvikelse kan inte vara negativ.' },
      { id: 'sd-12', text: '12', categoryId: 'possible', explanation: '12 är förenligt med uppgifternas observerade värden och medelvärde.' },
      { id: 'sd-64', text: '64', categoryId: 'impossible', explanation: 'Givet n, yttervärdena och medelvärdet är 64 för stor; ett högt tal är inte automatiskt möjligt.' },
    ], possibleSdCategories),
    makeSortTask('rec-3-26-small-n2', '3.26', 'independent-variant', 'Två observationer har minimum 0, maximum 10 och medelvärde 5. Sortera förslagen till stickprovsstandardavvikelse s.', [
      { id: 'sd-n2-707', text: '7,07', categoryId: 'possible', explanation: 'Med två värden 0 och 10 blir s = √50 ≈ 7,07.' },
      { id: 'sd-n2-0', text: '0', categoryId: 'impossible', explanation: 'Värdena 0 och 10 skiljer sig åt, så spridningen är inte noll.' },
      { id: 'sd-n2-5', text: '5', categoryId: 'impossible', explanation: 'För just två värden 0 och 10 är s fast: √50 ≈ 7,07.' },
      { id: 'sd-n2-12', text: '12', categoryId: 'impossible', explanation: 'Med två värden 0 och 10 är standardavvikelsen √50 ≈ 7,07, inte 12.' },
    ], possibleSdCategories),
    makeSortTask('rec-3-26-small-n3', '3.26', 'independent-variant', 'Tre observationer har minimum 0, maximum 10 och medelvärde 5. Sortera förslagen till stickprovsstandardavvikelse s.', [
      { id: 'sd-n3-5', text: '5', categoryId: 'possible', explanation: 'Den tredje observationen måste vara 5. Då blir s = 5.' },
      { id: 'sd-n3-0', text: '0', categoryId: 'impossible', explanation: 'Värdena innehåller både 0 och 10, så s är större än noll.' },
      { id: 'sd-n3-2', text: '2', categoryId: 'impossible', explanation: 'Med värdena 0, 5 och 10 blir s = 5.' },
      { id: 'sd-n3-8', text: '8', categoryId: 'impossible', explanation: 'Medelvärdet och yttervärdena bestämmer den tredje observationen till 5, vilket ger s = 5.' },
    ], possibleSdCategories),
    makeSortTask('rec-3-28-course', '3.28', 'course-case', 'Internetanvändning anges i timmar per dygn. Möjliga värden är 0–24 timmar och deltagarnas svar varierar. Sortera föreslagna standardavvikelser.', [
      { id: 'internet-5', text: '5 timmar', categoryId: 'possible', explanation: '5 timmar är rimligt för varierande värden mellan 0 och 24.' },
      { id: 'internet-0', text: '0 timmar', categoryId: 'impossible', explanation: 'Om svaren varierar kan standardavvikelsen inte vara noll.' },
      { id: 'internet-neg', text: '−5 timmar', categoryId: 'impossible', explanation: 'En standardavvikelse kan inte vara negativ.' },
      { id: 'internet-32', text: '32 timmar', categoryId: 'impossible', explanation: 'Med alla observationer mellan 0 och 24 är s = 32 orimligt stort.' },
      { id: 'internet-64', text: '64 timmar', categoryId: 'impossible', explanation: 'Spridningen kan inte överstiga den möjliga variationen i ett dygn.' },
    ], possibleSdCategories),
    makeSortTask('rec-3-28-identical', '3.28', 'independent-variant', 'Alla deltagare anger exakt 12 timmars internetanvändning per dygn. Vilken standardavvikelse är möjlig?', [
      { id: 'identical-0', text: '0 timmar', categoryId: 'possible', explanation: 'Alla observationer är lika, därför är standardavvikelsen noll.' },
      { id: 'identical-2', text: '2 timmar', categoryId: 'impossible', explanation: 'Om alla värden är 12 finns ingen spridning.' },
      { id: 'identical-neg', text: '−1 timme', categoryId: 'impossible', explanation: 'Standardavvikelsen kan inte vara negativ.' },
      { id: 'identical-12', text: '12 timmar', categoryId: 'impossible', explanation: 'Alla observationer är identiska, så s = 0.' },
    ], possibleSdCategories),
    makeSortTask('rec-3-28-weekly', '3.28', 'independent-variant', 'Skärmtid mäts i timmar per vecka. Alla värden ligger mellan 0 och 40 och deltagarna svarar olika. Sortera förslagen.', [
      { id: 'weekly-8', text: '8 timmar', categoryId: 'possible', explanation: '8 timmar är en rimlig spridning inom intervallet 0–40.' },
      { id: 'weekly-0', text: '0 timmar', categoryId: 'impossible', explanation: 'Svaren varierar, så standardavvikelsen är större än noll.' },
      { id: 'weekly-neg', text: '−4 timmar', categoryId: 'impossible', explanation: 'En standardavvikelse kan inte vara negativ.' },
      { id: 'weekly-48', text: '48 timmar', categoryId: 'impossible', explanation: 'Spridningen kan inte rimligen vara större än hela det tillåtna intervallet.' },
    ], possibleSdCategories),
  ];
  return tasks;
}

function createStepCalculationTasks(random) {
  const courseStats = [517, 510, 215, 203, 139, 144, 144];
  const generatedStatsA = makeNumericData(random, [8, 11, 13, 16, 18, 20, 25]);
  const generatedStatsB = makeNumericData(random, [22, 24, 27, 31, 33, 36, 42, 48]);
  const courseFive = [42, 37, 35, 34, 28, 26, 25, 13];
  const generatedFiveA = makeNumericData(random, [10, 14, 17, 19, 21, 24, 27, 31]);
  const generatedFiveB = makeNumericData(random, [18, 21, 25, 27, 32, 35, 39, 43]);
  const privateMean = makeWeightedTask('rec-3-16-course-weighted', 'course-case',
    { n: 25, mean: 34000 }, { n: 23, mean: 19500 },
    'Två grupper av universitet har olika storlek.', false);
  privateMean.explanation += ' Ett medelvärde över medianen i en grupp kan tyda på högerskevhet, men avgör inte formen säkert.';
  const weightedVariant = makeWeightedTask('rec-3-16-weighted-calculation', 'generated-template',
    { n: 18 + randomInteger(random, 0, 4), mean: 62 + randomInteger(random, 0, 8) },
    { n: 27 + randomInteger(random, 0, 5), mean: 74 + randomInteger(random, 0, 10) },
    'Två studentgrupper skriver samma prov.', false);
  const equalVariant = makeWeightedTask('rec-3-16-equal-groups', 'independent-variant',
    { n: 20, mean: 60 }, { n: 20, mean: 80 },
    'Två lika stora studentgrupper skriver samma prov.', true);
  const empirical = [
    makeEmpiricalRuleTask('rec-3-23-course', 'course-case', 'En ungefär klockformad lönefördelning har följande mått.', 61000, 10000, 100000),
    makeEmpiricalRuleTask('rec-3-23-battery', 'independent-variant', 'Livslängden för batterier är ungefär klockformad.', 50, 5, 65),
    makeEmpiricalRuleTask('rec-3-23-exam', 'independent-variant', 'Provpoäng är ungefär klockformade i den här gruppen.', 72, 6, 54),
  ];
  const courseFence = { min: 21000, q1: 91875, median: 132600, q3: 173875, max: 587000 };
  const fences = [
    makeIqrFenceTask('rec-3-34-course-fences', 'course-case', 'Huspriser i 100 hus', courseFence, 'high', 'Maximum 587 000 ligger över den övre gränsen 296 875. Det finns minst ett högt extremvärde. Femtalssammanfattningen räcker inte för att räkna exakt antal. Den långa övre svansen talar för högerskevhet, så den empiriska regeln är olämplig här.', 'Högerskevhet kan vara rimlig, men femtalet bevisar inte formen.', 'right'),
    makeIqrFenceTask('rec-3-34-low-fence', 'independent-variant', 'en fördelning med ett mycket lågt minimum', { min: 0, q1: 20, median: 22, q3: 24, max: 27 }, 'low', 'Minimum ligger under den nedre gränsen. Det finns minst ett lågt extremvärde; exakt antal kräver fler data.', 'En lång vänstersvans kan vara rimlig, men formen är inte säker från fem tal.', 'left'),
    makeIqrFenceTask('rec-3-34-boundary-fence', 'independent-variant', 'en fördelning vars maximum ligger exakt på gränsen', { min: 0, q1: 1.5, median: 3.5, q3: 5.5, max: 11.5 }, 'none', 'Maximum ligger exakt på den övre gränsen 11,5. Regeln använder större än gränsen, så värdet räknas inte som extremvärde. Det visar inte i sig att fördelningen är symmetrisk.', 'Att inga yttervärden passerar gränserna bevisar inte symmetri.', 'no-skew-proof'),
  ];
  return [
    makeStatsTask('rec-3-19-course', '3.19', 'course-case', courseStats, 'kontrolldata i poäng'),
    makeStatsTask('rec-3-19-variant-a', '3.19', 'generated-template', generatedStatsA, 'ett litet stickprov av uppgiftspoäng'),
    makeStatsTask('rec-3-19-variant-b', '3.19', 'generated-template', generatedStatsB, 'ett litet stickprov av mättider i sekunder'),
    makeFiveNumberTask('rec-3-20-course', 'course-case', courseFive, 'semesterdagar'),
    makeFiveNumberTask('rec-3-20-variant-a', 'generated-template', generatedFiveA, 'poäng i ett prov'),
    makeFiveNumberTask('rec-3-20-variant-b', 'generated-template', generatedFiveB, 'antal semesterdagar i ett annat urval'),
    privateMean,
    weightedVariant,
    equalVariant,
    ...empirical,
    ...fences,
  ];
}

function createChartTasks(random) {
  const courseFive = [42, 37, 35, 34, 28, 26, 25, 13];
  const variantFiveA = makeNumericData(random, [14, 16, 18, 21, 23, 25, 28, 32]);
  const variantFiveB = makeNumericData(random, [8, 11, 13, 17, 20, 22, 26, 30]);
  const commuterA = makeRightSkewedData(random, [4, 7, 9, 10, 12, 13, 14, 15, 16, 18, 18, 19, 20, 20, 21, 22, 24, 29, 39, 58]);
  const commuterB = makeRightSkewedData(random, [5, 8, 11, 12, 14, 16, 17, 18, 19, 20, 21, 22, 24, 25, 27, 30, 34, 42, 55]);
  const highOutlierData = makeNumericData(random, [10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 85]);
  const lowOutlierData = makeNumericData(random, [-30, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
  const boundaryData = [0, 1, 2, 3, 4, 5, 6, 11.5];
  const histTasks = [
    makeHistogramTask('rec-3-30-hist-a', 'generated-template', commuterA, `En stickprovsgrupp har medelvärdet ${formatNumber(mean(commuterA))} minuter och s ≈ ${formatNumber(sampleStandardDeviation(commuterA))} minuter.`),
    makeHistogramTask('rec-3-30-hist-b', 'generated-template', commuterB, `En annan grupp har medelvärdet ${formatNumber(mean(commuterB))} minuter och s ≈ ${formatNumber(sampleStandardDeviation(commuterB))} minuter.`),
  ];
  return [
    makeQuartileChartTask('rec-3-20-course-chart', 'course-case', courseFive, 'semesterdagarna', 'median'),
    makeQuartileChartTask('rec-3-20-chart-q1', 'generated-template', variantFiveA, 'provpoängen', 'q1'),
    makeQuartileChartTask('rec-3-20-chart-q3', 'generated-template', variantFiveB, 'semesterdagarna', 'q3'),
    ...histTasks,
    makeModifiedBoxplotTask('rec-3-34-chart-high', 'generated-template', highOutlierData, 'huspriserna', 'outlier-0'),
    makeModifiedBoxplotTask('rec-3-34-chart-low', 'generated-template', lowOutlierData, 'lönerna', 'outlier-0'),
    makeModifiedBoxplotTask('rec-3-34-chart-boundary', 'generated-template', boundaryData, 'restiderna', 'upperWhisker'),
  ];
}

function createPredictionTasks() {
  const courseValues = [40, 31, 28, 38, 18, 32, 32, 28, 24, 39];
  const variantValuesA = [12, 15, 16, 19, 21, 22, 24, 26, 29, 44];
  const variantValuesB = [20, 21, 22, 22, 23, 24, 25, 26, 27, 28];
  const removals = [
    makeRemovalTask('rec-3-21-course-remove-low', 'course-case', courseValues, 4, 'Tio observationer har medelvärdet 31.'),
    makeRemovalTask('rec-3-21-course-remove-mean', 'course-case', courseValues, 1, 'Samma tio observationer har medelvärdet 31.'),
    makeRemovalTask('rec-3-21-remove-high', 'independent-variant', variantValuesA, 9, 'En annan datamängd har ett högt värde.'),
    makeRemovalTask('rec-3-21-remove-center', 'independent-variant', variantValuesB, 4, 'I den här datamängden ligger 24 nära mitten.'),
  ];
  const confidence = [
    makeConfidenceSampleSizeTask('rec-extra-ci-sample-size', 'independent-variant', 12, 95, 25),
  ];
  return { removals, confidence };
}

export const recommendedCoverage = [
  { id: '1.2', taskIds: ['rec-1-2-course', 'rec-1-2-workplace', 'rec-1-2-equal-percent'] },
  { id: '1.8', taskIds: ['rec-1-8-course', 'rec-1-8-workplace', 'rec-1-8-students'] },
  { id: '2.4', taskIds: ['rec-2-4-course-scales', 'rec-2-4-recording', 'rec-2-4-own-examples'] },
  { id: '2.9', taskIds: ['rec-2-9-course', 'rec-2-9-contrast', 'rec-2-9-own'] },
  { id: '3.16', taskIds: ['rec-3-16-course-weighted', 'rec-3-16-weighted-calculation', 'rec-3-16-equal-groups'], additionalTaskIds: ['rec-3-16-course-method', 'rec-3-16-weighted-variant', 'rec-3-16-equal-variant', 'rec-3-16-course-skew', 'rec-3-16-left-skew', 'rec-3-16-equal-shape'] },
  { id: '3.17', taskIds: ['rec-3-17-course', 'rec-3-17-small-data', 'rec-3-17-means'] },
  { id: '3.19', taskIds: ['rec-3-19-course', 'rec-3-19-variant-a', 'rec-3-19-variant-b'] },
  { id: '3.20', taskIds: ['rec-3-20-course', 'rec-3-20-variant-a', 'rec-3-20-variant-b'], additionalTaskIds: ['rec-3-20-course-chart', 'rec-3-20-chart-q1', 'rec-3-20-chart-q3'] },
  { id: '3.21', taskIds: ['rec-3-21-course-remove-low', 'rec-3-21-remove-high', 'rec-3-21-remove-center'], additionalTaskIds: ['rec-3-21-course-remove-mean'] },
  { id: '3.22', taskIds: ['rec-3-22-course', 'rec-3-22-higher-spread-a', 'rec-3-22-same-mean'] },
  { id: '3.23', taskIds: ['rec-3-23-course', 'rec-3-23-battery', 'rec-3-23-exam'] },
  { id: '3.26', taskIds: ['rec-3-26-course', 'rec-3-26-small-n2', 'rec-3-26-small-n3'] },
  { id: '3.27', taskIds: ['rec-3-27-minutes', 'rec-3-27-length', 'rec-3-27-conversion'] },
  { id: '3.28', taskIds: ['rec-3-28-course', 'rec-3-28-identical', 'rec-3-28-weekly'] },
  { id: '3.29', taskIds: ['rec-3-29-course', 'rec-3-29-low-tail', 'rec-3-29-count'] },
  { id: '3.30', taskIds: ['rec-3-30-course', 'rec-3-30-hist-a', 'rec-3-30-hist-b'] },
  { id: '3.34', taskIds: ['rec-3-34-course-fences', 'rec-3-34-low-fence', 'rec-3-34-boundary-fence'], additionalTaskIds: ['rec-3-34-chart-high', 'rec-3-34-chart-low', 'rec-3-34-chart-boundary'] },
  { id: 'extra-bias', taskIds: ['rec-extra-bias-voluntary', 'rec-extra-bias-nonresponse', 'rec-extra-bias-sensitive'] },
  { id: 'extra-normal-percentile', taskIds: ['rec-extra-percentile-90', 'rec-extra-percentile-25', 'rec-extra-percentile-75'] },
  { id: 'extra-confidence-interval', taskIds: ['rec-extra-ci-meaning', 'predict-confidence', 'rec-extra-ci-sample-size'], additionalTaskIds: ['rec-extra-ci-confidence', 'rec-extra-ci-width'] },
];

export function createRecommendedTaskSets(random = Math.random) {
  const findErrorTasks = createFindErrorTasks();
  const chooseMethodTasks = createChooseMethodTasks();
  const interpret = createInterpretResultTasks(random);
  const stepCalculationTasks = createStepCalculationTasks(random);
  const chartTasks = createChartTasks(random);
  const prediction = createPredictionTasks();

  const predictionTasks = [
    ...prediction.removals,
    ...prediction.confidence,
    makeConfidenceSampleSizeTask('rec-extra-ci-confidence', 'independent-variant', 10, 90, 36),
    {
      ...metadata('rec-extra-ci-width', 'extra-confidence-interval', 'independent-variant'),
      prompt: 'Standardfelet och stickprovet hålls lika. Vad händer med konfidensintervallets bredd när konfidensgraden höjs från 90 % till 99 %?',
      kind: 'confidence',
      predictionOptions: [
        { id: 'increase', label: 'Intervallet blir bredare' },
        { id: 'decrease', label: 'Intervallet blir smalare' },
        { id: 'same', label: 'Bredden ändras inte' },
      ],
      predictionAnswer: 'increase',
      slider: { label: 'Konfidensgrad (%)', min: 90, max: 99, step: 1, start: 90 },
      standardError: 2,
      estimate: 50,
      wrongExplanation: 'Högre konfidensgrad kräver ett större kritiskt värde. Med samma standardfel ökar felmarginalen.',
      explanation: 'När konfidensgraden ökar från 90 % mot 99 % blir det kritiska värdet och felmarginalen större. Intervallet blir bredare.',
    },
  ];
  return {
    findErrorTasks,
    chooseMethodTasks,
    interpretResultTasks: [...interpret.skew, ...interpret.comparisons, ...interpret.percentiles],
    formulaTasks: createFormulaTasks(),
    stepCalculationTasks,
    chartTasks,
    sortGroupTasks: createSortGroupTasks(),
    predictionTasks,
  };
}
