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
  return { PrismaClient: MockPrismaClient }
})

import { getPrismaClient, PrismaClient } from '../index.js'

describe('getPrismaClient', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('returns a PrismaClient instance', () => {
    const client = getPrismaClient()
    expect(client).toBeInstanceOf(PrismaClient)
  })

  it('returns the same instance on repeated calls (singleton)', () => {
    const client1 = getPrismaClient()
    const client2 = getPrismaClient()
    expect(client1).toBe(client2)
  })
})
