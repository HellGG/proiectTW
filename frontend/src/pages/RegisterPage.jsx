import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import styles from './AuthForm.module.css'

const PASSWORD_MIN_LENGTH = 8

export default function RegisterPage() {
  const { user, verifying, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const destination = location.state?.from?.pathname || '/'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (verifying) return <p className="info">Se verifică sesiunea...</p>
  if (user) return <Navigate to={destination} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Numele este obligatoriu.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Adresa de email nu este validă.')
      return
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Parola trebuie să aibă minimum ${PASSWORD_MIN_LENGTH} caractere.`)
      return
    }
    if (password !== confirmation) {
      setError('Parolele nu coincid.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await register(name.trim(), email, password)
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <h2>Cont nou</h2>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Nume
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            maxLength={100}
            data-testid="register-name"
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            data-testid="register-email"
          />
        </label>
        <label>
          Parolă
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            data-testid="register-password"
          />
        </label>
        <label>
          Confirmă parola
          <input
            type="password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="new-password"
            data-testid="register-confirmation"
          />
        </label>
        {error && <p className="error" data-testid="register-error">{error}</p>}
        <button
          type="submit"
          className="btn"
          disabled={submitting}
          data-testid="register-submit"
        >
          {submitting ? 'Se creează...' : 'Creează cont'}
        </button>
      </form>
      <p className={styles.alt}>
        Ai deja cont? <Link to="/login" state={location.state}>Autentifică-te</Link>
      </p>
    </section>
  )
}
