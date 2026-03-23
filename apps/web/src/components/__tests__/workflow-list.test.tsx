import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WorkflowList } from '../workflow-list'

const mockWorkflows = [
  {
    id: '1',
    name: 'Onboarding Flow',
    description: 'New user onboarding',
    status: 'ACTIVE' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '2',
    name: 'Draft Flow',
    description: null,
    status: 'DRAFT' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
]

describe('WorkflowList', () => {
  it('renders a list of workflows', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('Onboarding Flow')).toBeInTheDocument()
    expect(screen.getByText('New user onboarding')).toBeInTheDocument()
    expect(screen.getByText('Draft Flow')).toBeInTheDocument()
  })

  it('shows the status badge', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('ACTIVE')).toBeInTheDocument()
    expect(screen.getByText('DRAFT')).toBeInTheDocument()
  })

  it('shows empty state when no workflows', () => {
    render(<WorkflowList workflows={[]} />)
    expect(screen.getByText(/no workflows found/i)).toBeInTheDocument()
  })
})
