import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WorkflowBuilder } from '../WorkflowBuilder'

const mocks = vi.hoisted(() => ({
  metricList: vi.fn(),
  createMutation: vi.fn(),
  updateMutation: vi.fn(),
  push: vi.fn(),
  mutate: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}))

vi.mock('@/lib/trpc', () => ({
  trpc: {
    metric: {
      list: {
        useQuery: mocks.metricList,
      },
    },
    workflow: {
      create: {
        useMutation: mocks.createMutation,
      },
      update: {
        useMutation: mocks.updateMutation,
      },
    },
  },
}))

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@xyflow/react', async () => {
  const React = await vi.importActual<typeof import('react')>('react')

  return {
    ReactFlow: ({
      nodes,
      nodeTypes,
      children,
    }: {
      nodes: Array<{ id: string; type?: string; data: unknown }>
      nodeTypes: Record<string, React.ComponentType<{ id: string; data: unknown }>>
      children: React.ReactNode
    }) => (
      <div data-testid="react-flow">
        {nodes.map((node) => {
          const NodeComponent = node.type ? nodeTypes[node.type] : undefined
          return NodeComponent ? (
            <NodeComponent key={node.id} id={node.id} data={node.data} />
          ) : null
        })}
        {children}
      </div>
    ),
    addEdge: vi.fn((connection, edges) => [...edges, { id: 'mock-edge', ...connection }]),
    useNodesState: (initialNodes: unknown[]) => {
      const [nodes, setNodes] = React.useState(initialNodes)
      return [nodes, setNodes, vi.fn()] as const
    },
    useEdgesState: (initialEdges: unknown[]) => {
      const [edges, setEdges] = React.useState(initialEdges)
      return [edges, setEdges, vi.fn()] as const
    },
    Background: () => <div data-testid="background" />,
    Controls: () => <div data-testid="controls" />,
    Handle: () => <div data-testid="handle" />,
    BackgroundVariant: { Dots: 'dots' },
    Position: {
      Left: 'left',
      Right: 'right',
      Top: 'top',
      Bottom: 'bottom',
    },
  }
})

describe('WorkflowBuilder', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.mutate.mockReset()

    mocks.metricList.mockReturnValue({
      data: undefined,
      isLoading: true,
    })

    const mutationState = {
      isPending: false,
      mutate: mocks.mutate,
    }

    mocks.createMutation.mockReturnValue(mutationState)
    mocks.updateMutation.mockReturnValue(mutationState)
  })

  it('renders without entering an update loop while metrics are still loading', () => {
    render(<WorkflowBuilder mode="create" />)

    expect(screen.getByPlaceholderText('Workflow name')).toBeInTheDocument()
    expect(screen.getByText('Trigger')).toBeInTheDocument()
    expect(screen.getByText('Loading metrics…')).toBeInTheDocument()
  })
})
