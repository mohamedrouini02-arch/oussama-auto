import { Phone, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { WhatsAppIcon } from '../components/BrandIcons'
import Gallery from '../components/Gallery'
import LoadState from '../components/LoadState'
import Price from '../components/Price'
import StockCard from '../components/StockCard'
import { useLanguage } from '../context/LanguageContext'
import { useStock } from '../data/api'
import { keepNumbers } from '../lib/bidi'
import { formatNumber } from '../lib/format'
import { useContact, usePageMeta } from '../lib/hooks'
import { SITE_URL, whatsappLink } from '../lib/site'
import { colorName, ENERGY_LABEL, GEARBOX_LABEL, stockName, type StockCar } from '../lib/stock'
import NotFound from './NotFound'

const SIMILAR_COUNT = 4

/** Same model first, then the closest price. */
function similarCars(car: StockCar, all: StockCar[]): StockCar[] {
    const distance = (other: StockCar) =>
        (other.model === car.model ? 0 : 1e9) + Math.abs((other.price ?? 0) - (car.price ?? 0))
    return all
        .filter(other => other.id !== car.id && other.status === 'available')
        .sort((a, b) => distance(a) - distance(b))
        .slice(0, SIMILAR_COUNT)
}

function ShareButton({ title, url }: { title: string; url: string }) {
    const { tx } = useLanguage()
    const [copied, setCopied] = useState(false)

    const share = async () => {
        try {
            if (navigator.share) {
                await navigator.share({ title, url })
            } else {
                await navigator.clipboard.writeText(url)
                setCopied(true)
            }
        } catch {
            // The visitor closed the share sheet
        }
    }

    return (
        <button type="button" className="btn btn-outline" onClick={share}>
            <Share2 size={18} aria-hidden="true" /> {copied ? tx('تم نسخ الرابط', 'Lien copié') : tx('مشاركة', 'Partager')}
        </button>
    )
}

function Details({ car, all }: { car: StockCar; all: StockCar[] }) {
    const { language, tx } = useLanguage()
    const { phones: [phone], whatsapp } = useContact()
    const name = stockName(car)
    const title = `${name} ${car.trim} ${car.year}`.replace(/\s+/g, ' ')
    const url = `${SITE_URL}/inventory/${car.id}`
    usePageMeta(title)

    const isSold = car.status === 'sold'
    const message = isSold
        ? tx(`السلام عليكم، أبحث عن سيارة مثل هذه: ${title}\n${url}`, `Bonjour, je cherche une voiture comme celle-ci : ${title}\n${url}`)
        : tx(`السلام عليكم، أنا مهتم بهذه السيارة: ${title}\n${url}\nهل ما زالت متوفرة؟`, `Bonjour, je suis intéressé(e) par cette voiture : ${title}\n${url}\nEst-elle toujours disponible ?`)

    const specs = [
        [tx('السنة', 'Année'), car.year || null],
        [tx('المسافة المقطوعة', 'Kilométrage'), car.mileage !== null && `${formatNumber(car.mileage)} ${tx('كم', 'km')}`],
        [tx('الوقود', 'Carburant'), car.energy && ENERGY_LABEL[car.energy][language]],
        [tx('علبة السرعة', 'Boîte de vitesses'), car.gearbox && GEARBOX_LABEL[car.gearbox][language]],
        [tx('اللون', 'Couleur'), car.color && colorName(car.color, language)],
        [tx('الفئة', 'Finition'), car.trim],
        [tx('مكان السيارة', 'Lieu'), car.origin && (car.origin === 'korean' ? tx('كوريا الجنوبية', 'Corée du Sud') : tx('الصين', 'Chine'))],
    ].filter(([, value]) => value)

    const similar = similarCars(car, all)

    return (
        <>
            <div className="container detail">
                <Link to="/inventory" className="back-link">{tx('كل السيارات المتوفرة', 'Toutes les voitures disponibles')}</Link>
                <div className="detail-grid">
                    <Gallery photos={car.photos} video={car.video} name={title} shape="portrait" />
                    <div className="detail-info">
                        <h1><bdi>{name}</bdi> <span>{car.year}</span></h1>
                        <p className={`detail-status is-${car.status}`}>
                            {isSold ? tx('هذه السيارة بيعت', 'Cette voiture est vendue') : car.status === 'reserved' ? tx('محجوزة حالياً', 'Actuellement réservée') : tx('متوفرة الآن', 'Disponible maintenant')}
                        </p>
                        {!isSold && <Price amount={car.price} size="large" />}
                        <div className="actions detail-actions">
                            <a className="btn btn-whatsapp btn-lg" href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener noreferrer">
                                <WhatsAppIcon /> {isSold ? tx('أريد سيارة مثلها', 'Je veux la même') : tx('اسأل عنها على واتساب', 'Demander sur WhatsApp')}
                            </a>
                            <a className="btn btn-outline btn-lg detail-call" href={`tel:${phone}`}><Phone size={18} aria-hidden="true" /> <span>{tx('اتصل', 'Appeler')}</span></a>
                        </div>
                        <div className="actions">
                            {!isSold && <Link className="btn btn-outline" to={`/order?stock=${car.id}`}>{tx('اتصلوا بي', 'Être rappelé')}</Link>}
                            <ShareButton title={title} url={url} />
                        </div>
                        <dl className="specs">
                            {specs.map(([label, value]) => <div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>)}
                        </dl>
                        {car.notes && (
                            <div className="detail-notes">
                                <h2>{tx('تفاصيل إضافية', 'Détails')}</h2>
                                <p dir="auto">{keepNumbers(car.notes)}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            {similar.length > 0 && (
                <section className="container section">
                    <h2>{tx('سيارات أخرى متوفرة', 'Autres voitures disponibles')}</h2>
                    <div className="card-grid">{similar.map(other => <StockCard key={other.id} car={other} />)}</div>
                </section>
            )}
        </>
    )
}

export default function StockDetails() {
    const { id } = useParams<{ id: string }>()
    const stock = useStock()
    return (
        <div className={stock.data ? undefined : 'container section'}>
            <LoadState resource={stock}>
                {cars => {
                    const car = cars.find(item => item.id === id)
                    return car ? <Details key={car.id} car={car} all={cars} /> : <NotFound />
                }}
            </LoadState>
        </div>
    )
}
