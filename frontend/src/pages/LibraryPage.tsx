import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Brain,
  Layers,
  ClipboardCheck,
  Search,
  Download,
  Trash2,
  ArrowLeft,
  FolderOpen,
  LoaderCircle,
  RefreshCw,
  CheckCircle2,
  CalendarDays,
  X,
  Library,
} from 'lucide-react'
import {
  getMaterials,
  getProgress,
  getMaterial,
  deleteMaterial,
  downloadMaterial,
  recordStudyActivity,
  type MaterialType,
  type SavedMaterial,
  type GeneratedMaterialResponse,
} from '../services/materialsApi'

interface LibraryPageProps {
  onStudySession: (
    material: GeneratedMaterialResponse,
    timerDuration: number
  ) => void
}

const filters: { label: string; value: MaterialType | 'all' }[] = [
  { label: 'All Materials', value: 'all' },
  { label: 'Study Guides', value: 'reviewer' },
  { label: 'Flashcards', value: 'flashcards' },
  { label: 'Practice Quizzes', value: 'quiz' },
  { label: 'Interactive Lessons', value: 'lesson' },
]

const materialDetails: Record<
  MaterialType,
  { label: string; icon: typeof BookOpen; color: string }
> = {
  lesson: {
    label: 'Interactive Lesson',
    icon: BookOpen,
    color: 'green',
  },
  reviewer: {
    label: 'Study Guide',
    icon: Brain,
    color: 'purple',
  },
  flashcards: {
    label: 'Flashcards',
    icon: Layers,
    color: 'orange',
  },
  quiz: {
    label: 'Practice Quiz',
    icon: ClipboardCheck,
    color: 'blue',
  },
}

function formatLabel(value: string): string {
  return value
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}


function renderKeyTerms(value: unknown): ReactNode {
  if (!Array.isArray(value) || value.length === 0) {
    return null
  }

  const keyTerms = value.filter(
    (item): item is { term: string; definition: string } =>
      typeof item === 'object' &&
      item !== null &&
      'term' in item &&
      'definition' in item &&
      typeof item.term === 'string' &&
      typeof item.definition === 'string'
  )

  if (keyTerms.length === 0) {
    return null
  }

  return (
    <div className="key-term-list">
      {keyTerms.map((item, index) => (
        <div className="key-term-card" key={`${item.term}-${index}`}>
          <span className="key-term-label">KEY TERM</span>
          <h4>{item.term}</h4>
          <p>{item.definition}</p>
        </div>
      ))}
    </div>
  )
}

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined) {
    return null
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number'
  ) {
    return <p className="ai-result-text">{String(value)}</p>
  }

  if (typeof value === 'boolean') {
    return <p className="ai-result-text">{value ? 'Yes' : 'No'}</p>
  }

  if (Array.isArray(value)) {
    const isKeyTermList =
      value.length > 0 &&
      value.every(
        (item) =>
          typeof item === 'object' &&
          item !== null &&
          'term' in item &&
          'definition' in item
      )

    if (isKeyTermList) {
      return renderKeyTerms(value)
    }

    return (
      <div className="ai-result-list">
        {value.map((item, index) => (
          <div className="ai-result-item" key={index}>
            {renderValue(item)}
          </div>
        ))}
      </div>
    )
  }


  if (typeof value === 'object') {
    return (
      <div className="ai-result-object">
        {Object.entries(value as Record<string, unknown>).map(
          ([key, item]) => {
            if (key === 'heading' && typeof item === 'string') {
              return (
                <div className="ai-result-field" key={key}>
                  <h4 className="ai-content-heading">{item}</h4>
                </div>
              )
            }

            return (
              <div className="ai-result-field" key={key}>
                <h4>{formatLabel(key)}</h4>
                {renderValue(item)}
              </div>
            )
          }
        )}
      </div>
    )
  }


  return null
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

function LibraryPage({ onStudySession }: LibraryPageProps) {
  const [materials, setMaterials] = useState<SavedMaterial[]>([])
  const [selectedMaterial, setSelectedMaterial] =
    useState<SavedMaterial | null>(null)
  const [activeFilter, setActiveFilter] =
    useState<MaterialType | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<
    'newest' | 'oldest' | 'title-asc' | 'title-desc'
  >('newest')
  const [isLoading, setIsLoading] = useState(true)
  const [loadingMaterialId, setLoadingMaterialId] = useState<string | null>(
    null
  )
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [completedMaterialIds, setCompletedMaterialIds] = useState<Set<string>>(
  () => new Set()
  )
  const [isSavingCompletion, setIsSavingCompletion] = useState(false)

    async function loadMaterials() {
    setIsLoading(true)
    setError('')

    try {
      const [savedMaterials, progress] = await Promise.all([
        getMaterials(),
        getProgress(),
      ])

      setMaterials(savedMaterials)
      setCompletedMaterialIds(new Set(progress.completedMaterialIds))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your study materials.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadMaterials()
  }, [])

    const filteredMaterials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const matchingMaterials = materials.filter((material) => {
      const matchesFilter =
        activeFilter === 'all' || material.type === activeFilter

      const matchesSearch =
        !query ||
        material.title.toLowerCase().includes(query) ||
        material.topic.toLowerCase().includes(query)

      return matchesFilter && matchesSearch
    })

    return matchingMaterials.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return (
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
          )

        case 'title-asc':
          return a.title.localeCompare(b.title)

        case 'title-desc':
          return b.title.localeCompare(a.title)

        case 'newest':
        default:
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          )
      }
    })
  }, [materials, activeFilter, searchQuery, sortOrder])

  const materialCounts = useMemo(() => {
    return {
      all: materials.length,
      reviewer: materials.filter((item) => item.type === 'reviewer').length,
      flashcards: materials.filter((item) => item.type === 'flashcards').length,
      quiz: materials.filter((item) => item.type === 'quiz').length,
      lesson: materials.filter((item) => item.type === 'lesson').length,
    }
  }, [materials])

  async function handleOpenMaterial(material: SavedMaterial) {
    setLoadingMaterialId(material.id)
    setActionError('')

    try {
      const latestMaterial = await getMaterial(material.id)

      if (
        latestMaterial.type === 'flashcards' ||
        latestMaterial.type === 'quiz'
      ) {
        const sessionMaterial: GeneratedMaterialResponse = {
          success: true,
          id: latestMaterial.id,
          title: latestMaterial.title,
          type: latestMaterial.type,
          topic: latestMaterial.topic,
          sourceType: latestMaterial.sourceType,
          content: {
            ...latestMaterial.content,
            title: String(
              latestMaterial.content.title ?? latestMaterial.title
            ),
          },
          createdAt: latestMaterial.createdAt,
        }

        onStudySession(sessionMaterial, 15)
        return
      }

      setSelectedMaterial(latestMaterial)
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to open this study material.'
      )
    } finally {
      setLoadingMaterialId(null)
    }
  }

  async function handleDownload(material: SavedMaterial) {
    setDownloadingId(material.id)
    setActionError('')

    try {
      await downloadMaterial(material)
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to download the PDF.'
      )
        } finally {
      setDownloadingId(null)
    }
  }

  async function handleMarkCompleted(material: SavedMaterial) {
    if (
      (material.type !== 'lesson' && material.type !== 'reviewer') ||
      completedMaterialIds.has(material.id)
    ) {
      return
    }

    setIsSavingCompletion(true)
    setActionError('')

    try {
      await recordStudyActivity(material.id)

      setCompletedMaterialIds((previous) => {
        const updated = new Set(previous)
        updated.add(material.id)
        return updated
      })
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to save your study completion.'
      )
    } finally {
      setIsSavingCompletion(false)
    }
  }

  async function handleDelete(material: SavedMaterial) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${material.title}"? This action cannot be undone.`
    )

    if (!confirmed) {
      return
    }

    setDeletingId(material.id)
    setActionError('')

    try {
      await deleteMaterial(material.id)
      setMaterials((previous) =>
        previous.filter((item) => item.id !== material.id)
      )

      if (selectedMaterial?.id === material.id) {
        setSelectedMaterial(null)
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to delete this study material.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  function handleBackToLibrary() {
    setSelectedMaterial(null)
    setActionError('')
  }

  if (selectedMaterial) {
    const details = materialDetails[selectedMaterial.type]
    const MaterialIcon = details.icon

    return (
      <div className="feature-page ai-studio-page library-page">
        <div className="library-detail-topbar">
          <button
            type="button"
            className="library-back-button"
            onClick={handleBackToLibrary}
          >
            <ArrowLeft size={17} />
            Back to Library
          </button>
        </div>

        <section className="ai-result-card library-detail-card">
          <div className="ai-result-header">
            <div>
              <span className={`library-type-tag ${details.color}`}>
                <MaterialIcon size={14} />
                {details.label}
              </span>
              <h2>
                {String(
                  selectedMaterial.content.title ||
                    selectedMaterial.title
                )}
              </h2>
              <p>
                {selectedMaterial.topic} ·{' '}
                {selectedMaterial.sourceType.toUpperCase()} ·{' '}
                Created {formatDate(selectedMaterial.createdAt)}
              </p>
            </div>
                        <div className="library-detail-actions">
              {(selectedMaterial.type === 'lesson' ||
                selectedMaterial.type === 'reviewer') && (
                <button
                  type="button"
                  className="ai-download-button"
                  onClick={() => void handleMarkCompleted(selectedMaterial)}
                  disabled={
                    completedMaterialIds.has(selectedMaterial.id) ||
                    isSavingCompletion
                  }
                >
                  {isSavingCompletion ? (
                    <LoaderCircle className="ai-spinner" size={17} />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}
                  {completedMaterialIds.has(selectedMaterial.id)
                    ? 'Completed'
                    : isSavingCompletion
                      ? 'Saving...'
                      : 'Mark as Completed'}
                </button>
              )}

              <button
                type="button"
                className="ai-download-button"
                onClick={() => void handleDownload(selectedMaterial)}
                disabled={downloadingId === selectedMaterial.id}
              >
                {downloadingId === selectedMaterial.id ? (
                  <LoaderCircle className="ai-spinner" size={17} />
                ) : (
                  <Download size={17} />
                )}
                {downloadingId === selectedMaterial.id
                  ? 'Preparing...'
                  : 'Download PDF'}
              </button>
            </div>
          </div>


          {actionError && (
            <div className="library-error library-action-error">
              {actionError}
            </div>
          )}

          <div className="ai-result-content">
            {Object.entries(selectedMaterial.content).map(
              ([key, value]) => {
                if (
                  key === 'title' ||
                  value === undefined ||
                  value === null
                ) {
                  return null
                }

                return (
                  <div className="ai-result-section" key={key}>
                    <h3>{formatLabel(key)}</h3>
                    {renderValue(value)}
                  </div>
                )
              }
            )}
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="feature-page ai-studio-page library-page">
      <div className="feature-heading library-heading">
        <span className="feature-tag">
          <FolderOpen size={13} />
          YOUR LEARNING COLLECTION
        </span>
        <h1>My Library</h1>
        <p>
          Your personal collection of study materials. Find what you need,
          revisit your lessons, and keep making progress.
        </p>
        <div className="library-heading-decoration">
          <BookOpen size={54} strokeWidth={1.2} />
        </div>
      </div>

      <section className="ai-generator-card library-workspace">
        <div className="ai-generator-heading library-workspace-heading">
          <div className="ai-generator-icon">
            <Library size={23} />
          </div>
          <div className="ai-generator-title">
            <span className="ai-section-eyebrow">YOUR COLLECTION</span>
            <h2>Study Materials</h2>
            <p>Everything you've created, organized in one workspace.</p>
          </div>
          <div className="library-total">
            <strong>{materials.length}</strong>
            <span>{materials.length === 1 ? 'Material' : 'Materials'}</span>
          </div>
        </div>

                <div className="library-controls">
          <div className="library-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by title or topic..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="library-control-actions">
            <select
              className="library-sort-select"
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(
                  event.target.value as
                    | 'newest'
                    | 'oldest'
                    | 'title-asc'
                    | 'title-desc'
                )
              }
              aria-label="Sort study materials"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title-asc">Title (A–Z)</option>
              <option value="title-desc">Title (Z–A)</option>
            </select>

            <button
              type="button"
              className="library-refresh-button"
              onClick={() => void loadMaterials()}
              disabled={isLoading}
            >
              <RefreshCw
                size={16}
                className={isLoading ? 'ai-spinner' : ''}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="library-filter-heading">
          <div>
            <span className="ai-section-eyebrow">BROWSE BY TYPE</span>
            <p>Choose a category to narrow your collection.</p>
          </div>
          <span className="library-results-count">
            {filteredMaterials.length} of {materials.length} materials
          </span>
        </div>

        <div className="library-filters">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              className={`library-filter ${
                activeFilter === filter.value ? 'active' : ''
              }`}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
              <span>
                {filter.value === 'all'
                  ? materialCounts.all
                  : materialCounts[filter.value]}
              </span>
            </button>
          ))}
        </div>

        {actionError && (
          <div className="library-error library-action-error">
            {actionError}
          </div>
        )}

        <div className="library-content">
          {isLoading ? (
            <div className="library-state-card library-loading-state">
              <div className="library-loading-icon">
                <LoaderCircle className="ai-spinner" size={30} />
              </div>
              <h3>Gathering your materials...</h3>
              <p>Your learning collection is on its way.</p>
            </div>
          ) : error ? (
            <div className="library-state-card library-error-state">
              <div className="library-state-icon">
                <FolderOpen size={30} />
              </div>
              <h3>We couldn't load your library</h3>
              <p>{error}</p>
              <button
                type="button"
                className="library-primary-button"
                onClick={() => void loadMaterials()}
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : filteredMaterials.length === 0 ? (
            <div className="library-state-card">
              <div className="library-state-icon">
                <FolderOpen size={34} />
              </div>
              <h3>
                {materials.length === 0
                  ? 'Your library is waiting to grow!'
                  : 'No matching materials found'}
              </h3>
              <p>
                {materials.length === 0
                  ? 'Create your first study guide, flashcards, quiz, or interactive lesson in Study Builder. Your materials will automatically appear here.'
                  : 'Try another search or choose a different material category.'}
              </p>
              {materials.length > 0 && (
                <button
                  type="button"
                  className="library-secondary-button"
                  onClick={() => {
                    setSearchQuery('')
                    setActiveFilter('all')
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="library-material-grid">
              {filteredMaterials.map((material) => {
                const details = materialDetails[material.type]
                const MaterialIcon = details.icon

                return (
                  <article
                    className="library-material-card"
                    key={material.id}
                  >
                    <div className="library-card-top">
                      <div
                        className={`library-material-icon ${details.color}`}
                      >
                        <MaterialIcon size={22} />
                      </div>
                      <button
                        type="button"
                        className="library-delete-button"
                        onClick={() => void handleDelete(material)}
                        disabled={deletingId === material.id}
                        aria-label={`Delete ${material.title}`}
                        title="Delete material"
                      >
                        {deletingId === material.id ? (
                          <LoaderCircle
                            className="ai-spinner"
                            size={17}
                          />
                        ) : (
                          <Trash2 size={17} />
                        )}
                      </button>
                    </div>

                    <span className={`library-type-tag ${details.color}`}>
                      {details.label}
                    </span>

                    <h3>{material.title}</h3>
                    <p className="library-material-topic">
                      {material.topic}
                    </p>

                    <div className="library-material-date">
                      <CalendarDays size={14} />
                      {formatDate(material.createdAt)}
                    </div>

                    <div className="library-card-actions">
                      <button
                        type="button"
                        className="library-open-button"
                        onClick={() => void handleOpenMaterial(material)}
                        disabled={loadingMaterialId === material.id}
                      >
                        {loadingMaterialId === material.id ? (
                          <LoaderCircle
                            className="ai-spinner"
                            size={16}
                          />
                        ) : (
                          <BookOpen size={16} />
                        )}
                        {loadingMaterialId === material.id
                          ? 'Opening...'
                          : 'Open Material'}
                      </button>

                      <button
                        type="button"
                        className="library-download-button"
                        onClick={() => void handleDownload(material)}
                        disabled={downloadingId === material.id}
                        aria-label={`Download ${material.title}`}
                        title="Download PDF"
                      >
                        {downloadingId === material.id ? (
                          <LoaderCircle
                            className="ai-spinner"
                            size={16}
                          />
                        ) : (
                          <Download size={16} />
                        )}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default LibraryPage