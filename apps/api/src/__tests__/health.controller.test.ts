import { describe, it, expect } from 'vitest'
import { HealthController } from '../health/health.controller.js'

describe('HealthController', () => {
  it('returns ok status', () => {
    const controller = new HealthController()
    const result = controller.check()
    expect(result.status).toBe('ok')
    expect(result.timestamp).toBeDefined()
  })

  it('returns ISO timestamp', () => {
    const controller = new HealthController()
    const result = controller.check()
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp)
  })
})
