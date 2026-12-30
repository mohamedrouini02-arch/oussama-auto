import { ArrowUp, CheckCircle, ExternalLink, ImagePlus, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { ask, ChatError, loadChat, saveChat, type ChatMessage } from '../lib/chat'
import { isArabic } from '../lib/bidi'
import { MAX_QUESTION, type ChatEvent } from '../lib/chatEvents'
import { formatNumber, toMillions } from '../lib/format'
import { useContact } from '../lib/hooks'
import { notifyTeam } from '../lib/notifyTeam'
import { readPhoto, type Photo } from '../lib/photo'
import { whatsappLink } from '../lib/site'
import { WhatsAppIcon } from './BrandIcons'
import ChatText from './ChatText'
import ContinueOnWhatsApp from './ContinueOnWhatsApp'
import Price from './Price'

function withEvent(message: ChatMessage, event: ChatEvent): ChatMessage {
    if (event.type === 'text') return { ...message, text: message.text + event.text }
    if (event.type === 'quote') return { ...message, quotes: [...message.quotes, event] }
    if (event.type === 'search') return { ...message, searches: [...(message.searches ?? []), event] }
    if (event.type === 'request') return { ...message, request: event.request }
    return message
}

export default function ChatPanel({ onClose }: { onClose: () => void }) {
    const { tx, language } = useLanguage()
    const { whatsapp } = useContact()
    const [messages, setMessages] = useState<ChatMessage[]>(loadChat)
    const [draft, setDraft] = useState('')
    const [photo, setPhoto] = useState<Photo | null>(null)
    const [waiting, setWaiting] = useState(false)
    const [failure, setFailure] = useState<'busy' | 'failed' | 'photo' | null>(null)
    const list = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLTextAreaElement>(null)
    const picker = useRef<HTMLInputElement>(null)
    const running = useRef<AbortController>()

    useEffect(() => {
        input.current?.focus({ preventScroll: true })
        const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
        document.addEventListener('keydown', closeOnEscape)
        return () => document.removeEventListener('keydown', closeOnEscape)
    }, [onClose])

    useEffect(() => () => running.current?.abort(), [])

    useEffect(() => {
        const box = list.current
        if (!box) return
        // A long answer is read from its start, where the price card is
        const newest = box.querySelector('.chat-turn:last-of-type')
        const start = newest && !failure ? box.scrollTop + newest.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 : box.scrollHeight
        box.scrollTo({ top: start })
    }, [messages, waiting, failure, photo])

    const attach = async (file: File | undefined) => {
        if (!file) return
        setFailure(null)
        try {
            setPhoto(await readPhoto(file))
            input.current?.focus({ preventScroll: true })
        } catch (error) {
            console.error('Picture could not be opened:', error)
            setFailure('photo')
        }
    }

    const send = async (question: string) => {
        const text = question.trim()
        if (!(text || photo) || waiting) return
        const asked: ChatMessage[] = [...messages, { role: 'user', text, quotes: [], thumbnail: photo?.thumbnail, language }]
        let reply: ChatMessage = { role: 'assistant', text: '', quotes: [] }
        const controller = new AbortController()
        running.current = controller
        setDraft('')
        setPhoto(null)
        setFailure(null)
        setWaiting(true)
        setMessages(asked)
        try {
            await ask(
                asked,
                photo?.full,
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
                setPhoto(photo)
            }
            setFailure(error instanceof ChatError ? error.reason : 'failed')
        }
        setWaiting(false)
    }

    const restart = () => {
        running.current?.abort()
        setMessages([])
        saveChat([])
        setPhoto(null)
        setFailure(null)
        setWaiting(false)
        input.current?.focus()
    }

    const examples = [
        tx('شحال تطيح كيا سيلتوس 2024؟', 'Combien coûte une Kia Seltos 2024 ?'),
        tx('واش كاين بأقل من 350 مليون؟', "Qu'avez-vous à moins de 350 millions ?"),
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
                        <button type="button" onClick={() => picker.current?.click()}><ImagePlus size={20} aria-hidden="true" /> {tx('أرسل صورة سيارة من Encar واعرف سعرها', "Envoyez une capture d'Encar, recevez le prix")}</button>
                    </div>
                )}
                {messages.map((message, index) => (
                    <div key={index} className={`chat-turn chat-${message.role}`}>
                        {message.thumbnail && <img className="chat-photo" src={message.thumbnail} alt={tx('صورتك', 'Votre image')} />}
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
                        {message.text && <p className="chat-bubble" dir={isArabic(message.text) ? 'rtl' : 'ltr'}><ChatText text={message.text} onLeave={onClose} /></p>}
                        {message.searches?.map((search, position) => (
                            <div key={position} className="chat-search">
                                <h3><bdi>{search.car}</bdi></h3>
                                <p>{tx('المعروضة للبيع الآن في كوريا. اختر سيارة، صوّر الشاشة، وأرسل الصورة هنا.', "En vente en Corée en ce moment. Choisissez une voiture, faites une capture d'écran et envoyez-la ici.")}</p>
                                <a href={search.url} target="_blank" rel="noopener noreferrer">{tx('شاهدها على Encar', 'Voir sur Encar')} <ExternalLink size={18} aria-hidden="true" /></a>
                            </div>
                        ))}
                        {message.request && (
                            <>
                                <p className="chat-saved"><CheckCircle size={20} aria-hidden="true" /> {tx('وصل طلبك', 'Demande reçue')} <bdi dir="ltr">{message.request.reference}</bdi></p>
                                <ContinueOnWhatsApp reference={message.request.reference} car={message.request.car} />
                            </>
                        )}
                    </div>
                ))}
                {isThinking && <p className="chat-thinking" role="status" aria-label={tx('جاري الكتابة', 'Réponse en cours')}><i /><i /><i /></p>}
                {failure === 'photo' && <p className="chat-failed" role="alert">{tx('لم نتمكن من فتح هذه الصورة. جرّب صورة أخرى.', "Cette image ne s'ouvre pas. Essayez-en une autre.")}</p>}
                {(failure === 'busy' || failure === 'failed') && (
                    <p className="chat-failed" role="alert">
                        {failure === 'busy'
                            ? tx('وصلتنا رسائل كثيرة اليوم. ', "Nous avons reçu beaucoup de messages aujourd'hui. ")
                            : tx('لم نتمكن من الرد. أعد الإرسال، أو ', "La réponse n'est pas arrivée. Renvoyez, ou ")}
                        <a href={whatsappLink(whatsapp)} target="_blank" rel="noopener noreferrer">{tx('راسلنا على واتساب', 'écrivez-nous sur WhatsApp')}</a>.
                    </p>
                )}
            </div>

            {photo && (
                <div className="chat-attached">
                    <img src={photo.thumbnail} alt={tx('الصورة المختارة', 'Image choisie')} />
                    <p>{tx('الصورة جاهزة للإرسال', "L'image est prête à envoyer")}</p>
                    <button type="button" className="chat-icon" onClick={() => setPhoto(null)} aria-label={tx('حذف الصورة', "Retirer l'image")}><X size={20} /></button>
                </div>
            )}
            <form
                className="chat-form"
                onSubmit={event => {
                    event.preventDefault()
                    send(draft)
                }}
            >
                <input
                    ref={picker}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={event => {
                        attach(event.target.files?.[0])
                        event.target.value = ''
                    }}
                />
                <button type="button" className="chat-pick" onClick={() => picker.current?.click()} aria-label={tx('أرسل صورة سيارة', "Envoyer l'image d'une voiture")}><ImagePlus size={23} /></button>
                <textarea
                    ref={input}
                    rows={1}
                    dir="auto"
                    value={draft}
                    maxLength={MAX_QUESTION}
                    onChange={event => setDraft(event.target.value)}
                    onPaste={event => {
                        const file = event.clipboardData.files[0]
                        if (!file) return
                        event.preventDefault()
                        attach(file)
                    }}
                    onKeyDown={event => {
                        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                            event.preventDefault()
                            send(draft)
                        }
                    }}
                    placeholder={tx('اكتب سؤالك', 'Votre question')}
                    aria-label={tx('اكتب سؤالك', 'Votre question')}
                />
                <button type="submit" disabled={waiting || !(draft.trim() || photo)} aria-label={tx('إرسال', 'Envoyer')}><ArrowUp size={22} /></button>
            </form>
        </section>
    )
}
