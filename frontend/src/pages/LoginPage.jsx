import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import styles from './AuthForm.module.css'

export default function LoginPage() {
  const { user, verifying, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const destination = location.state?.from?.pathname || '/'

  if (verifying) return <p className="info">Se verifică sesiunea...</p>
  if (user) return <Navigate to={destination} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (!email.trim() || !password) {
      setError('Completează emailul și parola.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <h2>Autentificare</h2>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            data-testid="login-email"
          />
        </label>
        <label>
          Parolă
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            data-testid="login-password"
          />
        </label>
        {error && <p className="error" data-testid="login-error">{error}</p>}
        <button
          type="submit"
          className="btn"
          disabled={submitting}
          data-testid="login-submit"
        >
          {submitting ? 'Se verifică...' : 'Intră în cont'}
        </button>
      </form>
      <p className={styles.alt}>
        Nu ai cont? <Link to="/register" state={location.state}>Creează unul</Link>
      </p>
      <p className={styles.demo}>
        Demo: ana@horeca.local sau bogdan@horeca.local / parola123
      </p>
    </section>
  )
}
