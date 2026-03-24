import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock PrismaClient before importing the module
vi.mock('@prisma/client', () => {
  const MockPrismaClient = vi.fn().mockImplementation(() => ({
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  }))
  return {
    PrismaClient: MockPrismaClient,
    TriggerType: { threshold: 'threshold', variance: 'variance' },
    Operator: { gt: 'gt', lt: 'lt', gte: 'gte', lte: 'lte', eq: 'eq', neq: 'neq' },
    RecipientChannel: { in_app: 'in_app', email: 'email' },
    EventStatus: { OPEN: 'OPEN', RESOLVED: 'RESOLVED' },
  }
})

import { getPrismaClient, PrismaClient } from '../index.js'

describe('getPrismaClient', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('returns a PrismaClient instance', () => {
    const client = getPrismaClient()
    // vi.fn() mock constructors don't set up prototype chains reliably in ESM;
    // verify the client has the expected interface instead.
    expect(client).toBeDefined()
    expect(typeof client.$connect).toBe('function')
    expect(typeof client.$disconnect).toBe('function')
    void PrismaClient // ensure the export resolves
  })

  it('returns the same instance on repeated calls (singleton)', () => {
    const client1 = getPrismaClient()
    const client2 = getPrismaClient()
    expect(client1).toBe(client2)
  })
})
