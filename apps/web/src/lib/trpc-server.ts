import { createTRPCClient, httpBatchLink, type TRPCClient } from '@trpc/client'
import type { AppRouter } from '@repo/api'

export const trpcServer: TRPCClient<AppRouter> = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'}/trpc`,
    }),
  ],
})
