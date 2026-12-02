import { ApiError } from './authApi'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export const SESSION_EXPIRED_EVENT = 'pond-session-expired'

function notifySessionExpired() {
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

export type MaterialType = 'flashcards' | 'quiz' | 'lesson' | 'reviewer'
export type SourceType = 'topic' | 'text' | 'pdf'

export type StudyActivityType =
  | 'flashcards_studied'
  | 'lesson_completed'
  | 'reviewer_studied'

export interface MaterialContent {
  title: string
  [key: string]: unknown
}

export interface SavedMaterial {
  id: string
  title: string
  topic: string
  type: MaterialType
  sourceType: SourceType
  content: MaterialContent
  createdAt: string
}

export interface GeneratedMaterialResponse extends SavedMaterial {
  success: boolean
}

export interface GenerateMaterialRequest {
  type: MaterialType
  level: string
  quantity: number
  topic?: string
  sourceText?: string
  file?: File
}

export interface AnswerEvaluationRequest {
  question: string
  expectedAnswer: string
  userAnswer: string
  context?: string
}

export interface AnswerEvaluation {
  correct: boolean
  feedback: string
  explanation: string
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

export interface StudyActivityResponse {
  recorded: boolean
  activityType: StudyActivityType
  message: string
}

type ApiResponse<T> = {
  success: boolean
  message?: string
} & T

function getToken(): string {
  const token = localStorage.getItem('pond_token')

  if (!token) {
    throw new Error('Your session has expired. Please log in again.')
  }

  return token
}

function getAuthHeaders(
  headers: Record<string, string> = {}
): Record<string, string> {
  return {
    ...headers,
    Authorization: `Bearer ${getToken()}`,
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  let result: { success?: boolean; message?: string }

  try {
    result = await response.json()
  } catch {
    throw new ApiError(
      'The server returned an invalid response. Please try again.',
      response.status
    )
  }

  if (!response.ok || !result.success) {
    if (response.status === 401) {
      notifySessionExpired()
    }

    throw new ApiError(
      result.message || 'Something went wrong. Please try again.',
      response.status
    )
  }

  return result as T
}

async function fetchResponse(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch {
    throw new Error(
      'Unable to connect to the server. Please check your internet connection and try again.'
    )
  }
}

export async function generateMaterial(
  data: GenerateMaterialRequest
): Promise<GeneratedMaterialResponse> {
  let response: Response

  if (data.file) {
    const formData = new FormData()

    formData.append('file', data.file)
    formData.append('type', data.type)
    formData.append('level', data.level)
    formData.append('quantity', String(data.quantity))

    if (data.topic) {
      formData.append('topic', data.topic)
    }

    response = await fetchResponse(`${API_URL}/api/materials/generate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData,
    })
  } else {
    const { file: _file, ...payload } = data

    response = await fetchResponse(`${API_URL}/api/materials/generate`, {
      method: 'POST',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(payload),
    })
  }

  return parseResponse<GeneratedMaterialResponse>(response)
}

export async function getMaterials(): Promise<SavedMaterial[]> {
  const response = await fetchResponse(`${API_URL}/api/materials`, {
    headers: getAuthHeaders(),
  })

  const result = await parseResponse<ApiResponse<{ materials: SavedMaterial[] }>>(
    response
  )

  return result.materials
}

export async function getMaterial(id: string): Promise<SavedMaterial> {
  const response = await fetchResponse(
    `${API_URL}/api/materials/${encodeURIComponent(id)}`,
    {
      headers: getAuthHeaders(),
    }
  )

  const result = await parseResponse<ApiResponse<{ material: SavedMaterial }>>(
    response
  )

  return result.material
}

export async function deleteMaterial(id: string): Promise<void> {
  const response = await fetchResponse(
    `${API_URL}/api/materials/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
    }
  )

  await parseResponse<ApiResponse<unknown>>(response)
}

const evaluationCache = new Map<string, AnswerEvaluation>()

function createEvaluationKey(data: AnswerEvaluationRequest): string {
  return JSON.stringify({
    question: data.question.trim(),
    expectedAnswer: data.expectedAnswer.trim(),
    userAnswer: data.userAnswer.trim(),
    context: data.context?.trim() || '',
  })
}

export function clearEvaluationCache(): void {
  evaluationCache.clear()
}

export async function evaluateAnswer(
  data: AnswerEvaluationRequest
): Promise<AnswerEvaluation> {
  const token = getToken()
  const cacheKey = `${token}:${createEvaluationKey(data)}`
  const cached = evaluationCache.get(cacheKey)

  if (cached) {
    return cached
  }

  const response = await fetchResponse(`${API_URL}/api/materials/evaluate-answer`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  const result = await parseResponse<ApiResponse<AnswerEvaluation>>(
    response
  )

  const evaluation: AnswerEvaluation = {
    correct: result.correct as boolean,
    feedback: result.feedback as string,
    explanation: result.explanation as string,
  }

  evaluationCache.set(cacheKey, evaluation)

  return evaluation
}

export async function saveQuizAttempt(data: {
  materialId: string
  materialTitle: string
  topic: string
  correctAnswers: number
  totalQuestions: number
}): Promise<QuizAttempt> {
  const response = await fetchResponse(`${API_URL}/api/progress/quiz-attempts`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify(data),
  })

  const result = await parseResponse<ApiResponse<{ attempt: QuizAttempt }>>(
    response
  )

  return result.attempt
}

export async function recordStudyActivity(
  materialId: string
): Promise<StudyActivityResponse> {
  const response = await fetchResponse(`${API_URL}/api/progress/activities`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({ materialId }),
  })

  const result = await parseResponse<ApiResponse<StudyActivityResponse>>(
    response
  )

  return {
    recorded: result.recorded,
    activityType: result.activityType,
    message: result.message || 'Study activity recorded.',
  }
}

export async function getProgress(): Promise<LearningProgress> {
  const response = await fetchResponse(`${API_URL}/api/progress`, {
    headers: getAuthHeaders(),
  })

  const result = await parseResponse<ApiResponse<{ progress: LearningProgress }>>(
    response
  )

  return result.progress
}


export async function getAllStudyActivities(): Promise<RecentStudyActivity[]> {
  const response = await fetchResponse(`${API_URL}/api/progress/activities`, {
    headers: getAuthHeaders(),
  })

  const result = await parseResponse<
    ApiResponse<{ activities: RecentStudyActivity[] }>
  >(response)

  return result.activities
}


export async function downloadMaterial(
  material: Pick<SavedMaterial, 'id' | 'type'>
): Promise<void> {
  const response = await fetchResponse(`${API_URL}/api/materials/download`, {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify({ id: material.id }),
  })

  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.message || 'Unable to download the PDF.')
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `POND-${material.type}-${Date.now()}.pdf`

  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}
