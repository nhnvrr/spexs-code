import type { Metadata } from 'next'
import { TRPCProvider } from '@/providers/trpc-provider'
import { Navbar } from '@/components/navbar'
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
        <TRPCProvider>
          <Navbar />
          {children}
        </TRPCProvider>
        <Toaster theme="light" position="top-right" richColors />
        <Toaster
          id="in-app"
          className="spexs-in-app-toaster"
          theme="light"
          position="bottom-center"
          visibleToasts={1}
          offset={{ bottom: 24 }}
          mobileOffset={{ bottom: 16, left: 16, right: 16 }}
          gap={12}
        />
      </body>
    </html>
  )
}
