import { MessageCircle } from 'lucide-react'
import { lazy, Suspense, useCallback, useState } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'

const ChatPanel = lazy(() => import('./ChatPanel'))

/** Pages with a form to finish */
const HIDDEN_ON = ['/order', '/shipping-form', '/documents']
/** Pages with their own buttons along the bottom of a phone screen */
const RAISED_ON = ['/inventory/:id', '/cars/:id']

export default function ChatButton() {
    const { tx } = useLanguage()
    const { pathname } = useLocation()
    const [isOpen, setOpen] = useState(false)
    const close = useCallback(() => setOpen(false), [])

    const isOn = (paths: string[]) => paths.some(path => matchPath(path, pathname))
    if (isOn(HIDDEN_ON)) return null

    if (isOpen) {
        return (
            <Suspense fallback={null}>
                <ChatPanel onClose={close} />
            </Suspense>
        )
    }
    return (
        <button type="button" className={`chat-open${isOn(RAISED_ON) ? ' is-raised' : ''}`} onClick={() => setOpen(true)}>
            <MessageCircle size={22} aria-hidden="true" />
            {tx('اسأل عن سعر سيارة', "Prix d'une voiture")}
        </button>
    )
}
