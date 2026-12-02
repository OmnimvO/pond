
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export function getStoredToken(): string | null {
  return localStorage.getItem('pond_token')
}

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

export interface AuthResponse {
  success: boolean
  message: string
  token: string
  user: User
}

interface CurrentUserResponse {
  success: boolean
  user: User
}

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface ProfileUpdateRequest {
  name: string
  email: string
}

export interface PasswordUpdateRequest {
  currentPassword: string
  newPassword: string
}

interface UpdateProfileResponse {
  success: boolean
  message: string
  user: User
}

interface UpdatePasswordResponse {
  success: boolean
  message: string
  token: string
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  let result: { success?: boolean; message?: string }

  try {
    result = await response.json()
  } catch {
    throw new ApiError(
      'The server returned an invalid response. Please try again.',
      response.status
    )
  }

  if (!response.ok || !result.success) {
    throw new ApiError(
      result.message || 'Something went wrong. Please try again.',
      response.status
    )
  }

  return result as T
}

async function fetchResponse(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch {
    throw new Error(
      'Unable to connect to the server. Please check your internet connection and try again.'
    )
  }
}

export async function register(
  data: RegisterRequest
): Promise<AuthResponse> {
  const response = await fetchResponse(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  return parseResponse<AuthResponse>(response)
}

export async function login(
  data: LoginRequest
): Promise<AuthResponse> {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  return parseResponse<AuthResponse>(response)
}

export async function getCurrentUser(token: string): Promise<User> {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  const result = await parseResponse<CurrentUserResponse>(response)

  return result.user
}

export async function updateProfile(
  token: string,
  data: ProfileUpdateRequest
): Promise<UpdateProfileResponse> {
  const response = await fetch(`${API_URL}/api/auth/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  return parseResponse<UpdateProfileResponse>(response)
}

export async function updatePassword(
  token: string,
  data: PasswordUpdateRequest
): Promise<UpdatePasswordResponse> {
  const response = await fetch(`${API_URL}/api/auth/password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })

  return parseResponse<UpdatePasswordResponse>(response)
}