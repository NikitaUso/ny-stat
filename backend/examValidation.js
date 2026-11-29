import {
  fiveNumberSummary,
  mean,
  median,
  populationStandardDeviation,
  sampleStandardDeviation,
} from '../src/data/statisticsCalculations.js';

const uniqueText = values => new Set(values.map(value => normalizeText(value))).size === values.length;
const normalizeText = value => String(value).normalize('NFKC').toLocaleLowerCase('sv-SE').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const isString = (value, min = 1, max = 1800) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const MAX_EXAM_TEXT_LENGTH = 1800;

export class ExamValidationError extends Error {
  constructor(issues) {
    super(`Tentan klarade inte serverkontrollen: ${issues.join('; ')}`);
    this.name = 'ExamValidationError';
    this.issues = issues;
  }
}

export function roundTo(value, decimals) {
  return Number(Number(value).toFixed(decimals));
}

export function parseStudentNumber(input) {
  if (typeof input !== 'string' && typeof input !== 'number') return null;
  let normalized = String(input).trim().replace(/[\s\u00a0\u202f]/gu, '');
  if (!normalized || normalized.length > 40) return null;
  if (normalized.includes(',') && normalized.includes('.')) {
    const decimalSeparator = normalized.lastIndexOf(',') > normalized.lastIndexOf('.') ? ',' : '.';
    const groupingSeparator = decimalSeparator === ',' ? '.' : ',';
    normalized = normalized.split(groupingSeparator).join('');
    if (decimalSeparator === ',') normalized = normalized.replace(',', '.');
  } else {
    normalized = normalized.replace(',', '.');
  }
  if (!/^-?\d+(?:\.\d+)?$/u.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function numericAnswerMatches(input, expected, decimals) {
  const parsed = parseStudentNumber(input);
  return parsed !== null && roundTo(parsed, decimals) === roundTo(expected, decimals);
}

export function computeCalculation(calculation, priorAnswers = {}) {
  if (calculation.type === 'linear_transform' && calculation.inputFromPart) {
    const previous = parseStudentNumber(priorAnswers[calculation.inputFromPart]);
    if (previous === null) return null;
    return previous * calculation.multiplier + calculation.offset;
  }

  const values = calculation.values;
  switch (calculation.type) {
    case 'mean':
      return mean(values);
    case 'median':
      return median(values);
    case 'range':
      return Math.max(...values) - Math.min(...values);
    case 'sample_sd':
      return sampleStandardDeviation(values);
    case 'population_sd':
      return populationStandardDeviation(values);
    case 'q1':
      return fiveNumberSummary(values).q1;
    case 'q3':
      return fiveNumberSummary(values).q3;
    case 'iqr': {
      const summary = fiveNumberSummary(values);
      return summary.q3 - summary.q1;
    }
    case 'lower_fence': {
      const summary = fiveNumberSummary(values);
      const iqr = summary.q3 - summary.q1;
      return summary.q1 - 1.5 * iqr;
    }
    case 'upper_fence': {
      const summary = fiveNumberSummary(values);
      const iqr = summary.q3 - summary.q1;
      return summary.q3 + 1.5 * iqr;
    }
    case 'weighted_mean': {
      const totalCount = calculation.groups.reduce((sum, group) => sum + group.n, 0);
      return calculation.groups.reduce((sum, group) => sum + group.n * group.mean, 0) / totalCount;
    }
    case 'standard_error':
      return calculation.s / Math.sqrt(calculation.n);
    case 'remove_sd_change': {
      const before = sampleStandardDeviation(values);
      const remaining = values.filter((_, index) => index !== calculation.removeIndex);
      const after = sampleStandardDeviation(remaining);
      return after > before ? 'increase' : after < before ? 'decrease' : 'same';
    }
    case 'linear_transform':
      return null;
    default:
      throw new Error(`Unknown calculation type: ${calculation.type}`);
  }
}

function calculationIssues(calculation, context, data) {
  const issues = [];
  const types = new Set([
    'mean', 'median', 'range', 'sample_sd', 'population_sd', 'q1', 'q3', 'iqr',
    'lower_fence', 'upper_fence', 'weighted_mean', 'standard_error',
    'remove_sd_change', 'linear_transform',
  ]);
  if (!calculation || typeof calculation !== 'object' || !types.has(calculation.type)) {
    return ['okänd beräkningstyp'];
  }
  if (typeof calculation.unit !== 'string' || calculation.unit.length > 24) issues.push('enhet saknas eller är ogiltig');
  if (!Number.isInteger(calculation.decimals) || calculation.decimals < 0 || calculation.decimals > 3) {
    issues.push('avrundningsregel ska ange 0–3 decimaler');
  }

  const numericData = data.flatMap(item => {
    const value = Number(item?.value);
    return Number.isFinite(value) ? [value] : [];
  });
  if (Array.isArray(calculation.values)) {
    if (calculation.values.length < 2 || calculation.values.length > 100 ||
      !calculation.values.every(isFiniteNumber)) {
      issues.push('beräkningsdata ska innehålla 2–100 giltiga tal');
    } else if (calculation.values.some(value => !numericData.includes(value))) {
      issues.push('alla beräkningsvärden måste visas i uppgiften');
    }
  }
  if (['mean', 'median', 'range', 'sample_sd', 'population_sd', 'q1', 'q3', 'iqr', 'lower_fence', 'upper_fence', 'remove_sd_change'].includes(calculation.type) &&
      !Array.isArray(calculation.values)) {
    issues.push('beräkningen saknar värden');
  }
  if (['sample_sd', 'remove_sd_change'].includes(calculation.type) && calculation.values?.length < 3) {
    issues.push('stickprovsstandardavvikelse kräver minst tre värden');
  }
  if (calculation.type === 'remove_sd_change' &&
      (!Number.isInteger(calculation.removeIndex) || calculation.removeIndex < 0 || calculation.removeIndex >= calculation.values?.length)) {
    issues.push('borttagningsindex är ogiltigt');
  }
  if (calculation.type === 'weighted_mean') {
    const groups = calculation.groups;
    if (!Array.isArray(groups) || groups.length < 2 || groups.length > 4 ||
        !groups.every(group => Number.isInteger(group.n) && group.n > 0 && isFiniteNumber(group.mean))) {
      issues.push('vägt medelvärde kräver 2–4 grupper med giltigt antal och medelvärde');
    } else if (groups.some(group => !numericData.includes(group.n) || !numericData.includes(group.mean))) {
      issues.push('gruppstorlekar och gruppmedelvärden måste visas i uppgiften');
    }
  }
  if (calculation.type === 'standard_error' &&
      (!isFiniteNumber(calculation.s) || calculation.s <= 0 || !Number.isInteger(calculation.n) || calculation.n < 2 ||
       !numericData.includes(calculation.s) || !numericData.includes(calculation.n))) {
    issues.push('standardfelet kräver visat s > 0 och heltal n ≥ 2');
  }
  if (calculation.type === 'linear_transform' &&
      (!isString(calculation.inputFromPart, 1, 24) || !isFiniteNumber(calculation.multiplier) ||
       !isFiniteNumber(calculation.offset) || calculation.multiplier === 0 ||
       !numericData.includes(calculation.multiplier) || !numericData.includes(calculation.offset))) {
    issues.push('följdfelsberäkning saknar giltig tidigare del och linjär formel');
  }

  if (!issues.length && calculation.type !== 'linear_transform') {
    try {
      const answer = computeCalculation(calculation);
      if (answer === null || (typeof answer === 'number' && !Number.isFinite(answer))) {
        issues.push('beräkningen gav inget ändligt facit');
      }
    } catch (error) {
      issues.push(error.message);
    }
  }
  return issues;
}

function validateData(data, context) {
  if (!Array.isArray(data) || data.length > 12) return ['visningsdata ska vara en lista med högst 12 rader'];
  const issues = [];
  for (const [index, item] of data.entries()) {
    if (!item || !isString(item.label, 1, 100) ||
        !(isFiniteNumber(item.value) || isString(item.value, 1, 60)) ||
        (item.unit !== undefined && !isString(item.unit, 0, 24))) {
      issues.push(`visningsrad ${index + 1} är ogiltig`);
    }
  }
  if (!uniqueText(data.map(item => item?.label ?? ''))) issues.push('visningsrader har dubbla etiketter');
  return issues;
}

function validateMultipleChoice(question, index, blueprint) {
  const issues = [];
  if (!question || typeof question !== 'object') return [`kryssfråga ${index + 1} saknas`];
  if (question.id !== blueprint.id) issues.push(`kryssfråga ${index + 1} har fel ID`);
  if (question.topic !== blueprint.topic) issues.push(`kryssfråga ${index + 1} följer inte ämnesupplägget`);
  if (question.type !== blueprint.type) issues.push(`kryssfråga ${index + 1} har fel frågetyp`);
  if (blueprint.type === 'calculation' && !question.calculation) {
    issues.push(`kryssfråga ${index + 1} ska ha en strukturerad beräkning`);
  }
  if (blueprint.type !== 'calculation' && question.calculation !== undefined) {
    issues.push(`kryssfråga ${index + 1} har en beräkning men är inte av typen calculation`);
  }
  if (!isString(question.prompt, 20, MAX_EXAM_TEXT_LENGTH)) issues.push(`kryssfråga ${index + 1} saknar tydlig fråga`);
  if (!isString(question.scenario, 20, 600) ||
      !question.scenario.toLocaleLowerCase('sv-SE').includes('fiktiv')) {
    issues.push(`kryssfråga ${index + 1} ska ange ett fiktivt scenario`);
  }
  issues.push(...validateData(question.data ?? [], `kryssfråga ${index + 1}`));
  if (!Array.isArray(question.options) || question.options.length !== 4) {
    issues.push(`kryssfråga ${index + 1} måste ha fyra alternativ`);
    return issues;
  }
  for (const option of question.options) {
    if (!option || !isString(option.id, 1, 32) || !isString(option.text, 1, 300) ||
        !isString(option.why, 10, 500)) {
      issues.push(`kryssfråga ${index + 1} har ett ofullständigt alternativ`);
    }
  }
  if (!uniqueText(question.options.map(option => option?.id ?? ''))) issues.push(`kryssfråga ${index + 1} har dubbla alternativ-ID:n`);
  if (!uniqueText(question.options.map(option => option?.text ?? ''))) issues.push(`kryssfråga ${index + 1} har dubbla svarsalternativ`);
  if (!question.options.some(option => option?.id === question.correctOptionId)) issues.push(`kryssfråga ${index + 1} saknar giltigt rätt svar`);
  if (!isString(question.solution, 10, 700)) issues.push(`kryssfråga ${index + 1} saknar facitförklaring`);

  if (question.calculation) {
    const calculationErrors = calculationIssues(question.calculation, `kryssfråga ${index + 1}`, question.data ?? []);
    issues.push(...calculationErrors);
    if (!calculationErrors.length && Number.isInteger(question.calculation.decimals) &&
        question.options.every(option => isFiniteNumber(option?.value))) {
      const expected = computeCalculation(question.calculation);
      const expectedRounded = typeof expected === 'number'
        ? roundTo(expected, question.calculation.decimals)
        : expected;
      const matching = question.options.filter(option => typeof expectedRounded === 'number'
        ? roundTo(option.value, question.calculation.decimals) === expectedRounded
        : option.value === expectedRounded);
      if (matching.length !== 1 || matching[0]?.id !== question.correctOptionId) {
        issues.push(`kryssfråga ${index + 1} stämmer inte med serverberäknat facit efter avrundning`);
      }
      const roundedValues = question.options.map(option => roundTo(option.value, question.calculation.decimals));
      if (!uniqueText(roundedValues)) issues.push(`kryssfråga ${index + 1} har alternativ som blir lika efter avrundning`);
    } else if (!calculationErrors.length &&
        question.options.every(option => isString(option?.value, 1, 80))) {
      const matching = question.options.filter(option => option.value === computeCalculation(question.calculation));
      if (matching.length !== 1 || matching[0]?.id !== question.correctOptionId) {
        issues.push(`kryssfråga ${index + 1} stämmer inte med serverberäknat facit`);
      }
    } else if (!calculationErrors.length) {
      issues.push(`kryssfråga ${index + 1} har felaktiga beräkningsalternativ`);
    }
  }

  return issues;
}

function validateRubric(rubric, points, context) {
  if (!Array.isArray(rubric) || rubric.length < 1 || rubric.length > 5) {
    return [`${context} måste ha 1–5 poängkriterier`];
  }
  const issues = [];
  for (const criterion of rubric) {
    if (!criterion || !isString(criterion.id, 1, 40) || !isString(criterion.description, 8, 240) ||
        !isString(criterion.expectedEvidence, 5, 400) || !isFiniteNumber(criterion.points) ||
        criterion.points <= 0 || criterion.points > 5) {
      issues.push(`${context} har ett ogiltigt bedömningskriterium`);
    }
  }
  if (!uniqueText(rubric.map(item => item?.id ?? ''))) issues.push(`${context} har dubbla kriterie-ID:n`);
  const total = rubric.reduce((sum, item) => sum + (isFiniteNumber(item?.points) ? item.points : 0), 0);
  if (Math.abs(total - points) > 0.001) issues.push(`${context}: kriteriepoängen ska summera till deluppgiftens maxpoäng`);
  return issues;
}

function validateLongTask(task, index, blueprint) {
  const issues = [];
  if (!task || typeof task !== 'object') return [`lång uppgift ${index + 1} saknas`];
  if (task.id !== blueprint.id) issues.push(`lång uppgift ${index + 1} har fel ID`);
  if (task.topic !== blueprint.topic) issues.push(`lång uppgift ${index + 1} följer inte ämnesupplägget`);
  if (!isString(task.scenario, 80, 1200)) issues.push(`lång uppgift ${index + 1} saknar sammanhängande scenario`);
  if (isString(task.scenario, 1, 1200) && !task.scenario.toLocaleLowerCase('sv-SE').includes('fiktiv')) {
    issues.push(`lång uppgift ${index + 1} måste märkas som fiktiv`);
  }
  issues.push(...validateData(task.data ?? [], `lång uppgift ${index + 1}`));
  if (!Array.isArray(task.subparts) || task.subparts.length < 3 || task.subparts.length > 4) {
    issues.push(`lång uppgift ${index + 1} måste ha 3–4 deluppgifter`);
    return issues;
  }
  if (!uniqueText(task.subparts.map(part => part?.id ?? ''))) issues.push(`lång uppgift ${index + 1} har dubbla deluppgifts-ID:n`);
  const partIds = new Set(task.subparts.map(part => part?.id).filter(Boolean));
  let pointsTotal = 0;
  let hasTextPart = false;
  for (const [partIndex, part] of task.subparts.entries()) {
    const context = `uppgift ${index + 1}, del ${part?.label ?? partIndex + 1}`;
    if (!part || !isString(part.id, 1, 24) || part.label !== ['a', 'b', 'c', 'd'][partIndex] ||
        !isString(part.prompt, 10, 700) || !['number', 'text'].includes(part.responseType) ||
        !isFiniteNumber(part.points) || part.points <= 0 || part.points > 5) {
      issues.push(`${context} är ofullständig`);
      continue;
    }
    pointsTotal += part.points;
    if (part.responseType === 'number') {
      if (!part.calculation) {
        issues.push(`${context} saknar strukturerad beräkning`);
      } else {
        issues.push(...calculationIssues(part.calculation, context, task.data ?? []));
        if (part.calculation.type === 'linear_transform' &&
            (!partIds.has(part.calculation.inputFromPart) ||
             task.subparts.findIndex(candidate => candidate?.id === part.calculation.inputFromPart) >= partIndex ||
             !Array.isArray(part.dependsOn) || !part.dependsOn.includes(part.calculation.inputFromPart) ||
             task.subparts.find(candidate => candidate?.id === part.calculation.inputFromPart)?.responseType !== 'number')) {
          issues.push(`${context} har ogiltig följdfelsreferens`);
        }
      }
      if (!isString(part.unit, 0, 24)) issues.push(`${context} saknar enhet`);
      if (!isString(part.solution, 5, 500)) issues.push(`${context} saknar facit`);
      issues.push(...validateRubric(part.rubric, part.points, context));
      if (Array.isArray(part.rubric) && part.rubric.length !== 1) {
        issues.push(`${context}: numeriskt facit ska ha ett enda kriterium; bedöm metod i en separat fritextdel`);
      }
    } else {
      hasTextPart = true;
      if (part.calculation !== undefined) issues.push(`${context} ska inte innehålla ett numeriskt facit`);
      if (!isString(part.solution, 10, 800)) issues.push(`${context} saknar facitförklaring`);
      issues.push(...validateRubric(part.rubric, part.points, context));
    }
    if (part.dependsOn !== undefined &&
        (!Array.isArray(part.dependsOn) ||
         part.dependsOn.some(id => !partIds.has(id) || task.subparts.findIndex(candidate => candidate?.id === id) >= partIndex))) {
      issues.push(`${context} hänvisar inte till en tidigare deluppgift`);
    }
  }
  if (Math.abs(pointsTotal - 5) > 0.001) issues.push(`lång uppgift ${index + 1} ska ge exakt 5 poäng`);
  if (!hasTextPart) issues.push(`lång uppgift ${index + 1} måste pröva minst en motivering i fritext`);
  return issues;
}

function calculationNote(calculation) {
  if (!calculation) return '';
  const notes = {
    sample_sd: 'Använd stickprovsstandardavvikelsen s och dela med n − 1.',
    population_sd: 'Använd populationsstandardavvikelsen σ och dela med n.',
    q1: 'Använd kursens kvartilmetod: Q₁ är medianen i den nedre halvan.',
    q3: 'Använd kursens kvartilmetod: Q₃ är medianen i den övre halvan.',
    iqr: 'Använd kursens kvartilmetod: Q₁ och Q₃ är medianerna av halvorna.',
    lower_fence: 'Använd kursens kvartilmetod och gränsen Q₁ − 1,5 × IQR.',
    upper_fence: 'Använd kursens kvartilmetod och gränsen Q₃ + 1,5 × IQR.',
    remove_sd_change: 'Använd stickprovsstandardavvikelsen s med nämnaren n − 1.',
    linear_transform: 'Använd ditt svar från den angivna föregående deluppgiften.',
  };
  const note = notes[calculation.type];
  return note ? ` ${note}` : '';
}

export function validateGeneratedExam(raw, blueprint) {
  const issues = [];
  if (!raw || typeof raw !== 'object') throw new ExamValidationError(['svaret är inte ett JSON-objekt']);
  if (!Array.isArray(raw.multipleChoice) || raw.multipleChoice.length !== 15) {
    issues.push('tentan måste ha exakt 15 kryssfrågor');
  }
  if (!Array.isArray(raw.longTasks) || raw.longTasks.length !== 3) {
    issues.push('tentan måste ha exakt 3 längre uppgifter');
  }
  if (issues.length) throw new ExamValidationError(issues);

  const allIds = [];
  const multipleChoice = raw.multipleChoice.map((question, index) => {
    const questionIssues = validateMultipleChoice(question, index, blueprint.questionBlueprint[index]);
    issues.push(...questionIssues);
    if (question?.id) allIds.push(question.id);
    const scenario = typeof question?.scenario === 'string' &&
      question.scenario.toLocaleLowerCase('sv-SE').includes('fiktiv')
      ? question.scenario
      : question?.scenario ? `Fiktiv undersökning: ${question.scenario}` : undefined;
    return {
      id: question?.id,
      topic: question?.topic,
      scenario,
      prompt: `${question?.prompt ?? ''}${calculationNote(question?.calculation)}`,
      data: question?.data ?? [],
      options: question?.options ?? [],
      correctOptionId: question?.correctOptionId,
      calculation: question?.calculation,
      solution: question?.solution,
      points: 1,
    };
  });
  const longTasks = raw.longTasks.map((task, index) => {
    const taskIssues = validateLongTask(task, index, blueprint.longTasks[index]);
    issues.push(...taskIssues);
    if (task?.id) allIds.push(task.id);
    for (const part of task?.subparts ?? []) {
      if (part?.id) allIds.push(`${task.id}:${part.id}`);
    }
    const previousAnswers = {};
    const subparts = (task?.subparts ?? []).map(part => {
      const safePart = part && typeof part === 'object' ? part : {};
      let answer;
      if (safePart.calculation && !calculationIssues(safePart.calculation, '', task?.data ?? []).length) {
        answer = computeCalculation(safePart.calculation, previousAnswers);
      }
      if (typeof answer === 'number' && safePart.id) previousAnswers[safePart.id] = answer;
      return {
        ...safePart,
        prompt: `${safePart.prompt ?? ''}${calculationNote(safePart.calculation)}`,
        answer,
      };
    });
    return {
      id: task?.id,
      topic: task?.topic,
      scenario: task?.scenario,
      data: task?.data ?? [],
      subparts,
      points: 5,
    };
  });
  if (!uniqueText(allIds)) issues.push('ID:n måste vara unika i hela tentan');
  if (issues.length) throw new ExamValidationError(issues);

  return {
    multipleChoice,
    longTasks,
    maxPoints: 30,
  };
}
