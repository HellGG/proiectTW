import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import styles from './Layout.module.css'

function navClass({ isActive }) {
  return isActive ? `${styles.link} ${styles.active}` : styles.link
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <span className={styles.logo}>Horeca Cost Controller</span>
          <nav className={styles.nav} data-testid="nav">
            {user && (
              <NavLink to="/" end className={navClass}>
                Meniu
              </NavLink>
            )}
            {user && (
              <NavLink to="/ingredients" className={navClass}>
                Ingrediente
              </NavLink>
            )}
            <NavLink to="/despre" className={navClass}>
              Despre
            </NavLink>
            {user ? (
              <>
                <span className={styles.user}>{user.nume}</span>
                <button
                  type="button"
                  className={styles.logout}
                  onClick={handleLogout}
                  data-testid="logout"
                >
                  Ieșire
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navClass}>
                  Autentificare
                </NavLink>
                <NavLink to="/register" className={navClass}>
                  Cont nou
                </NavLink>
              </>
            )}
            <button
              type="button"
              className={styles.themeToggle}
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
          </nav>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={styles.footer}>Proiect Tehnologii Web</footer>
    </>
  )
}
