import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { FacebookIcon, TelegramIcon, TikTokIcon, WhatsAppIcon } from '../components/BrandIcons'
import FillText from '../components/FillText'
import LoadState from '../components/LoadState'
import OrderForm from '../components/OrderForm'
import Photo from '../components/Photo'
import Stage from '../components/Stage'
import StockRail from '../components/StockRail'
import Voyage from '../components/Voyage'
import { useLanguage } from '../context/LanguageContext'
import { useContent, useModels, useStock } from '../data/api'
import { toMillions } from '../lib/format'
import { useContact, usePageMeta } from '../lib/hooks'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/motion'
import { SOCIAL, whatsappGroupLink } from '../lib/site'
import { stockName } from '../lib/stock'

const SOLD_COUNT = 8
const MODELS_COUNT = 7

export default function Home() {
    const { tx, isRTL } = useLanguage()
    const root = useRef<HTMLDivElement>(null)
    const stock = useStock()
    const models = useModels()
    const { whatsapp } = useContact()
    const hero = useContent().data?.hero
    usePageMeta('', tx('سيارات كورية بصور وفيديوهات حقيقية وأسعار واضحة، ونتابع إجراءات الشحن والجمارك حتى ولايتك.', 'Voitures coréennes avec photos et vidéos réelles, prix affichés. Nous suivons le transport et la douane jusqu’à votre wilaya.'))

    const available = stock.data?.filter(car => car.status === 'available') ?? []
    const sold = stock.data?.filter(car => car.status === 'sold' && car.photos.length > 0).slice(0, SOLD_COUNT) ?? []
    const popular = models.data?.filter(car => car.isPopular).slice(0, MODELS_COUNT) ?? []
    const Arrow = isRTL ? ArrowLeft : ArrowRight

    const social = [
        { href: SOCIAL.tiktok, label: 'TikTok', Icon: TikTokIcon },
        { href: SOCIAL.facebook, label: 'Facebook', Icon: FacebookIcon },
        { href: whatsappGroupLink(whatsapp, tx('السلام عليكم، أريد الانضمام إلى مجموعة واتساب.', 'Bonjour, je souhaite rejoindre le groupe WhatsApp.')), label: tx('مجموعة واتساب', 'Groupe WhatsApp'), Icon: WhatsAppIcon },
        { href: SOCIAL.telegram, label: 'Telegram', Icon: TelegramIcon },
    ]

    useGSAP(
        () => {
            // The floating WhatsApp button would cover the fields of the form
            ScrollTrigger.create({ trigger: '.request', start: 'top 60%', end: 'bottom 80%', toggleClass: 'is-onscreen' })
            gsap.matchMedia().add(MOTION_OK, () => {
                // The form rises over the page while the car above it drives in
                gsap.fromTo('.request-car', { xPercent: isRTL ? -70 : 70 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.request', start: 'top bottom', end: 'top 25%', scrub: 0.5 } })
                gsap.fromTo('.request-panel', { scale: 0.9 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.request', start: 'top bottom', end: 'top 30%', scrub: 0.5 } })
            })
        },
        { scope: root, dependencies: [isRTL], revertOnUpdate: true },
    )

    return (
        <div className="home" ref={root}>
            <Stage />

            <section className="container home-intro">
                <FillText>{tx(hero?.subtitle_ar, hero?.subtitle_fr) || tx('نختار السيارة ونفحصها ونشحنها ونخلصها جمركياً، ثم نوصلها إلى ولايتك.', 'Nous choisissons, inspectons, expédions et dédouanons la voiture, puis nous la livrons dans votre wilaya.')}</FillText>
            </section>

            <section className="home-stock">
                <h2 className="container display">{tx('متوفرة الآن', 'Disponibles maintenant')}</h2>
                <LoadState resource={stock}>{() => <StockRail cars={available} />}</LoadState>
            </section>

            <Voyage linkToSteps />

            {popular.length > 0 && (
                <section className="container home-models">
                    <h2 className="display">{tx('أو نستوردها لك بالطلب', 'Ou importée sur commande')}</h2>
                    <ul>
                        {popular.map(car => (
                            <li key={car.id}>
                                <Link to={`/cars/${car.id}`}>
                                    <strong dir="ltr">{car.model.replace(/\s*\(.*?\)/, '')}</strong>
                                    <span>{tx('من', 'dès')} <b>{toMillions(car.priceMin)}</b> {tx('مليون', 'millions')}</span>
                                    <Arrow size={28} aria-hidden="true" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Link to="/cars" className="btn btn-dark btn-lg">{tx('كل الموديلات والأسعار', 'Tous les modèles et prix')}</Link>
                </section>
            )}

            <section className="request" id="order-form">
                <img className="request-car" src="/models-cut/hyundai-santafe.webp" width="1280" height="683" alt="" loading="lazy" />
                <div className="request-panel">
                    <div className="container order-layout">
                        <div>
                            <h2 className="display">{tx('قل لنا ماذا تريد', 'Dites-nous ce que vous cherchez')}</h2>
                            <p>{tx('املأ النموذج ونتصل بك خلال 24 ساعة بعرض سعر كامل، قبل أن تدفع أي شيء.', 'Remplissez le formulaire, nous vous appelons sous 24 h avec un devis complet, avant tout paiement.')}</p>
                        </div>
                        <OrderForm />
                    </div>
                </div>
            </section>

            {sold.length > 0 && (
                <section className="home-sold">
                    <h2 className="container display">{tx('بيعت مؤخراً', 'Vendues récemment')}</h2>
                    <div className="marquee" dir="ltr" tabIndex={0} role="group" aria-label={tx('بيعت مؤخراً', 'Vendues récemment')}>
                        {[false, true].map(isCopy => (
                            <ul key={String(isCopy)} aria-hidden={isCopy}>
                                {sold.map(car => (
                                    <li key={car.id}><Photo src={car.photos[0]} alt={isCopy ? '' : `${stockName(car)} ${car.year}`} sizes="260px" /><span>{car.model} {car.year}</span></li>
                                ))}
                            </ul>
                        ))}
                    </div>
                </section>
            )}

            <section className="container home-follow">
                <h2 className="display">{tx('كل سيارة جديدة ننشرها هنا أولاً', "Chaque nouvelle voiture est d'abord publiée ici")}</h2>
                <ul>
                    {social.map(({ href, label, Icon }) => (
                        <li key={href}><a href={href} target="_blank" rel="noopener noreferrer"><Icon size={28} /> {label}</a></li>
                    ))}
                </ul>
            </section>
        </div>
    )
}
