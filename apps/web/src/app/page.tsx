import { trpcServer } from '@/lib/trpc-server'
import { WorkflowList, type WorkflowListItem } from '@/components/workflow-list'

export const dynamic = 'force-dynamic'

const workflowStatuses: WorkflowListItem['status'][] = ['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED']

function normalizeWorkflowStatus(status: unknown): WorkflowListItem['status'] {
  return typeof status === 'string' && workflowStatuses.includes(status as WorkflowListItem['status'])
    ? (status as WorkflowListItem['status'])
    : 'DRAFT'
}

export default async function HomePage() {
  const workflowsResponse = await trpcServer.workflow.list.query()
  const workflows: WorkflowListItem[] = workflowsResponse.map((workflow) => ({
    id: String(workflow.id ?? ''),
    name: String(workflow.name ?? ''),
    description: typeof workflow.description === 'string' ? workflow.description : null,
    status: normalizeWorkflowStatus(workflow.status),
  }))

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Workflows</h1>
        <WorkflowList workflows={workflows} />
      </div>
    </main>
  )
}
