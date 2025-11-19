import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App.tsx'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

// Add error boundary and debugging
console.log('React app starting...')

// Simple error boundary
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('React Error Boundary caught an error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      // Safely extract error message from various error formats
      let errorMessage = 'An unknown error occurred'
      
      if (this.state.error) {
        if (typeof this.state.error === 'string') {
          errorMessage = this.state.error
        } else if (this.state.error.message) {
          errorMessage = this.state.error.message
        } else if (this.state.error.msg) {
          errorMessage = this.state.error.msg
        } else if (Array.isArray(this.state.error)) {
          errorMessage = this.state.error.map((err: any) => 
            typeof err === 'object' && 'msg' in err ? err.msg : String(err)
          ).join(', ')
        } else {
          // For Pydantic validation errors or other objects, stringify safely
          try {
            errorMessage = JSON.stringify(this.state.error, null, 2)
          } catch {
            errorMessage = String(this.state.error)
          }
        }
      }
      
      return (
        <div style={{ padding: '20px', backgroundColor: 'red', color: 'white', minHeight: '100vh' }}>
          <h1>Something went wrong!</h1>
          <p>Error: {errorMessage}</p>
          <button onClick={() => window.location.reload()}>Reload Page</button>
        </div>
      )
    }

    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
            }}
            containerStyle={{
              zIndex: 9999,
            }}
          />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
