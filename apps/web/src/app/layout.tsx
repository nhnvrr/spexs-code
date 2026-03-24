import type { Metadata, Viewport } from 'next'
import { TRPCProvider } from '@/providers/trpc-provider'
import { Navbar } from '@/components/navbar'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'Spexs',
  description: 'Workflow management',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: '#f8f6f3',
          color: '#1c1714',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <TRPCProvider>
          <Navbar />
          <div style={{ flex: 1 }}>{children}</div>
          <footer
            style={{
              borderTop: '1px solid #d6d0ca',
              padding: '0.75rem 1.5rem',
              textAlign: 'center',
              fontSize: '0.75rem',
              color: '#1c1714',
              opacity: 0.45,
            }}
          >
            made by{' '}
            <a
              href="https://github.com/nhnvrr"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#c07800', textDecoration: 'none' }}
            >
              nhnvrr
            </a>{' '}
            with claude
          </footer>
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
