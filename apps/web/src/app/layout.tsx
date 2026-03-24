import type { Metadata } from 'next'
import { TRPCProvider } from '@/providers/trpc-provider'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'Spexs',
  description: 'Workflow management',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: '#f8f6f3', color: '#1c1714', minHeight: '100vh' }}>
        <TRPCProvider>{children}</TRPCProvider>
        <Toaster theme="light" position="top-right" richColors />
      </body>
    </html>
  )
}
