export function mean(values) {
  if (!values.length) throw new RangeError('At least one value is required.');
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function median(values) {
  if (!values.length) throw new RangeError('At least one value is required.');
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function sampleStandardDeviation(values) {
  if (values.length < 2) throw new RangeError('At least two values are required.');
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

export function populationStandardDeviation(values) {
  if (!values.length) throw new RangeError('At least one value is required.');
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length);
}

export function fiveNumberSummary(values) {
  if (values.length < 2) throw new RangeError('At least two values are required.');
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const lowerHalf = sorted.slice(0, middle);
  const upperHalf = sorted.slice(sorted.length % 2 ? middle + 1 : middle);
  return {
    min: sorted[0],
    q1: median(lowerHalf),
    median: median(sorted),
    q3: median(upperHalf),
    max: sorted[sorted.length - 1],
  };
}
