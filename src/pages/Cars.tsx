import { Link, useSearchParams } from 'react-router-dom'
import LoadState from '../components/LoadState'
import ModelCard from '../components/ModelCard'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useModels, useStock, type CarData } from '../data/api'
import { BUDGET_BANDS, findBand, type BudgetBand } from '../lib/budget'
import { usePageMeta } from '../lib/hooks'

const CATEGORIES: { id: CarData['category']; ar: string; fr: string }[] = [
    { id: 'city', ar: 'صغيرة', fr: 'Citadines' },
    { id: 'sedan', ar: 'سيدان', fr: 'Berlines' },
    { id: 'hatchback', ar: 'هاتشباك', fr: 'Compactes' },
    { id: 'suv', ar: 'SUV', fr: 'SUV' },
]

const overlaps = (car: CarData, band: BudgetBand) => car.priceMin < band.max && car.priceMax >= band.min

export default function Cars() {
    const { tx } = useLanguage()
    const models = useModels()
    const stock = useStock().data ?? []
    const [params, setParams] = useSearchParams()
    const category = params.get('type') ?? ''
    const origin = params.get('origin') ?? ''
    const budget = params.get('budget') ?? ''
    usePageMeta(tx('الموديلات والأسعار', 'Modèles et prix'), tx('أسعار السيارات الكورية والصينية التي نستوردها إلى الجزائر، حسب الموديل.', 'Prix des voitures coréennes et chinoises que nous importons en Algérie, par modèle.'))

    const setFilter = (key: string, value: string) =>
        setParams(previous => {
            const next = new URLSearchParams(previous)
            if (value) next.set(key, value)
            else next.delete(key)
            return next
        }, { replace: true })

    const countInStock = (car: CarData) =>
        stock.filter(item => item.status === 'available' && item.brand === car.brand && car.model.startsWith(item.model)).length

    return (
        <>
            <PageHead tone="sun" title={tx('الموديلات والأسعار', 'Modèles et prix')} car={{ src: '/models-cut/kia-sorento.webp', width: 1280, height: 678 }}>
                <p>{tx('موديلات نستوردها حسب الطلب. السعر يتغير حسب السنة والفئة والمسافة، ويشمل الشحن ولا يشمل الجمارك.', 'Les modèles que nous importons sur commande. Le prix varie selon l’année, la finition et le kilométrage. Il comprend le transport, pas la douane.')}</p>
            </PageHead>
            <div className="container section-end">
                <LoadState resource={models}>
                    {cars => {
                        const hasBothOrigins = new Set(cars.map(car => car.origin)).size > 1
                        const band = findBand(budget)
                        const results = cars.filter(car =>
                            (!category || car.category === category) && (!origin || car.origin === origin) && (!band || overlaps(car, band)))
                        return (
                            <>
                                <div className="filters filters-models">
                                    <div className="segments" role="group" aria-label={tx('النوع', 'Type')}>
                                        <button type="button" aria-pressed={!category} onClick={() => setFilter('type', '')}>{tx('الكل', 'Toutes')}</button>
                                        {CATEGORIES.filter(({ id }) => cars.some(car => car.category === id)).map(({ id, ar, fr }) => (
                                            <button type="button" key={id} aria-pressed={category === id} onClick={() => setFilter('type', id)}>{tx(ar, fr)}</button>
                                        ))}
                                    </div>
                                    {hasBothOrigins && (
                                        <select className="form-select" value={origin} onChange={event => setFilter('origin', event.target.value)} aria-label={tx('بلد الصنع', 'Origine')}>
                                            <option value="">{tx('كورية وصينية', 'Coréennes et chinoises')}</option>
                                            <option value="korean">{tx('كورية', 'Coréennes')}</option>
                                            <option value="chinese">{tx('صينية', 'Chinoises')}</option>
                                        </select>
                                    )}
                                    <select className="form-select" value={budget} onChange={event => setFilter('budget', event.target.value)} aria-label={tx('الميزانية', 'Budget')}>
                                        <option value="">{tx('كل الأسعار', 'Tous les prix')}</option>
                                        {BUDGET_BANDS.map(item => <option key={item.id} value={item.id}>{tx(item.ar, item.fr)}</option>)}
                                    </select>
                                </div>
                                <h2 className="visually-hidden">{tx('النتائج', 'Résultats')}</h2>
                                {results.length > 0
                                    ? <div className="model-grid">{results.map(car => <ModelCard key={car.id} car={car} inStock={countInStock(car)} />)}</div>
                                    : <p className="notice">{tx('لا يوجد موديل بهذه المواصفات في القائمة.', 'Aucun modèle de la liste ne correspond.')}</p>}
                            </>
                        )
                    }}
                </LoadState>
                <div className="notice">
                    <h3>{tx('تبحث عن موديل آخر؟', 'Vous cherchez un autre modèle ?')}</h3>
                    <p>{tx('أرسل لنا المواصفات ونرد عليك بعرض سعر.', 'Envoyez-nous ses caractéristiques, nous vous répondons avec un devis.')}</p>
                    <div className="actions"><Link to="/order" className="btn btn-primary">{tx('اطلب سيارة', 'Commander une voiture')}</Link></div>
                </div>
            </div>
        </>
    )
}
