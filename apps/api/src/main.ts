import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module.js'

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)

  // Required for tRPC controller to read req.body on mutations
  app.useBodyParser('json')

  const corsOrigins = (process.env['CORS_ORIGIN'] ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  app.enableCors({ origin: corsOrigins })

  const port = parseInt(process.env['PORT'] ?? '3001', 10)
  await app.listen(port)
  console.log(`API running on http://localhost:${port}`)
}

bootstrap()
