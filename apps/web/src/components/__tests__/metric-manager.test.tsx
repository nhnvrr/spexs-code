import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MetricManager } from '../metric-manager'

const mocks = vi.hoisted(() => ({
  metricList: vi.fn(),
  metricUpsert: vi.fn(),
  useUtils: vi.fn(),
  invalidate: vi.fn(),
  mutate: vi.fn(),
}))

vi.mock('@/lib/trpc', () => ({
  trpc: {
    metric: {
      list: {
        useQuery: mocks.metricList,
      },
      upsert: {
        useMutation: mocks.metricUpsert,
      },
    },
    workflow: {
      list: {
        invalidate: mocks.invalidate,
      },
    },
    event: {
      list: {
        invalidate: mocks.invalidate,
      },
    },
    useUtils: mocks.useUtils,
  },
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('MetricManager', () => {
  beforeEach(() => {
    mocks.mutate.mockReset()
    mocks.invalidate.mockReset()
    mocks.metricList.mockReturnValue({
      data: [
        {
          id: 'm1',
          name: 'cpu_usage',
          value: 95,
          createdAt: '2026-03-24T09:00:00.000Z',
          updatedAt: '2026-03-24T10:00:00.000Z',
        },
      ],
      isLoading: false,
    })
    mocks.metricUpsert.mockReturnValue({
      isPending: false,
      variables: undefined,
      mutate: mocks.mutate,
    })
    mocks.useUtils.mockReturnValue({
      metric: { list: { invalidate: mocks.invalidate } },
      workflow: { list: { invalidate: mocks.invalidate } },
      event: { list: { invalidate: mocks.invalidate } },
    })
  })

  it('renders saved metrics and lets the user start a new one quickly', async () => {
    const user = userEvent.setup()
    render(<MetricManager />)

    expect(screen.getByText('cpu_usage')).toBeInTheDocument()
    expect(screen.getByText('Save metric')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Metric name'), 'memory_usage')
    await user.type(screen.getByLabelText('Value'), '72')
    await user.click(screen.getByText('Save metric'))

    expect(mocks.mutate).toHaveBeenCalledWith({ name: 'memory_usage', value: 72 })
  })

  it('shows the inline update action only when a metric value changes', async () => {
    const user = userEvent.setup()
    render(<MetricManager />)

    expect(screen.queryByText('Actions')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Save value for cpu_usage' }),
    ).not.toBeInTheDocument()

    const metricValueInput = screen.getByLabelText('Edit value for cpu_usage')
    await user.clear(metricValueInput)
    await user.type(metricValueInput, '97')

    const updateButton = screen.getByRole('button', { name: 'Save value for cpu_usage' })
    expect(updateButton).toBeInTheDocument()

    await user.click(updateButton)

    expect(mocks.mutate).toHaveBeenCalledWith({ name: 'cpu_usage', value: 97 })
  })
})
