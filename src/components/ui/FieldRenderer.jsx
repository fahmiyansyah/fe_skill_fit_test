export function FieldRenderer({ field, onChange, value }) {
  if (field.type === 'hidden') {
    return null
  }

  const wrapperClassName = `field ${field.fullWidth ? 'field--full' : ''}`

  if (field.type === 'checkbox') {
    return (
      <label className={wrapperClassName}>
        <span className="field__label">{field.label}</span>
        <span className="toggle">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>{value ? field.checkedLabel ?? 'Ya' : field.uncheckedLabel ?? 'Tidak'}</span>
        </span>
        {field.hint ? <span className="field__hint">{field.hint}</span> : null}
      </label>
    )
  }

  if (field.type === 'file') {
    const fileLabel =
      value instanceof File
        ? value.name
        : typeof value === 'string' && value
          ? value
          : 'Belum ada file'

    return (
      <label className={wrapperClassName}>
        <span className="field__label">{field.label}</span>
        <input
          className="field-control"
          type="file"
          accept={field.accept}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
        <span className="field__hint">{fileLabel}</span>
        {field.hint ? <span className="field__hint">{field.hint}</span> : null}
      </label>
    )
  }

  if (field.type === 'select') {
    return (
      <label className={wrapperClassName}>
        <span className="field__label">{field.label}</span>
        <select
          className="select-control"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Pilih...</option>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {field.hint ? <span className="field__hint">{field.hint}</span> : null}
      </label>
    )
  }

  if (field.type === 'textarea') {
    return (
      <label className={wrapperClassName}>
        <span className="field__label">{field.label}</span>
        <textarea
          className="textarea-control"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
        />
        {field.hint ? <span className="field__hint">{field.hint}</span> : null}
      </label>
    )
  }

  return (
    <label className={wrapperClassName}>
      <span className="field__label">{field.label}</span>
      <input
        className="field-control"
        type={field.type ?? 'text'}
        value={value ?? ''}
        placeholder={field.placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {field.hint ? <span className="field__hint">{field.hint}</span> : null}
    </label>
  )
}
