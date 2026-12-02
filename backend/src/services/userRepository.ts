
import { randomUUID } from 'node:crypto'
import db from '../database/database.js'

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface UserWithPassword extends User {
  passwordHash: string
}

interface UserRow {
  id: string
  name: string
  email: string
  password_hash: string
  created_at: string
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  }
}

function mapUserWithPassword(row: UserRow): UserWithPassword {
  return {
    ...mapUser(row),
    passwordHash: row.password_hash,
  }
}

export function createUser(
  name: string,
  email: string,
  passwordHash: string
): User {
  const id = randomUUID()
  const normalizedEmail = email.trim().toLowerCase()

  db.prepare(`
    INSERT INTO users (
      id,
      name,
      email,
      password_hash
    )
    VALUES (?, ?, ?, ?)
  `).run(
    id,
    name.trim(),
    normalizedEmail,
    passwordHash
  )

  const user = getUserById(id)

  if (!user) {
    throw new Error('Unable to retrieve the created user.')
  }

  return user
}

export function getUserByEmail(
  email: string
): UserWithPassword | null {
  const row = db.prepare(`
    SELECT *
    FROM users
    WHERE email = ?
  `).get(email.trim().toLowerCase()) as UserRow | undefined

  return row ? mapUserWithPassword(row) : null
}

export function getUserById(id: string): User | null {
  const row = db.prepare(`
    SELECT *
    FROM users
    WHERE id = ?
  `).get(id) as UserRow | undefined

  return row ? mapUser(row) : null
}


export function updateUserProfile(
  id: string,
  name: string,
  email: string
): User | null {
  db.prepare(`
    UPDATE users
    SET name = ?, email = ?
    WHERE id = ?
  `).run(
    name.trim(),
    email.trim().toLowerCase(),
    id
  )

  return getUserById(id)
}

export function updateUserPassword(
  id: string,
  passwordHash: string
): void {
  db.prepare(`
    UPDATE users
    SET
      password_hash = ?,
      token_version = token_version + 1
    WHERE id = ?
  `).run(passwordHash, id)
}

export function getUserTokenVersion(id: string): number {
  const row = db.prepare(`
    SELECT token_version
    FROM users
    WHERE id = ?
  `).get(id) as { token_version: number } | undefined

  return row?.token_version ?? 0
}
