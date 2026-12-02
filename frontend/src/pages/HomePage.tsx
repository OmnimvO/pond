
import { useEffect, useState } from 'react'
import {
  BookOpen,
  Brain,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Layers,
  Library,
  Plus,
  Trophy,
  ChartNoAxesColumnIncreasing,
  RefreshCw,
  LoaderCircle,
  CalendarDays,
  BookMarked,
} from 'lucide-react'
import {
  getProgress,
  type LearningProgress,
  type RecentStudyActivity,
} from '../services/materialsApi'

type HomePageProps = {
  onNavigate: (page: string) => void
}

const activities = [
  {
    title: 'Interactive Lessons',
    description: 'Explore new topics through clear, easy explanations.',
    icon: Brain,
    color: 'green',
    label: 'Start learning',
  },
  {
    title: 'Flashcards',
    description: 'Remember key concepts with active recall.',
    icon: Layers,
    color: 'peach',
    label: 'Create flashcards',
  },
  {
    title: 'Practice Quizzes',
    description: 'Test your knowledge and discover what you know.',
    icon: ClipboardCheck,
    color: 'blue',
    label: 'Take a quiz',
  },
]

function formatDate(value: string): string {
  const date = new Date(value.replace(' ', 'T'))

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable'
  }

  return date.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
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
      return <Brain size={19} />
    case 'lesson_completed':
      return <GraduationCap size={19} />
    case 'reviewer_studied':
      return <BookMarked size={19} />
    case 'quiz_completed':
      return <ClipboardCheck size={19} />
    default:
      return <BookOpen size={19} />
  }
}

function HomePage({ onNavigate }: HomePageProps) {
  const [progress, setProgress] = useState<LearningProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadProgress() {
    setIsLoading(true)
    setError('')

    try {
      const data = await getProgress()
      setProgress(data)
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

  useEffect(() => {
    void loadProgress()
  }, [])

  const recentActivities: RecentStudyActivity[] =
    progress?.recentActivities.slice(0, 5) ?? []

  return (
    <div className="dashboard-content">
      <section className="welcome-banner">
        <div className="welcome-text">
          <span className="welcome-tag">LEARN. EXPLORE. DISCOVER. ✨</span>
          <h2>Welcome to your pond! 👋</h2>
          <p>
            Every great discovery starts with curiosity. What would you
            like to learn today?
          </p>
          <button
            className="welcome-button"
            onClick={() => onNavigate('AI Studio')}
          >
            Start exploring
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="welcome-mascot">
          <div className="mascot-sparkle sparkle-one">✦</div>
          <div className="mascot-sparkle sparkle-two">✧</div>
          <div className="welcome-frog">🐸</div>
          <div className="mascot-speech">Hi, friend!</div>
        </div>
        <div className="banner-decoration decoration-one" />
        <div className="banner-decoration decoration-two" />
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon stat-green">
            <BookOpen size={22} />
          </div>
          <div>
            <span className="stat-label">Materials Created</span>
            <strong>{isLoading ? '—' : progress?.materialsCreated ?? 0}</strong>
            <small>Study resources in your library</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-yellow">
            <ClipboardCheck size={22} />
          </div>
          <div>
            <span className="stat-label">Quizzes Completed</span>
            <strong>{isLoading ? '—' : progress?.quizzesCompleted ?? 0}</strong>
            <small>Practice quizzes finished</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-blue">
            <Brain size={22} />
          </div>
          <div>
            <span className="stat-label">Flashcards Studied</span>
            <strong>{isLoading ? '—' : progress?.flashcardsStudied ?? 0}</strong>
            <small>Flashcard sets studied</small>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon stat-green">
            <GraduationCap size={22} />
          </div>
          <div>
            <span className="stat-label">Lessons Completed</span>
            <strong>{isLoading ? '—' : progress?.lessonsCompleted ?? 0}</strong>
            <small>Interactive lessons finished</small>
          </div>
        </div>
      </section>

      <section className="section-heading">
        <div>
          <h2>Where shall we begin?</h2>
          <p>Choose a learning activity and start discovering.</p>
        </div>
        <span className="section-decoration">🌱</span>
      </section>

      <section className="activities-grid">
        {activities.map((activity) => {
          const Icon = activity.icon

          return (
            <article
              className={`activity-card activity-${activity.color}`}
              key={activity.title}
            >
              <div className="activity-icon">
                <Icon size={27} />
              </div>
              <h3>{activity.title}</h3>
              <p>{activity.description}</p>
              <button
                className="activity-link"
                onClick={() => onNavigate('AI Studio')}
              >
                {activity.label}
                <ChevronRight size={17} />
              </button>
            </article>
          )
        })}
      </section>

      <section className="bottom-grid">
        <div className="progress-card">
          <div className="card-heading">
            <div>
              <h3>Your learning progress</h3>
              <p>Every small step moves you forward.</p>
            </div>
            <ChartNoAxesColumnIncreasing size={23} />
          </div>

          {isLoading ? (
            <div className="home-progress-message">
              <LoaderCircle size={25} className="loading-spinner" />
              <p>Loading your learning progress...</p>
            </div>
          ) : error ? (
            <div className="home-progress-message">
              <p>{error}</p>
              <button
                className="activity-link"
                onClick={() => void loadProgress()}
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          ) : progress ? (
            <>
              <div className="home-latest-score">
                <div className="home-score-icon">
                  <Trophy size={21} />
                </div>
                <div>
                  <span>Latest Quiz Score</span>
                  <strong>
                    {progress.latestScores.length > 0
                      ? `${progress.latestScores[0].score}%`
                      : 'No score yet'}
                  </strong>
                </div>
              </div>

              <div className="home-activity-heading">
                <strong>Recent Study Activity</strong>
                <button
                  className="activity-link"
                  onClick={() => onNavigate('My Progress')}
                >
                  View all
                  <ChevronRight size={15} />
                </button>
              </div>

              {recentActivities.length > 0 ? (
                <div className="home-recent-activities">
                  {recentActivities.map((activity) => (
                    <div
                      className="home-recent-activity"
                      key={`${activity.activityType}-${activity.id}`}
                    >
                      <div className="home-recent-icon">
                        {getActivityIcon(activity.activityType)}
                      </div>
                      <div className="home-recent-details">
                        <strong>{activity.materialTitle}</strong>
                        <span>{getActivityLabel(activity.activityType)}</span>
                      </div>
                      <span className="home-recent-date">
                        <CalendarDays size={12} />
                        {formatDate(activity.completedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="home-progress-empty">
                  <BookOpen size={22} />
                  <strong>Your learning journey starts here!</strong>
                  <p>
                    Study flashcards, complete lessons, or take a quiz to
                    see your activity here.
                  </p>
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="quick-card">
          <div className="card-heading">
            <div>
              <h3>Quick access</h3>
              <p>Jump back into your learning space.</p>
            </div>
            <Plus size={21} />
          </div>

          <button
            className="quick-link"
            onClick={() => onNavigate('AI Studio')}
          >
            <span className="quick-icon quick-purple">
              <Brain size={20} />
            </span>
            <span>Study Builder</span>
            <ChevronRight size={18} />
          </button>

          <button
            className="quick-link"
            onClick={() => onNavigate('My Library')}
          >
            <span className="quick-icon quick-orange">
              <Library size={20} />
            </span>
            <span>My Library</span>
            <ChevronRight size={18} />
          </button>

          <button
            className="quick-link"
            onClick={() => onNavigate('My Progress')}
          >
            <span className="quick-icon quick-purple">
              <ChartNoAxesColumnIncreasing size={20} />
            </span>
            <span>My Progress</span>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      <footer className="dashboard-footer">
        Made with 💚 for curious minds everywhere.
      </footer>
    </div>
  )
}

export default HomePage
