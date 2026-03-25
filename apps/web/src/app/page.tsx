'use client'

import { useState } from 'react'
import { trpc } from '@/lib/trpc'
import { WorkflowList } from '@/components/workflow-list'
import { showInAppToast } from '@/lib/in-app-toast'

type TriggerFeedback = { ok: boolean; message: string }

export default function HomePage() {
  const { data: workflows = [], isLoading } = trpc.workflow.list.useQuery()
  const utils = trpc.useUtils()

  const [triggerFeedback, setTriggerFeedback] = useState<Record<string, TriggerFeedback>>({})
  const [previewMessages, setPreviewMessages] = useState<Record<string, string>>({})

  const toggleActive = trpc.workflow.toggleActive.useMutation({
    onSuccess: () => utils.workflow.list.invalidate(),
  })

  const trigger = trpc.workflow.trigger.useMutation({
    onSuccess: (result, variables) => {
      if (result.hasInAppRecipient) {
        const workflow = items.find((item) => item.id === variables.id)
        showInAppToast({
          workflowName: workflow?.name ?? 'Workflow notification',
          message: result.message,
        })
      }
      setTriggerFeedback((prev) => ({
        ...prev,
        [variables.id]: { ok: true, message: 'Event opened' },
      }))
      void utils.workflow.list.invalidate()
      setTimeout(
        () =>
          setTriggerFeedback((prev) => {
            const n = { ...prev }
            delete n[variables.id]
            return n
          }),
        3000,
      )
    },
    onError: (error, variables) => {
      const msg =
        (error.data as { code?: string } | undefined)?.code === 'CONFLICT'
          ? 'Event already open'
          : error.message
      setTriggerFeedback((prev) => ({ ...prev, [variables.id]: { ok: false, message: msg } }))
      setTimeout(
        () =>
          setTriggerFeedback((prev) => {
            const n = { ...prev }
            delete n[variables.id]
            return n
          }),
        3000,
      )
    },
  })

  const preview = trpc.workflow.preview.useMutation()

  const handlePreview = async (id: string) => {
    if (previewMessages[id]) {
      setPreviewMessages((prev) => {
        const n = { ...prev }
        delete n[id]
        return n
      })
      return
    }
    try {
      const result = await preview.mutateAsync({ id })
      setPreviewMessages((prev) => ({ ...prev, [id]: result.message }))
    } catch {
      // ignore
    }
  }

  const items = workflows.map((w) => ({
    id: w.id,
    name: w.name,
    active: w.active,
    triggerType: w.triggerType as 'threshold' | 'variance',
    recipientCount: (w as { _count?: { recipients: number } })._count?.recipients ?? 0,
  }))

  return (
    <main style={{ padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
        {isLoading ? (
          <p style={{ color: '#1c1714', opacity: 0.4, textAlign: 'center', padding: '2rem 0' }}>
            Loading…
          </p>
        ) : (
          <WorkflowList
            workflows={items}
            togglingId={toggleActive.isPending ? toggleActive.variables?.id : undefined}
            onToggle={(id) => toggleActive.mutate({ id })}
            triggeringId={trigger.isPending ? trigger.variables?.id : undefined}
            onTrigger={(id) => trigger.mutate({ id })}
            triggerFeedback={triggerFeedback}
            previewMessages={previewMessages}
            onPreview={handlePreview}
          />
        )}
      </div>
    </main>
  )
}
