
import {
  BookOpen,
  Sparkles,
  GraduationCap,
  ChartNoAxesColumnIncreasing,
  Library,
  Settings,
  Sprout,
} from 'lucide-react'

type FeaturePageProps = {
  page: string
}

const pageDetails: Record<
  string,
  { description: string; icon: typeof BookOpen; message: string }
> = {
  'My Learning': {
    description: 'Your personal space for learning and discovering new things.',
    icon: BookOpen,
    message: 'Your learning activities will appear here.',
  },
  'AI Studio': {
    description: 'Create personalized study materials with P.O.N.D.',
    icon: Sparkles,
    message: 'Your personalized learning tools are coming soon!',
  },
  'Exam Prep': {
    description: 'Practice, review, and prepare for your upcoming examinations.',
    icon: GraduationCap,
    message: 'Your exam preparation tools are coming soon!',
  },
  'My Progress': {
    description: 'See how far you have come in your learning journey.',
    icon: ChartNoAxesColumnIncreasing,
    message: 'Your learning achievements will appear here.',
  },
  'My Library': {
    description: 'Keep your study guides, flashcards, and quizzes in one place.',
    icon: Library,
    message: 'Your saved learning materials will appear here.',
  },
  Settings: {
    description: 'Customize your P.O.N.D. learning experience.',
    icon: Settings,
    message: 'Your account and learning preferences will be available here.',
  },
}

function FeaturePage({ page }: FeaturePageProps) {
  const details = pageDetails[page] ?? pageDetails['My Learning']
  const Icon = details.icon

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <span className="feature-tag">YOUR LEARNING SPACE</span>
        <h1>{page}</h1>
        <p>{details.description}</p>
      </div>

      <section className="feature-empty-card">
        <div className="feature-empty-icon">
          <Icon size={36} />
        </div>
        <div className="feature-frog">🐸</div>
        <h2>Something exciting is growing!</h2>
        <p>{details.message}</p>
        <span className="feature-growing">
          <Sprout size={17} />
          One step at a time!
        </span>
      </section>
    </div>
  )
}

export default FeaturePage
