import { All, Controller, Req, Res } from '@nestjs/common'
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { appRouter } from '../router.js'
import { createContext } from './context.js'
import type { Request, Response } from 'express'

@Controller('trpc')
export class TrpcController {
  @All('*')
  async handle(@Req() req: Request, @Res() res: Response) {
    const url = new URL(req.url, `http://${req.headers.host}`)
    const headers = new Headers()

    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue
      if (Array.isArray(value)) {
        value.forEach((item) => headers.append(key, item))
        continue
      }
      headers.set(key, value)
    }

    // Rebuild fetch-compatible Request from Express request
    const body =
      req.method !== 'GET' && req.method !== 'HEAD'
        ? JSON.stringify(req.body)
        : undefined

    const fetchReq = new Request(url.toString(), {
      method: req.method,
      headers,
      body,
    })

    const response = await fetchRequestHandler({
      endpoint: '/trpc',
      req: fetchReq,
      router: appRouter,
      createContext,
    })

    res.status(response.status)
    response.headers.forEach((value, key) => res.setHeader(key, value))
    const text = await response.text()
    res.send(text)
  }
}
