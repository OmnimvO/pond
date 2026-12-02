
import { useEffect, useState } from 'react'
import {
  BookOpen,
  ClipboardCheck,
  ChartNoAxesColumnIncreasing,
  Trophy,
  CalendarDays,
  RefreshCw,
  LoaderCircle,
  ArrowRight,
  Layers,
  GraduationCap,
  BookMarked,
  Brain,
  CheckCircle2,
} from 'lucide-react'
import {
  getProgress,
  getAllStudyActivities,
  type LearningProgress,
  type RecentStudyActivity,
} from '../services/materialsApi'

interface MyProgressPageProps {
  onNavigate: (page: string) => void
}

function formatDate(value: string): string {
  const normalizedValue = value.includes('T')
    ? value
    : value.replace(' ', 'T')

  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(normalizedValue)

  const date = new Date(
    hasTimezone ? normalizedValue : `${normalizedValue}Z`
  )

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return date.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getActivityLabel(activityType: string): string {
  switch (activityType) {
    case 'flashcards_studied':
      return 'Flashcards Studied'
    case 'lesson_completed':
      return 'Lesson Completed'
    case 'reviewer_studied':
      return 'Reviewer Studied'
    case 'quiz_completed':
      return 'Quiz Completed'
    default:
      return 'Study Activity'
  }
}

function getActivityIcon(activityType: string) {
  switch (activityType) {
    case 'flashcards_studied':
      return <Layers size={20} />
    case 'lesson_completed':
      return <GraduationCap size={20} />
    case 'reviewer_studied':
      return <BookOpen size={20} />
    case 'quiz_completed':
      return <ClipboardCheck size={20} />
    default:
      return <BookMarked size={20} />
  }
}

function getActivityIconClass(activityType: string): string {
  switch (activityType) {
    case 'flashcards_studied':
      return 'flashcards'
    case 'lesson_completed':
      return 'lesson'
    case 'reviewer_studied':
      return 'reviewer'
    case 'quiz_completed':
      return 'quiz'
    default:
      return 'default'
  }
}

function MyProgressPage({ onNavigate }: MyProgressPageProps) {
  const [progress, setProgress] = useState<LearningProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSummaryVisible, setIsSummaryVisible] = useState(true)
  const [allActivities, setAllActivities] = useState<
    RecentStudyActivity[] | null
  >(null)
  const [isShowingAllActivities, setIsShowingAllActivities] = useState(false)
  const [isLoadingActivities, setIsLoadingActivities] = useState(false)
  const [activityError, setActivityError] = useState('')

  
    async function loadProgress() {
      setIsLoading(true)
      setError('')

      try {
        const data = await getProgress()
        setProgress(data)

        if (allActivities !== null) {
          const activities = await getAllStudyActivities()
          setAllActivities(activities)
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load your learning progress.'
        )
      } finally {
        setIsLoading(false)
      }
    }


    async function handleToggleActivities() {
    if (isShowingAllActivities) {
      setIsShowingAllActivities(false)
      return
    }

    if (allActivities === null) {
      setIsLoadingActivities(true)
      setActivityError('')

      try {
        const activities = await getAllStudyActivities()
        setAllActivities(activities)
      } catch (err) {
        setActivityError(
          err instanceof Error
            ? err.message
            : 'Unable to load your complete study activity history.'
        )
        setIsLoadingActivities(false)
        return
      }

      setIsLoadingActivities(false)
    }

    setIsShowingAllActivities(true)
  }

  useEffect(() => {
    void loadProgress()
  }, [])

  return (
    <div className="feature-page ai-studio-page progress-page">
      <div className="feature-heading">
        <div>
          <span className="feature-tag">
            <ChartNoAxesColumnIncreasing size={15} />
            YOUR LEARNING JOURNEY
          </span>
          <h1>My Progress</h1>
          <p>See how far you have come and keep building your knowledge.</p>
        </div>
                <div className="progress-heading-actions">
          <button
            className="library-refresh-button"
            onClick={() => setIsSummaryVisible((previous) => !previous)}
          >
            {isSummaryVisible ? 'Hide Summary' : 'Show Summary'}
          </button>

          <button
            className="library-refresh-button"
            onClick={() => void loadProgress()}
            disabled={isLoading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="progress-loading-state">
          <LoaderCircle size={28} className="loading-spinner" />
          <p>Loading your learning progress...</p>
        </div>
      ) : error ? (
        <div className="library-error-state">
          <p>{error}</p>
          <button
            className="ai-primary-button"
            onClick={() => void loadProgress()}
          >
            Try again
          </button>
        </div>
      ) : progress ? (
        <>
          {isSummaryVisible && (
            <div className="progress-summary-grid">
            <div className="progress-summary-card">
              <div className="progress-summary-icon materials">
                <Layers size={21} />
              </div>
              <span>Materials Created</span>
              <strong>{progress.materialsCreated}</strong>
              <p>Total study resources saved in your library</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon materials">
                <BookOpen size={21} />
              </div>
              <span>Flashcards Created</span>
              <strong>{progress.flashcardsCreated}</strong>
              <p>Flashcard sets saved for studying</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon quizzes">
                <ClipboardCheck size={21} />
              </div>
              <span>Quizzes Created</span>
              <strong>{progress.quizzesCreated}</strong>
              <p>Practice quizzes saved in your library</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon materials">
                <GraduationCap size={21} />
              </div>
              <span>Lessons Created</span>
              <strong>{progress.lessonsCreated}</strong>
              <p>Interactive lessons saved for learning</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon scores">
                <BookMarked size={21} />
              </div>
              <span>Reviewers Created</span>
              <strong>{progress.reviewersCreated}</strong>
              <p>Study reviewers saved in your library</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon materials">
                <Brain size={21} />
              </div>
              <span>Flashcards Studied</span>
              <strong>{progress.flashcardsStudied}</strong>
              <p>Flashcard sets you have completed</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon materials">
                <CheckCircle2 size={21} />
              </div>
              <span>Lessons Completed</span>
              <strong>{progress.lessonsCompleted}</strong>
              <p>Interactive lessons you have completed</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon scores">
                <BookMarked size={21} />
              </div>
              <span>Reviewers Studied</span>
              <strong>{progress.reviewersStudied}</strong>
              <p>Study reviewers you have completed</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon quizzes">
                <ClipboardCheck size={21} />
              </div>
              <span>Quizzes Completed</span>
              <strong>{progress.quizzesCompleted}</strong>
              <p>Practice quizzes you have finished</p>
            </div>

            <div className="progress-summary-card">
              <div className="progress-summary-icon scores">
                <Trophy size={21} />
              </div>
              <span>Latest Recorded Score</span>
              <strong>
                {progress.latestScores.length > 0
                  ? `${progress.latestScores[0].score}%`
                  : '--'}
              </strong>
              <p>
                {progress.latestScores.length > 0
                  ? 'Your most recent quiz result'
                  : 'Complete a quiz to record a score'}
              </p>
            </div>
            </div>
          )}

                    <section className="progress-history-section">
                        <div className="progress-section-heading">
              <div>
                <h2>
                  {isShowingAllActivities
                    ? 'All Study Activity'
                    : 'Recent Study Activity'}
                </h2>
                <p>
                  {isShowingAllActivities
                    ? 'View your complete learning and study history.'
                    : 'Track your latest learning and study sessions.'}
                </p>
              </div>

              <div className="progress-activity-actions">
                <span className="progress-result-count">
                  {(
                    isShowingAllActivities
                      ? allActivities
                      : progress.recentActivities
                  )?.length ?? 0}{' '}
                  {(isShowingAllActivities
                    ? allActivities
                    : progress.recentActivities
                  )?.length === 1
                    ? 'activity'
                    : 'activities'}
                </span>

                <button
                  className="library-refresh-button"
                  onClick={() => void handleToggleActivities()}
                  disabled={isLoadingActivities}
                >
                  {isLoadingActivities ? (
                    <>
                      <LoaderCircle size={15} className="loading-spinner" />
                      Loading
                    </>
                  ) : isShowingAllActivities ? (
                    'Show Recent'
                  ) : (
                    'View All'
                  )}
                </button>
              </div>
            </div>

                        {activityError ? (
              <div className="library-error-state">
                <p>{activityError}</p>
                <button
                  className="ai-primary-button"
                  onClick={() => {
                    setAllActivities(null)
                    void handleToggleActivities()
                  }}
                >
                  Try again
                </button>
              </div>
            ) : (
              (isShowingAllActivities
                ? allActivities
                : progress.recentActivities
              ) ?? []
            ).length > 0 ? (
              <div className="progress-results-list">
                {(isShowingAllActivities
                  ? allActivities ?? []
                  : progress.recentActivities
                ).map((activity) => (
                  <article
                    className="progress-result-item"
                    key={`${activity.activityType}-${activity.id}`}
                  >
                    <div
                      className={`progress-result-icon progress-icon-${getActivityIconClass(activity.activityType)}`}
                    >
                      {getActivityIcon(activity.activityType)}
                    </div>

                    <div className="progress-result-details">
                      <h3>{activity.materialTitle}</h3>
                      <span>{getActivityLabel(activity.activityType)}</span>
                      <div className="progress-result-meta">
                        <span>
                          <CalendarDays size={14} />
                          {formatDate(activity.completedAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="progress-empty-state">
                <div className="progress-empty-icon">
                  <BookOpen size={28} />
                </div>
                <h3>No study activity yet</h3>
                <p>
                  Study flashcards, complete lessons, review your materials,
                  or take quizzes to see your recent activity here.
                </p>
              </div>
            )}
          </section>

          <section className="progress-history-section">
            <div className="progress-section-heading">
              <div>
                <h2>Recent Quiz Results</h2>
                <p>Review your latest practice quiz performance.</p>
              </div>
              <span className="progress-result-count">
                {progress.latestScores.length}{' '}
                {progress.latestScores.length === 1 ? 'result' : 'results'}
              </span>
            </div>

            {progress.latestScores.length > 0 ? (
              <div className="progress-results-list">
                {progress.latestScores.map((attempt) => (
                  <article className="progress-result-item" key={attempt.id}>
                    <div className="progress-result-icon">
                      <ClipboardCheck size={20} />
                    </div>
                    <div className="progress-result-details">
                      <h3>{attempt.materialTitle}</h3>
                      <span>{attempt.topic}</span>
                      <div className="progress-result-meta">
                        <span>
                          <CalendarDays size={14} />
                          {formatDate(attempt.completedAt)}
                        </span>
                        <span>
                          {attempt.correctAnswers} of {attempt.totalQuestions} correct
                        </span>
                      </div>
                    </div>
                    <div className="progress-result-score">
                      <strong>{attempt.score}%</strong>
                      <span>Score</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="progress-empty-state">
                <div className="progress-empty-icon">
                  <ChartNoAxesColumnIncreasing size={28} />
                </div>
                <h3>Your quiz journey starts here</h3>
                <p>
                  Complete a practice quiz in Study Builder and your results
                  will appear here.
                </p>
                <button
                  className="ai-primary-button"
                  onClick={() => onNavigate('Study Builder')}
                >
                  Start studying
                  <ArrowRight size={17} />
                </button>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}

export default MyProgressPage
