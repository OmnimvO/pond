
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Download,
  RotateCcw,
  XCircle,
  Trophy,
  LoaderCircle,
  Lightbulb,
} from 'lucide-react'
import {
  downloadMaterial,
  evaluateAnswer,
  saveQuizAttempt,
  recordStudyActivity,
  type GeneratedMaterialResponse,
} from '../services/materialsApi'

interface StudySessionPageProps {
  material: GeneratedMaterialResponse
  timerDuration: number
  onBack: () => void
}

interface FlashcardItem {
  question: string
  answer: string
}

interface QuizItem {
  question: string
  type: 'multiple-choice' | 'true-false' | 'identification'
  choices?: string[]
  answer: string
  explanation?: string
}

interface FlashcardResult {
  answer: string
  known: boolean
}

interface QuizResult {
  answer: string
  correct: boolean
  feedback: string
  explanation: string
}

type SessionMode = 'study' | 'results' | 'review'

function getFlashcards(content: GeneratedMaterialResponse['content']): FlashcardItem[] {
  const items = content.flashcards

  if (!Array.isArray(items)) return []

  return items.filter(
    (item): item is FlashcardItem =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.question === 'string' &&
      typeof item.answer === 'string'
  )
}

function getQuestions(content: GeneratedMaterialResponse['content']): QuizItem[] {
  const items = content.questions

  if (!Array.isArray(items)) return []

  return items.filter(
    (item): item is QuizItem =>
      typeof item === 'object' &&
      item !== null &&
      typeof item.question === 'string' &&
      typeof item.answer === 'string'
  )
}

function cleanChoiceLabel(value: string): string {
  return value.replace(/^\s*[A-D]\s*[.)\:]\s*/i, '').trim()
}

function isCorrectChoice(choice: string, answer: string): boolean {
  return normalizeAnswer(cleanChoiceLabel(choice)) ===
    normalizeAnswer(cleanChoiceLabel(answer))
}

function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^[a-d][.)]\s*/, '')
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
}

export default function StudySessionPage({
  material,
  timerDuration,
  onBack,
}: StudySessionPageProps) {
  const isFlashcard = material.type === 'flashcards'

  const flashcards = useMemo(
    () => getFlashcards(material.content),
    [material.content]
  )

  const questions = useMemo(
    () => getQuestions(material.content),
    [material.content]
  )

  const totalItems = isFlashcard ? flashcards.length : questions.length

  const [currentIndex, setCurrentIndex] = useState(0)
  const [userAnswer, setUserAnswer] = useState('')
  const [selectedChoice, setSelectedChoice] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(timerDuration)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [flashcardResults, setFlashcardResults] = useState<
    Record<number, FlashcardResult>
  >({})
  const [quizResults, setQuizResults] = useState<Record<number, QuizResult>>({})
  const [mode, setMode] = useState<SessionMode>('study')
  const [reviewIndexes, setReviewIndexes] = useState<number[]>([])
  const [reviewPosition, setReviewPosition] = useState(0)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [progressSaveError, setProgressSaveError] = useState('')
  const [isSavingProgress, setIsSavingProgress] = useState(false)
  const [progressSaveRetry, setProgressSaveRetry] = useState(0)
  const evaluationLock = useRef(false)
  const quizAttemptSaved = useRef(false)
  const flashcardActivityAttempted = useRef(false)

  const activeIndexes = mode === 'review' ? reviewIndexes : []
  const activeIndex =
    mode === 'review' ? activeIndexes[reviewPosition] : currentIndex

  const currentFlashcard = isFlashcard ? flashcards[activeIndex] : undefined
  const currentQuestion = !isFlashcard ? questions[activeIndex] : undefined

  const flashcardResult = flashcardResults[activeIndex]
  const quizResult = quizResults[activeIndex]

  const currentResult = isFlashcard ? flashcardResult : quizResult
  const answeredCount = isFlashcard
    ? Object.keys(flashcardResults).length
    : Object.keys(quizResults).length

    const correctCount = isFlashcard
    ? Object.values(flashcardResults).filter((item) => item.known).length
    : Object.values(quizResults).filter((item) => item.correct).length

    useEffect(() => {
    if (
      material.type !== 'quiz' ||
      mode !== 'results' ||
      quizAttemptSaved.current ||
      totalItems === 0
    ) {
      return
    }

    setProgressSaveError('')
    setIsSavingProgress(true)
    quizAttemptSaved.current = true

    void saveQuizAttempt({
      materialId: material.id,
      materialTitle: material.title,
      topic: material.topic,
      correctAnswers: correctCount,
      totalQuestions: totalItems,
    })
      .then(() => {
        quizAttemptSaved.current = true
      })
      .catch((error: unknown) => {
        quizAttemptSaved.current = false
        setProgressSaveError(
          error instanceof Error
            ? error.message
            : 'Unable to save quiz progress.'
        )
      })
      .finally(() => {
        setIsSavingProgress(false)
      })
    }, [
    correctCount,
    material.id,
    material.title,
    material.topic,
    material.type,
    mode,
    progressSaveRetry,
    totalItems,
  ])

      useEffect(() => {
    if (
      material.type !== 'flashcards' ||
      mode !== 'results' ||
      flashcardActivityAttempted.current ||
      totalItems === 0
    ) {
      return
    }

    flashcardActivityAttempted.current = true
    setProgressSaveError('')
    setIsSavingProgress(true)

    void recordStudyActivity(material.id)
      .catch((error: unknown) => {
        flashcardActivityAttempted.current = false
        setProgressSaveError(
          error instanceof Error
            ? error.message
            : 'Unable to save flashcard study progress.'
        )
      })
      .finally(() => {
        setIsSavingProgress(false)
      })
  }, [material.id, material.type, mode, progressSaveRetry, totalItems])

  const incorrectIndexes = isFlashcard
    ? Object.entries(flashcardResults)
        .filter(([, item]) => !item.known)
        .map(([index]) => Number(index))
    : Object.entries(quizResults)
        .filter(([, item]) => !item.correct)
        .map(([index]) => Number(index))

  const isLastItem =
    mode === 'review'
      ? reviewPosition === reviewIndexes.length - 1
      : currentIndex === totalItems - 1

  const progress =
    totalItems > 0
      ? ((mode === 'review' ? reviewPosition + 1 : currentIndex + 1) /
          (mode === 'review' ? reviewIndexes.length : totalItems)) *
        100
      : 0

    const clearAnswerState = useCallback(() => {
        evaluationLock.current = false
        setUserAnswer('')
        setSelectedChoice('')
        setIsSubmitted(false)
        setSecondsLeft(timerDuration)
    }, [timerDuration])

    const revealFlashcard = useCallback(() => {
    if (isSubmitted || flashcardResults[activeIndex]) return

    setIsSubmitted(true)
  }, [activeIndex, flashcardResults, isSubmitted])

  const submitQuizAnswer = useCallback(
    async (answer: string, index: number) => {
      if (
        !answer.trim() ||
        (quizResults[index] && mode !== 'review') ||
        evaluationLock.current
        ) return

      evaluationLock.current = true
      setIsEvaluating(true)

      const question = questions[index]
      const isIdentification = question.type === 'identification'

      try {
        let correct: boolean
        let feedback: string
        let explanation = question.explanation || ''

        if (isIdentification) {
          const result = await evaluateAnswer({
            question: question.question,
            expectedAnswer: question.answer,
            userAnswer: answer,
            context: material.topic,
          })

          correct = result.correct
          feedback = result.feedback
          explanation = result.explanation || explanation
        } else {
          correct =
            normalizeAnswer(answer) === normalizeAnswer(question.answer)

          feedback = correct
            ? 'Correct! Well done.'
            : 'Not quite. Review the correct answer below.'
        }

        const result: QuizResult = {
          answer,
          correct,
          feedback,
          explanation,
        }

        setQuizResults((previous) => ({
          ...previous,
          [index]: result,
        }))
        setIsSubmitted(true)
      } catch {
        const correct =
          normalizeAnswer(answer) === normalizeAnswer(question.answer)

        setQuizResults((previous) => ({
          ...previous,
          [index]: {
            answer,
            correct,
            feedback: correct
              ? 'Correct! Well done.'
              : 'Your answer does not match the expected answer.',
            explanation: question.explanation || question.answer,
          },
        }))
        setIsSubmitted(true)
      } finally {
        setIsEvaluating(false)
      }
    },
    [material.topic, questions, quizResults, mode]
  )

  useEffect(() => {
    if (
      !isFlashcard ||
      mode !== 'study' ||
      isSubmitted ||
      currentResult ||
      isEvaluating ||
      totalItems === 0
    ) {
      return
    }

    if (secondsLeft <= 0) {
      revealFlashcard()
      return
    }

    const timer = window.setTimeout(() => {
      setSecondsLeft((previous) => Math.max(0, previous - 1))
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [
    currentIndex,
    currentResult,
    isEvaluating,
    isFlashcard,
    isSubmitted,
    mode,
    secondsLeft,
    revealFlashcard,
    totalItems,
  ])

    useEffect(() => {
    if (!isFlashcard || (mode !== 'study' && mode !== 'review')) return

    const existing = flashcardResults[activeIndex]

    if (existing) {
      setUserAnswer(existing.answer)
      setIsSubmitted(true)
      return
    }

    clearAnswerState()
  }, [
    activeIndex,
    clearAnswerState,
    flashcardResults,
    isFlashcard,
    mode,
  ])

  useEffect(() => {
    if (isFlashcard || mode !== 'study') return

    const existing = quizResults[currentIndex]

    if (existing) {
      setUserAnswer(existing.answer)
      setSelectedChoice(existing.answer)
      setIsSubmitted(true)
      return
    }

    clearAnswerState()
  }, [clearAnswerState, currentIndex, isFlashcard, mode, quizResults])

    const handleSubmit = () => {
    if (isFlashcard) {
      revealFlashcard()
    } else {
      void submitQuizAnswer(
        currentQuestion?.type === 'identification'
          ? userAnswer
          : selectedChoice,
        activeIndex
      )
    }
  }

  const goToNext = () => {
    if (mode === 'review') {
      if (reviewPosition < reviewIndexes.length - 1) {
        setReviewPosition((previous) => previous + 1)
      } else {
        setMode('results')
      }
      return
    }

    if (currentIndex < totalItems - 1) {
      setCurrentIndex((previous) => previous + 1)
    } else {
      setMode('results')
    }
  }

  const goToPrevious = () => {
    if (mode === 'review') {
      setReviewPosition((previous) => Math.max(0, previous - 1))
      return
    }

    setCurrentIndex((previous) => Math.max(0, previous - 1))
  }

  const startReview = () => {
    if (incorrectIndexes.length === 0) return

    setReviewIndexes(incorrectIndexes)
    setReviewPosition(0)
    setMode('review')
    clearAnswerState()
  }

  const restartSession = () => {
    quizAttemptSaved.current = false
    flashcardActivityAttempted.current = false
    setProgressSaveError('')
    setCurrentIndex(0)
    setReviewPosition(0)
    setReviewIndexes([])
    setMode('study')
    setFlashcardResults({})
    setQuizResults({})
    clearAnswerState()
  }

  const handleDownload = async () => {
    setIsDownloading(true)
    setDownloadError('')

    try {
      await downloadMaterial(material)
    } catch (error) {
      setDownloadError(
        error instanceof Error ? error.message : 'Unable to download the PDF.'
      )
    } finally {
      setIsDownloading(false)
    }
  }

  const title = material.content.title || material.topic || 'Study Session'

  if (totalItems === 0) {
    return (
      <div className="feature-page study-session-page">
        <button className="study-back-button" onClick={onBack}>
          <ArrowLeft size={18} />
          Back to Study Builder
        </button>
        <div className="study-empty-card">
          <BookOpen size={42} />
          <h2>No study items found</h2>
          <p>
            There are no valid{' '}
            {isFlashcard ? 'flashcards available' : 'quiz questions available'} in this material.
          </p>
          <button className="study-primary-button" onClick={onBack}>
            Return to Study Builder
          </button>
        </div>
      </div>
    )
  }

  if (mode === 'results') {
    const percentage = Math.round((correctCount / totalItems) * 100)

    return (
      <div className="feature-page study-session-page">
        <div className="study-session-topbar">
          <button className="study-back-button" onClick={onBack}>
            <ArrowLeft size={18} />
            Back to Study Builder
          </button>
          <button
            className="study-download-button"
            onClick={handleDownload}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <LoaderCircle size={17} className="study-spin" />
            ) : (
              <Download size={17} />
            )}
            Download PDF
          </button>
        </div>

        <div className="study-results-card">
          <div className="study-trophy-icon">
            <Trophy size={38} />
          </div>
          <span className="study-eyebrow">SESSION COMPLETED</span>
          <h1>Great work!</h1>
          <p>You have completed {title}.</p>

          <div className="study-score-circle">
            <strong>{percentage}%</strong>
            <span>{isFlashcard ? 'Cards I Know' : 'Score'}</span>
          </div>

          <div className="study-result-stats">
            <div>
              <CheckCircle2 size={21} />
              <strong>{correctCount}</strong>
              <span>{isFlashcard ? 'I Know This' : 'Correct'}</span>
            </div>
            <div>
              <XCircle size={21} />
              <strong>{totalItems - correctCount}</strong>
              <span>{isFlashcard ? 'Study Again' : 'Incorrect'}</span>
            </div>
            <div>
              <BookOpen size={21} />
              <strong>{totalItems}</strong>
              <span>{isFlashcard ? 'Total Cards' : 'Total Items'}</span>
            </div>
          </div>

          {incorrectIndexes.length > 0 && (
            <button className="study-primary-button" onClick={startReview}>
              <RotateCcw size={18} />
              Review incorrect answers
            </button>
          )}

          <button className="study-secondary-button" onClick={restartSession}>
            <RotateCcw size={17} />
            Try again
          </button>

          {isSavingProgress && (
            <p className="study-save-status">Saving your study progress...</p>
          )}

          {progressSaveError && (
            <>
              <p className="study-error-message">{progressSaveError}</p>
              <button
                className="study-secondary-button"
                onClick={() => {
                  setProgressSaveError('')
                  setProgressSaveRetry((previous) => previous + 1)
                }}
                disabled={isSavingProgress}
              >
                Retry Saving
              </button>
            </>
          )}

          {downloadError && (
            <p className="study-error-message">{downloadError}</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="feature-page study-session-page">
      <div className="study-session-topbar">
        <button className="study-back-button" onClick={onBack}>
          <ArrowLeft size={18} />
          Back to Study Builder
        </button>

        <button
          className="study-download-button"
          onClick={handleDownload}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <LoaderCircle size={17} className="study-spin" />
          ) : (
            <Download size={17} />
          )}
          Download PDF
        </button>
      </div>

      <div className="study-session-heading">
        <div>
          <span className="study-eyebrow">
            {isFlashcard ? 'FLASHCARD SESSION' : 'PRACTICE QUIZ'}
          </span>
          <h1>{title}</h1>
          <p>{material.topic}</p>
        </div>

        <div className="study-session-count">
          <BookOpen size={18} />
          {mode === 'review'
            ? `${reviewPosition + 1} of ${reviewIndexes.length} to review`
            : `${currentIndex + 1} of ${totalItems}`}
        </div>
      </div>

      {mode === 'review' && (
        <div className="study-review-banner">
          <RotateCcw size={18} />
          <div>
            <strong>Review mode</strong>
            <span>
              {isFlashcard
                ? 'Take another look at the cards you marked Study Again.'
                : 'Take another look at the questions you answered incorrectly.'}
            </span>
          </div>
        </div>
      )}

      <div className="study-progress-container">
        <div className="study-progress-label">
          <span>
            {mode === 'review' ? 'Review progress' : 'Your progress'}
          </span>
          <strong>{Math.round(progress)}%</strong>
        </div>
        <div className="study-progress-track">
          <div
            className="study-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="study-question-card">
        {isFlashcard ? (
                    <div className={`study-flashcard-scene ${isSubmitted ? 'flipped' : ''}`}>
            <div className="study-flashcard-inner">
              <div className="study-flashcard-face study-flashcard-front">
                <div className="study-card-topline">
                  <span className="study-item-label">
                    QUESTION {activeIndex + 1}
                  </span>
                  {!isSubmitted && (
                    <div className={`study-timer ${secondsLeft <= 5 ? 'urgent' : ''}`}>
                      <Clock size={17} />
                      <strong>{secondsLeft}s</strong>
                    </div>
                  )}
                </div>

                <div className="study-flashcard-content">
                  <span className="study-flashcard-hint">THINK OF YOUR ANSWER</span>
                  <h2 className="study-question-text">
                    {currentFlashcard?.question}
                  </h2>

                  {!isSubmitted && (
                    <>
                      <label htmlFor="flashcard-answer">Your answer (optional)</label>
                      <textarea
                        id="flashcard-answer"
                        value={userAnswer}
                        onChange={(event) => setUserAnswer(event.target.value)}
                        placeholder="Type your answer here..."
                        rows={3}
                      />
                      <button
                        type="button"
                        className="study-flip-button"
                        onClick={revealFlashcard}
                      >
                        Flip Card to Reveal
                        <ArrowRight size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="study-flashcard-face study-flashcard-back">
                <div className="study-card-topline">
                  <span className="study-item-label">ANSWER</span>
                  <span className="study-revealed-label">
                    <CheckCircle2 size={16} />
                    Answer revealed
                  </span>
                </div>

                <div className="study-flashcard-content">
                  <span className="study-flashcard-hint">CORRECT ANSWER</span>
                  <h2 className="study-flashcard-answer">
                    {currentFlashcard?.answer}
                  </h2>

                  <div className="study-flashcard-self-answer">
                    <span>Your answer</span>
                    <p>{userAnswer.trim() || 'No answer provided'}</p>
                  </div>

                  <p className="study-flashcard-assessment-label">
                    How well did you know this?
                  </p>

                  <div className="study-flashcard-assessment">
                    <button
                      type="button"
                      className="study-flashcard-know"
                      onClick={() => {
                        setFlashcardResults((previous) => ({
                          ...previous,
                          [activeIndex]: { answer: userAnswer, known: true },
                        }))
                        goToNext()
                      }}
                    >
                      <CheckCircle2 size={19} />
                      I Know This
                    </button>

                    <button
                      type="button"
                      className="study-flashcard-again"
                      onClick={() => {
                        setFlashcardResults((previous) => ({
                          ...previous,
                          [activeIndex]: { answer: userAnswer, known: false },
                        }))
                        goToNext()
                      }}
                    >
                      <RotateCcw size={18} />
                      Study Again
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="study-card-topline">
              <span className="study-item-label">
                QUESTION {activeIndex + 1}
              </span>
              <span className="study-question-type">
                {currentQuestion?.type === 'multiple-choice'
                  ? 'Multiple Choice'
                  : currentQuestion?.type === 'true-false'
                    ? 'True or False'
                    : 'Identification'}
              </span>
            </div>

            <h2 className="study-question-text">
              {currentQuestion?.question}
            </h2>

            <div className="study-quiz-answer-area">
              {currentQuestion?.type === 'identification' ? (
                !isSubmitted ? (
                  <>
                    <label htmlFor="quiz-identification">Your answer</label>
                    <textarea
                      id="quiz-identification"
                      value={userAnswer}
                      onChange={(event) => setUserAnswer(event.target.value)}
                      placeholder="Type your answer here..."
                      rows={3}
                      disabled={isEvaluating}
                    />
                  </>
                ) : null
              ) : (
                <div className="study-choice-list">
                  {(currentQuestion?.choices || ['True', 'False']).map(
                    (choice, index) => {
                      const correctChoice = isCorrectChoice(
                        choice,
                        currentQuestion?.answer || ''
                      )
                      const selected = selectedChoice === choice

                      const choiceClass = isSubmitted
                        ? correctChoice
                          ? 'correct'
                          : selected
                            ? 'incorrect'
                            : ''
                        : selected
                          ? 'selected'
                          : ''

                      return (
                        <button
                          key={`${choice}-${index}`}
                          type="button"
                          className={`study-choice-button ${choiceClass}`}
                          onClick={() => setSelectedChoice(choice)}
                          disabled={isEvaluating || isSubmitted}
                        >
                          <span className="study-choice-marker">
                            {String.fromCharCode(65 + index)}
                          </span>

                          <span>{cleanChoiceLabel(choice)}</span>

                          {isSubmitted && correctChoice ? (
                            <CheckCircle2
                              size={20}
                              className="study-choice-status"
                            />
                          ) : isSubmitted && selected ? (
                            <XCircle
                              size={20}
                              className="study-choice-status"
                            />
                          ) : selected ? (
                            <Check
                              size={18}
                              className="study-choice-check"
                            />
                          ) : null}
                        </button>
                      )
                    }
                  )}
                </div>
              )}
            </div>

            {isSubmitted && (
              <div className="study-feedback-area">
                <div
                  className={`study-feedback-heading ${
                    quizResult?.correct ? 'correct' : 'incorrect'
                  }`}
                >
                  {quizResult?.correct ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <XCircle size={22} />
                  )}
                  <strong>
                    {quizResult?.correct ? 'Correct answer!' : 'Incorrect answer'}
                  </strong>
                </div>

                {currentQuestion?.type === 'identification' && (
                  <>
                    <div className="study-your-answer">
                      <span>Your answer</span>
                      <p>{quizResult?.answer || 'No answer provided'}</p>
                    </div>

                    {!quizResult?.correct && (
                      <div className="study-correct-answer">
                        <span>Correct answer</span>
                        <p>{currentQuestion?.answer}</p>
                      </div>
                    )}
                  </>
                )}

                {quizResult?.feedback && (
                  <div className="study-explanation">
                    <Lightbulb size={18} />
                    <p>{quizResult.feedback}</p>
                  </div>
                )}

                {quizResult?.explanation && (
                  <div className="study-explanation">
                    <BookOpen size={18} />
                    <p>{quizResult.explanation}</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {isEvaluating && (
          <div className="study-evaluating">
            <LoaderCircle size={19} className="study-spin" />
            Checking your answer...
          </div>
        )}

        <div className="study-card-actions">
          <button
            className="study-navigation-button"
            onClick={goToPrevious}
            disabled={
              isEvaluating ||
              (mode === 'review'
                ? reviewPosition === 0
                : currentIndex === 0)
            }
          >
            <ArrowLeft size={17} />
            Previous
          </button>

          {!isFlashcard && (
            !isSubmitted ? (
              <button
                className="study-primary-button"
                onClick={handleSubmit}
                disabled={
                  isEvaluating ||
                  (currentQuestion?.type === 'identification'
                    ? !userAnswer.trim()
                    : !selectedChoice)
                }
              >
                {isEvaluating ? (
                  <LoaderCircle size={18} className="study-spin" />
                ) : (
                  <Check size={18} />
                )}
                Submit answer
              </button>
            ) : (
              <button className="study-primary-button" onClick={goToNext}>
                {isLastItem ? 'See results' : 'Next'}
                <ArrowRight size={18} />
              </button>
            )
          )}
               </div>
      </div>

      <div className="study-session-footer">
        <span>
          {answeredCount} of {totalItems} answered
        </span>
        <span>
          {isFlashcard
            ? `${correctCount} known · ${answeredCount - correctCount} to study again`
            : `${correctCount} correct · ${answeredCount - correctCount} incorrect`}
        </span>
      </div>

      {downloadError && (
        <p className="study-error-message">{downloadError}</p>
      )}
    </div>
  )
}
