
import { randomUUID } from 'node:crypto'
import db from '../database/database.js'
import type { MaterialType } from './materialService.js'

export type MaterialSourceType = 'topic' | 'text' | 'pdf'

export type StudyActivityType =
  | 'flashcards_studied'
  | 'lesson_completed'
  | 'reviewer_studied'

export interface SavedMaterial {
  id: string
  title: string
  topic: string
  type: MaterialType
  sourceType: MaterialSourceType
  content: Record<string, unknown>
  createdAt: string
}

export interface QuizAttempt {
  id: string
  materialId: string | null
  materialTitle: string
  topic: string
  score: number
  correctAnswers: number
  totalQuestions: number
  completedAt: string
}

export interface LearningProgress {
  materialsCreated: number
  flashcardsCreated: number
  quizzesCreated: number
  lessonsCreated: number
  reviewersCreated: number
  flashcardsStudied: number
  lessonsCompleted: number
  reviewersStudied: number
  quizzesCompleted: number
  completedMaterialIds: string[]
  latestScores: QuizAttempt[]
  recentActivities: RecentStudyActivity[]
}

export interface RecentStudyActivity {
  id: string
  materialId: string | null
  materialTitle: string
  activityType:
    | 'flashcards_studied'
    | 'lesson_completed'
    | 'reviewer_studied'
    | 'quiz_completed'
  completedAt: string
}

interface MaterialRow {
  id: string
  title: string
  topic: string
  type: MaterialType
  source_type: MaterialSourceType
  content: string
  created_at: string
}

interface QuizAttemptRow {
  id: string
  material_id: string | null
  material_title: string
  topic: string
  score: number
  correct_answers: number
  total_questions: number
  completed_at: string
}

function mapMaterial(row: MaterialRow): SavedMaterial {
  return {
    id: row.id,
    title: row.title,
    topic: row.topic,
    type: row.type,
    sourceType: row.source_type,
    content: JSON.parse(row.content) as Record<string, unknown>,
    createdAt: row.created_at,
  }
}

function mapQuizAttempt(row: QuizAttemptRow): QuizAttempt {
  return {
    id: row.id,
    materialId: row.material_id,
    materialTitle: row.material_title,
    topic: row.topic,
    score: row.score,
    correctAnswers: row.correct_answers,
    totalQuestions: row.total_questions,
    completedAt: row.completed_at,
  }
}

export function saveMaterial(
  userId: string,
  topic: string,
  type: MaterialType,
  sourceType: MaterialSourceType,
  content: Record<string, unknown>
): SavedMaterial {
  const id = randomUUID()
  const title = String(content.title)

  db.prepare(`
    INSERT INTO materials (
      id,
      user_id,
      title,
      topic,
      type,
      source_type,
      content
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    title,
    topic,
    type,
    sourceType,
    JSON.stringify(content)
  )

  const saved = getMaterialById(id, userId)

  if (!saved) {
    throw new Error('Unable to retrieve the saved material.')
  }

  return saved
}

export function getAllMaterials(userId: string): SavedMaterial[] {
  const rows = db.prepare(`
    SELECT *
    FROM materials
    WHERE user_id = ?
    ORDER BY created_at DESC, rowid DESC
  `).all(userId) as MaterialRow[]

  return rows.map(mapMaterial)
}

export function getMaterialById(
  id: string,
  userId: string
): SavedMaterial | null {
  const row = db.prepare(`
    SELECT *
    FROM materials
    WHERE id = ? AND user_id = ?
  `).get(id, userId) as MaterialRow | undefined

  return row ? mapMaterial(row) : null
}

export function deleteMaterial(
  id: string,
  userId: string
): boolean {
  const result = db.prepare(`
    DELETE FROM materials
    WHERE id = ? AND user_id = ?
  `).run(id, userId)

  return result.changes > 0
}

export function saveQuizAttempt(
  userId: string,
  materialId: string,
  materialTitle: string,
  topic: string,
  score: number,
  correctAnswers: number,
  totalQuestions: number
): QuizAttempt {
  const id = randomUUID()

  db.prepare(`
    INSERT INTO quiz_attempts (
      id,
      user_id,
      material_id,
      material_title,
      topic,
      score,
      correct_answers,
      total_questions
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    materialId,
    materialTitle,
    topic,
    score,
    correctAnswers,
    totalQuestions
  )

  const row = db.prepare(`
    SELECT *
    FROM quiz_attempts
    WHERE id = ? AND user_id = ?
  `).get(id, userId) as QuizAttemptRow | undefined

  if (!row) {
    throw new Error('Unable to retrieve the saved quiz attempt.')
  }

  return mapQuizAttempt(row)
}

export function recordStudyActivity(
  userId: string,
  materialId: string
): {
  activityType: StudyActivityType
  recorded: boolean
} {
  const material = getMaterialById(materialId, userId)

  if (!material) {
    throw new Error('The study material could not be found.')
  }

  let activityType: StudyActivityType

  switch (material.type) {
    case 'flashcards':
      activityType = 'flashcards_studied'
      break
    case 'lesson':
      activityType = 'lesson_completed'
      break
    case 'reviewer':
      activityType = 'reviewer_studied'
      break
    default:
      throw new Error('This material type does not support study activity tracking.')
  }

  const result = db.prepare(`
    INSERT OR IGNORE INTO study_activities (
      id,
      user_id,
      material_id,
      activity_type
    )
    VALUES (?, ?, ?, ?)
  `).run(
    randomUUID(),
    userId,
    material.id,
    activityType
  )

  return {
    activityType,
    recorded: result.changes > 0,
  }
}


export function getAllStudyActivities(
  userId: string
): RecentStudyActivity[] {
  return db.prepare(`
    SELECT
      id,
      material_id AS materialId,
      material_title AS materialTitle,
      'quiz_completed' AS activityType,
      completed_at AS completedAt
    FROM quiz_attempts
    WHERE user_id = ?

    UNION ALL

    SELECT
      sa.id,
      sa.material_id AS materialId,
      m.title AS materialTitle,
      sa.activity_type AS activityType,
      sa.completed_at AS completedAt
    FROM study_activities sa
    INNER JOIN materials m ON m.id = sa.material_id
    WHERE sa.user_id = ?

    ORDER BY completedAt DESC, id DESC
  `).all(userId, userId) as RecentStudyActivity[]
}


export function getLearningProgress(
  userId: string
): LearningProgress {
  const materials = db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN type = 'flashcards' THEN 1 ELSE 0 END), 0) AS flashcards,
      COALESCE(SUM(CASE WHEN type = 'quiz' THEN 1 ELSE 0 END), 0) AS quizzes,
      COALESCE(SUM(CASE WHEN type = 'lesson' THEN 1 ELSE 0 END), 0) AS lessons,
      COALESCE(SUM(CASE WHEN type = 'reviewer' THEN 1 ELSE 0 END), 0) AS reviewers
    FROM materials
    WHERE user_id = ?
  `).get(userId) as {
    total: number
    flashcards: number
    quizzes: number
    lessons: number
    reviewers: number
  }

  const quizAttempts = db.prepare(`
    SELECT COUNT(*) AS total
    FROM quiz_attempts
    WHERE user_id = ?
  `).get(userId) as { total: number }

  const activities = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN activity_type = 'flashcards_studied' THEN 1 ELSE 0 END), 0) AS flashcards_studied,
      COALESCE(SUM(CASE WHEN activity_type = 'lesson_completed' THEN 1 ELSE 0 END), 0) AS lessons_completed,
      COALESCE(SUM(CASE WHEN activity_type = 'reviewer_studied' THEN 1 ELSE 0 END), 0) AS reviewers_studied
    FROM study_activities
    WHERE user_id = ?
  `).get(userId) as {
    flashcards_studied: number
    lessons_completed: number
    reviewers_studied: number
  }

  const completedActivities = db.prepare(`
    SELECT material_id, activity_type
    FROM study_activities
    WHERE user_id = ?
      AND activity_type IN ('lesson_completed', 'reviewer_studied')
  `).all(userId) as {
    material_id: string
    activity_type: 'lesson_completed' | 'reviewer_studied'
  }[]

  const latestRows = db.prepare(`
    SELECT *
    FROM quiz_attempts
    WHERE user_id = ?
    ORDER BY completed_at DESC, rowid DESC
    LIMIT 5
  `).all(userId) as QuizAttemptRow[]

    const recentActivities = db.prepare(`
    SELECT
      id,
      material_id AS materialId,
      material_title AS materialTitle,
      'quiz_completed' AS activityType,
      completed_at AS completedAt
    FROM quiz_attempts
    WHERE user_id = ?

    UNION ALL

    SELECT
      sa.id,
      sa.material_id AS materialId,
      m.title AS materialTitle,
      sa.activity_type AS activityType,
      sa.completed_at AS completedAt
    FROM study_activities sa
    INNER JOIN materials m ON m.id = sa.material_id
    WHERE sa.user_id = ?

    ORDER BY completedAt DESC, id DESC
    LIMIT 10
  `).all(userId, userId) as RecentStudyActivity[]

  return {
    materialsCreated: materials.total,
    flashcardsCreated: materials.flashcards,
    quizzesCreated: materials.quizzes,
    lessonsCreated: materials.lessons,
    reviewersCreated: materials.reviewers,
    flashcardsStudied: activities.flashcards_studied,
    lessonsCompleted: activities.lessons_completed,
    reviewersStudied: activities.reviewers_studied,
    quizzesCompleted: quizAttempts.total,
    completedMaterialIds: completedActivities.map(
      (activity) => activity.material_id
    ),
    latestScores: latestRows.map(mapQuizAttempt),
    recentActivities,
  }
}
