
import express, { Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import materialRoutes from './routes/materialRoutes.js'
import progressRoutes from './routes/progressRoutes.js'
import authRoutes from './routes/authRoutes.js'
import { generateAIContent } from './services/aiService.js'
import { aiRateLimit } from './middleware/aiRateLimit.js'
import { authenticateToken } from './middleware/authenticateToken.js'

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT) || 3000

if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is missing from the .env file.')
}

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is missing from the .env file.')
}

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/materials', materialRoutes)
app.use('/api/progress', authenticateToken, progressRoutes)

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'P.O.N.D. AI server is running!',
  })
})

app.post(
  '/api/ask',
  authenticateToken,
  aiRateLimit({
    windowMs: 60 * 1000,
    maxRequests: 15,
    message: 'You have reached the AI question limit. Please wait a minute before asking again.',
    feature: 'ai_question',
  }),
  async (req: Request, res: Response) => {
    try {
      const question = req.body?.question

      if (typeof question !== 'string' || question.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Please provide a question.',
        })
        return
      }

      if (question.length > 5000) {
        res.status(400).json({
          success: false,
          message: 'Your question is too long. Maximum is 5,000 characters.',
        })
        return
      }

      const prompt = `
You are P.O.N.D., a friendly and encouraging AI study companion.

Your purpose is to help students understand their lessons.

Instructions:
- Explain concepts clearly and accurately.
- Use simple language appropriate for high school students.
- Give examples when helpful.
- Organize longer explanations into readable sections.
- Be patient, supportive, and educational.
- If you are unsure about something, be honest.

Student's question:
${question.trim()}
`

      const answer = await generateAIContent(prompt, 'ai_question')

      res.json({
        success: true,
        answer,
      })
    } catch (error: unknown) {
      const status =
        typeof error === 'object' &&
        error !== null &&
        'status' in error
          ? Number(error.status)
          : 0

      let message =
        'P.O.N.D. is temporarily unavailable. Please try again shortly.'

      if (status === 429) {
        message =
          'Our AI service has reached its current usage limit. Please try again later.'
      } else if (status === 400) {
        message =
          'Your question could not be processed. Please try rephrasing it.'
      }

      res.status(status === 429 ? 429 : 503).json({
        success: false,
        message,
      })
    }
  }
)

app.listen(PORT, () => {
  console.log('================================')
  console.log('       P.O.N.D. AI SERVER')
  console.log('================================')
  console.log(`Server running at http://localhost:${PORT}`)
  console.log(`Health check: http://localhost:${PORT}/health`)
})
