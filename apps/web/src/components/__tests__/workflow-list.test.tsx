import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WorkflowList } from '../workflow-list'

const mockWorkflows = [
  {
    id: '1',
    name: 'High CPU Alert',
    active: true,
    triggerType: 'threshold' as const,
    recipientCount: 2,
  },
  {
    id: '2',
    name: 'Revenue Anomaly',
    active: false,
    triggerType: 'variance' as const,
    recipientCount: 1,
  },
]

describe('WorkflowList', () => {
  it('renders a list of workflows', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('High CPU Alert')).toBeInTheDocument()
    expect(screen.getByText('Revenue Anomaly')).toBeInTheDocument()
  })

  it('shows trigger type badges', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('threshold')).toBeInTheDocument()
    expect(screen.getByText('variance')).toBeInTheDocument()
  })

  it('shows active/inactive badges', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('active')).toBeInTheDocument()
    expect(screen.getByText('inactive')).toBeInTheDocument()
  })

  it('shows recipient counts', () => {
    render(<WorkflowList workflows={mockWorkflows} />)
    expect(screen.getByText('2 recipients')).toBeInTheDocument()
    expect(screen.getByText('1 recipient')).toBeInTheDocument()
  })

  it('calls onToggle when the active badge is clicked', async () => {
    const onToggle = vi.fn()
    render(<WorkflowList workflows={mockWorkflows} onToggle={onToggle} />)
    await userEvent.click(screen.getByText('active'))
    expect(onToggle).toHaveBeenCalledWith('1')
  })

  it('shows loading indicator while toggling', () => {
    render(<WorkflowList workflows={mockWorkflows} onToggle={vi.fn()} togglingId="1" />)
    expect(screen.getByText('…')).toBeInTheDocument()
  })

  it('shows empty state when no workflows', () => {
    render(<WorkflowList workflows={[]} />)
    expect(screen.getByText(/no workflows found/i)).toBeInTheDocument()
  })
})
