export interface WorkflowListItem {
  id: string
  name: string
  description: string | null
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'
}

const statusColors: Record<WorkflowListItem['status'], string> = {
  DRAFT:    'bg-gray-100 text-gray-600',
  ACTIVE:   'bg-green-100 text-green-700',
  INACTIVE: 'bg-yellow-100 text-yellow-700',
  ARCHIVED: 'bg-red-100 text-red-600',
}

export function WorkflowList({ workflows }: { workflows: WorkflowListItem[] }) {
  if (workflows.length === 0) {
    return <p className="text-gray-500 text-center py-8">No workflows found.</p>
  }

  return (
    <ul className="space-y-3">
      {workflows.map((workflow) => (
        <li key={workflow.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex items-start justify-between">
          <div>
            <p className="font-medium text-gray-900">{workflow.name}</p>
            {workflow.description && (
              <p className="text-sm text-gray-500 mt-1">{workflow.description}</p>
            )}
          </div>
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusColors[workflow.status]}`}>
            {workflow.status}
          </span>
        </li>
      ))}
    </ul>
  )
}
