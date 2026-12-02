
import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import {
  getUserById,
  getUserTokenVersion,
} from '../services/userRepository.js'

export interface AuthenticatedUser {
  id: string
  email: string
  name: string
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser
    }
  }
}

export type AuthenticatedRequest = Request

export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice(7)
    : null

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Authentication is required.',
    })
    return
  }

  const secret = process.env.JWT_SECRET

  if (!secret) {
    res.status(500).json({
      success: false,
      message: 'Authentication is not configured.',
    })
    return
  }

  try {
    const payload = jwt.verify(token, secret)

    if (
      typeof payload === 'string' ||
      typeof payload.id !== 'string'
    ) {
      res.status(401).json({
        success: false,
        message: 'Invalid authentication token.',
      })
      return
    }

    const user = getUserById(payload.id)

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Your account no longer exists. Please log in again.',
      })
      return
    }

        if (
      typeof payload.tokenVersion !== 'number' ||
      payload.tokenVersion !== getUserTokenVersion(user.id)
    ) {
      res.status(401).json({
        success: false,
        message: 'Your session is no longer valid. Please log in again.',
      })
      return
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
    }

    next()
  } catch {
    res.status(401).json({
      success: false,
      message: 'Your session is invalid or has expired. Please log in again.',
    })
  }
}
