
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  ApiError,
  getCurrentUser,
  login as loginRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest,
  updatePassword as updatePasswordRequest,
  type LoginRequest,
  type RegisterRequest,
  type ProfileUpdateRequest,
  type PasswordUpdateRequest,
  type User,
} from '../services/authApi'
import { clearEvaluationCache } from '../services/materialsApi'

const TOKEN_KEY = 'pond_token'

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  updateProfile: (data: ProfileUpdateRequest) => Promise<void>
  updatePassword: (data: PasswordUpdateRequest) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    clearEvaluationCache()
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }, [])

    const updateProfile = useCallback(
    async (data: ProfileUpdateRequest) => {
      if (!token) {
        throw new Error('You must be logged in to update your profile.')
      }

      const response = await updateProfileRequest(token, data)
      setUser(response.user)
    },
    [token]
  )

    const updatePassword = useCallback(
    async (data: PasswordUpdateRequest) => {
      if (!token) {
        throw new Error('You must be logged in to update your password.')
      }

      const response = await updatePasswordRequest(token, data)

      localStorage.setItem(TOKEN_KEY, response.token)
      setToken(response.token)
    },
    [token]
  )

  const login = useCallback(async (data: LoginRequest) => {
    const response = await loginRequest(data)

    clearEvaluationCache()
    localStorage.setItem(TOKEN_KEY, response.token)
    setToken(response.token)
    setUser(response.user)
  }, [])

  const register = useCallback(async (data: RegisterRequest) => {
    const response = await registerRequest(data)

    clearEvaluationCache()
    localStorage.setItem(TOKEN_KEY, response.token)
    setToken(response.token)
    setUser(response.user)
  }, [])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      const storedToken = localStorage.getItem(TOKEN_KEY)

      if (!storedToken) {
        if (active) {
          setLoading(false)
        }
        return
      }

      try {
        const currentUser = await getCurrentUser(storedToken)

        if (active) {
          setToken(storedToken)
          setUser(currentUser)
        }
        } catch (error) {
        if (error instanceof ApiError) {
          if (error.status === 401 || error.status === 403) {
            localStorage.removeItem(TOKEN_KEY)
          }
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void restoreSession()

    return () => {
      active = false
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        updateProfile,
        updatePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.')
  }

  return context
}
