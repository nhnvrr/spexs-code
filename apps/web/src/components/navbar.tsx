'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function Navbar() {
  const pathname = usePathname()

  const isWorkflows = pathname === '/'
  const isHistory = pathname === '/history'
  const isMetrics = pathname === '/metrics'
  const isSummary = pathname === '/summary'

  return (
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

      {/* Nav links */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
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

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
    </nav>
  )
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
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
