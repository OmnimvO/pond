import type { MaterialType } from './materialService.js';

type ValidationResult = {
  valid: boolean;
  message?: string;
};

type DataObject = Record<string, unknown>;

function isObject(value: unknown): value is DataObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isNonEmptyString(item))
  );
}

function validateItemCount(
  items: unknown[],
  requestedQuantity: number,
  hasSource: boolean
): boolean {
  if (items.length === 0 || items.length > requestedQuantity) {
    return false;
  }

  return hasSource || items.length === requestedQuantity;
}

export function validateGeneratedMaterial(
  content: unknown,
  type: MaterialType,
  requestedQuantity: number,
  hasSource: boolean
): ValidationResult {
  if (!isObject(content)) {
    return {
      valid: false,
      message: 'The generated material must be a JSON object.',
    };
  }

  if (!isNonEmptyString(content.title)) {
    return {
      valid: false,
      message: 'The generated material is missing its title.',
    };
  }

  if (type === 'flashcards') {
    const items = content.flashcards;

    if (!Array.isArray(items)) {
      return {
        valid: false,
        message: 'The generated flashcards have an invalid structure.',
      };
    }

    if (!validateItemCount(items, requestedQuantity, hasSource)) {
      return {
        valid: false,
        message: 'The generated flashcard count does not match the requested quantity.',
      };
    }

    const validItems = items.every(
      (item) =>
        isObject(item) &&
        isNonEmptyString(item.question) &&
        isNonEmptyString(item.answer)
    );

    if (!validItems) {
      return {
        valid: false,
        message: 'Some generated flashcards are missing a question or answer.',
      };
    }
  }

  if (type === 'quiz') {
    const items = content.questions;

    if (!Array.isArray(items)) {
      return {
        valid: false,
        message: 'The generated quiz has an invalid structure.',
      };
    }

    if (!validateItemCount(items, requestedQuantity, hasSource)) {
      return {
        valid: false,
        message: 'The generated quiz question count does not match the requested quantity.',
      };
    }

    const validItems = items.every((item) => {
      if (
        !isObject(item) ||
        !isNonEmptyString(item.question) ||
        !isNonEmptyString(item.answer) ||
        !isNonEmptyString(item.explanation)
      ) {
        return false;
      }

      if (item.type === 'multiple-choice') {
        return (
          Array.isArray(item.choices) &&
          item.choices.length === 4 &&
          item.choices.every(isNonEmptyString) &&
          item.choices.includes(item.answer)
        );
      }

      if (item.type === 'true-false') {
        return (
          Array.isArray(item.choices) &&
          item.choices.length === 2 &&
          item.choices[0] === 'True' &&
          item.choices[1] === 'False' &&
          (item.answer === 'True' || item.answer === 'False')
        );
      }

      if (item.type === 'identification') {
        return item.choices === undefined;
      }

      return false;
    });

    if (!validItems) {
      return {
        valid: false,
        message: 'Some quiz questions have missing or invalid fields, choices, or answers.',
      };
    }
  }

  if (type === 'lesson') {
    const sections = content.sections;
    const checks = content.knowledgeChecks;

    if (
      !isNonEmptyString(content.introduction) ||
      !Array.isArray(sections) ||
      !Array.isArray(checks) ||
      !isStringArray(content.keyTakeaways)
    ) {
      return {
        valid: false,
        message: 'The generated lesson is missing required sections or learning content.',
      };
    }

    if (sections.length === 0 || content.keyTakeaways.length === 0) {
      return {
        valid: false,
        message: 'The generated lesson must contain sections and key takeaways.',
      };
    }

    const validSections = sections.every(
      (section) =>
        isObject(section) &&
        isNonEmptyString(section.heading) &&
        isNonEmptyString(section.content) &&
        (section.keyTerms === undefined ||
          (Array.isArray(section.keyTerms) &&
            section.keyTerms.every(
              (term) =>
                isObject(term) &&
                isNonEmptyString(term.term) &&
                isNonEmptyString(term.definition)
            ))) &&
        (section.examples === undefined ||
          isStringArray(section.examples))
    );

    if (!validSections) {
      return {
        valid: false,
        message: 'Some lesson sections have missing or invalid fields.',
      };
    }

    if (!validateItemCount(checks, requestedQuantity, hasSource)) {
      return {
        valid: false,
        message: 'The generated lesson knowledge-check count is invalid.',
      };
    }

    const validChecks = checks.every(
      (check) =>
        isObject(check) &&
        isNonEmptyString(check.question) &&
        isNonEmptyString(check.answer) &&
        isNonEmptyString(check.explanation)
    );

    if (!validChecks) {
      return {
        valid: false,
        message: 'Some lesson knowledge checks are missing required fields.',
      };
    }
  }

  if (type === 'reviewer') {
    const sections = content.sections;
    const questions = content.selfCheckQuestions;

    if (
      !isNonEmptyString(content.overview) ||
      !Array.isArray(sections) ||
      !isStringArray(content.quickReview) ||
      !Array.isArray(questions)
    ) {
      return {
        valid: false,
        message: 'The generated reviewer is missing required learning content.',
      };
    }

    if (
      sections.length === 0 ||
      content.quickReview.length === 0
    ) {
      return {
        valid: false,
        message: 'The generated reviewer must contain sections and quick-review points.',
      };
    }

    const validSections = sections.every(
      (section) =>
        isObject(section) &&
        isNonEmptyString(section.heading) &&
        isNonEmptyString(section.summary) &&
        isStringArray(section.importantPoints) &&
        Array.isArray(section.keyTerms) &&
        section.keyTerms.every(
          (term) =>
            isObject(term) &&
            isNonEmptyString(term.term) &&
            isNonEmptyString(term.definition)
        )
    );

    if (!validSections) {
      return {
        valid: false,
        message: 'Some reviewer sections have missing or invalid fields.',
      };
    }

    if (!validateItemCount(questions, requestedQuantity, hasSource)) {
      return {
        valid: false,
        message: 'The generated reviewer question count is invalid.',
      };
    }

    const validQuestions = questions.every(
      (question) =>
        isObject(question) &&
        isNonEmptyString(question.question) &&
        isNonEmptyString(question.answer)
    );

    if (!validQuestions) {
      return {
        valid: false,
        message: 'Some reviewer questions are missing a question or answer.',
      };
    }
  }

  return { valid: true };
}
