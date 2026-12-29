import { ArrowUp, CheckCircle, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { ask, ChatError, loadChat, saveChat, type ChatMessage } from '../lib/chat'
import { MAX_QUESTION, type ChatEvent } from '../lib/chatEvents'
import { formatNumber, toMillions } from '../lib/format'
import { useContact } from '../lib/hooks'
import { notifyTeam } from '../lib/notifyTeam'
import { whatsappLink } from '../lib/site'
import { WhatsAppIcon } from './BrandIcons'
import ChatText from './ChatText'
import Price from './Price'

function withEvent(message: ChatMessage, event: ChatEvent): ChatMessage {
    if (event.type === 'text') return { ...message, text: message.text + event.text }
    if (event.type === 'quote') return { ...message, quotes: [...message.quotes, event] }
    if (event.type === 'request') return { ...message, request: event.request }
    return message
}

export default function ChatPanel({ onClose }: { onClose: () => void }) {
    const { tx } = useLanguage()
    const { whatsapp } = useContact()
    const [messages, setMessages] = useState<ChatMessage[]>(loadChat)
    const [draft, setDraft] = useState('')
    const [waiting, setWaiting] = useState(false)
    const [failure, setFailure] = useState<'busy' | 'failed' | null>(null)
    const list = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLTextAreaElement>(null)
    const running = useRef<AbortController>()

    useEffect(() => {
        input.current?.focus({ preventScroll: true })
        const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
        document.addEventListener('keydown', closeOnEscape)
        return () => document.removeEventListener('keydown', closeOnEscape)
    }, [onClose])

    useEffect(() => () => running.current?.abort(), [])

    useEffect(() => {
        list.current?.scrollTo({ top: list.current.scrollHeight })
    }, [messages, waiting, failure])

    const send = async (question: string) => {
        const text = question.trim()
        if (!text || waiting) return
        const asked: ChatMessage[] = [...messages, { role: 'user', text, quotes: [] }]
        let reply: ChatMessage = { role: 'assistant', text: '', quotes: [] }
        const controller = new AbortController()
        running.current = controller
        setDraft('')
        setFailure(null)
        setWaiting(true)
        setMessages(asked)
        try {
            await ask(
                asked,
                event => {
                    reply = withEvent(reply, event)
                    setMessages([...asked, reply])
                    if (event.type === 'request') {
                        const { car, ...request } = event.request
                        const [brand, ...model] = car.split(' ')
                        notifyTeam({ ...request, brand, model: model.join(' ') })
                    }
                },
                controller.signal,
            )
            saveChat([...asked, reply])
        } catch (error) {
            if (controller.signal.aborted) return
            console.error('Chat failed:', error)
            // Without an answer the question goes back in the box, ready to send again
            if (!reply.text && !reply.request) {
                setMessages(messages)
                setDraft(text)
            }
            setFailure(error instanceof ChatError ? error.reason : 'failed')
        }
        setWaiting(false)
    }

    const restart = () => {
        running.current?.abort()
        setMessages([])
        saveChat([])
        setFailure(null)
        setWaiting(false)
        input.current?.focus()
    }

    const examples = [
        tx('شحال تطيح كيا سيلتوس 2024؟', 'Combien coûte une Kia Seltos 2024 ?'),
        tx('واش كاين بأقل من 350 مليون؟', "Qu'avez-vous à moins de 350 millions ?"),
        tx('لقيت طوموبيل في Encar، احسبلي السعر', "J'ai trouvé une voiture sur Encar, calculez-moi le prix"),
    ]
    const last = messages[messages.length - 1]
    const isThinking = waiting && !(last?.role === 'assistant' && last.text)

    return (
        <section className="chat" role="dialog" aria-label={tx('مساعد الأسعار', 'Assistant prix')} data-lenis-prevent>
            <header className="chat-head">
                <div>
                    <h2>{tx('اسأل عن أي سيارة', 'Une voiture, un prix')}</h2>
                    <p>{tx('مساعد آلي. السعر النهائي يؤكده فريقنا.', 'Assistant automatique. Notre équipe confirme le prix final.')}</p>
                </div>
                {messages.length > 0 && (
                    <button type="button" className="chat-icon" onClick={restart} aria-label={tx('محادثة جديدة', 'Nouvelle discussion')}><RotateCcw size={19} /></button>
                )}
                <a className="chat-icon" href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={tx('واتساب', 'WhatsApp')}><WhatsAppIcon size={21} /></a>
                <button type="button" className="chat-icon" onClick={onClose} aria-label={tx('إغلاق', 'Fermer')}><X size={22} /></button>
            </header>

            <div className="chat-list" ref={list} aria-live="polite" aria-busy={waiting}>
                {messages.length === 0 && (
                    <div className="chat-start">
                        <p>{tx('قل لنا أي سيارة كورية تريد، ونعطيك سعرها حتى ميناء جن جن.', "Dites-nous quelle voiture coréenne vous voulez, on vous donne son prix jusqu'au port de Djen Djen.")}</p>
                        {examples.map(example => <button key={example} type="button" onClick={() => send(example)}>{example}</button>)}
                    </div>
                )}
                {messages.map((message, index) => (
                    <div key={index} className={`chat-turn chat-${message.role}`}>
                        {message.quotes.map((quote, position) => (
                            <div key={position} className="chat-quote">
                                <h3><bdi>{quote.car}</bdi></h3>
                                {quote.mileage !== null && <p><bdi>{formatNumber(quote.mileage)}</bdi> {tx('كم', 'km')}</p>}
                                <Price amount={quote.dinars} size="large" />
                                {quote.customs && (
                                    <p className="chat-customs">
                                        {tx('الجمارك تقريباً: ', 'Douane estimée : ')}
                                        <bdi>{toMillions(quote.customs.min)}</bdi>
                                        {quote.customs.max > quote.customs.min && <>{tx(' إلى ', ' à ')}<bdi>{toMillions(quote.customs.max)}</bdi></>}
                                        {tx(' مليون سنتيم', ' millions')}
                                    </p>
                                )}
                            </div>
                        ))}
                        {message.text && <p className="chat-bubble" dir="auto"><ChatText text={message.text} onLeave={onClose} /></p>}
                        {message.request && (
                            <p className="chat-saved"><CheckCircle size={20} aria-hidden="true" /> {tx('وصل طلبك', 'Demande reçue')} <bdi dir="ltr">{message.request.reference}</bdi></p>
                        )}
                    </div>
                ))}
                {isThinking && <p className="chat-thinking" role="status" aria-label={tx('جاري الكتابة', 'Réponse en cours')}><i /><i /><i /></p>}
                {failure && (
                    <p className="chat-failed" role="alert">
                        {failure === 'busy'
                            ? tx('وصلتنا رسائل كثيرة اليوم. ', "Nous avons reçu beaucoup de messages aujourd'hui. ")
                            : tx('لم نتمكن من الرد. أعد الإرسال، أو ', "La réponse n'est pas arrivée. Renvoyez, ou ")}
                        <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer">{tx('راسلنا على واتساب', 'écrivez-nous sur WhatsApp')}</a>.
                    </p>
                )}
            </div>

            <form
                className="chat-form"
                onSubmit={event => {
                    event.preventDefault()
                    send(draft)
                }}
            >
                <textarea
                    ref={input}
                    rows={1}
                    dir="auto"
                    value={draft}
                    maxLength={MAX_QUESTION}
                    onChange={event => setDraft(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                            event.preventDefault()
                            send(draft)
                        }
                    }}
                    placeholder={tx('اكتب سؤالك', 'Votre question')}
                    aria-label={tx('اكتب سؤالك', 'Votre question')}
                />
                <button type="submit" disabled={waiting || !draft.trim()} aria-label={tx('إرسال', 'Envoyer')}><ArrowUp size={22} /></button>
            </form>
        </section>
    )
}
