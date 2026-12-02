
import type { Request, Response, NextFunction } from 'express'
import {
  recordRateLimitRejection,
  type AIUsageFeature,
} from '../services/usageTracker.js'

interface RateLimitEntry {
  count: number
  resetAt: number
}

interface RateLimitOptions {
  windowMs: number
  maxRequests: number
  message: string
  feature: AIUsageFeature
}

export function aiRateLimit(options: RateLimitOptions) {
  const requests = new Map<string, RateLimitEntry>()

  const cleanup = setInterval(() => {
    const now = Date.now()

    for (const [key, entry] of requests.entries()) {
      if (entry.resetAt <= now) {
        requests.delete(key)
      }
    }
  }, options.windowMs)

  cleanup.unref()

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.user?.id
      ? `user:${req.user.id}`
      : `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`

    const now = Date.now()

    let entry = requests.get(key)

    if (!entry || entry.resetAt <= now) {
      entry = {
        count: 0,
        resetAt: now + options.windowMs,
      }

      requests.set(key, entry)
    }

    if (entry.count >= options.maxRequests) {
      recordRateLimitRejection(options.feature)

      const retryAfter = Math.max(
        1,
        Math.ceil((entry.resetAt - now) / 1000)
      )

      res.setHeader('Retry-After', retryAfter)

      res.status(429).json({
        success: false,
        message: options.message,
        retryAfter,
      })

      return
    }

    entry.count += 1

    res.setHeader('X-RateLimit-Limit', options.maxRequests)
    res.setHeader(
      'X-RateLimit-Remaining',
      Math.max(0, options.maxRequests - entry.count)
    )

    next()
  }
}
