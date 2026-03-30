'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Navbar() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  const isWorkflows = pathname === '/'
  const isHistory = pathname === '/history'
  const isMetrics = pathname === '/metrics'
  const isSummary = pathname === '/summary'

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <>
      <nav
        style={{
          backgroundColor: '#edeae5',
          borderBottom: '1px solid #d6d0ca',
          padding: '0 1.5rem',
          height: '52px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}
      >
        {/* Brand */}
        <Link
          href="/"
          onClick={closeMenu}
          style={{
            fontWeight: 800,
            fontSize: '1.1rem',
            color: '#c07800',
            textDecoration: 'none',
            letterSpacing: '-0.02em',
          }}
        >
          Spexs
        </Link>

        {/* Nav links - desktop */}
        <div className="navbar-nav-links" style={{ alignItems: 'center', gap: '0.25rem' }}>
          <NavLink href="/" active={isWorkflows}>
            Workflows
          </NavLink>
          <NavLink href="/history" active={isHistory}>
            History
          </NavLink>
          <NavLink href="/metrics" active={isMetrics}>
            Metrics
          </NavLink>
          <NavLink href="/summary" active={isSummary}>
            Summary
          </NavLink>
        </div>

        {/* Actions - desktop */}
        <div className="navbar-actions" style={{ alignItems: 'center', gap: '0.75rem' }}>
          <a
            href="https://github.com/nhnvrr/spexs-code"
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub repository"
            style={{ color: '#1c1714', opacity: 0.55, display: 'flex', alignItems: 'center' }}
          >
            <GitHubIcon />
            <span style={{ marginLeft: '0.375rem', fontSize: '0.85rem', fontWeight: 500 }}>
              Source code
            </span>
          </a>
          <Link
            href="/workflows/new"
            style={{
              backgroundColor: '#c07800',
              color: '#1c1714',
              fontWeight: 600,
              padding: '0.4rem 1rem',
              borderRadius: '0.375rem',
              textDecoration: 'none',
              fontSize: '0.85rem',
              whiteSpace: 'nowrap',
            }}
          >
            New workflow
          </Link>
        </div>

        {/* Hamburger button - mobile only */}
        <button
          className="navbar-hamburger"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="4" y1="4" x2="18" y2="18" />
              <line x1="18" y1="4" x2="4" y2="18" />
            </svg>
          ) : (
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <line x1="3" y1="6" x2="19" y2="6" />
              <line x1="3" y1="11" x2="19" y2="11" />
              <line x1="3" y1="16" x2="19" y2="16" />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="navbar-mobile-menu">
          <NavLink href="/" active={isWorkflows} onClick={closeMenu}>
            Workflows
          </NavLink>
          <NavLink href="/history" active={isHistory} onClick={closeMenu}>
            History
          </NavLink>
          <NavLink href="/metrics" active={isMetrics} onClick={closeMenu}>
            Metrics
          </NavLink>
          <NavLink href="/summary" active={isSummary} onClick={closeMenu}>
            Summary
          </NavLink>
          <div
            style={{
              marginTop: '0.5rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid #d6d0ca',
              display: 'flex',
              gap: '0.75rem',
              alignItems: 'center',
            }}
          >
            <Link
              href="/workflows/new"
              onClick={closeMenu}
              style={{
                backgroundColor: '#c07800',
                color: '#1c1714',
                fontWeight: 600,
                padding: '0.45rem 1.1rem',
                borderRadius: '0.375rem',
                textDecoration: 'none',
                fontSize: '0.9rem',
                whiteSpace: 'nowrap',
              }}
            >
              New workflow
            </Link>
            <a
              href="https://github.com/nhnvrr/spexs-code"
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub repository"
              style={{ color: '#1c1714', opacity: 0.5, display: 'flex', alignItems: 'center' }}
            >
              <GitHubIcon />
            </a>
          </div>
        </div>
      )}
    </>
  )
}

function GitHubIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

function NavLink({
  href,
  active,
  onClick,
  children,
}: {
  href: string
  active: boolean
  onClick?: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      style={{
        fontSize: '0.875rem',
        fontWeight: active ? 600 : 400,
        color: active ? '#1c1714' : '#1c1714',
        opacity: active ? 1 : 0.45,
        textDecoration: 'none',
        padding: '0.3rem 0.75rem',
        borderRadius: '0.375rem',
        backgroundColor: active ? '#d6d0ca' : 'transparent',
        transition: 'opacity 0.15s, background-color 0.15s',
      }}
    >
      {children}
    </Link>
  )
}
