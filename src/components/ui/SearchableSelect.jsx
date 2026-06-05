import { useEffect, useMemo, useRef, useState } from 'react'

export function SearchableSelect({
  allowEmpty = false,
  className = '',
  disabled = false,
  emptyLabel = 'Pilih...',
  onChange,
  options,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari opsi...',
  value,
}) {
  const containerRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  const normalizedValue = value == null ? '' : String(value)
  const normalizedOptions = useMemo(
    () => options.map((option) => ({ ...option, value: String(option.value) })),
    [options],
  )

  const selectedOption = normalizedOptions.find((option) => option.value === normalizedValue) ?? null
  const filteredOptions = useMemo(() => {
    const trimmedQuery = query.trim().toLowerCase()

    if (!trimmedQuery) {
      return normalizedOptions
    }

    return normalizedOptions.filter((option) => option.label.toLowerCase().includes(trimmedQuery))
  }, [normalizedOptions, query])

  useEffect(() => {
    function handleClickOutside(event) {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
    }
  }, [isOpen])

  function handleSelect(nextValue) {
    onChange(nextValue)
    setIsOpen(false)
    setQuery('')
  }

  return (
    <div ref={containerRef} className={`searchable-select ${className}`.trim()}>
      <button
        type="button"
        className="select-control searchable-select__trigger"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
      >
        <span className={selectedOption ? '' : 'searchable-select__placeholder'}>
          {selectedOption?.label ?? placeholder}
        </span>
        <span className="searchable-select__chevron">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen ? (
        <div className="searchable-select__menu">
          <input
            autoFocus
            className="search-input searchable-select__search"
            type="search"
            value={query}
            placeholder={searchPlaceholder}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="searchable-select__options">
            {allowEmpty ? (
              <button
                type="button"
                className={`searchable-select__option ${normalizedValue === '' ? 'is-selected' : ''}`}
                onClick={() => handleSelect('')}
              >
                {emptyLabel}
              </button>
            ) : null}

            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`searchable-select__option ${option.value === normalizedValue ? 'is-selected' : ''}`}
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
              </button>
            ))}

            {filteredOptions.length === 0 ? (
              <div className="searchable-select__empty">Opsi tidak ditemukan.</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
