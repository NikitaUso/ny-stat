import { reserveExam } from './reserveExam.js';
import { randomUUID } from 'node:crypto';
import {
  chooseBlueprint,
  GENERATION_SYSTEM_INSTRUCTION,
  generationPrompt,
  GRADING_SYSTEM_INSTRUCTION,
} from './prompts.js';
import {
  computeCalculation,
  ExamValidationError,
  numericAnswerMatches,
  roundTo,
  validateGeneratedExam,
} from './examValidation.js';

const GENERATION_ATTEMPTS = 2;
const MAX_STUDENT_ANSWER_LENGTH = 3000;
const MAX_TOTAL_ANSWER_LENGTH = 18000;
const STRING_SCHEMA = { type: 'string' };
const NUMBER_SCHEMA = { type: 'number' };
const VALUE_SCHEMA = { anyOf: [{ type: 'number' }, { type: 'string' }] };

function objectSchema(properties, required = Object.keys(properties)) {
  return { type: 'object', properties, required };
}

function schemaFromExample(value) {
  if (Array.isArray(value)) {
    return {
      type: 'array',
      items: value.length ? schemaFromExample(value[0]) : { type: 'object', properties: {} },
    };
  }
  if (value && typeof value === 'object') {
    const properties = Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, schemaFromExample(item)]),
    );
    return objectSchema(properties);
  }
  if (typeof value === 'number') return Number.isInteger(value) ? { type: 'integer' } : NUMBER_SCHEMA;
  if (typeof value === 'boolean') return { type: 'boolean' };
  return STRING_SCHEMA;
}

const RUBRIC_SCHEMA = {
  type: 'array',
  items: objectSchema({
    id: STRING_SCHEMA,
    description: STRING_SCHEMA,
    expectedEvidence: STRING_SCHEMA,
    points: NUMBER_SCHEMA,
  }),
};

const EXAM_DATA_SCHEMA = {
  type: 'array',
  items: objectSchema({ label: STRING_SCHEMA, value: VALUE_SCHEMA, unit: STRING_SCHEMA }, ['label', 'value']),
};

const GENERATION_RESPONSE_SCHEMA = objectSchema({
  multipleChoice: {
    type: 'array',
    items: objectSchema({
      id: STRING_SCHEMA,
      type: { type: 'string', enum: ['concept', 'interpretation'] },
      topic: STRING_SCHEMA,
      scenario: STRING_SCHEMA,
      prompt: STRING_SCHEMA,
      data: EXAM_DATA_SCHEMA,
      options: {
        type: 'array',
        items: objectSchema({
          id: STRING_SCHEMA,
          text: STRING_SCHEMA,
          why: STRING_SCHEMA,
        }, ['id', 'text', 'why']),
      },
      correctOptionId: STRING_SCHEMA,
      solution: STRING_SCHEMA,
    }, ['id', 'type', 'topic', 'scenario', 'prompt', 'data', 'options', 'correctOptionId', 'solution']),
  },
  longTasks: {
    type: 'array',
    items: objectSchema({
      id: STRING_SCHEMA,
      topic: STRING_SCHEMA,
      scenario: STRING_SCHEMA,
      data: EXAM_DATA_SCHEMA,
      subparts: {
        type: 'array',
        items: objectSchema({
          id: STRING_SCHEMA,
          label: STRING_SCHEMA,
          prompt: STRING_SCHEMA,
          responseType: { type: 'string', enum: ['text'] },
          points: NUMBER_SCHEMA,
          solution: STRING_SCHEMA,
          rubric: RUBRIC_SCHEMA,
        }, ['id', 'label', 'prompt', 'responseType', 'points', 'solution', 'rubric']),
      },
    }, ['id', 'topic', 'scenario', 'data', 'subparts']),
  },
});

export class ExamServiceError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'ExamServiceError';
    this.code = code;
    this.status = status;
  }
}

function modelJson(response) {
  const finishReason = response?.candidates?.[0]?.finishReason;
  let text;
  try {
    text = response?.text;
  } catch {
    text = '';
  }
  if (typeof text !== 'string' || !text.trim()) {
    if (finishReason === 'MAX_TOKENS') {
      throw new ExamServiceError('INVALID_MODEL_JSON', 'Gemini avbröt JSON-svaret vid svarslängdsgränsen.', 502);
    }
    throw new ExamServiceError('EMPTY_MODEL_RESPONSE', 'Gemini returnerade inget tentainnehåll.', 502);
  }
  const cleaned = text.trim().replace(/^```(?:json)?\s*/iu, '').replace(/\s*```$/u, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const message = finishReason === 'MAX_TOKENS'
      ? 'Gemini avbröt JSON-svaret vid svarslängdsgränsen.'
      : 'Gemini returnerade ett svar som inte var giltig JSON.';
    throw new ExamServiceError('INVALID_MODEL_JSON', message, 502);
  }
}

function withTimeout(promise, milliseconds, operation) {
  let timeout;
  const timed = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(
      new ExamServiceError('GEMINI_TIMEOUT', `Gemini svarade inte i tid under ${operation}. Försök igen.`, 504),
    ), milliseconds);
  });
  return Promise.race([promise, timed]).finally(() => clearTimeout(timeout));
}

function isTemporaryFailure(error) {
  return error?.name === 'AbortError' || error?.code === 'GEMINI_TIMEOUT' ||
    [408, 429, 500, 502, 503, 504].includes(error?.providerStatus);
}

function displayNumber(value, decimals) {
  return roundTo(value, decimals).toLocaleString('sv-SE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function shuffleOptions(exam, random) {
  return {
    ...exam,
    multipleChoice: exam.multipleChoice.map(question => {
      const options = [...question.options];
      for (let index = options.length - 1; index > 0; index--) {
        const swap = Math.min(index, Math.floor(random() * (index + 1)));
        [options[index], options[swap]] = [options[swap], options[index]];
      }
      return { ...question, options };
    }),
  };
}

function buildAuditRequest(exam) {
  return {
    instruction: `Kontrollera att ingen fråga är tvetydig, att ingen fråga kräver att studenten räknar fram ett tal och att facit stämmer med de verifierade fakta. Skriv lösningar och separata förklaringar till alla fyra alternativ. R-kod, R-utskrift och verifierade fakta från serverns mallar är auktoritativa. Det föreslagna facitalternativet ska prövas självständigt. Kontrollräkna facit oberoende av förslaget. Sätt answerKeyCorrect till false om det valda alternativet är fel. Kontrollera för varje fritextdel att kriterierna stämmer med underlaget, frågans krav och lösningen samt medger delpoäng där det är motiverat. Sätt rubricCorrect till false vid fel. Ändra inte frågetext, data, alternativ eller facit. Sätt ambiguous till true om något annat alternativ kan försvaras; annars false. Sätt requiresCalculation till true om studenten måste själv räkna ett tal; annars false.`,
    outputShape: {
      crossQuestionLeak: false,
      multipleChoice: [{
        id: 'frågans ID',
        answerKeyCorrect: true,
        ambiguous: false,
        requiresCalculation: false,
        ambiguityReason: 'kort motivering',
        solution: 'kort lösning på svenska',
        options: [{ id: 'alternativets ID', why: 'varför alternativet är rätt eller fel' }],
      }],
      longTasks: [{
        id: 'uppgiftens ID',
        requiresCalculation: false,
        subparts: [{ id: 'delens ID', rubricCorrect: true, solution: 'lösning med det angivna serverfacitet' }],
      }],
    },
    multipleChoice: exam.multipleChoice.map(question => ({
      id: question.id,
      prompt: question.prompt,
      scenario: question.scenario,
      data: question.data,
      rMaterial: question.rMaterial ?? null,
      verifiedFacts: question.verifiedFacts ?? null,
      options: question.options.map(option => ({ id: option.id, text: option.text })),
      serverCorrectOptionId: question.correctOptionId,
      serverVerifiedAnswer: question.options.find(option => option.id === question.correctOptionId)?.text,
      requiresCalculation: false,
    })),
    longTasks: exam.longTasks.map(task => ({
      id: task.id,
      scenario: task.scenario,
      data: task.data,
      rMaterial: task.rMaterial ?? null,
      verifiedFacts: task.verifiedFacts ?? null,
      requiresCalculation: false,
      subparts: task.subparts.map(part => ({
        id: part.id,
        prompt: part.prompt,
        responseType: part.responseType,
        serverVerifiedAnswer: part.solution,
        rubric: part.rubric.map(criterion => ({
          id: criterion.id,
          description: criterion.description,
          expectedEvidence: criterion.expectedEvidence,
          points: criterion.points,
        })),
      })),
    })),
  };
}

function validateAudit(audit, exam) {
  const issues = [];
  if (!audit || typeof audit !== 'object' ||
      typeof audit.crossQuestionLeak !== 'boolean' ||
      !Array.isArray(audit.multipleChoice) || !Array.isArray(audit.longTasks)) {
    throw new ExamValidationError(['granskningssvaret har fel JSON-form']);
  }
  if (audit.crossQuestionLeak) throw new ExamValidationError(['en studentsynlig fråga avslöjar svaret på en annan']);
  if (audit.multipleChoice.length !== exam.multipleChoice.length ||
      audit.longTasks.length !== exam.longTasks.length) {
    throw new ExamValidationError(['granskningssvaret saknar frågor eller uppgifter']);
  }
  for (const question of exam.multipleChoice) {
    const review = audit.multipleChoice.find(item => item?.id === question.id);
    if (review?.answerKeyCorrect === false) issues.push(`${question.id}: facitalternativet är fel`);
    if (!review || review.answerKeyCorrect !== true || review.ambiguous !== false || review.requiresCalculation !== false ||
        typeof review.solution !== 'string' || review.solution.trim().length < 10 || review.solution.length > 700 ||
        !Array.isArray(review.options) || review.options.length !== 4) {
      issues.push(`${question.id}: granskningen saknas, fann en tvetydighet eller kräver egen uträkning`);
      continue;
    }
    if (new Set(review.options.map(item => item?.id)).size !== 4 ||
        question.options.some(option => !review.options.some(item => item?.id === option.id &&
          typeof item.why === 'string' && item.why.trim().length >= 10 && item.why.length <= 500))) {
      issues.push(`${question.id}: granskningen saknar en förklaring per alternativ`);
    }
  }
  for (const task of exam.longTasks) {
    const review = audit.longTasks.find(item => item?.id === task.id);
    if (!review || review.requiresCalculation !== false ||
        !Array.isArray(review.subparts) || review.subparts.length !== task.subparts.length) {
      issues.push(`${task.id}: granskningen saknar deluppgifter`);
      continue;
    }
    for (const part of task.subparts) {
      const reviewedPart = review.subparts.find(item => item?.id === part.id);
      if (reviewedPart?.rubricCorrect !== true) issues.push(`${task.id}/${part.id}: bedömningskriterierna behöver korrigeras`);
      if (!reviewedPart || typeof reviewedPart.solution !== 'string' ||
          reviewedPart.solution.trim().length < 8 || reviewedPart.solution.length > 800) {
        issues.push(`${task.id}/${part.id}: lösningsförklaring saknas`);
      }
    }
  }
  if (issues.length) throw new ExamValidationError(issues);
  return audit;
}

function applyAudit(exam, audit) {
  const multipleChoiceReviews = new Map(audit.multipleChoice.map(item => [item.id, item]));
  const taskReviews = new Map(audit.longTasks.map(item => [item.id, item]));
  return {
    ...exam,
    multipleChoice: exam.multipleChoice.map(question => {
      const review = multipleChoiceReviews.get(question.id);
      return {
        ...question,
        solution: review.solution.trim(),
        correctOptionId: `option-${question.options.findIndex(option => option.id === question.correctOptionId) + 1}`,
        options: question.options.map((option, index) => ({
          ...option,
          id: `option-${index + 1}`,
          why: review.options.find(item => item.id === option.id).why.trim(),
        })),
      };
    }),
    longTasks: exam.longTasks.map(task => {
      const review = taskReviews.get(task.id);
      return {
        ...task,
        subparts: task.subparts.map(part => {
          const reviewedPart = review.subparts.find(item => item.id === part.id);
          const calculatedSolution = part.responseType === 'number'
            ? `Facit: ${displayNumber(part.answer, part.calculation.decimals)} ${part.unit}. `
            : '';
          return { ...part, solution: `${calculatedSolution}${reviewedPart.solution.trim()}` };
        }),
      };
    }),
  };
}

function makePublicExam(attempt) {
  const exam = attempt.exam;
  return {
    id: attempt.id,
    createdAt: attempt.createdAt,
    maxPoints: 30,
    multipleChoice: exam.multipleChoice.map(question => ({
      id: question.id,
      scenario: question.scenario,
      prompt: question.prompt,
      data: question.data,
      points: 1,
      ...(question.rMaterial ? { rMaterial: question.rMaterial } : {}),
      options: question.options.map(option => ({ id: option.id, text: option.text })),
    })),
    longTasks: exam.longTasks.map(task => ({
      id: task.id,
      scenario: task.scenario,
      data: task.data,
      points: 5,
      ...(task.rMaterial ? { rMaterial: task.rMaterial } : {}),
      subparts: task.subparts.map(part => ({
        id: part.id,
        label: part.label,
        prompt: part.prompt,
        responseType: part.responseType,
        points: part.points,
        unit: part.unit ?? '',
        decimals: part.calculation?.decimals ?? null,
      })),
    })),
  };
}

function sanitizeAnswers(exam, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ExamServiceError('INVALID_ANSWERS', 'Svaren kunde inte läsas. Kontrollera dem och försök igen.');
  }
  const answers = { multipleChoice: {}, longTasks: {} };
  let totalLength = 0;
  function addAnswer(target, id, value, maxLength) {
    if (value === undefined || value === null) {
      target[id] = '';
      return;
    }
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new ExamServiceError('INVALID_ANSWERS', 'Ett svar hade ett ogiltigt format.');
    }
    const answer = String(value);
    if (answer.length > maxLength) {
      throw new ExamServiceError('ANSWER_TOO_LONG', 'Ett svar är för långt. Korta ned det och försök igen.');
    }
    totalLength += answer.length;
    target[id] = answer;
  }
  const mcqInput = input.multipleChoice ?? {};
  const longInput = input.longTasks ?? {};
  for (const question of exam.multipleChoice) {
    addAnswer(answers.multipleChoice, question.id, mcqInput[question.id], 80);
  }
  for (const task of exam.longTasks) {
    answers.longTasks[task.id] = {};
    for (const part of task.subparts) {
      addAnswer(answers.longTasks[task.id], part.id, longInput[task.id]?.[part.id], MAX_STUDENT_ANSWER_LENGTH);
    }
  }
  if (totalLength > MAX_TOTAL_ANSWER_LENGTH) {
    throw new ExamServiceError('ANSWERS_TOO_LONG', 'Svaren är för omfattande. Korta ned dem och försök igen.');
  }
  return answers;
}

function makeObjectiveResult(attempt) {
  let gradedPoints = 0;
  const multipleChoice = attempt.exam.multipleChoice.map(question => {
    const studentAnswer = attempt.answers.multipleChoice[question.id] ?? '';
    const correct = studentAnswer === question.correctOptionId;
    if (correct) gradedPoints += 1;
    const correctOption = question.options.find(option => option.id === question.correctOptionId);
    return {
      id: question.id,
      topic: question.topic,
      studentAnswer,
      correctOptionId: question.correctOptionId,
      correct,
      points: correct ? 1 : 0,
      maxPoints: 1,
      solution: question.solution,
      optionFeedback: question.options.map(option => ({ id: option.id, why: option.why })),
      correctAnswer: correctOption.text,
    };
  });
  const longTasks = attempt.exam.longTasks.map(task => ({
    id: task.id,
    topic: task.topic,
    subparts: task.subparts.map(part => {
      const studentAnswer = attempt.answers.longTasks[task.id][part.id] ?? '';
      if (part.responseType === 'number') {
        const answer = part.calculation.inputFromPart
          ? computeCalculation(part.calculation, attempt.answers.longTasks[task.id])
          : part.answer;
        const correct = answer !== null && numericAnswerMatches(studentAnswer, answer, part.calculation.decimals);
        const followThroughUsed = Boolean(part.calculation.inputFromPart && answer !== part.answer && studentAnswer !== '');
        const matchedCriteria = correct ? part.rubric.map(criterion => criterion.id) : [];
        if (correct) gradedPoints += part.points;
        return {
          id: part.id,
          responseType: part.responseType,
          studentAnswer,
          correctAnswer: `${displayNumber(part.answer, part.calculation.decimals)} ${part.unit}`.trim(),
          points: correct ? part.points : 0,
          maxPoints: part.points,
          status: 'graded',
          feedback: correct
            ? followThroughUsed ? 'Din beräkning följer korrekt från svaret i föregående del.' : 'Beräkningen stämmer.'
            : `Kontrollera metoden. Rätt svar är ${displayNumber(part.answer, part.calculation.decimals)} ${part.unit}.`.trim(),
          solution: part.solution,
          matchedCriteria: part.rubric
            .filter(criterion => matchedCriteria.includes(criterion.id))
            .map(criterion => ({ id: criterion.id, description: criterion.description, points: criterion.points })),
          followThroughUsed,
        };
      }
      return {
        id: part.id,
        responseType: part.responseType,
        studentAnswer,
        points: studentAnswer.trim() ? null : 0,
        maxPoints: part.points,
        status: studentAnswer.trim() ? 'pending' : 'graded',
        feedback: studentAnswer.trim() ? '' : 'Inget svar lämnades.',
        solution: part.solution,
        rubric: part.rubric,
      };
    }),
  }));
  const pendingPoints = longTasks.flatMap(task => task.subparts)
    .filter(part => part.status === 'pending')
    .reduce((sum, part) => sum + part.maxPoints, 0);
  return {
    multipleChoice,
    longTasks,
    gradedPoints,
    pendingPoints,
    maxPoints: 30,
    status: pendingPoints ? 'grading_pending' : 'submitted',
  };
}

function gradingPrompt(attempt) {
  const pending = attempt.exam.longTasks.flatMap(task => task.subparts
    .filter(part => part.responseType === 'text' &&
      !attempt.result.longTasks.find(resultTask => resultTask.id === task.id)
        ?.subparts.find(resultPart => resultPart.id === part.id && resultPart.status === 'graded'))
    .map(part => ({
      taskId: task.id,
      scenario: task.scenario,
      data: task.data,
      rMaterial: task.rMaterial ?? null,
      verifiedFacts: task.verifiedFacts ?? null,
      partId: part.id,
      prompt: part.prompt,
      verifiedSolution: part.solution,
      rubric: part.rubric,
      dependsOn: part.dependsOn ?? [],
      previousStudentAnswers: Object.fromEntries((part.dependsOn ?? []).map(id => [
        id,
        attempt.answers.longTasks[task.id][id] ?? '',
      ])),
      studentAnswer: attempt.answers.longTasks[task.id][part.id] ?? '',
    })));
  return {
    instruction: 'Bedöm varje del separat mot dess kriterier. För varje tilldelat kriterium ska evidence innehålla ett ordagrant citat från just denna dels studentAnswer, med samma criterionId. Förklara i reasoning hur citatet uppfyller kriteriet. När inga kriterier uppfylls, returnera tomma listor för matchedCriterionIds och evidence. Godta statistiskt likvärdiga formuleringar. Enbart nyckelord räcker inte om eleven motsäger innebörden. Ange kort vad som saknas för delpoäng. Följdfel: om ett kriterium uttryckligen gäller fortsatt metod, ge dess poäng när studenten konsekvent använder sitt tidigare svar trots att det var fel. Beräkna inga poäng; ange bara vilka befintliga kriterie-ID:n som uppfylls.',
    answers: pending,
    outputShape: {
      grades: [{
        taskId: 'string',
        partId: 'string',
        matchedCriterionIds: ['criterion-id'],
        evidence: [{ criterionId: 'criterion-id', quote: 'ordagrant utdrag ur studentAnswer' }],
        feedback: 'kort återkoppling på svenska',
        reasoning: 'kort förklaring av vad som gav poäng och vad som saknades',
      }],
    },
  };
}

function validateGrades(raw, pendingParts) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.grades) ||
      raw.grades.length !== pendingParts.length) {
    throw new ExamServiceError('INVALID_GRADE_RESPONSE', 'Gemini returnerade en ofullständig rättning.', 502);
  }
  const expected = new Map(pendingParts.map(part => [`${part.taskId}:${part.partId}`, part]));
  const grades = new Map();
  for (const grade of raw.grades) {
    const key = `${grade?.taskId}:${grade?.partId}`;
    const part = expected.get(key);
    if (!part || grades.has(key) || !Array.isArray(grade.matchedCriterionIds) ||
        typeof grade.feedback !== 'string' || grade.feedback.trim().length < 5 || grade.feedback.length > 700 ||
        typeof grade.reasoning !== 'string' || grade.reasoning.trim().length < 5 || grade.reasoning.length > 700) {
      throw new ExamServiceError('INVALID_GRADE_RESPONSE', 'Gemini returnerade en ogiltig rättning. Svaren har sparats och kan rättas igen.', 502);
    }
    const accepted = new Set(part.rubric.map(criterion => criterion.id));
    if (new Set(grade.matchedCriterionIds).size !== grade.matchedCriterionIds.length ||
        grade.matchedCriterionIds.some(id => !accepted.has(id))) {
      throw new ExamServiceError('INVALID_GRADE_RESPONSE', 'Gemini returnerade okända bedömningskriterier. Svaren har sparats och kan rättas igen.', 502);
    }
    const quotes = grade.evidence;
    const matched = new Set(grade.matchedCriterionIds);
    if (!Array.isArray(quotes) || quotes.length !== matched.size ||
        new Set(quotes.map(item => item?.criterionId)).size !== matched.size ||
        quotes.some(item => !matched.has(item?.criterionId) || typeof item.quote !== 'string' ||
          !item.quote.trim() || !part.studentAnswer.includes(item.quote))) {
      throw new ExamServiceError('INVALID_GRADE_RESPONSE', 'Rättningen saknade stöd i det inlämnade svaret.', 502);
    }
    grades.set(key, grade);
  }
  if (grades.size !== pendingParts.length) {
    throw new ExamServiceError('INVALID_GRADE_RESPONSE', 'Gemini returnerade en ofullständig rättning.', 502);
  }
  return grades;
}

function applyGrades(attempt, grades) {
  for (const task of attempt.exam.longTasks) {
    const resultTask = attempt.result.longTasks.find(item => item.id === task.id);
    for (const part of task.subparts.filter(item => item.responseType === 'text')) {
      const resultPart = resultTask.subparts.find(item => item.id === part.id);
      if (resultPart.status === 'graded') continue;
      const grade = grades.get(`${task.id}:${part.id}`);
      if (!grade) continue;
      const earnedCriteria = part.rubric.filter(criterion => grade.matchedCriterionIds.includes(criterion.id));
      const points = earnedCriteria.reduce((sum, criterion) => sum + criterion.points, 0);
      resultPart.points = points;
      resultPart.status = 'graded';
      resultPart.feedback = grade.feedback;
      resultPart.reasoning = grade.reasoning;
      resultPart.matchedCriteria = earnedCriteria.map(criterion => ({
        id: criterion.id,
        description: criterion.description,
        points: criterion.points,
      }));
      attempt.result.gradedPoints += points;
      attempt.result.pendingPoints -= part.points;
    }
  }
  attempt.result.status = attempt.result.pendingPoints > 0 ? 'grading_pending' : 'submitted';
}

function publicResult(attempt) {
  return structuredClone(attempt.result);
}

export function createExamService({ ai, store, model, apiKeyConfigured, random = Math.random, timeoutMs = 60000 }) {
  const activeGenerations = new Map();
  const activeSubmissions = new Map();

  async function askGemini(contents, systemInstruction, maxOutputTokens, temperature = 0.8, responseJsonSchema) {
    const request = ai.models.generateContent({
      model,
      contents: typeof contents === 'string' ? contents : JSON.stringify(contents),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        ...(responseJsonSchema ? { responseJsonSchema } : {}),
        maxOutputTokens,
        temperature,
      },
    });
    let response;
    try {
      response = await withTimeout(request, timeoutMs, 'tentagenereringen eller rättningen');
    } catch (error) {
      if (error instanceof ExamServiceError) throw error;
      if (error?.name === 'ApiError' && Number.isInteger(error.status)) {
        const messages = {
          400: 'Gemini avvisade förfrågan. Kontrollera modellnamnet i GEMINI_MODEL.',
          401: 'Gemini avvisade API-nyckeln. Kontrollera GEMINI_API_KEY i .env.',
          403: 'API-nyckeln saknar åtkomst till vald Gemini-modell. Kontrollera GEMINI_MODEL och nyckelns behörighet.',
          404: 'Gemini-modellen hittades inte eller är inte tillgänglig för nyckeln. Kontrollera GEMINI_MODEL.',
          408: 'Gemini svarade inte i tid. Försök igen om en stund.',
          429: 'Gemini-kvoten är tillfälligt slut eller begränsad. Vänta och försök igen.',
          500: 'Gemini har ett tillfälligt serverfel. Försök igen om en stund.',
          502: 'Gemini är tillfälligt otillgängligt. Försök igen om en stund.',
          503: 'Gemini är tillfälligt överbelastat eller otillgängligt. Försök igen om en stund.',
          504: 'Gemini svarade inte i tid. Försök igen om en stund.',
        };
        const serviceError = new ExamServiceError(
          'GEMINI_API_ERROR',
          messages[error.status] ?? `Gemini returnerade HTTP ${error.status}. Försök igen senare.`,
          502,
        );
        serviceError.providerStatus = error.status;
        throw serviceError;
      }
      throw error;
    }
    return modelJson(response);
  }

  async function generateExamOnce(idempotencyKey) {
    if (!apiKeyConfigured) {
      throw new ExamServiceError('GEMINI_NOT_CONFIGURED', 'Gemini-nyckeln saknas. Lägg GEMINI_API_KEY i .env och starta om backend.', 503);
    }
    if (typeof idempotencyKey !== 'string' ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(idempotencyKey)) {
      throw new ExamServiceError('INVALID_GENERATION_KEY', 'Kunde inte starta en säker tentagenerering.');
    }
    const existing = store.getAttemptForGenerationKey(idempotencyKey);
    if (existing) return { attemptId: existing.id, exam: makePublicExam(existing) };

    const previousLayouts = store.getRecentLayouts();
    const selected = chooseBlueprint(random, previousLayouts);
    const blueprint = {
      ...selected,
      previousSummaries: previousLayouts.map(item => item.summary),
    };
    async function saveExam(exam, layout) {
      const attempt = {
        id: randomUUID(),
        createdAt: new Date().toISOString(),
        generationKey: idempotencyKey,
        status: 'in_progress',
        blueprintSummary: layout.summary,
        exam,
        answers: null,
        result: null,
      };
      await store.createAttempt(attempt, idempotencyKey, {
        signature: layout.signature,
        summary: layout.summary,
        createdAt: attempt.createdAt,
      });
      return { attemptId: attempt.id, exam: makePublicExam(attempt) };
    }
    let validationIssues = [];
    for (let attemptNumber = 0; attemptNumber < GENERATION_ATTEMPTS; attemptNumber++) {
      let draft;
      try {
        draft = await askGemini(
          generationPrompt(blueprint, validationIssues),
          GENERATION_SYSTEM_INSTRUCTION,
          24000,
          0.8,
          GENERATION_RESPONSE_SCHEMA,
        );
      } catch (error) {
        if (isTemporaryFailure(error)) break;
        if (error instanceof ExamServiceError &&
            ['EMPTY_MODEL_RESPONSE', 'INVALID_MODEL_JSON'].includes(error.code)) {
          validationIssues = [error.message];
          continue;
        }
        throw error;
      }
      let verified;
      try {
        verified = validateGeneratedExam(draft, blueprint);
      } catch (error) {
        if (!(error instanceof ExamValidationError)) throw error;
        validationIssues = error.issues;
        continue;
      }

      let audit;
      const randomized = shuffleOptions(verified, random);
      const auditRequest = buildAuditRequest(randomized);
      try {
        audit = await askGemini(
          {
            instruction: auditRequest.instruction,
            crossQuestionLeakCheck: 'Kontrollera hela tentan som en student ser den före inlämning. Facit, verifiedFacts, kriterier och lösningar är privata och ingår inte i läckagekontrollen. Att två frågor testar samma begrepp är tillåtet. Ingen fråga, kategori, rubrik, scenario, senare fråga eller senare deluppgift får avslöja svaret på en annan fråga. Sätt crossQuestionLeak till true om något läcker ett svar, annars false.',
            outputShape: auditRequest.outputShape,
            multipleChoice: auditRequest.multipleChoice,
            longTasks: auditRequest.longTasks,
          },
          GENERATION_SYSTEM_INSTRUCTION,
          16000,
          0.2,
          schemaFromExample(auditRequest.outputShape),
        );
      } catch (error) {
        if (isTemporaryFailure(error)) break;
        if (error instanceof ExamServiceError &&
            ['EMPTY_MODEL_RESPONSE', 'INVALID_MODEL_JSON'].includes(error.code)) {
          validationIssues = [error.message];
          continue;
        }
        throw error;
      }
      try {
        const reviewed = validateAudit(audit, randomized);
        const exam = applyAudit(randomized, reviewed);
        return saveExam(exam, blueprint);
      } catch (error) {
        if (!(error instanceof ExamValidationError)) throw error;
        validationIssues = error.issues;
      }
    }
    const backup = shuffleOptions(reserveExam(random), random);
    // Option identifiers visible to the client must not encode the answer.
    for (const question of backup.multipleChoice) {
      const correct = question.options.find(option => option.id === question.correctOptionId);
      question.options.forEach((option, i) => { option.id = `option-${i + 1}`; });
      question.correctOptionId = correct.id;
    }
    return saveExam(backup, { signature: 'reserve-v1', summary: 'Reservtenta med fast facit och R-material.' });
  }

  async function generateExam(idempotencyKey) {
    const active = activeGenerations.get(idempotencyKey);
    if (active) return active;
    const operation = generateExamOnce(idempotencyKey);
    activeGenerations.set(idempotencyKey, operation);
    try {
      return await operation;
    } finally {
      activeGenerations.delete(idempotencyKey);
    }
  }

  async function submitExam(attemptId, submittedAnswers) {
    const active = activeSubmissions.get(attemptId);
    if (active) return active;
    const operation = gradeAttempt(attemptId, submittedAnswers);
    activeSubmissions.set(attemptId, operation);
    try {
      return await operation;
    } finally {
      activeSubmissions.delete(attemptId);
    }
  }

  async function gradeAttempt(attemptId, submittedAnswers) {
    const attempt = store.getAttempt(attemptId);
    if (!attempt) throw new ExamServiceError('ATTEMPT_NOT_FOUND', 'Tentan hittades inte. Den kan ha gått ut eller skapats på en annan server.', 404);
    if (attempt.status === 'submitted') return { result: publicResult(attempt), status: 'submitted' };
    if (!attempt.answers) {
      attempt.answers = sanitizeAnswers(attempt.exam, submittedAnswers);
      attempt.submittedAt = new Date().toISOString();
      attempt.result = makeObjectiveResult(attempt);
      attempt.status = 'grading_pending';
      await store.saveAttempt(attempt);
    }

    const pendingParts = attempt.exam.longTasks.flatMap(task => task.subparts
      .filter(part => part.responseType === 'text')
      .filter(part => !attempt.result.longTasks.find(item => item.id === task.id)
        ?.subparts.find(item => item.id === part.id && item.status === 'graded'))
      .map(part => ({ taskId: task.id, partId: part.id, rubric: part.rubric, studentAnswer: attempt.answers.longTasks[task.id][part.id] })));
    if (!pendingParts.length) {
      attempt.status = 'submitted';
      attempt.result.status = 'submitted';
      await store.saveAttempt(attempt);
      return { result: publicResult(attempt), status: 'submitted' };
    }
    if (!apiKeyConfigured) {
      attempt.status = 'grading_pending';
      attempt.result.status = 'grading_pending';
      attempt.result.gradingMessage = 'Fritextsvaren väntar på rättning. Kontrollera att GEMINI_API_KEY är konfigurerad och försök igen.';
      await store.saveAttempt(attempt);
      return { result: publicResult(attempt), status: 'grading_pending' };
    }

    const prompt = gradingPrompt(attempt);
    async function assess(answers, parts) {
      const raw = await askGemini(
        { ...prompt, answers }, GRADING_SYSTEM_INSTRUCTION,
        8192, 0, schemaFromExample(prompt.outputShape),
      );
      return validateGrades(raw, parts);
    }

    let failure;
    try {
      applyGrades(attempt, await assess(prompt.answers, pendingParts));
    } catch (error) {
      failure = error;
      const invalid = ['INVALID_GRADE_RESPONSE', 'INVALID_MODEL_JSON', 'EMPTY_MODEL_RESPONSE'].includes(error?.code);
      if (invalid) {
        // A malformed bulk reply must not block unrelated tasks.
        const groups = attempt.exam.longTasks.map(task => ({
          answers: prompt.answers.filter(item => item.taskId === task.id),
          parts: pendingParts.filter(item => item.taskId === task.id),
        })).filter(group => group.parts.length);
        const settled = await Promise.allSettled(groups.map(group => assess(group.answers, group.parts)));
        for (const outcome of settled) {
          if (outcome.status === 'fulfilled') applyGrades(attempt, outcome.value);
          else failure = outcome.reason;
        }
      } else if (isTemporaryFailure(error) && error.providerStatus !== 429) {
        try {
          applyGrades(attempt, await assess(prompt.answers, pendingParts));
        } catch (retryError) {
          failure = retryError;
        }
      }
    }
    if (attempt.result.pendingPoints > 0) {
      const reason = failure instanceof ExamServiceError ? failure.message : 'Rättningen kunde inte slutföras.';
      attempt.result.gradingMessage = `Fritextsvar väntar på rättning. ${reason} Redan rättade delar är sparade.`;
      attempt.status = 'grading_pending';
      await store.saveAttempt(attempt);
      return { result: publicResult(attempt), status: attempt.status };
    }
    attempt.status = attempt.result.status;
    delete attempt.result.gradingMessage;
    await store.saveAttempt(attempt);
    return { result: publicResult(attempt), status: attempt.status };
  }

  return { generateExam, submitExam };
}
