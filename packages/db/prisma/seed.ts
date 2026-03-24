import { getPrismaClient } from '../src/index.js'

const prisma = getPrismaClient()

async function main() {
  console.log('Seeding database...')

  await prisma.recipient.deleteMany()
  await prisma.workflow.deleteMany()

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
