import { useState } from 'react'

export function LoginPage({ error, isLoading, onLogin }) {
  const [formValues, setFormValues] = useState({
    email: '',
    password: '',
  })

  async function handleSubmit(event) {
    event.preventDefault()
    await onLogin(formValues)
  }

  return (
    <div className="auth-page">
      <div className="auth-page__panel">
        <div className="auth-page__intro">
          <span className="auth-page__eyebrow">RT Cash Management</span>
          <h1 className="auth-page__title">Login Admin</h1>
          <p className="auth-page__description">
            Masuk untuk mengelola rumah, penghuni, billing, pembayaran, dan pengeluaran perumahan.
          </p>
        </div>

        <form className="stack" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field__label">Email</span>
            <input
              className="field-control"
              type="email"
              value={formValues.email}
              placeholder="admin@rt.local"
              onChange={(event) => setFormValues((current) => ({ ...current, email: event.target.value }))}
            />
          </label>

          <label className="field">
            <span className="field__label">Password</span>
            <input
              className="field-control"
              type="password"
              value={formValues.password}
              placeholder="Masukkan password"
              onChange={(event) => setFormValues((current) => ({ ...current, password: event.target.value }))}
            />
          </label>

          {error ? <div className="auth-page__error">{error}</div> : null}

          <button type="submit" className="button button--primary button--block" disabled={isLoading}>
            {isLoading ? 'Masuk...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  )
}
