import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { CardPreviewPage } from './CardPreviewPage.tsx'

const isCardPreview =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('preview') === 'cards'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isCardPreview ? <CardPreviewPage /> : <App />}
  </StrictMode>,
)
