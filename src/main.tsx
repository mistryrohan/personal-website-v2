import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

const rootElement = document.getElementById('root')

// Fail loudly if index.html loses its root div, rather than rendering nothing.
if (rootElement === null) {
  throw new Error('index.html is missing the <div id="root"> element.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
