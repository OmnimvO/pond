
import { Router, type Response } from 'express'
import upload from '../middleware/upload.js'
import { authenticateToken, type AuthenticatedRequest } from '../middleware/authenticateToken.js'
import { aiRateLimit } from '../middleware/aiRateLimit.js'
import {
  generateMaterial,
  type MaterialType,
} from '../services/materialService.js'
import { generateAIContent } from '../services/aiService.js'
import {
  getAllMaterials,
  getMaterialById,
  deleteMaterial,
  saveMaterial,
} from '../services/materialRepository.js'
import { validateGeneratedMaterial } from '../services/materialValidation.js'
import {
  generateMaterialPDF,
  type MaterialType as PDFMaterialType,
} from '../services/pdfService.js'
import { extractPDFText } from '../utils/pdfExtractor.js'

const router = Router()

const validTypes: MaterialType[] = [
  'flashcards',
  'quiz',
  'lesson',
  'reviewer',
]

router.use(authenticateToken)

function getErrorStatus(error: unknown): number {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error
  ) {
    return Number(error.status)
  }

  return 0
}

function getAIErrorMessage(error: unknown): string {
  const status = getErrorStatus(error)

  if (status === 429) {
    return 'Our AI service has reached its current usage limit. Please try again later.'
  }

  if (status === 400) {
    return 'The AI service could not process your request. Please try again.'
  }

  return 'P.O.N.D. is temporarily unavailable. Please try again shortly.'
}

router.post(
  '/generate',
  aiRateLimit({
    windowMs: 60 * 1000,
    maxRequests: 5,
    message: 'You have reached the material generation limit. Please try again in a minute.',
    feature: 'material_generation',
  }),
  upload,
  async (req: AuthenticatedRequest, res: Response) => {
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
        type,
        level,
        quantity: quantityValue,
        topic: topicValue,
        sourceText: sourceTextValue,
      } = req.body ?? {}

      const topic =
        typeof topicValue === 'string' ? topicValue.trim() : ''

      const sourceText =
        typeof sourceTextValue === 'string'
          ? sourceTextValue.trim()
          : ''

      const levelValue =
        typeof level === 'string' ? level.trim() : 'high school'

      const quantity = Number(quantityValue ?? 10)

      if (!validTypes.includes(type as MaterialType)) {
        res.status(400).json({
          success: false,
          message: 'Please select a valid study material type.',
        })
        return
      }

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        res.status(400).json({
          success: false,
          message: 'Please choose a quantity between 1 and 100.',
        })
        return
      }

      if (!levelValue || levelValue.length > 100) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid learning level.',
        })
        return
      }

      if (sourceText.length > 500000) {
        res.status(400).json({
          success: false,
          message: 'Your source text is too long. Maximum is 500,000 characters.',
        })
        return
      }

      if (sourceText && req.file) {
        res.status(400).json({
          success: false,
          message: 'Please provide either pasted text or a PDF file, not both.',
        })
        return
      }

      if (!topic && !sourceText && !req.file) {
        res.status(400).json({
          success: false,
          message: 'Please provide a topic, source text, or PDF file.',
        })
        return
      }

      let extractedText = sourceText
      let sourceType: 'topic' | 'text' | 'pdf' = 'topic'
      let materialTopic = topic

      if (req.file) {
        extractedText = await extractPDFText(req.file.buffer)
        sourceType = 'pdf'

        if (!materialTopic) {
          materialTopic = req.file.originalname
            .replace(/\.pdf$/i, '')
            .trim() || 'Uploaded PDF'
        }
      } else if (sourceText) {
        sourceType = 'text'

        if (!materialTopic) {
          materialTopic = 'Study Material'
        }
      }

      if (!materialTopic) {
        materialTopic = 'Study Material'
      }

      const materialType = type as MaterialType

      const generatedText = await generateMaterial(
        materialTopic,
        materialType,
        levelValue,
        quantity,
        extractedText || undefined
      )

      let content: unknown

      try {
        content = JSON.parse(generatedText)
      } catch {
        res.status(502).json({
          success: false,
          message: 'The AI generated an invalid response. Please try again.',
        })
        return
      }

      const validation = validateGeneratedMaterial(
        content,
        materialType,
        quantity,
        Boolean(extractedText)
      )

      if (!validation.valid) {
        res.status(502).json({
          success: false,
          message: validation.message || 'The generated material is incomplete. Please try again.',
        })
        return
      }

      const savedMaterial = saveMaterial(
        userId,
        materialTopic,
        materialType,
        sourceType,
        content as Record<string, unknown>
      )

      res.status(201).json({
        success: true,
        ...savedMaterial,
      })
    } catch (error) {
      console.error('Material Generation Error:', error)

      if (error instanceof Error && error.message.includes('PDF')) {
        res.status(400).json({
          success: false,
          message: error.message,
        })
        return
      }

      const status = getErrorStatus(error)

      res.status(status === 429 ? 429 : 503).json({
        success: false,
        message: getAIErrorMessage(error),
      })
    }
  }
)

router.post(
  '/evaluate-answer',
  aiRateLimit({
    windowMs: 60 * 1000,
    maxRequests: 30,
    message: 'You have reached the answer evaluation limit. Please try again in a minute.',
    feature: 'answer_evaluation',
  }),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        question,
        expectedAnswer,
        userAnswer,
        context,
      } = req.body ?? {}

      if (
        typeof question !== 'string' ||
        typeof expectedAnswer !== 'string' ||
        typeof userAnswer !== 'string' ||
        !question.trim() ||
        !expectedAnswer.trim() ||
        question.length > 5000 ||
        expectedAnswer.length > 5000 ||
        userAnswer.length > 5000 ||
        (context !== undefined &&
          (typeof context !== 'string' || context.length > 10000))
      ) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid question, expected answer, and student answer.',
        })
        return
      }

      const prompt = `
You are P.O.N.D., a friendly and fair AI study evaluator.

Evaluate the student's answer based on the expected answer.

Instructions:
- Accept answers that express the same meaning using different wording.
- Do not require exact wording.
- Recognize correct explanations, equivalent terminology, and relevant examples.
- Do not mark an answer correct if it contains a major factual error.
- Be fair and encouraging.
- Give a short, helpful explanation.
- Return valid JSON only.
- Do not include Markdown code fences or additional text.

${context ? `Study context:\n${context.trim()}\n` : ''}

Question:
${question.trim()}

Expected answer:
${expectedAnswer.trim()}

Student answer:
${userAnswer.trim()}

Return exactly this JSON structure:
{
  "correct": true,
  "feedback": "Short evaluation feedback",
  "explanation": "Explanation of the correct answer"
}
`

      const generatedText = await generateAIContent(
        prompt,
        'answer_evaluation'
      )

      let evaluation: unknown

      try {
        evaluation = JSON.parse(generatedText)
      } catch {
        res.status(502).json({
          success: false,
          message: 'The AI could not evaluate this answer. Please try again.',
        })
        return
      }

      if (
        typeof evaluation !== 'object' ||
        evaluation === null ||
        !('correct' in evaluation) ||
        typeof evaluation.correct !== 'boolean' ||
        !('feedback' in evaluation) ||
        typeof evaluation.feedback !== 'string' ||
        !('explanation' in evaluation) ||
        typeof evaluation.explanation !== 'string'
      ) {
        res.status(502).json({
          success: false,
          message: 'The AI returned an invalid evaluation. Please try again.',
        })
        return
      }

      res.json({
        success: true,
        correct: evaluation.correct,
        feedback: evaluation.feedback,
        explanation: evaluation.explanation,
      })
    } catch (error) {
      console.error('Answer Evaluation Error:', error)

      const status = getErrorStatus(error)

      res.status(status === 429 ? 429 : 503).json({
        success: false,
        message: getAIErrorMessage(error),
      })
    }
  }
)

router.post('/download', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id
    const { id } = req.body ?? {}

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    if (typeof id !== 'string' || !id.trim()) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid material ID.',
      })
      return
    }

    const material = getMaterialById(id.trim(), userId)

    if (!material) {
      res.status(404).json({
        success: false,
        message: 'Study material not found.',
      })
      return
    }

    const { topic, type, content } = material

    if (!validTypes.includes(type)) {
      res.status(400).json({
        success: false,
        message: 'Invalid material type.',
      })
      return
    }

    const isIncomplete =
      (type === 'flashcards' &&
        (!Array.isArray(content.flashcards) ||
          content.flashcards.length === 0)) ||
      (type === 'quiz' &&
        (!Array.isArray(content.questions) ||
          content.questions.length === 0)) ||
      (type === 'lesson' &&
        (!Array.isArray(content.sections) ||
          !Array.isArray(content.keyTakeaways) ||
          typeof content.title !== 'string' ||
          typeof content.introduction !== 'string')) ||
      (type === 'reviewer' &&
        (typeof content.title !== 'string' ||
          typeof content.overview !== 'string' ||
          !Array.isArray(content.sections) ||
          !Array.isArray(content.quickReview) ||
          !Array.isArray(content.selfCheckQuestions)))

    if (isIncomplete) {
      res.status(400).json({
        success: false,
        message: 'The learning material is incomplete.',
      })
      return
    }

    const safeTopic = topic
      .trim()
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'study-material'

    const filename = `POND-${type}-${safeTopic}.pdf`

    const pdf = generateMaterialPDF(
      type as PDFMaterialType,
      topic,
      content as unknown as Parameters<typeof generateMaterialPDF>[2]
    )

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    )

    pdf.pipe(res)
    pdf.end()
  } catch (error) {
    console.error('PDF Generation Error:', error)

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Unable to generate the PDF. Please try again.',
      })
    }
  }
})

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

    const materials = getAllMaterials(userId)

    res.json({
      success: true,
      materials,
    })
  } catch (error) {
    console.error('Retrieve Materials Error:', error)

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve your study materials.',
    })
  }
})

router.get('/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const materialId = req.params.id

    if (typeof materialId !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid material ID.',
      })
      return
    }

    const material = getMaterialById(materialId, userId)

    if (!material) {
      res.status(404).json({
        success: false,
        message: 'Study material not found.',
      })
      return
    }

    res.json({
      success: true,
      material,
    })
  } catch (error) {
    console.error('Retrieve Material Error:', error)

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve this study material.',
    })
  }
})

router.delete('/:id', (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required.',
      })
      return
    }

    const materialId = req.params.id

    if (typeof materialId !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid material ID.',
      })
      return
    }

    const deleted = deleteMaterial(materialId, userId)

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: 'Study material not found.',
      })
      return
    }

    res.json({
      success: true,
      message: 'Study material deleted successfully.',
    })
  } catch (error) {
    console.error('Delete Material Error:', error)

    res.status(500).json({
      success: false,
      message: 'Unable to delete this study material.',
    })
  }
})

export default router
