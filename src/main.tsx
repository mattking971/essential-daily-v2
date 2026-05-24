import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import './index.css'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StoreProvider } from '@/lib/store-context'

import { routeTree } from './routeTree.gen'

// Simple theme provider
function ThemeProvider({ children, defaultTheme }: { children: React.ReactNode; defaultTheme: string; storageKey?: string }) {
  return <>{children}</>
}

// Dummy Toaster
function Toaster() {
  return null
}

const router = createRouter({ routeTree })

const queryClient = new QueryClient()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
          <StoreProvider>
            <RouterProvider router={router} />
          </StoreProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}
