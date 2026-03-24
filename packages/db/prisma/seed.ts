import { getPrismaClient } from '../src/index.js'

const prisma = getPrismaClient()

type MetricSeedSpec = {
  name: string
  min: number
  max: number
  decimals?: number
}

const METRIC_SEEDS: MetricSeedSpec[] = [
  { name: 'cpu_usage', min: 55, max: 98, decimals: 1 },
  { name: 'memory_usage', min: 45, max: 94, decimals: 1 },
  { name: 'disk_usage', min: 30, max: 88, decimals: 1 },
  { name: 'api_latency_ms', min: 80, max: 950, decimals: 0 },
  { name: 'error_rate', min: 0.1, max: 7.5, decimals: 2 },
  { name: 'active_users', min: 120, max: 5400, decimals: 0 },
  { name: 'daily_signups', min: 8, max: 240, decimals: 0 },
  { name: 'daily_revenue', min: 7000, max: 28000, decimals: 2 },
]

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function startOfToday(): Date {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function randomPastDate(reference: Date, maxDaysBack: number): Date {
  const maxOffsetMs = maxDaysBack * 24 * 60 * 60 * 1000
  const offsetMs = randomBetween(60 * 60 * 1000, maxOffsetMs)
  return new Date(reference.getTime() - offsetMs)
}

function buildMetricSeed(spec: MetricSeedSpec, todayStart: Date) {
  const updatedAt = randomPastDate(todayStart, 21)
  const createdAt = randomPastDate(updatedAt, 45)

  return {
    name: spec.name,
    value: roundTo(randomBetween(spec.min, spec.max), spec.decimals ?? 0),
    createdAt,
    updatedAt,
  }
}

async function main() {
  console.log('Seeding database...')
  const todayStart = startOfToday()

  await prisma.metric.deleteMany()
  await prisma.recipient.deleteMany()
  await prisma.workflow.deleteMany()

  await prisma.metric.createMany({
    data: METRIC_SEEDS.map((metric) => buildMetricSeed(metric, todayStart)),
  })

  await prisma.workflow.create({
    data: {
      name: 'High CPU Alert',
      active: true,
      triggerType: 'threshold',
      metricName: 'cpu_usage',
      operator: 'gt',
      thresholdValue: 90,
      outputMessage:
        'CPU usage hit {{metricValue}}% on {{metricName}}. Threshold is {{thresholdValue}}%. Workflow: {{workflowName}}',
      recipients: {
        create: [
          { channel: 'email', target: 'ops@example.com' },
          { channel: 'in_app', target: 'admin' },
        ],
      },
    },
  })

  await prisma.workflow.create({
    data: {
      name: 'Revenue Anomaly',
      active: true,
      triggerType: 'variance',
      metricName: 'daily_revenue',
      baseValue: 10000,
      deviationPercent: 20,
      outputMessage:
        '{{metricName}} deviated {{deviationPercent}}% from base {{baseValue}}. Current value: {{metricValue}}. Workflow: {{workflowName}}',
      recipients: {
        create: [{ channel: 'email', target: 'finance@example.com' }],
      },
    },
  })

  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
