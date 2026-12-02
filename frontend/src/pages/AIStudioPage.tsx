
import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  Brain,
  Layers,
  ClipboardCheck,
  Sparkles,
  ChevronRight,
  Upload,
  FileText,
  Download,
  LoaderCircle,
  X,
  WandSparkles,
  CheckCircle2,
  Settings2,
  GraduationCap,
  Lightbulb,
} from 'lucide-react'
import {
  generateMaterial,
  downloadMaterial,
  type MaterialType,
  type SourceType,
  type GeneratedMaterialResponse,
} from '../services/materialsApi'

interface AIStudioPageProps {
  onStudySession: (
    material: GeneratedMaterialResponse,
    timerDuration: number
  ) => void
  defaultTimerDuration: number
}

const tools: {
  id: MaterialType
  title: string
  description: string
  icon: typeof BookOpen
  color: string
}[] = [
  {
    id: 'lesson',
    title: 'Interactive Lesson',
    description: 'Learn difficult topics through simple explanations.',
    icon: BookOpen,
    color: 'green',
  },
  {
    id: 'flashcards',
    title: 'Flashcards',
    description: 'Remember important concepts through active recall.',
    icon: Layers,
    color: 'peach',
  },
  {
    id: 'quiz',
    title: 'Practice Quiz',
    description: 'Test your knowledge with practice questions.',
    icon: ClipboardCheck,
    color: 'blue',
  },
  {
    id: 'reviewer',
    title: 'Study Guide',
    description: 'Organize important concepts into a study guide.',
    icon: Brain,
    color: 'pink',
  },
]

const levels = [
  { value: 'elementary', label: 'Elementary' },
  { value: 'junior high school', label: 'Junior High School' },
  { value: 'high school', label: 'Senior High School' },
  { value: 'college', label: 'College' },
  { value: 'licensure exam', label: 'Licensure Exam Preparation' },
]

const sourceOptions: {
  id: SourceType
  label: string
  icon: typeof WandSparkles
}[] = [
  { id: 'topic', label: 'Topic', icon: WandSparkles },
  { id: 'pdf', label: 'Upload PDF', icon: Upload },
  { id: 'text', label: 'Paste Text', icon: FileText },
]

function formatLabel(value: string) {
  return value
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined) {
    return null
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return <p className="ai-result-text">{String(value)}</p>
  }

  if (typeof value === 'boolean') {
    return <p className="ai-result-text">{value ? 'Yes' : 'No'}</p>
  }

  if (Array.isArray(value)) {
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
    const entries = Object.entries(value as Record<string, unknown>)

    return (
      <div className="ai-result-object">
        {entries.map(([key, item]) => (
          <div className="ai-result-field" key={key}>
            <h4>{formatLabel(key)}</h4>
            {renderValue(item)}
          </div>
        ))}
      </div>
    )
  }

  return null
}

function AIStudioPage({
  onStudySession,
  defaultTimerDuration,
}: AIStudioPageProps) {
  const [selectedTool, setSelectedTool] = useState<MaterialType>('lesson')
  const [sourceMode, setSourceMode] = useState<SourceType>('topic')
  const [topic, setTopic] = useState('')
  const [level, setLevel] = useState('high school')
  const [quantity, setQuantity] = useState('5')
  const [timerDuration, setTimerDuration] = useState(defaultTimerDuration)
  const [sourceText, setSourceText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<GeneratedMaterialResponse | null>(null)
  const [error, setError] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)

  const selected = tools.find((tool) => tool.id === selectedTool) ?? tools[0]
  const SelectedIcon = selected.icon

  function changeTool(tool: MaterialType) {
    setSelectedTool(tool)
    setResult(null)
    setError('')
  }

  function changeSourceMode(mode: SourceType) {
    setSourceMode(mode)
    setResult(null)
    setError('')
  }

  function handleFileChange(selectedFile?: File) {
    setError('')
    setResult(null)

    if (!selectedFile) {
      setFile(null)
      return
    }

    if (
      selectedFile.type !== 'application/pdf' &&
      !selectedFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setFile(null)
      setError('Please select a PDF file.')
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setFile(null)
      setError('The PDF file must not exceed 10 MB.')
      return
    }

    setFile(selectedFile)
  }

  async function handleGenerate() {
    setError('')
    setResult(null)

    if (sourceMode === 'topic' && !topic.trim()) {
      setError('Please enter a topic you want to study.')
      return
    }

    if (sourceMode === 'text' && !sourceText.trim()) {
      setError('Please paste your lesson or study material first.')
      return
    }

    if (sourceMode === 'pdf' && !file) {
      setError('Please upload a PDF file first.')
      return
    }

    const requestedQuantity = Number(quantity)

    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > 100
    ) {
      setError('Please choose a quantity between 1 and 100.')
      return
    }

    setIsGenerating(true)

    try {
      const response = await generateMaterial({
        type: selectedTool,
        level,
        quantity: requestedQuantity,
        ...(topic.trim() ? { topic: topic.trim() } : {}),
        ...(sourceMode === 'text' ? { sourceText: sourceText.trim() } : {}),
        ...(sourceMode === 'pdf' && file ? { file } : {}),
      })

      if (response.type === 'flashcards' || response.type === 'quiz') {
        onStudySession(response, timerDuration)
        return
      }

      setResult(response)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while preparing your study material.'
      )
    } finally {
      setIsGenerating(false)
    }
  }

  async function handleDownload() {
    if (!result) return

    setError('')
    setIsDownloading(true)

    try {
      await downloadMaterial(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to download your study material.'
      )
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <div className="feature-page ai-studio-page">
      <div className="feature-heading">
        <span className="feature-tag">YOUR LEARNING COMPANION ✨</span>
        <h1>Welcome to your P.O.N.D. learning space!</h1>
        <p>Your personal space for learning and discovery.</p>
      </div>

      <section className="ai-tool-selection">
        <div className="ai-section-heading">
          <div>
            <span className="ai-section-eyebrow">GET STARTED</span>
            <h2>What would you like to create?</h2>
            <p>Choose a learning tool to get started.</p>
          </div>
          <span className="ai-section-heading-icon">
            <Sparkles size={21} />
          </span>
        </div>

        <div className="ai-tools-grid">
          {tools.map((tool) => {
            const Icon = tool.icon
            const isSelected = selectedTool === tool.id

            return (
              <button
                key={tool.id}
                type="button"
                className={`ai-tool-card ai-tool-${tool.color} ${isSelected ? 'selected' : ''}`}
                onClick={() => changeTool(tool.id)}
                aria-pressed={isSelected}
              >
                <span className="ai-tool-icon">
                  <Icon size={25} />
                </span>
                <span className="ai-tool-card-content">
                  <strong>{tool.title}</strong>
                  <span>{tool.description}</span>
                </span>
                <span className="ai-tool-action">
                  {isSelected ? (
                    <>
                      <CheckCircle2 size={16} />
                      Selected
                    </>
                  ) : (
                    <>
                      Choose tool
                      <ChevronRight size={16} />
                    </>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="ai-generator-card">
        <div className="ai-generator-heading">
          <div className="ai-generator-icon">
            <SelectedIcon size={25} />
          </div>
          <div className="ai-generator-title">
            <span className="ai-section-eyebrow">STUDY MATERIAL BUILDER</span>
            <h2>Create with P.O.N.D.</h2>
            <p>Currently creating: {selected.title}</p>
          </div>
          <span className="ai-generator-sparkle">
            <Sparkles size={23} />
          </span>
        </div>

        <div className="ai-form">
          <div className="ai-workspace-grid">
            <section className="ai-source-panel">
              <div className="ai-panel-heading">
                <span className="ai-panel-icon">
                  <FileText size={19} />
                </span>
                <div>
                  <h3>Learning Material</h3>
                  <p>Choose the learning content you want to use.</p>
                </div>
              </div>

              <div className="ai-source-tabs" role="group" aria-label="Learning material source">
                {sourceOptions.map((option) => {
                  const Icon = option.icon
                  const isActive = sourceMode === option.id

                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={isActive ? 'active' : ''}
                      onClick={() => changeSourceMode(option.id)}
                      aria-pressed={isActive}
                    >
                      <Icon size={17} />
                      {option.label}
                    </button>
                  )
                })}
              </div>

              {sourceMode === 'topic' && (
                <div className="ai-field">
                  <label htmlFor="ai-topic">What topic do you want to study?</label>
                  <input
                    id="ai-topic"
                    type="text"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="e.g. Photosynthesis, Fractions, Philippine History"
                  />
                  <p className="ai-field-hint">
                    Enter a subject or specific topic you want to understand.
                  </p>
                </div>
              )}

              {sourceMode === 'pdf' && (
                <div className="ai-field">
                  <label htmlFor="ai-pdf">Upload your lesson or learning material</label>
                  <label className="ai-upload-area" htmlFor="ai-pdf">
                    {file ? (
                      <>
                        <span className="ai-upload-icon">
                          <FileText size={28} />
                        </span>
                        <strong>{file.name}</strong>
                        <span>{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                        <span className="ai-upload-change">Choose another file</span>
                      </>
                    ) : (
                      <>
                        <span className="ai-upload-icon">
                          <Upload size={28} />
                        </span>
                        <strong>Upload your PDF file</strong>
                        <span>Click here or select a file from your device</span>
                        <span className="ai-upload-format">PDF only · Maximum 10 MB</span>
                      </>
                    )}
                  </label>
                  <input
                    id="ai-pdf"
                    className="ai-file-input"
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(event) =>
                      handleFileChange(event.target.files?.[0])
                    }
                  />
                  {file && (
                    <button
                      type="button"
                      className="ai-remove-file"
                      onClick={() => handleFileChange()}
                    >
                      <X size={15} />
                      Remove file
                    </button>
                  )}
                  <p className="ai-field-hint">
                    P.O.N.D. will use the readable content of your PDF to create your study material.
                  </p>
                </div>
              )}

              {sourceMode === 'text' && (
                <div className="ai-field">
                  <label htmlFor="ai-source-text">Paste your lesson or study material</label>
                  <textarea
                    id="ai-source-text"
                    value={sourceText}
                    onChange={(event) => setSourceText(event.target.value.slice(0, 500000))}
                    placeholder="Paste your notes, textbook content, lesson, or study material here..."
                    rows={10}
                    maxLength={500000}
                  />
                  <div className="ai-text-counter">
                    <p className="ai-field-hint">
                      Your pasted content will be used to create your study material.
                    </p>
                    <span>
                      {sourceText.length.toLocaleString()} / 500,000 characters
                    </span>
                  </div>
                </div>
              )}
            </section>

            <section className="ai-settings-panel">
              <div className="ai-panel-heading">
                <span className="ai-panel-icon">
                  <Settings2 size={19} />
                </span>
                <div>
                  <h3>Study Settings</h3>
                  <p>Adjust the material to your learning needs.</p>
                </div>
              </div>

              <div className="ai-tool-summary">
                <span className={`ai-tool-summary-icon ai-tool-${selected.color}`}>
                  <SelectedIcon size={21} />
                </span>
                <div>
                  <strong>{selected.title}</strong>
                  <span>{selected.description}</span>
                </div>
              </div>

              <div className="ai-field">
                <label htmlFor="ai-level">
                  <GraduationCap size={16} />
                  Learning level
                </label>
                <select
                  id="ai-level"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                >
                  {levels.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ai-field">
                <label htmlFor="ai-quantity">
                  <Layers size={16} />
                  {selectedTool === 'flashcards'
                    ? 'Number of flashcards'
                    : selectedTool === 'quiz'
                      ? 'Number of quiz questions'
                      : selectedTool === 'lesson'
                        ? 'Number of knowledge checks'
                        : 'Number of self-check questions'}
                </label>
                <input
                  id="ai-quantity"
                  type="number"
                  min="1"
                  max="100"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                />
                <p className="ai-field-hint">
                  {selectedTool === 'flashcards'
                    ? 'Choose how many flashcards you want to practice.'
                    : selectedTool === 'quiz'
                      ? 'Choose how many practice questions you want.'
                      : selectedTool === 'lesson'
                        ? 'Choose how many knowledge-check questions to include in your lesson.'
                        : 'Choose how many self-check questions to include in your study guide.'}
                </p>
              </div>

              {selectedTool === 'flashcards' && (
                <div className="ai-field">
                  <label htmlFor="ai-timer">
                    <Lightbulb size={16} />
                    Time per flashcard
                  </label>
                  <select
                    id="ai-timer"
                    value={timerDuration}
                    onChange={(event) => setTimerDuration(Number(event.target.value))}
                  >
                    <option value="10">10 seconds</option>
                    <option value="15">15 seconds</option>
                    <option value="20">20 seconds</option>
                    <option value="30">30 seconds</option>
                    <option value="45">45 seconds</option>
                    <option value="60">60 seconds</option>
                  </select>
                  <p className="ai-field-hint">
                    Each card will give you this much time to answer before revealing the correct answer.
                  </p>
                </div>
              )}

              {error && (
                <div className="ai-error-message" role="alert">
                  <X size={18} />
                  <span>{error}</span>
                </div>
              )}

              <button
                className="ai-generate-button"
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || isDownloading}
              >
                {isGenerating ? (
                  <>
                    <LoaderCircle className="ai-spinner" size={19} />
                    Preparing your material...
                  </>
                ) : (
                  <>
                    <WandSparkles size={19} />
                    Create {selected.title}
                  </>
                )}
              </button>

              <p className="ai-helper-text">
                <Sparkles size={14} />
                {selectedTool === 'flashcards' || selectedTool === 'quiz'
                  ? 'Your study material will open in an interactive study session.'
                  : selectedTool === 'lesson'
                    ? 'Your personalized lesson will appear below, ready for you to review.'
                    : 'Your personalized study guide will appear below, ready for you to study.'}
              </p>
            </section>
          </div>
        </div>
      </section>

      {isGenerating && (
        <section className="ai-loading-card">
          <div className="ai-loading-icon">
            <LoaderCircle className="ai-spinner" size={30} />
          </div>
          <h3>P.O.N.D. is preparing your study material...</h3>
          <p>We are preparing your personalized study material. Please keep this page open.</p>
        </section>
      )}

      {result && !isGenerating && (
        <section className="ai-result-card">
          <div className="ai-result-header">
            <div>
              <span className="feature-tag">
                <CheckCircle2 size={14} />
                CREATED SUCCESSFULLY
              </span>
              <h2>{result.content.title || selected.title}</h2>
              <p>
                {result.topic} · {result.sourceType.toUpperCase()} ·{' '}
                {result.type === 'lesson' ? 'Interactive Lesson' : 'Study Guide'}
              </p>
            </div>
            <button
              type="button"
              className="ai-download-button"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <LoaderCircle className="ai-spinner" size={17} />
              ) : (
                <Download size={17} />
              )}
              {isDownloading ? 'Preparing...' : 'Download PDF'}
            </button>
          </div>

          <div className="ai-result-content">
            {Object.entries(result.content).map(([key, value]) => {
              if (key === 'title' || value === undefined || value === null) {
                return null
              }

              return (
                <div className="ai-result-section" key={key}>
                  <h3>{formatLabel(key)}</h3>
                  {renderValue(value)}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

export default AIStudioPage
