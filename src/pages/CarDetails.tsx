import { Link, useParams } from 'react-router-dom'
import { WhatsAppIcon } from '../components/BrandIcons'
import Gallery from '../components/Gallery'
import LoadState from '../components/LoadState'
import ModelCard from '../components/ModelCard'
import PageHead from '../components/PageHead'
import Price from '../components/Price'
import StockCard from '../components/StockCard'
import { useLanguage } from '../context/LanguageContext'
import { useModels, useStock, type CarData } from '../data/api'
import { yearRange } from '../lib/format'
import { useContact, usePageMeta } from '../lib/hooks'
import { modelCutout } from '../lib/modelCut'
import { whatsappLink } from '../lib/site'
import NotFound from './NotFound'

const SIMILAR_COUNT = 3
const TONES = ['ice', 'sun', 'orange'] as const

function Details({ car, all }: { car: CarData; all: CarData[] }) {
    const { tx } = useLanguage()
    const { whatsapp } = useContact()
    const name = `${tx(car.brandAr, car.brandFr)} ${tx(car.modelAr, car.modelFr)}`
    const cutout = modelCutout(car.image)
    const description = tx(car.description, car.descriptionFr)
    usePageMeta(name, description)

    const inStock = (useStock().data ?? []).filter(item =>
        item.status === 'available' && item.brand === car.brand && car.model.startsWith(item.model))
    const similar = all
        .filter(other => other.id !== car.id && other.origin === car.origin)
        .sort((a, b) => Math.abs(a.priceMin - car.priceMin) - Math.abs(b.priceMin - car.priceMin))
        .slice(0, SIMILAR_COUNT)

    const colors = tx(car.colors, car.colorsFr)
    const features = tx(car.features, car.featuresFr)
    const specs = [
        [tx('سنوات الصنع', 'Années'), <bdi dir="ltr">{yearRange(car.year, car.endYear)}</bdi>],
        [tx('المحرك', 'Moteur'), tx(car.engine, car.engineFr)],
        [tx('علبة السرعة', 'Boîte de vitesses'), tx(car.transmission, car.transmissionFr)],
        [tx('الوقود', 'Carburant'), tx(car.fuelType, car.fuelTypeFr)],
        [tx('المقاعد', 'Places'), car.seats],
        ...(colors.length ? [[tx('الألوان', 'Couleurs'), colors.join(tx('، ', ', '))]] : []),
    ]

    return (
        <>
            <PageHead tone={TONES[all.indexOf(car) % TONES.length]} title={name} car={cutout ? { src: cutout, width: 1280, height: 660 } : undefined}>
                <p>{description}</p>
                <Price amount={car.priceMin} upTo={car.priceMax} size="large" />
                <div className="actions detail-actions">
                    <Link className="btn btn-dark btn-lg" to={`/order?model=${car.id}`}>{tx('اطلب هذه السيارة', 'Commander cette voiture')}</Link>
                    <a className="btn btn-whatsapp btn-lg" href={whatsappLink(whatsapp, tx(`السلام عليكم، أريد الاستفسار عن ${name}`, `Bonjour, je souhaite des informations sur ${name}`))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> {tx('واتساب', 'WhatsApp')}</a>
                </div>
            </PageHead>
            <div className="container detail detail-model">
                <div className="detail-grid detail-grid-wide">
                    <Gallery photos={[...(car.images ?? []), car.image]} name={name} shape="wide" />
                    <div className="detail-info">
                        <dl className="specs">
                            {specs.map(([label, value]) => <div key={String(label)}><dt>{label}</dt><dd>{value}</dd></div>)}
                        </dl>
                        <p className="hint">{tx('السعر حسب السنة والفئة والمسافة.', "Selon l'année, la finition et le kilométrage.")}</p>
                        <Link to="/cars" className="back-link">{tx('كل الموديلات', 'Tous les modèles')}</Link>
                    </div>
                </div>
            </div>
            {inStock.length > 0 && (
                <section className="container section">
                    <h2>{tx(`${name}: متوفرة الآن`, `${name} : disponibles maintenant`)}</h2>
                    <div className="card-grid">{inStock.map(item => <StockCard key={item.id} car={item} />)}</div>
                </section>
            )}
            {features.length > 0 && (
                <section className="container section">
                    <h2>{tx('التجهيزات', 'Équipements')}</h2>
                    <p className="hint">{tx('تختلف حسب الفئة.', 'Selon la finition.')}</p>
                    <ul className="plain-list plain-list-columns">{features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                </section>
            )}
            {similar.length > 0 && (
                <section className="container section">
                    <h2>{tx('موديلات بسعر قريب', 'Modèles à prix proche')}</h2>
                    <div className="model-grid">{similar.map(other => <ModelCard key={other.id} car={other} />)}</div>
                </section>
            )}
        </>
    )
}

export default function CarDetails() {
    const { id } = useParams<{ id: string }>()
    const models = useModels()
    return (
        <div className={models.data ? undefined : 'container section'}>
            <LoadState resource={models}>
                {cars => {
                    const car = cars.find(item => item.id === id)
                    return car ? <Details key={car.id} car={car} all={cars} /> : <NotFound />
                }}
            </LoadState>
        </div>
    )
}
