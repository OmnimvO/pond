import { useState } from 'react'
import {
  UserRound,
  LockKeyhole,
  Save,
  LoaderCircle,
  CheckCircle2,
  Sprout,
} from 'lucide-react'
import type { User } from '../services/authApi'
import { useAuth } from '../context/AuthContext'

interface ProfilePageProps {
  user: User
}

export default function ProfilePage({ user }: ProfilePageProps) {
  const { updateProfile, updatePassword } = useAuth()

  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [profileLoading, setProfileLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)

  const [profileMessage, setProfileMessage] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  async function handleProfileSubmit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault()
    setProfileMessage('')
    setProfileError('')

    try {
      setProfileLoading(true)
      await updateProfile({ name, email })
      setProfileMessage('Your profile has been updated successfully.')
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : 'Unable to update your profile.'
      )
    } finally {
      setProfileLoading(false)
    }
  }

  async function handlePasswordSubmit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault()
    setPasswordMessage('')
    setPasswordError('')

    if (newPassword !== confirmPassword) {
      setPasswordError('Your new passwords do not match.')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('Your new password must be at least 8 characters.')
      return
    }

    try {
      setPasswordLoading(true)

      await updatePassword({
        currentPassword,
        newPassword,
      })

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordMessage('Your password has been updated successfully.')
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : 'Unable to update your password.'
      )
    } finally {
      setPasswordLoading(false)
    }
  }

  return (
    <div className="feature-page ai-studio-page library-page settings-page profile-page">
      <div className="feature-heading library-heading">
        <span className="feature-tag">
          <UserRound size={13} />
          YOUR ACCOUNT
        </span>
        <h1>Profile & Account</h1>
        <p>
          Manage your personal information and keep your account secure.
        </p>
        <div className="library-heading-decoration">
          <Sprout size={54} strokeWidth={1.2} />
        </div>
      </div>

      <section className="ai-generator-card library-workspace settings-workspace">
        <div className="ai-generator-heading library-workspace-heading">
          <div className="ai-generator-title">
            <span className="ai-section-eyebrow">ACCOUNT DETAILS</span>
            <h2>Your Personal Information</h2>
            <p>Keep your account information up to date.</p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-icon">
                <UserRound size={21} />
              </div>
              <div>
                <h2>Basic Information</h2>
                <p>Update the name and email linked to your account.</p>
              </div>
            </div>

            <div className="profile-form-fields">
              <label>
                Full Name
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={60}
                  required
                />
              </label>

              <label>
                Email Address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  required
                />
              </label>
            </div>

            {profileError && (
              <p className="profile-form-error">{profileError}</p>
            )}

            {profileMessage && (
              <p className="profile-form-success">
                <CheckCircle2 size={16} />
                {profileMessage}
              </p>
            )}

            <button
              className="profile-save-button"
              type="submit"
              disabled={profileLoading}
            >
              {profileLoading ? (
                <LoaderCircle size={17} className="profile-spinner" />
              ) : (
                <Save size={17} />
              )}
              {profileLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <form onSubmit={handlePasswordSubmit}>
          <div className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-icon">
                <LockKeyhole size={21} />
              </div>
              <div>
                <h2>Change Password</h2>
                <p>Choose a strong password to protect your account.</p>
              </div>
            </div>

            <div className="profile-form-fields">
              <label>
                Current Password
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  autoComplete="current-password"
                  required
                />
              </label>

              <label>
                New Password
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>

              <label>
                Confirm New Password
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
            </div>

            {passwordError && (
              <p className="profile-form-error">{passwordError}</p>
            )}

            {passwordMessage && (
              <p className="profile-form-success">
                <CheckCircle2 size={16} />
                {passwordMessage}
              </p>
            )}

            <button
              className="profile-save-button"
              type="submit"
              disabled={passwordLoading}
            >
              {passwordLoading ? (
                <LoaderCircle size={17} className="profile-spinner" />
              ) : (
                <LockKeyhole size={17} />
              )}
              {passwordLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}