import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { PassportProvider } from './state'
import { App } from './App'
import './style.css'

createRoot(document.getElementById('root')!).render(<BrowserRouter><PassportProvider><App /></PassportProvider></BrowserRouter>)
