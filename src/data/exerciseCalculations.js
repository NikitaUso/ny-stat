export function matchesNumericAnswer(input, expected, tolerance = 0.01) {
  const normalized = String(input).trim().replace(',', '.');
  if (!normalized) return false;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && Math.abs(parsed - expected) <= tolerance;
}

export function formulaIsCorrect(task, placements) {
  return task.slots.every(slot => placements[slot.id] === slot.correct);
}

export function groupsAreCorrect(task, placements) {
  return task.cards.every(card => placements[card.id] === card.categoryId);
}

export function correctChartTarget(task) {
  if (task.chart.type === 'boxplot' || task.chart.type === 'histogram') return task.targetId;
  return task.chart.points.reduce((largest, point) => {
    const residual = Math.abs(point.y - (task.chart.intercept + task.chart.slope * point.x));
    const largestResidual = Math.abs(largest.y - (task.chart.intercept + task.chart.slope * largest.x));
    return residual > largestResidual ? point : largest;
  }).id;
}

function inverseNormalCdf(probability) {
  const a = [
    -39.6968302866538, 220.946098424521, -275.928510446969,
    138.357751867269, -30.6647980661472, 2.50662827745924,
  ];
  const b = [
    -54.4760987982241, 161.585836858041, -155.698979859887,
    66.8013118877197, -13.2806815528857,
  ];
  const c = [
    -0.00778489400243029, -0.322396458041136, -2.40075827716184,
    -2.54973253934373, 4.37466414146497, 2.93816398269878,
  ];
  const d = [
    0.00778469570904146, 0.32246712907004, 2.445134137143,
    3.75440866190742,
  ];
  const lowerTail = 0.02425;
  const upperTail = 1 - lowerTail;

  if (probability <= 0 || probability >= 1) return NaN;
  if (probability < lowerTail) {
    const q = Math.sqrt(-2 * Math.log(probability));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (probability > upperTail) {
    const q = Math.sqrt(-2 * Math.log(1 - probability));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  const q = probability - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function criticalZ(confidenceLevel) {
  return inverseNormalCdf((1 + confidenceLevel / 100) / 2);
}

export function calculatePredictionMetrics(task, sliderValue) {
  if (task.kind === 'sd-remove') {
    const index = Math.round(sliderValue);
    const removedValue = task.dataValues[index];
    const meanBefore = task.dataValues.reduce((sum, value) => sum + value, 0) / task.dataValues.length;
    const deviationBefore = Math.sqrt(
      task.dataValues.reduce((sum, value) => sum + (value - meanBefore) ** 2, 0) / (task.dataValues.length - 1),
    );
    const remaining = task.dataValues.filter((_, valueIndex) => valueIndex !== index);
    const meanAfter = remaining.reduce((sum, value) => sum + value, 0) / remaining.length;
    const deviationAfter = Math.sqrt(
      remaining.reduce((sum, value) => sum + (value - meanAfter) ** 2, 0) / (remaining.length - 1),
    );
    return [
      { label: 's före borttagning', value: deviationBefore },
      { label: `s efter att ${removedValue} tas bort`, value: deviationAfter },
    ];
  }
  if (task.kind === 'confidence-n') {
    const standardError = task.s / Math.sqrt(sliderValue);
    const margin = criticalZ(task.confidenceLevel) * standardError;
    return [
      { label: 'Felmarginal', value: margin },
      { label: 'Nedre gräns', value: task.estimate - margin },
      { label: 'Övre gräns', value: task.estimate + margin },
    ];
  }
  if (task.kind === 'sem-n') {
    return [{ label: 'SEM', value: task.s / Math.sqrt(sliderValue) }];
  }
  if (task.kind === 'mean-outlier') {
    const sum = task.baseValues.reduce((total, value) => total + value, 0) + sliderValue;
    return [{ label: 'Medelvärde', value: sum / (task.baseValues.length + 1) }];
  }
  if (task.kind === 'confidence') {
    const margin = criticalZ(sliderValue) * task.standardError;
    return [
      { label: 'Felmarginal', value: margin },
      { label: 'Nedre gräns', value: task.estimate - margin },
      { label: 'Övre gräns', value: task.estimate + margin },
    ];
  }
  if (task.kind === 'slope') {
    return [{ label: 'Förutsagt Y vid X = 4', value: task.intercept + sliderValue * task.x }];
  }
  if (task.kind === 'sem-s') {
    return [{ label: 'SEM', value: sliderValue / Math.sqrt(task.n) }];
  }

  const values = [...task.baseValues, sliderValue].sort((a, b) => a - b);
  return [
    { label: 'Medelvärde', value: values.reduce((sum, value) => sum + value, 0) / values.length },
    { label: 'Median', value: values[Math.floor(values.length / 2)] },
  ];
}
