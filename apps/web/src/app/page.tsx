'use client'

import Link from 'next/link'
import { trpc } from '@/lib/trpc'
import { WorkflowList } from '@/components/workflow-list'

export default function HomePage() {
  const { data: workflows = [], isLoading } = trpc.workflow.list.useQuery()
  const utils = trpc.useUtils()

  const toggleActive = trpc.workflow.toggleActive.useMutation({
    onSuccess: () => utils.workflow.list.invalidate(),
  })

  const items = workflows.map((w) => ({
    id: w.id,
    name: w.name,
    active: w.active,
    triggerType: w.triggerType as 'threshold' | 'variance',
    recipientCount: (w as { _count?: { recipients: number } })._count?.recipients ?? 0,
  }))

  return (
    <main style={{ minHeight: '100vh', backgroundColor: '#101922', padding: '3rem 1rem' }}>
      <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fffbf5', margin: 0 }}>Workflows</h1>
          <Link
            href="/workflows/new"
            style={{
              backgroundColor: '#f8c26a',
              color: '#101922',
              fontWeight: 600,
              padding: '0.5rem 1.25rem',
              borderRadius: '0.375rem',
              textDecoration: 'none',
              fontSize: '0.9rem',
            }}
          >
            New workflow
          </Link>
        </div>

        {isLoading ? (
          <p style={{ color: '#fffbf5', opacity: 0.4, textAlign: 'center', padding: '2rem 0' }}>
            Loading…
          </p>
        ) : (
          <WorkflowList
            workflows={items}
            togglingId={toggleActive.isPending ? toggleActive.variables?.id : undefined}
            onToggle={(id) => toggleActive.mutate({ id })}
          />
        )}
      </div>
    </main>
  )
}
