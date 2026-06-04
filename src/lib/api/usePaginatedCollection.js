import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from './client'

function buildQueryString(params) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value == null || value === '') {
      return
    }

    searchParams.set(key, String(value))
  })

  return searchParams.toString()
}

export function usePaginatedCollection({
  endpoint,
  extraParams = {},
  initialPage = 1,
  initialPerPage = 10,
  initialSortBy = 'id',
  initialSortDirection = 'desc',
  mapItem = (item) => item,
  refreshKey = 0,
}) {
  const extraParamsKey = useMemo(() => JSON.stringify(extraParams), [extraParams])
  const stableExtraParams = useMemo(() => JSON.parse(extraParamsKey), [extraParamsKey])
  const [page, setPage] = useState(initialPage)
  const [perPage, setPerPage] = useState(initialPerPage)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState(initialSortBy)
  const [sortDirection, setSortDirection] = useState(initialSortDirection)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: initialPerPage,
    total: 0,
  })
  const [isLoading, setIsLoading] = useState(false)

  const load = useCallback(async () => {
    const queryString = buildQueryString({
      ...stableExtraParams,
      page,
      per_page: perPage,
      search,
      sort_by: sortBy,
      sort_direction: sortDirection,
    })

    return apiRequest(`${endpoint}?${queryString}`)
  }, [endpoint, page, perPage, search, sortBy, sortDirection, stableExtraParams])

  useEffect(() => {
    let isActive = true

    async function syncCollection() {
      setIsLoading(true)

      try {
        const payload = await load()

        if (!isActive) {
          return
        }

        setRows((payload.data ?? []).map(mapItem))
        setMeta({
          currentPage: payload.current_page ?? 1,
          lastPage: payload.last_page ?? 1,
          perPage: payload.per_page ?? perPage,
          total: payload.total ?? 0,
        })
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void syncCollection()

    return () => {
      isActive = false
    }
  }, [load, mapItem, perPage, refreshKey])

  function handleSort(nextSortBy) {
    setPage(1)
    if (sortBy === nextSortBy) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }

    setSortBy(nextSortBy)
    setSortDirection('asc')
  }

  return {
    isLoading,
    meta,
    page,
    perPage,
    rows,
    search,
    setPage,
    setPerPage: (value) => {
      setPage(1)
      setPerPage(value)
    },
    setSearch: (value) => {
      setPage(1)
      setSearch(value)
    },
    sortBy,
    sortDirection,
    handleSort,
    reload: async () => {
      setIsLoading(true)

      try {
        const payload = await load()
        setRows((payload.data ?? []).map(mapItem))
        setMeta({
          currentPage: payload.current_page ?? 1,
          lastPage: payload.last_page ?? 1,
          perPage: payload.per_page ?? perPage,
          total: payload.total ?? 0,
        })
      } finally {
        setIsLoading(false)
      }
    },
  }
}
