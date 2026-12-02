export interface Flashcard {
  question: string;
  answer: string;
}

export interface QuizQuestion {
  question: string;
  type: 'multiple-choice' | 'true-false' | 'identification';
  choices?: string[];
  answer: string;
  explanation: string;
}

export interface KnowledgeCheck {
  question: string;
  answer: string;
  explanation: string;
}

export interface LessonSection {
  heading: string;
  content: string;
  keyTerms?: {
    term: string;
    definition: string;
  }[];
  examples?: string[];
}

export interface Lesson {
  title: string;
  introduction: string;
  sections: LessonSection[];
  knowledgeChecks?: KnowledgeCheck[];
  keyTakeaways: string[];
}

export interface ReviewerSection {
  heading: string;
  summary: string;
  importantPoints: string[];
  keyTerms: {
    term: string;
    definition: string;
  }[];
}

export interface ReviewerQuestion {
  question: string;
  answer: string;
}

export interface StudyReviewer {
  title: string;
  overview: string;
  sections: ReviewerSection[];
  quickReview: string[];
  selfCheckQuestions: ReviewerQuestion[];
}

export interface GeneratedMaterial {
  id: string;
  type: 'flashcards' | 'quiz' | 'lesson' | 'reviewer';
  title: string;
  topic: string;
  createdAt: string;
  content: Flashcard[] | QuizQuestion[] | Lesson | StudyReviewer;
}
