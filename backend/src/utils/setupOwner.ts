
import readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import db from '../database/database.js'

const rl = readline.createInterface({ input, output })

async function ask(question: string): Promise<string> {
  return (await rl.question(question)).trim()
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const terminal = process.stdin

    if (!terminal.isTTY || typeof terminal.setRawMode !== 'function') {
      reject(new Error('Password entry requires an interactive terminal.'))
      return
    }

    let password = ''

    output.write(question)
    terminal.setRawMode(true)
    terminal.resume()

    const finish = (error?: Error) => {
      terminal.removeListener('data', handleInput)
      terminal.setRawMode(false)
      terminal.pause()
      output.write('\n')

      if (error) {
        reject(error)
      } else {
        resolve(password)
      }
    }

    const handleInput = (chunk: Buffer | string) => {
      const characters = chunk.toString()

      for (const character of characters) {
        if (character === '\u0003') {
          finish(new Error('Password entry cancelled.'))
          return
        }

        if (character === '\r' || character === '\n') {
          finish()
          return
        }

        if (character === '\u007f' || character === '\b') {
          if (password.length > 0) {
            password = password.slice(0, -1)
            output.write('\b \b')
          }
          continue
        }

        if (character >= ' ' && character <= '~') {
          password += character
          output.write('*')
        }
      }
    }

    terminal.on('data', handleInput)
  })
}

async function askPassword(): Promise<string> {
  const password = await askHidden('Password (minimum 8 characters): ')
  const confirmation = await askHidden('Confirm password: ')

  if (password !== confirmation) {
    throw new Error('Passwords do not match.')
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must be at least 8 characters and no more than 72 bytes.')
  }

  return password
}

async function setupOwner(): Promise<void> {
  console.log('\nP.O.N.D. Initial Owner Setup\n')

  const existingUsers = db
    .prepare('SELECT COUNT(*) AS count FROM users')
    .get() as { count: number }

  if (existingUsers.count > 0) {
    throw new Error(
      'An account already exists. Initial owner setup is no longer available.'
    )
  }

  const name = await ask('Owner name: ')
  const email = (await ask('Owner email: ')).toLowerCase()

  rl.close()

  if (name.length < 2 || name.length > 60) {
    throw new Error('Name must be between 2 and 60 characters.')
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error('Please enter a valid email address.')
  }

  const password = await askPassword()
  const passwordHash = await bcrypt.hash(password, 12)
  const userId = randomUUID()

  const setup = db.transaction(() => {
    const currentUsers = db
      .prepare('SELECT COUNT(*) AS count FROM users')
      .get() as { count: number }

    if (currentUsers.count > 0) {
      throw new Error('An account was created during setup. No changes were made.')
    }

    db.prepare(`
      INSERT INTO users (id, name, email, password_hash)
      VALUES (?, ?, ?, ?)
    `).run(userId, name, email, passwordHash)

    const materials = db.prepare(`
      UPDATE materials
      SET user_id = ?
      WHERE user_id IS NULL
    `).run(userId)

    const attempts = db.prepare(`
      UPDATE quiz_attempts
      SET user_id = ?
      WHERE user_id IS NULL
    `).run(userId)

    return {
      materialsAssigned: materials.changes,
      attemptsAssigned: attempts.changes,
    }
  })

  const result = setup()

  console.log('\nOwner account created successfully.')
  console.log(`Name: ${name}`)
  console.log(`Email: ${email}`)
  console.log(`Legacy materials assigned: ${result.materialsAssigned}`)
  console.log(`Legacy quiz attempts assigned: ${result.attemptsAssigned}`)
  console.log('\nYou can now sign in to P.O.N.D.\n')
}

setupOwner()
  .catch((error: unknown) => {
    console.error(
      '\nOwner setup failed:',
      error instanceof Error ? error.message : 'Unknown error.'
    )
    process.exitCode = 1
  })
  .finally(() => {
    rl.close()
    if (db.open) {
      db.close()
    }
  })
