import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const render = (page: ReactNode) => createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)

// Embeds load on other people's websites, so they get only the widget and not the whole app.
const embed = /^\/embed\/([^/]+)\/?$/i.exec(window.location.pathname)
if (embed) void import('./pages/EmbedPage').then(({ EmbedPage }) => render(<EmbedPage id={embed[1]} />))
else void import('./App').then(({ App }) => render(<App />))
