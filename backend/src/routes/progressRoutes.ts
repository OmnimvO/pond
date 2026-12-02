
import { Router, Response } from 'express'
import {
  getLearningProgress,
  getAllStudyActivities,
  getMaterialById,
  recordStudyActivity,
  saveQuizAttempt,
} from '../services/materialRepository.js'
import type { AuthenticatedRequest } from '../middleware/authenticateToken.js'

const router = Router()

router.get('/', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const progress = getLearningProgress(userId)

    res.json({
      success: true,
      progress,
    })
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve learning progress.',
    })
  }
})

router.get('/activities', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const activities = getAllStudyActivities(userId)

    res.json({
      success: true,
      activities,
    })
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve study activity history.',
    })
  }
})

router.get('/activities', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const activities = getAllStudyActivities(userId)

    res.json({
      success: true,
      activities,
    })
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve study activity history.',
    })
  }
})


router.post(
  '/quiz-attempts',
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication is required.',
        })
        return
      }

      const {
        materialId,
        materialTitle,
        topic,
        correctAnswers,
        totalQuestions,
      } = req.body ?? {}

      if (
        typeof materialId !== 'string' ||
        !materialId.trim() ||
        typeof materialTitle !== 'string' ||
        !materialTitle.trim() ||
        typeof topic !== 'string' ||
        !topic.trim() ||
        !Number.isInteger(correctAnswers) ||
        !Number.isInteger(totalQuestions) ||
        totalQuestions <= 0 ||
        correctAnswers < 0 ||
        correctAnswers > totalQuestions
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide valid quiz completion details.',
        })
        return
      }

      const material = getMaterialById(materialId.trim(), userId)

      if (!material || material.type !== 'quiz') {
        res.status(404).json({
          success: false,
          message: 'The quiz material could not be found.',
        })
        return
      }

      const score = Math.round((correctAnswers / totalQuestions) * 100)

      const attempt = saveQuizAttempt(
        userId,
        material.id,
        material.title,
        material.topic,
        score,
        correctAnswers,
        totalQuestions
      )

      res.status(201).json({
        success: true,
        attempt,
      })
    } catch {
      res.status(500).json({
        success: false,
        message: 'Unable to save quiz progress.',
      })
    }
  }
)

router.post(
  '/activities',
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'Authentication is required.',
        })
        return
      }

      const { materialId } = req.body ?? {}

      if (typeof materialId !== 'string' || !materialId.trim()) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid study material ID.',
        })
        return
      }

      const activity = recordStudyActivity(userId, materialId.trim())

      res.status(activity.recorded ? 201 : 200).json({
        success: true,
        recorded: activity.recorded,
        activityType: activity.activityType,
        message: activity.recorded
          ? 'Study activity recorded successfully.'
          : 'This study activity has already been recorded.',
      })
    } catch (error) {
      const message =
        error instanceof Error ? error.message : ''

      if (message === 'The study material could not be found.') {
        res.status(404).json({
          success: false,
          message,
        })
        return
      }

      if (
        message ===
        'This material type does not support study activity tracking.'
      ) {
        res.status(400).json({
          success: false,
          message,
        })
        return
      }

      res.status(500).json({
        success: false,
        message: 'Unable to record study activity.',
      })
    }
  }
)

export default router
