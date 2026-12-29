import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/readex-pro'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './styles/site.css'
import './styles/home.css'
import './styles/chat.css'
import { rememberVisitSource } from './lib/source'

rememberVisitSource()

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)
