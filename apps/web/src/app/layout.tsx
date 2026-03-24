import type { Metadata } from 'next'
import { TRPCProvider } from '@/providers/trpc-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Spexs',
  description: 'Workflow management',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: '#101922', color: '#fffbf5', minHeight: '100vh' }}>
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  )
}
