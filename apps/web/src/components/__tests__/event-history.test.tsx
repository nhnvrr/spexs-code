import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { EventHistory } from '../event-history'

const mocks = vi.hoisted(() => ({
  workflowList: vi.fn(),
  eventList: vi.fn(),
  resolveMutation: vi.fn(),
  snoozeMutation: vi.fn(),
  getByIdQuery: vi.fn(),
  useUtils: vi.fn(),
  invalidate: vi.fn(),
  mutate: vi.fn(),
}))

vi.mock('@/lib/trpc', () => ({
  trpc: {
    workflow: {
      list: {
        useQuery: mocks.workflowList,
      },
    },
    event: {
      list: {
        useQuery: mocks.eventList,
      },
      resolve: {
        useMutation: mocks.resolveMutation,
      },
      snooze: {
        useMutation: mocks.snoozeMutation,
      },
      getById: {
        useQuery: mocks.getByIdQuery,
      },
    },
    useUtils: mocks.useUtils,
  },
}))

vi.mock('@/components/ui', () => ({
  Select: ({ value }: { value: string }) => <div data-testid="select">{value}</div>,
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('EventHistory', () => {
  beforeEach(() => {
    mocks.invalidate.mockReset()
    mocks.mutate.mockReset()

    mocks.workflowList.mockReturnValue({
      data: [
        { id: 'w1', name: 'High CPU Alert' },
        { id: 'w2', name: 'Revenue Anomaly' },
      ],
    })
    mocks.eventList.mockReturnValue({
      data: {
        data: [
          {
            id: 'e1',
            workflow: { name: 'High CPU Alert' },
            status: 'OPEN',
            triggeredAt: new Date('2026-03-24T10:00:00.000Z'),
            resolvedAt: null,
            snoozedUntil: null,
            _count: { comments: 0 },
            triggerSnapshot: JSON.stringify({
              workflowName: 'High CPU Alert',
              metricName: 'cpu_usage',
              metricValue: 95,
              operator: 'gt',
              thresholdValue: 90,
            }),
          },
          {
            id: 'e2',
            workflow: { name: 'Revenue Anomaly' },
            status: 'RESOLVED',
            triggeredAt: new Date('2026-03-24T09:00:00.000Z'),
            resolvedAt: new Date('2026-03-24T09:30:00.000Z'),
            snoozedUntil: null,
            _count: { comments: 0 },
            triggerSnapshot: JSON.stringify({
              workflowName: 'Revenue Anomaly',
              metricName: 'daily_revenue',
              metricValue: 140,
              baseValue: 100,
              deviationPercent: 20,
              deltaPercent: 40,
            }),
          },
        ],
        total: 2,
        page: 1,
        pageSize: 20,
      },
      isLoading: false,
    })
    mocks.resolveMutation.mockReturnValue({
      isPending: false,
      variables: undefined,
      mutate: mocks.mutate,
    })
    mocks.snoozeMutation.mockReturnValue({
      isPending: false,
      mutate: vi.fn(),
    })
    mocks.getByIdQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
    })
    mocks.useUtils.mockReturnValue({
      event: {
        list: {
          invalidate: mocks.invalidate,
        },
      },
    })
  })

  it('renders threshold and variance trigger details clearly', () => {
    render(<EventHistory />)

    expect(screen.getByText('High CPU Alert')).toBeInTheDocument()
    expect(screen.getByText('Revenue Anomaly')).toBeInTheDocument()
    expect(screen.getByText('Trigger values')).toBeInTheDocument()
    expect(screen.getByText('95')).toBeInTheDocument()
    expect(screen.getByText('(> 90)')).toBeInTheDocument()
    expect(screen.getByText('140')).toBeInTheDocument()
    expect(screen.getByText('(40% 100)')).toBeInTheDocument()
  })
})
