import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { WhatsAppIcon } from '../components/BrandIcons'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useContact, usePageMeta } from '../lib/hooks'
import { whatsappLink } from '../lib/site'
import { supabase } from '../lib/supabase'

interface OrderData {
    reference_number: string
    customer_name: string
    car_brand: string
    car_model: string
    status: string
    created_at: string
}

const STOPS = [
    { status: 'confirmed', ar: 'تم تأكيد الطلب', fr: 'Commande confirmée' },
    { status: 'reserved', ar: 'تم حجز السيارة', fr: 'Voiture réservée' },
    { status: 'bought', ar: 'تم شراء السيارة', fr: 'Voiture achetée' },
    { status: 'shipped', ar: 'السيارة في البحر', fr: 'Voiture en mer' },
    { status: 'customs', ar: 'في الجمارك', fr: 'En douane' },
    { status: 'ready', ar: 'جاهزة للاستلام', fr: 'Prête à récupérer' },
    { status: 'delivered', ar: 'تم التسليم', fr: 'Livrée' },
]

const NOT_STARTED: Record<string, { ar: string; fr: string }> = {
    pending: { ar: 'استلمنا طلبك وسنتصل بك لتأكيده.', fr: 'Demande reçue. Nous vous appelons pour la confirmer.' },
    cancelled: { ar: 'هذا الطلب ملغى.', fr: 'Cette commande est annulée.' },
}

export default function OrderTracking() {
    const { language, tx } = useLanguage()
    const contact = useContact()
    const [params] = useSearchParams()
    const [reference, setReference] = useState(params.get('ref') ?? '')
    const [order, setOrder] = useState<OrderData | null>(null)
    const [state, setState] = useState<'idle' | 'searching' | 'missing' | 'failed'>('idle')
    usePageMeta(tx('تتبع طلبك', 'Suivre ma commande'))

    const search = async (event: React.FormEvent) => {
        event.preventDefault()
        setState('searching')
        setOrder(null)
        const { data, error } = await supabase.rpc('track_order', { p_reference: reference.trim().toUpperCase() })
        if (error) {
            console.error('Tracking failed:', error)
            setState('failed')
            return
        }
        const found = (data as OrderData[] | null)?.[0] ?? null
        setOrder(found)
        setState(found ? 'idle' : 'missing')
    }

    const reached = STOPS.findIndex(stop => stop.status === order?.status)
    const note = order && NOT_STARTED[order.status]

    return (
        <>
            <PageHead tone="sea" title={tx('تتبع طلبك', 'Suivre ma commande')}>
            <p>{tx('رقم المرجع ظهر لك بعد إرسال الطلب، ويبدأ بـ WA.', 'La référence vous a été donnée après la demande. Elle commence par WA.')}</p>

            <form className="tracking-search" onSubmit={search}>
                <label className="form-label" htmlFor="tracking-reference">{tx('رقم المرجع', 'Référence')}</label>
                <input id="tracking-reference" className="form-input" dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="WA-2026-ABC123" value={reference} onChange={event => setReference(event.target.value)} required />
                <button type="submit" className="btn btn-primary" disabled={state === 'searching'}>{state === 'searching' ? tx('جاري البحث...', 'Recherche...') : tx('بحث', 'Rechercher')}</button>
            </form>

            {state === 'missing' && <p className="form-failed" role="alert">{tx('لا يوجد طلب بهذا الرقم. تأكد من الأحرف والأرقام.', 'Aucune commande avec cette référence. Vérifiez les lettres et les chiffres.')}</p>}
            {state === 'failed' && <p className="form-failed" role="alert">{tx('تعذر البحث. تحقق من اتصالك وأعد المحاولة.', "La recherche n'a pas abouti. Vérifiez votre connexion et réessayez.")}</p>}

            </PageHead>
            {order && (
                <div className="container narrow lifted">
                <section className={`panel tracking-result is-${order.status}`} aria-live="polite">
                    <h2><bdi>{order.car_brand} {order.car_model}</bdi></h2>
                    {note && <p className="tracking-note">{tx(note.ar, note.fr)}</p>}
                    {order.status !== 'cancelled' && (
                        <ol className="stops">
                            {STOPS.map((stop, index) => (
                                <li key={stop.status} className={index <= reached ? 'is-reached' : ''} aria-current={index === reached ? 'step' : undefined}>
                                    {tx(stop.ar, stop.fr)}
                                </li>
                            ))}
                        </ol>
                    )}
                    <dl className="specs">
                        <div><dt>{tx('رقم المرجع', 'Référence')}</dt><dd><bdi dir="ltr">{order.reference_number}</bdi></dd></div>
                        <div><dt>{tx('الاسم', 'Nom')}</dt><dd><bdi>{order.customer_name}</bdi></dd></div>
                        <div><dt>{tx('تاريخ الطلب', 'Date de la demande')}</dt><dd>{new Date(order.created_at).toLocaleDateString(language === 'ar' ? 'ar-DZ' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
                    </dl>
                    <a className="btn btn-whatsapp" target="_blank" rel="noopener noreferrer" href={whatsappLink(contact.whatsapp, tx(`السلام عليكم، لدي سؤال حول طلبي رقم ${order.reference_number}`, `Bonjour, j'ai une question sur ma commande ${order.reference_number}`))}>
                        <WhatsAppIcon size={20} /> {tx('اسأل عن طلبك', 'Poser une question')}
                    </a>
                </section>
                </div>
            )}
        </>
    )
}
