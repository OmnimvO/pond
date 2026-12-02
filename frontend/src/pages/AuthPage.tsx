
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, ArrowRight, BookOpen, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import './AuthPage.css'

function AuthPage() {
  const { login, register } = useAuth()

  const [isRegistering, setIsRegistering] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      if (isRegistering) {
        await register({ name, email, password })
      } else {
        await login({ email, password })
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const switchMode = () => {
    setIsRegistering((current) => !current)
    setError('')
    setPassword('')
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-showcase-content">
          <div className="auth-brand">
            <div className="auth-brand-mascot">🐸</div>
            <div>
              <h1>P.O.N.D.</h1>
              <span>Learn. Explore. Grow.</span>
            </div>
          </div>

          <div className="auth-welcome">
            <span className="auth-eyebrow">YOUR PERSONAL LEARNING SPACE</span>
            <h2>
              Make every
              <br />
              learning moment
              <br />
              <span>count.</span>
            </h2>
            <p>
              Turn your curiosity into progress. Create study materials,
              explore new topics, and learn at your own pace.
            </p>
          </div>

          <div className="auth-features">
            <div>
              <span className="auth-feature-icon">
                <BookOpen size={19} />
              </span>
              <div>
                <strong>Learn your way</strong>
                <span>Study materials made for you</span>
              </div>
            </div>
            <div>
              <span className="auth-feature-icon">
                <Sparkles size={19} />
              </span>
              <div>
                <strong>Grow every day</strong>
                <span>Keep track of your learning progress</span>
              </div>
            </div>
          </div>

          <div className="auth-decoration auth-decoration-one" />
          <div className="auth-decoration auth-decoration-two" />
          <div className="auth-floating-frog">🐸</div>
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <span>🐸</span>
            <strong>P.O.N.D.</strong>
          </div>

          <div className="auth-form-heading">
            <span className="auth-form-eyebrow">
              {isRegistering ? 'START YOUR JOURNEY' : 'WELCOME BACK'}
            </span>
            <h2>
              {isRegistering ? 'Create your account' : 'Welcome back!'}
            </h2>
            <p>
              {isRegistering
                ? 'Create your own space for learning and discovery.'
                : 'Sign in to continue your learning journey.'}
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <div className="auth-field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={60}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="auth-password-wrapper">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={isRegistering ? 8 : undefined}
                  autoComplete={
                    isRegistering ? 'new-password' : 'current-password'
                  }
                  required
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {isRegistering && (
                <span className="auth-field-hint">
                  Use at least 8 characters.
                </span>
              )}
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Please wait...'
                : isRegistering
                  ? 'Create account'
                  : 'Sign in'}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="auth-switch">
            {isRegistering
              ? 'Already have an account?'
              : "Don't have an account?"}
            <button type="button" onClick={switchMode}>
              {isRegistering ? 'Sign in' : 'Create an account'}
            </button>
          </div>

          <p className="auth-footer">
            P.O.N.D. · Learn. Explore. Grow.
          </p>
        </div>
      </section>
    </main>
  )
}

export default AuthPage
