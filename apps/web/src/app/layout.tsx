import type { Metadata } from 'next'
import { TRPCProvider } from '@/providers/trpc-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'My App',
  description: 'Full-stack app with NestJS + Next.js + tRPC',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  )
}
