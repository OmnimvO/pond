
import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import {
  createUser,
  getUserByEmail,
  getUserById,
  updateUserProfile,
  updateUserPassword,
  getUserTokenVersion,
} from '../services/userRepository.js'
import {
  authenticateToken,
  type AuthenticatedRequest,
} from '../middleware/authenticateToken.js'
import { authRateLimit } from '../middleware/authRateLimit.js'

const router = Router()

const registrationRateLimit = authRateLimit({
  windowMs: 60 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many registration attempts. Please try again in an hour.',
})

const loginRateLimit = authRateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  message: 'Too many login attempts. Please try again in 15 minutes.',
})

function createToken(
  user: {
    id: string
    name: string
    email: string
  },
  tokenVersion: number
): string | null {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    return null
  }

  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      tokenVersion,
    },
    secret,
    { expiresIn: '7d' }
  )
}

router.post(
  '/register',
  registrationRateLimit,
  async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body ?? {}

      if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string'
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide your name, email, and password.',
        })
        return
      }

      const normalizedName = name.trim()
      const normalizedEmail = email.trim().toLowerCase()

      if (normalizedName.length < 2 || normalizedName.length > 60) {
        res.status(400).json({
          success: false,
          message: 'Your name must be between 2 and 60 characters.',
        })
        return
      }

      if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.',
        })
        return
      }

      if (
        password.length < 8 ||
        Buffer.byteLength(password, 'utf8') > 72
      ) {
        res.status(400).json({
          success: false,
          message: 'Your password must be at least 8 characters and no more than 72 bytes.',
        })
        return
      }

      if (!process.env.JWT_SECRET) {
        res.status(500).json({
          success: false,
          message: 'Authentication is not configured.',
        })
        return
      }

      if (getUserByEmail(normalizedEmail)) {
        res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
        })
        return
      }

      const passwordHash = await bcrypt.hash(password, 12)
      const user = createUser(normalizedName, normalizedEmail, passwordHash)
      const token = createToken(user, getUserTokenVersion(user.id))

      if (!token) {
        res.status(500).json({
          success: false,
          message: 'Unable to create your session.',
        })
        return
      }

      res.status(201).json({
        success: true,
        message: 'Your account has been created successfully.',
        token,
        user,
      })
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'SQLITE_CONSTRAINT_UNIQUE'
      ) {
        res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
        })
        return
      }

      console.error('Registration error:', error)

      res.status(500).json({
        success: false,
        message: 'Unable to create your account. Please try again.',
      })
    }
  }
)

router.post(
  '/login',
  loginRateLimit,
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body ?? {}

      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !email.trim() ||
        !password
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide your email and password.',
        })
        return
      }

      if (!process.env.JWT_SECRET) {
        res.status(500).json({
          success: false,
          message: 'Authentication is not configured.',
        })
        return
      }

      const normalizedEmail = email.trim().toLowerCase()
      const user = getUserByEmail(normalizedEmail)

      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        })
        return
      }

      const token = createToken(user, getUserTokenVersion(user.id))

      if (!token) {
        res.status(500).json({
          success: false,
          message: 'Unable to create your session.',
        })
        return
      }

      const { passwordHash: _passwordHash, ...safeUser } = user

      res.json({
        success: true,
        message: 'Login successful.',
        token,
        user: safeUser,
      })
    } catch (error) {
      console.error('Login error:', error)

      res.status(500).json({
        success: false,
        message: 'Unable to log in. Please try again.',
      })
    }
  }
)


router.put(
  '/profile',
  authenticateToken,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id
      const { name, email } = req.body ?? {}

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication is required.',
        })
        return
      }

      if (typeof name !== 'string' || typeof email !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Please provide your name and email.',
        })
        return
      }

      const normalizedName = name.trim()
      const normalizedEmail = email.trim().toLowerCase()

      if (normalizedName.length < 2 || normalizedName.length > 60) {
        res.status(400).json({
          success: false,
          message: 'Your name must be between 2 and 60 characters.',
        })
        return
      }

      if (
        normalizedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.',
        })
        return
      }

      const existingUser = getUserByEmail(normalizedEmail)

      if (existingUser && existingUser.id !== userId) {
        res.status(409).json({
          success: false,
          message: 'An account with this email already exists.',
        })
        return
      }

      const user = updateUserProfile(
        userId,
        normalizedName,
        normalizedEmail
      )

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'Your account could not be found.',
        })
        return
      }

      res.json({
        success: true,
        message: 'Your profile has been updated successfully.',
        user,
      })
    } catch (error) {
      console.error('Profile update error:', error)

      res.status(500).json({
        success: false,
        message: 'Unable to update your profile. Please try again.',
      })
    }
  }
)

router.put(
  '/password',
  authenticateToken,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id
      const { currentPassword, newPassword } = req.body ?? {}

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication is required.',
        })
        return
      }

      if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        !currentPassword ||
        !newPassword
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide your current and new passwords.',
        })
        return
      }

      if (
        newPassword.length < 8 ||
        Buffer.byteLength(newPassword, 'utf8') > 72
      ) {
        res.status(400).json({
          success: false,
          message: 'Your new password must be at least 8 characters and no more than 72 bytes.',
        })
        return
      }

      const user = req.user?.email
        ? getUserByEmail(req.user.email)
        : null

      if (!user || user.id !== userId) {
        res.status(404).json({
          success: false,
          message: 'Your account could not be found.',
        })
        return
      }

      const passwordMatches = await bcrypt.compare(
        currentPassword,
        user.passwordHash
      )

      if (!passwordMatches) {
        res.status(400).json({
          success: false,
          message: 'Your current password is incorrect.',
        })
        return
      }

            const passwordHash = await bcrypt.hash(newPassword, 12)

      updateUserPassword(userId, passwordHash)

      const token = createToken(
        user,
        getUserTokenVersion(userId)
      )

      if (!token) {
        res.status(500).json({
          success: false,
          message: 'Your password was updated, but a new session could not be created. Please log in again.',
        })
        return
      }

      res.json({
        success: true,
        message: 'Your password has been updated successfully.',
        token,
      })
    } catch (error) {
      console.error('Password update error:', error)

      res.status(500).json({
        success: false,
        message: 'Unable to update your password. Please try again.',
      })
    }
  }
)


router.get(
  '/me',
  authenticateToken,
  (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const user = getUserById(userId)

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Your account could not be found.',
      })
      return
    }

    res.json({
      success: true,
      user,
    })
  }
)

export default router
