
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
const dataDirectory = path.resolve(currentDirectory, '../../data')

fs.mkdirSync(dataDirectory, { recursive: true })

const databasePath = path.join(dataDirectory, 'pond.db')

const db = new Database(databasePath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

const migrateDatabase = db.transaction(() => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      token_version INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      type TEXT NOT NULL CHECK (
        type IN ('lesson', 'flashcards', 'quiz', 'reviewer')
      ),
      source_type TEXT NOT NULL CHECK (
        source_type IN ('topic', 'text', 'pdf')
      ),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      material_id TEXT,
      material_title TEXT NOT NULL,
      topic TEXT NOT NULL,
      score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
      correct_answers INTEGER NOT NULL CHECK (correct_answers >= 0),
      total_questions INTEGER NOT NULL CHECK (total_questions > 0),
      completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (material_id)
        REFERENCES materials(id)
        ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS study_activities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      material_id TEXT NOT NULL,
      activity_type TEXT NOT NULL CHECK (
        activity_type IN (
          'flashcards_studied',
          'lesson_completed',
          'reviewer_studied'
        )
      ),
      completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,
      FOREIGN KEY (material_id)
        REFERENCES materials(id)
        ON DELETE CASCADE,
      UNIQUE (user_id, material_id, activity_type)
    );
  `)

  const userColumns = db
    .prepare('PRAGMA table_info(users)')
    .all() as Array<{ name: string }>

  if (!userColumns.some((column) => column.name === 'token_version')) {
    db.exec(`
      ALTER TABLE users
      ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0
    `)
  }

  const materialColumns = db
    .prepare('PRAGMA table_info(materials)')
    .all() as Array<{ name: string }>

  if (!materialColumns.some((column) => column.name === 'user_id')) {
    db.exec(`
      ALTER TABLE materials
      ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE
    `)
  }

  const quizAttemptColumns = db
    .prepare('PRAGMA table_info(quiz_attempts)')
    .all() as Array<{ name: string }>

  if (!quizAttemptColumns.some((column) => column.name === 'user_id')) {
    db.exec(`
      ALTER TABLE quiz_attempts
      ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE
    `)
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_materials_created_at
      ON materials(created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_completed_at
      ON quiz_attempts(completed_at DESC);

    CREATE INDEX IF NOT EXISTS idx_materials_user_created
      ON materials(user_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_completed
      ON quiz_attempts(user_id, completed_at DESC);

    CREATE INDEX IF NOT EXISTS idx_study_activities_user_completed
      ON study_activities(user_id, completed_at DESC);
  `)
})

try {
  migrateDatabase()
} catch (error) {
  db.close()
  throw error
}

export default db
