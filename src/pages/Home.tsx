import { Link } from 'react-router-dom'
import { FacebookIcon, TelegramIcon, TikTokIcon, WhatsAppIcon } from '../components/BrandIcons'
import Journey from '../components/Journey'
import LoadState from '../components/LoadState'
import ModelCard from '../components/ModelCard'
import OrderForm from '../components/OrderForm'
import StockCard from '../components/StockCard'
import { useLanguage } from '../context/LanguageContext'
import { useContent, useModels, useStock } from '../data/api'
import { BUDGET_BANDS, inBand } from '../lib/budget'
import { usePageMeta } from '../lib/hooks'
import { SOCIAL } from '../lib/site'

const LATEST_COUNT = 8
const SOLD_COUNT = 4
const MODELS_COUNT = 6

export default function Home() {
    const { tx } = useLanguage()
    const stock = useStock()
    const models = useModels()
    const hero = useContent().data?.hero
    usePageMeta('', tx('سيارات كورية بصور وفيديوهات حقيقية وأسعار واضحة، ونتابع إجراءات الشحن والجمارك حتى ولايتك.', 'Voitures coréennes avec photos et vidéos réelles, prix affichés. Nous suivons le transport et la douane jusqu’à votre wilaya.'))

    const available = stock.data?.filter(car => car.status === 'available') ?? []
    const sold = stock.data?.filter(car => car.status === 'sold' && car.photos.length > 0).slice(0, SOLD_COUNT) ?? []
    const popular = models.data?.filter(car => car.isPopular).slice(0, MODELS_COUNT) ?? []

    const social = [
        { href: SOCIAL.tiktok, label: 'TikTok', Icon: TikTokIcon },
        { href: SOCIAL.facebook, label: 'Facebook', Icon: FacebookIcon },
        { href: SOCIAL.whatsappGroup, label: tx('مجموعة واتساب', 'Groupe WhatsApp'), Icon: WhatsAppIcon },
        { href: SOCIAL.telegram, label: 'Telegram', Icon: TelegramIcon },
    ]

    return (
        <>
            <section className="hero">
                <div className="container hero-grid">
                    <div className="hero-text">
                        <h1>
                            {tx(hero?.title1_ar, hero?.title1_fr) || tx('استورد سيارتك الجديدة أو المستعملة مباشرة من', "Importez votre voiture neuve ou d'occasion directement de")}{' '}
                            <em>{tx(hero?.title2_ar, hero?.title2_fr) || tx('كوريا والصين', 'Corée et Chine')}</em>
                        </h1>
                        <p>{tx(hero?.subtitle_ar, hero?.subtitle_fr) || tx('نختار السيارة ونفحصها ونشحنها ونخلصها جمركياً، ثم نوصلها إلى ولايتك.', 'Nous choisissons, inspectons, expédions et dédouanons la voiture, puis nous la livrons dans votre wilaya.')}</p>
                        <div className="actions">
                            <Link to="/inventory" className="btn btn-primary btn-lg">
                                {available.length > 0
                                    ? tx(`شاهد السيارات المتوفرة (${available.length})`, `Voir les ${available.length} voitures disponibles`)
                                    : tx('شاهد السيارات المتوفرة', 'Voir les voitures disponibles')}
                            </Link>
                            <a href="#order-form" className="btn btn-on-dark btn-lg">{tx('اطلب سيارة', 'Commander une voiture')}</a>
                        </div>
                    </div>
                    <img className="hero-photo" src="/photos/tucson-front.webp" width="960" height="1280" alt={tx('هيونداي توسان في موقف سيارات بكوريا، بلوحة أوسامة أوتو', 'Hyundai Tucson dans un parking en Corée, avec la plaque Oussama Auto')} {...{ fetchpriority: 'high' }} />
                </div>
            </section>

            <section className="container budget" aria-labelledby="budget-title">
                <h2 id="budget-title">{tx('كم ميزانيتك؟', 'Quel est votre budget ?')}</h2>
                <ul>
                    {BUDGET_BANDS.map(band => {
                        const count = available.filter(car => inBand(car.price, band)).length
                        return (
                            <li key={band.id}>
                                <Link to={count > 0 || !stock.data ? `/inventory?budget=${band.id}` : `/cars?budget=${band.id}`}>
                                    <strong>{tx(band.ar, band.fr)}</strong>
                                    <span>
                                        {!stock.data ? '\u00A0' : count > 0 ? tx(`متوفرة الآن: ${count}`, `${count} disponible${count > 1 ? 's' : ''}`) : tx('متوفرة بالطلب', 'Sur commande')}
                                    </span>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            </section>

            <section className="container section">
                <div className="section-head">
                    <h2>{tx('أحدث السيارات المتوفرة', 'Dernières voitures ajoutées')}</h2>
                    <Link to="/inventory">{tx('كل السيارات المتوفرة', 'Toutes les voitures disponibles')}</Link>
                </div>
                <LoadState resource={stock}>
                    {() => <div className="card-grid">{available.slice(0, LATEST_COUNT).map(car => <StockCard key={car.id} car={car} />)}</div>}
                </LoadState>
            </section>

            <section className="section band-dark">
                <div className="container">
                    <h2>{tx('من كوريا إلى باب بيتك في 35 إلى 50 يوماً', 'De la Corée à chez vous en 35 à 50 jours')}</h2>
                    <Journey />
                    <Link to="/process" className="btn btn-on-dark">{tx('تفاصيل كل مرحلة والوثائق المطلوبة', 'Chaque étape et les documents à préparer')}</Link>
                </div>
            </section>

            {popular.length > 0 && (
                <section className="container section">
                    <div className="section-head">
                        <h2>{tx('لم تجد سيارتك؟ نبحث عنها لك', "Pas trouvé ? Nous la cherchons pour vous")}</h2>
                        <Link to="/cars">{tx('كل الموديلات والأسعار', 'Tous les modèles et prix')}</Link>
                    </div>
                    <div className="model-grid">
                        {popular.map(car => (
                            <ModelCard key={car.id} car={car} inStock={available.filter(item => item.brand === car.brand && car.model.startsWith(item.model)).length} />
                        ))}
                    </div>
                </section>
            )}

            <section className="section band-light" id="order-form">
                <div className="container order-layout">
                    <div>
                        <h2>{tx('اطلب سيارتك', 'Commandez votre voiture')}</h2>
                        <p>{tx('املأ النموذج ونتصل بك خلال 24 ساعة بعرض سعر كامل.', 'Remplissez le formulaire, nous vous appelons sous 24 h avec un devis complet.')}</p>
                        <ul className="plain-list">
                            <li>{tx('عرض سعر شامل قبل أن تدفع أي شيء', 'Un devis complet avant tout paiement')}</li>
                            <li>{tx('تقرير فحص بالصور والفيديو قبل الشراء', "Un rapport d'inspection avec photos et vidéos avant l'achat")}</li>
                            <li>{tx('رقم مرجع لتتبع طلبك', 'Une référence pour suivre votre commande')}</li>
                        </ul>
                    </div>
                    <OrderForm />
                </div>
            </section>

            {sold.length > 0 && (
                <section className="container section">
                    <h2>{tx('بيعت مؤخراً', 'Vendues récemment')}</h2>
                    <div className="card-grid">{sold.map(car => <StockCard key={car.id} car={car} />)}</div>
                </section>
            )}

            <section className="container section follow">
                <h2>{tx('كل سيارة جديدة ننشرها هنا أولاً', "Chaque nouvelle voiture est d'abord publiée ici")}</h2>
                <ul>
                    {social.map(({ href, label, Icon }) => (
                        <li key={href}><a href={href} target="_blank" rel="noopener noreferrer"><Icon size={24} /> {label}</a></li>
                    ))}
                </ul>
            </section>
        </>
    )
}
