const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '')
const API_PREFIX = `${API_BASE_URL}/api/v1`
const TOKEN_STORAGE_KEY = 'rt-admin-api-token'

let authToken = localStorage.getItem(TOKEN_STORAGE_KEY) ?? ''
const inFlightRequests = new Map()
let currentUserCache = null

function buildHeaders({ isJson = true } = {}) {
  const headers = {}

  if (isJson) {
    headers.Accept = 'application/json'
    headers['Content-Type'] = 'application/json'
  } else {
    headers.Accept = 'application/json'
  }

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`
  }

  return headers
}

function setToken(token) {
  authToken = token ?? ''

  if (authToken) {
    localStorage.setItem(TOKEN_STORAGE_KEY, authToken)
    return
  }

  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

async function parseJsonResponse(response) {
  const text = await response.text()

  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

function buildRequestKey(path, options = {}) {
  const method = (options.method ?? 'GET').toUpperCase()
  let bodyKey = ''

  if (options.body == null) {
    bodyKey = ''
  } else if (options.body instanceof FormData) {
    bodyKey = 'FORMDATA'
  } else if (typeof options.body === 'string') {
    bodyKey = options.body
  } else {
    bodyKey = JSON.stringify(options.body)
  }

  return `${method}|${path}|${bodyKey}`
}

async function request(path, options = {}) {
  const requestKey = buildRequestKey(path, options)

  if (inFlightRequests.has(requestKey)) {
    return inFlightRequests.get(requestKey)
  }

  const fetchPromise = (async () => {
    const response = await fetch(`${API_PREFIX}${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        ...buildHeaders({ isJson: options.body == null || !(options.body instanceof FormData) }),
        ...(options.headers ?? {}),
      },
    })

    if (response.status === 401 && path !== '/auth/login') {
      setToken('')
      throw new Error('Sesi login berakhir. Silakan login kembali.')
    }

    const payload = await parseJsonResponse(response)

    if (!response.ok) {
      const message =
        payload?.message ??
        (payload?.errors ? Object.values(payload.errors).flat().join(' ') : null) ??
        `Request failed with status ${response.status}.`

      throw new Error(message)
    }

    return payload
  })()

  inFlightRequests.set(requestKey, fetchPromise)

  try {
    return await fetchPromise
  } finally {
    inFlightRequests.delete(requestKey)
  }
}

export async function ensureAuthenticated(forceRefresh = false) {
  if (!authToken || forceRefresh) {
    throw new Error('Belum login.')
  }

  return authToken
}

export async function apiRequest(path, options = {}) {
  await ensureAuthenticated()
  return request(path, options)
}

export async function login(credentials) {
  const payload = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })

  const token = payload?.data?.token

  if (!token) {
    throw new Error('Token login tidak ditemukan dari API.')
  }

  setToken(token)

  return payload?.data?.user ?? null
}

export async function fetchCurrentUser({ forceRefresh = false } = {}) {
  if (!forceRefresh && currentUserCache) {
    return currentUserCache
  }

  const payload = await apiRequest('/auth/me')
  currentUserCache = payload?.data ?? null
  return currentUserCache
}

export async function logout() {
  if (!authToken) {
    return
  }

  try {
    await apiRequest('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    })
  } finally {
    setToken('')
    currentUserCache = null
  }
}

export function hasStoredToken() {
  return Boolean(authToken)
}

export async function uploadFile(file) {
  if (!(file instanceof File)) {
    return file ?? null
  }

  const formData = new FormData()
  formData.append('file', file)

  const payload = await apiRequest('/upload', {
    method: 'POST',
    body: formData,
  })

  return payload?.data?.filename ?? null
}

export async function fetchAllPages(path, { perPage = 100 } = {}) {
  const firstPage = await apiRequest(`${path}${path.includes('?') ? '&' : '?'}per_page=${perPage}`)
  const rows = [...(firstPage?.data ?? [])]
  const lastPage = firstPage?.last_page ?? 1

  if (lastPage <= 1) {
    return rows
  }

  const pageRequests = Array.from({ length: lastPage - 1 }, (_, index) =>
    apiRequest(`${path}${path.includes('?') ? '&' : '?'}page=${index + 2}&per_page=${perPage}`),
  )

  const pages = await Promise.all(pageRequests)

  pages.forEach((page) => {
    rows.push(...(page?.data ?? []))
  })

  return rows
}
