
import {
  Clock,
  Palette,
  Sprout,
  RotateCcw,
  CheckCircle2,
  Settings,
} from 'lucide-react'
import { useState } from 'react'

type SettingsPageProps = {
  defaultTimerDuration: number
  onTimerDurationChange: (duration: number) => void
  onResetPreferences: () => void
}

function SettingsPage({
  defaultTimerDuration,
  onTimerDurationChange,
  onResetPreferences,
}: SettingsPageProps) {
  const [showResetMessage, setShowResetMessage] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  function handleReset() {
  if (isResetting) return

  setIsResetting(true)
  onResetPreferences()
  setShowResetMessage(true)
  setIsResetting(false)
}

  return (
    <div className="feature-page ai-studio-page library-page settings-page">
      <div className="feature-heading library-heading">
        <span className="feature-tag">
          <Settings size={13} />
          MAKE IT YOUR OWN
        </span>
        <h1>Settings</h1>
        <p>
          Customize your P.O.N.D. learning experience and make your study
          space feel just right.
        </p>
        <div className="library-heading-decoration">
          <Sprout size={54} strokeWidth={1.2} />
        </div>
      </div>

      <section className="ai-generator-card library-workspace settings-workspace">
        <div className="ai-generator-heading library-workspace-heading">
          <div className="ai-generator-icon">
            <Settings size={23} />
          </div>
          <div className="ai-generator-title">
            <span className="ai-section-eyebrow">PERSONALIZE YOUR SPACE</span>
            <h2>Your Preferences</h2>
            <p>Manage your learning experience in one place.</p>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Clock size={21} />
            </div>
            <div>
              <h2>Learning Preferences</h2>
              <p>Adjust how you study and practice.</p>
            </div>
          </div>

          <div className="settings-option">
            <div>
              <h3>Default Flashcard Timer</h3>
              <p>Choose how much time you get to answer each flashcard.</p>
            </div>
            <select
              value={defaultTimerDuration}
              onChange={(event) =>
                onTimerDurationChange(Number(event.target.value))
              }
            >
              <option value={10}>10 seconds</option>
              <option value={15}>15 seconds</option>
              <option value={20}>20 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={45}>45 seconds</option>
              <option value={60}>60 seconds</option>
            </select>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Palette size={21} />
            </div>
            <div>
              <h2>Appearance</h2>
              <p>Keep your learning space comfortable and easy to use.</p>
            </div>
          </div>

          <div className="settings-option">
            <div>
              <h3>Light Theme</h3>
              <p>P.O.N.D. currently uses a bright, friendly light appearance.</p>
            </div>
            <span className="settings-status">Active</span>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <Sprout size={21} />
            </div>
            <div>
              <h2>About P.O.N.D.</h2>
              <p>A little space for big learning adventures.</p>
            </div>
          </div>

          <div className="settings-about">
            <div>
              <h3>P.O.N.D. Version 1.0</h3>
              <p>Learn. Explore. Grow.</p>
            </div>
            <span className="settings-status">Version 1.0</span>
          </div>
        </div>

        <div className="settings-section settings-reset-section">
          <div className="settings-section-heading">
            <div className="settings-icon">
              <RotateCcw size={21} />
            </div>
            <div>
              <h2>Reset Preferences</h2>
              <p>Restore your learning preferences to their defaults.</p>
            </div>
          </div>

          <div className="settings-option">
            <div>
              <h3>Restore Default Settings</h3>
              <p>Your flashcard timer will return to 15 seconds.</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={isResetting}
            >
              <RotateCcw size={16} />
              {isResetting ? 'Resetting...' : 'Reset'}
            </button>
          </div>

          {showResetMessage && (
            <p className="settings-reset-message">
              <CheckCircle2 size={16} />
              Your preferences have been restored.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

export default SettingsPage
