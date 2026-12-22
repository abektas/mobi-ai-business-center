import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export type UserRole = 'Yönetici' | 'Operasyon' | 'İzleyici'

export interface StoredUser {
  id: string
  name: string
  username: string
  role: UserRole
  passwordHash: string
  salt: string
  iterations: number
  createdAt: string
  lastLoginAt: string | null
}

export interface AuthUser {
  id: string
  name: string
  username: string
  role: UserRole
  createdAt: string
  lastLoginAt: string | null
}

interface StoredSession {
  userId: string
  signedInAt: string
  remember: boolean
}

interface AuthResult {
  ok: boolean
  error?: string
}

const USERS_KEY = 'mobi_ai_local_users_v1'
const SESSION_KEY = 'mobi_ai_local_session_v1'
const PBKDF2_ITERATIONS = 100_000
const MAX_FAILED_ATTEMPTS = 5
const COOLDOWN_MS = 15_000

function normalizeUsername(raw: string): string {
  return raw.trim().toLocaleLowerCase('tr-TR')
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `u-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

async function derivePasswordHash(
  password: string,
  saltBase64: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Tarayıcı güvenli şifreleme desteğini sağlamıyor.')
  }
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const saltBytes = base64ToBytes(saltBase64)
  const saltBuffer = saltBytes.buffer.slice(
    saltBytes.byteOffset,
    saltBytes.byteOffset + saltBytes.byteLength,
  ) as ArrayBuffer
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  )
  return bytesToBase64(new Uint8Array(derived))
}

function createSalt(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return bytesToBase64(bytes)
}

function loadUsers(): StoredUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (u): u is StoredUser =>
        u &&
        typeof u.id === 'string' &&
        typeof u.name === 'string' &&
        typeof u.username === 'string' &&
        typeof u.role === 'string' &&
        typeof u.passwordHash === 'string' &&
        typeof u.salt === 'string' &&
        typeof u.iterations === 'number',
    )
  } catch {
    return []
  }
}

function saveUsers(users: StoredUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function loadSession(): StoredSession | null {
  try {
    const rawSession = window.sessionStorage.getItem(SESSION_KEY)
    if (rawSession) {
      return JSON.parse(rawSession) as StoredSession
    }
    const rawLocal = window.localStorage.getItem(SESSION_KEY)
    if (rawLocal) {
      return JSON.parse(rawLocal) as StoredSession
    }
  } catch {
    return null
  }
  return null
}

function saveSession(session: StoredSession | null) {
  window.sessionStorage.removeItem(SESSION_KEY)
  window.localStorage.removeItem(SESSION_KEY)
  if (!session) return
  if (session.remember) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } else {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }
}

function toPublicUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  }
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('tr-TR')
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toLocaleUpperCase('tr-TR')
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3
  label: string
} {
  if (!password) return { score: 0, label: '' }
  let points = 0
  if (password.length >= 6) points++
  if (password.length >= 10) points++
  if (/[A-ZÇĞİÖŞÜ]/.test(password) && /[a-zçğıöşü]/.test(password)) points++
  if (/\d/.test(password) || /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/.test(password)) points++
  if (password.length < 6) return { score: 1, label: 'Çok kısa' }
  if (points <= 2) return { score: 1, label: 'Zayıf' }
  if (points === 3) return { score: 2, label: 'Orta' }
  return { score: 3, label: 'Güçlü' }
}

interface AuthContextValue {
  ready: boolean
  hasUsers: boolean
  users: AuthUser[]
  currentUser: AuthUser | null
  lockedUntil: number | null
  failedAttempts: number
  registerFirstAdmin: (input: { name: string; username: string; password: string }) => Promise<AuthResult>
  registerAccount: (input: {
    name: string
    username: string
    role?: Exclude<UserRole, 'Yönetici'>
    password: string
    autoSignIn?: boolean
  }) => Promise<AuthResult>
  signIn: (username: string, password: string, remember: boolean) => Promise<AuthResult>
  switchAccount: (userId: string, password: string, remember?: boolean) => Promise<AuthResult>
  signOut: () => void
  createUser: (input: { name: string; username: string; role: UserRole; password: string }) => Promise<AuthResult>
  updateUserRole: (id: string, role: UserRole) => AuthResult
  resetUserPassword: (id: string, newPassword: string) => Promise<AuthResult>
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>
  removeUser: (id: string) => AuthResult
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [storedUsers, setStoredUsers] = useState<StoredUser[]>([])
  const [activeUserId, setActiveUserId] = useState<string | null>(null)
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [lockedUntil, setLockedUntil] = useState<number | null>(null)

  useEffect(() => {
    const loadedUsers = loadUsers()
    setStoredUsers(loadedUsers)
    const session = loadSession()
    if (session && loadedUsers.some((u) => u.id === session.userId)) {
      setActiveUserId(session.userId)
    } else if (session) {
      saveSession(null)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!lockedUntil) return
    const remaining = lockedUntil - Date.now()
    if (remaining <= 0) {
      setLockedUntil(null)
      setFailedAttempts(0)
      return
    }
    const timer = window.setTimeout(() => {
      setLockedUntil(null)
      setFailedAttempts(0)
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [lockedUntil])

  const persistUsers = useCallback((next: StoredUser[]) => {
    setStoredUsers(next)
    saveUsers(next)
  }, [])

  const registerFirstAdmin = useCallback(
    async ({ name, username, password }: { name: string; username: string; password: string }): Promise<AuthResult> => {
      const cleanName = name.trim()
      const cleanUser = normalizeUsername(username)
      if (cleanName.length < 2) {
        return { ok: false, error: 'Lütfen en az 2 karakterli bir ad soyad girin.' }
      }
      if (cleanUser.length < 3) {
        return { ok: false, error: 'Kullanıcı adı veya e-posta en az 3 karakter olmalıdır.' }
      }
      if (password.length < 6) {
        return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' }
      }
      if (storedUsers.length > 0) {
        return { ok: false, error: 'İlk yönetici hesabı zaten oluşturulmuş.' }
      }

      try {
        const salt = createSalt()
        const passwordHash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS)
        const now = new Date().toISOString()
        const newUser: StoredUser = {
          id: createId(),
          name: cleanName,
          username: cleanUser,
          role: 'Yönetici',
          passwordHash,
          salt,
          iterations: PBKDF2_ITERATIONS,
          createdAt: now,
          lastLoginAt: now,
        }
        persistUsers([newUser])
        setActiveUserId(newUser.id)
        saveSession({ userId: newUser.id, signedInAt: now, remember: true })
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Hesap oluşturulurken bir hata oluştu.',
        }
      }
    },
    [persistUsers, storedUsers.length],
  )

  const registerAccount = useCallback(
    async ({
      name,
      username,
      role = 'Operasyon',
      password,
      autoSignIn = true,
    }: {
      name: string
      username: string
      role?: Exclude<UserRole, 'Yönetici'>
      password: string
      autoSignIn?: boolean
    }): Promise<AuthResult> => {
      const cleanName = name.trim()
      const cleanUser = normalizeUsername(username)
      if (cleanName.length < 2) {
        return { ok: false, error: 'Lütfen en az 2 karakterli bir ad soyad girin.' }
      }
      if (cleanUser.length < 3) {
        return { ok: false, error: 'Kullanıcı adı veya e-posta en az 3 karakter olmalıdır.' }
      }
      if (password.length < 6) {
        return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' }
      }
      if (storedUsers.some((u) => u.username === cleanUser)) {
        return { ok: false, error: 'Bu kullanıcı adı veya e-posta zaten kayıtlı.' }
      }

      try {
        const salt = createSalt()
        const passwordHash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS)
        const now = new Date().toISOString()
        const assignedRole: UserRole = storedUsers.length === 0 ? 'Yönetici' : role
        const newUser: StoredUser = {
          id: createId(),
          name: cleanName,
          username: cleanUser,
          role: assignedRole,
          passwordHash,
          salt,
          iterations: PBKDF2_ITERATIONS,
          createdAt: now,
          lastLoginAt: autoSignIn ? now : null,
        }
        persistUsers([...storedUsers, newUser])
        if (autoSignIn) {
          setActiveUserId(newUser.id)
          setFailedAttempts(0)
          setLockedUntil(null)
          saveSession({ userId: newUser.id, signedInAt: now, remember: true })
        }
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Hesap oluşturulurken bir hata oluştu.',
        }
      }
    },
    [persistUsers, storedUsers],
  )

  const signIn = useCallback(
    async (username: string, password: string, remember: boolean): Promise<AuthResult> => {
      if (lockedUntil && Date.now() < lockedUntil) {
        const secs = Math.ceil((lockedUntil - Date.now()) / 1000)
        return { ok: false, error: `Çok fazla hatalı deneme yapıldı. Lütfen ${secs} saniye sonra tekrar deneyin.` }
      }

      const cleanUser = normalizeUsername(username)
      if (!cleanUser || !password) {
        return { ok: false, error: 'Kullanıcı adı ve şifre zorunludur.' }
      }

      const found = storedUsers.find((u) => u.username === cleanUser)
      if (!found) {
        const nextAttempts = failedAttempts + 1
        setFailedAttempts(nextAttempts)
        if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
          setLockedUntil(Date.now() + COOLDOWN_MS)
          return { ok: false, error: 'Çok fazla hatalı deneme yapıldı. Güvenlik için 15 saniye bekleyin.' }
        }
        return { ok: false, error: 'Kullanıcı adı veya şifre hatalı.' }
      }

      try {
        const candidateHash = await derivePasswordHash(password, found.salt, found.iterations)
        if (!timingSafeEqual(candidateHash, found.passwordHash)) {
          const nextAttempts = failedAttempts + 1
          setFailedAttempts(nextAttempts)
          if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
            setLockedUntil(Date.now() + COOLDOWN_MS)
            return { ok: false, error: 'Çok fazla hatalı deneme yapıldı. Güvenlik için 15 saniye bekleyin.' }
          }
          return { ok: false, error: 'Kullanıcı adı veya şifre hatalı.' }
        }

        const now = new Date().toISOString()
        const updated = storedUsers.map((u) => (u.id === found.id ? { ...u, lastLoginAt: now } : u))
        persistUsers(updated)
        setActiveUserId(found.id)
        setFailedAttempts(0)
        setLockedUntil(null)
        saveSession({ userId: found.id, signedInAt: now, remember })
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Giriş doğrulanırken bir hata oluştu.',
        }
      }
    },
    [failedAttempts, lockedUntil, persistUsers, storedUsers],
  )

  const switchAccount = useCallback(
    async (userId: string, password: string, remember = true): Promise<AuthResult> => {
      if (lockedUntil && Date.now() < lockedUntil) {
        const secs = Math.ceil((lockedUntil - Date.now()) / 1000)
        return { ok: false, error: `Çok fazla hatalı deneme yapıldı. Lütfen ${secs} saniye sonra tekrar deneyin.` }
      }
      if (!password) {
        return { ok: false, error: 'Hesap değiştirmek için hedef hesabın şifresini girin.' }
      }
      const found = storedUsers.find((u) => u.id === userId)
      if (!found) {
        return { ok: false, error: 'Seçilen hesap bulunamadı.' }
      }

      try {
        const candidateHash = await derivePasswordHash(password, found.salt, found.iterations)
        if (!timingSafeEqual(candidateHash, found.passwordHash)) {
          const nextAttempts = failedAttempts + 1
          setFailedAttempts(nextAttempts)
          if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
            setLockedUntil(Date.now() + COOLDOWN_MS)
            return { ok: false, error: 'Çok fazla hatalı deneme yapıldı. Güvenlik için 15 saniye bekleyin.' }
          }
          return { ok: false, error: 'Girilen şifre bu hesapla eşleşmiyor.' }
        }

        const now = new Date().toISOString()
        persistUsers(storedUsers.map((u) => (u.id === found.id ? { ...u, lastLoginAt: now } : u)))
        setActiveUserId(found.id)
        setFailedAttempts(0)
        setLockedUntil(null)
        saveSession({ userId: found.id, signedInAt: now, remember })
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Hesap değiştirilirken bir hata oluştu.',
        }
      }
    },
    [failedAttempts, lockedUntil, persistUsers, storedUsers],
  )

  const signOut = useCallback(() => {
    setActiveUserId(null)
    saveSession(null)
  }, [])

  const currentUser = useMemo(() => {
    if (!activeUserId) return null
    const match = storedUsers.find((u) => u.id === activeUserId)
    return match ? toPublicUser(match) : null
  }, [activeUserId, storedUsers])

  const createUser = useCallback(
    async ({
      name,
      username,
      role,
      password,
    }: {
      name: string
      username: string
      role: UserRole
      password: string
    }): Promise<AuthResult> => {
      if (!currentUser || currentUser.role !== 'Yönetici') {
        return { ok: false, error: 'Yeni kullanıcı eklemek için yönetici yetkisi gerekir.' }
      }
      const cleanName = name.trim()
      const cleanUser = normalizeUsername(username)
      if (cleanName.length < 2) {
        return { ok: false, error: 'Ad soyad en az 2 karakter olmalıdır.' }
      }
      if (cleanUser.length < 3) {
        return { ok: false, error: 'Kullanıcı adı veya e-posta en az 3 karakter olmalıdır.' }
      }
      if (password.length < 6) {
        return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' }
      }
      if (storedUsers.some((u) => u.username === cleanUser)) {
        return { ok: false, error: 'Bu kullanıcı adı zaten kayıtlı.' }
      }

      try {
        const salt = createSalt()
        const passwordHash = await derivePasswordHash(password, salt, PBKDF2_ITERATIONS)
        const now = new Date().toISOString()
        const newUser: StoredUser = {
          id: createId(),
          name: cleanName,
          username: cleanUser,
          role,
          passwordHash,
          salt,
          iterations: PBKDF2_ITERATIONS,
          createdAt: now,
          lastLoginAt: null,
        }
        persistUsers([...storedUsers, newUser])
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Kullanıcı eklenirken hata oluştu.',
        }
      }
    },
    [currentUser, persistUsers, storedUsers],
  )

  const updateUserRole = useCallback(
    (id: string, role: UserRole): AuthResult => {
      if (!currentUser || currentUser.role !== 'Yönetici') {
        return { ok: false, error: 'Rol değiştirmek için yönetici yetkisi gerekir.' }
      }
      const target = storedUsers.find((u) => u.id === id)
      if (!target) return { ok: false, error: 'Kullanıcı bulunamadı.' }

      if (target.role === 'Yönetici' && role !== 'Yönetici') {
        const adminCount = storedUsers.filter((u) => u.role === 'Yönetici').length
        if (adminCount <= 1) {
          return { ok: false, error: 'Sistemde en az bir yönetici hesabı kalmalıdır.' }
        }
      }

      persistUsers(storedUsers.map((u) => (u.id === id ? { ...u, role } : u)))
      return { ok: true }
    },
    [currentUser, persistUsers, storedUsers],
  )

  const resetUserPassword = useCallback(
    async (id: string, newPassword: string): Promise<AuthResult> => {
      if (!currentUser || currentUser.role !== 'Yönetici') {
        return { ok: false, error: 'Şifre sıfırlamak için yönetici yetkisi gerekir.' }
      }
      if (newPassword.length < 6) {
        return { ok: false, error: 'Yeni şifre en az 6 karakter olmalıdır.' }
      }
      const target = storedUsers.find((u) => u.id === id)
      if (!target) return { ok: false, error: 'Kullanıcı bulunamadı.' }

      try {
        const salt = createSalt()
        const passwordHash = await derivePasswordHash(newPassword, salt, PBKDF2_ITERATIONS)
        persistUsers(
          storedUsers.map((u) =>
            u.id === id ? { ...u, salt, passwordHash, iterations: PBKDF2_ITERATIONS } : u,
          ),
        )
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Şifre güncellenemedi.',
        }
      }
    },
    [currentUser, persistUsers, storedUsers],
  )

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
      if (!currentUser) return { ok: false, error: 'Oturum açık değil.' }
      if (newPassword.length < 6) {
        return { ok: false, error: 'Yeni şifre en az 6 karakter olmalıdır.' }
      }
      const target = storedUsers.find((u) => u.id === currentUser.id)
      if (!target) return { ok: false, error: 'Kullanıcı bulunamadı.' }

      try {
        const currentHash = await derivePasswordHash(currentPassword, target.salt, target.iterations)
        if (!timingSafeEqual(currentHash, target.passwordHash)) {
          return { ok: false, error: 'Mevcut şifreniz hatalı.' }
        }
        const salt = createSalt()
        const passwordHash = await derivePasswordHash(newPassword, salt, PBKDF2_ITERATIONS)
        persistUsers(
          storedUsers.map((u) =>
            u.id === target.id ? { ...u, salt, passwordHash, iterations: PBKDF2_ITERATIONS } : u,
          ),
        )
        return { ok: true }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Şifre güncellenemedi.',
        }
      }
    },
    [currentUser, persistUsers, storedUsers],
  )

  const removeUser = useCallback(
    (id: string): AuthResult => {
      if (!currentUser || currentUser.role !== 'Yönetici') {
        return { ok: false, error: 'Kullanıcı silmek için yönetici yetkisi gerekir.' }
      }
      if (currentUser.id === id) {
        return { ok: false, error: 'Kendi aktif hesabınızı silemezsiniz.' }
      }
      const target = storedUsers.find((u) => u.id === id)
      if (!target) return { ok: false, error: 'Kullanıcı bulunamadı.' }
      if (target.role === 'Yönetici') {
        const adminCount = storedUsers.filter((u) => u.role === 'Yönetici').length
        if (adminCount <= 1) {
          return { ok: false, error: 'Sistemdeki son yönetici silinemez.' }
        }
      }
      persistUsers(storedUsers.filter((u) => u.id !== id))
      return { ok: true }
    },
    [currentUser, persistUsers, storedUsers],
  )

  const users = useMemo(() => storedUsers.map(toPublicUser), [storedUsers])

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      hasUsers: storedUsers.length > 0,
      users,
      currentUser,
      lockedUntil,
      failedAttempts,
      registerFirstAdmin,
      registerAccount,
      signIn,
      switchAccount,
      signOut,
      createUser,
      updateUserRole,
      resetUserPassword,
      changeOwnPassword,
      removeUser,
    }),
    [
      ready,
      storedUsers.length,
      users,
      currentUser,
      lockedUntil,
      failedAttempts,
      registerFirstAdmin,
      registerAccount,
      signIn,
      switchAccount,
      signOut,
      createUser,
      updateUserRole,
      resetUserPassword,
      changeOwnPassword,
      removeUser,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir.')
  return ctx
}
