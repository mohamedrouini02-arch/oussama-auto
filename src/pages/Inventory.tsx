import { Search } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import LoadState from '../components/LoadState'
import StockCard from '../components/StockCard'
import PageHead from '../components/PageHead'
import { useLanguage } from '../context/LanguageContext'
import { useStock } from '../data/api'
import { BUDGET_BANDS, findBand, inBand } from '../lib/budget'
import { usePageMeta } from '../lib/hooks'
import type { StockCar } from '../lib/stock'

const byNumber = (pick: (car: StockCar) => number | null) => (a: StockCar, b: StockCar) =>
    (pick(a) ?? Infinity) - (pick(b) ?? Infinity)

const SORTS: Record<string, ((a: StockCar, b: StockCar) => number) | undefined> = {
    price: byNumber(car => car.price),
    mileage: byNumber(car => car.mileage),
    year: (a, b) => b.year - a.year,
}

export default function Inventory() {
    const { tx } = useLanguage()
    const stock = useStock()
    // Filters live in the address, so a filtered list can be shared and survives "back"
    const [params, setParams] = useSearchParams()
    const filter = {
        query: params.get('q') ?? '',
        brand: params.get('brand') ?? '',
        budget: params.get('budget') ?? '',
        sort: params.get('sort') ?? '',
        sold: params.get('sold') === '1',
    }
    usePageMeta(tx('السيارات المتوفرة', 'Voitures disponibles'), tx('سيارات متوفرة الآن في كوريا بصور وفيديوهات حقيقية وأسعار واضحة.', 'Voitures disponibles maintenant en Corée, avec photos, vidéos et prix.'))

    const setFilter = (key: string, value: string) =>
        setParams(previous => {
            const next = new URLSearchParams(previous)
            if (value) next.set(key, value)
            else next.delete(key)
            return next
        }, { replace: true })

    const brands = useMemo(() => [...new Set(stock.data?.map(car => car.brand))].sort(), [stock.data])
    const isFiltered = Boolean(filter.query || filter.brand || filter.budget)

    const visible = (cars: StockCar[]) => {
        const band = findBand(filter.budget)
        const words = filter.query.toLowerCase().split(/\s+/).filter(Boolean)
        const result = cars.filter(car => {
            const text = `${car.brand} ${car.model} ${car.trim} ${car.year}`.toLowerCase()
            return (filter.sold ? car.status === 'sold' : car.status !== 'sold')
                && (!filter.brand || car.brand === filter.brand)
                && (!band || inBand(car.price, band))
                && words.every(word => text.includes(word))
        })
        const compare = SORTS[filter.sort]
        return compare ? result.sort(compare) : result
    }

    return (
        <>
            <PageHead tone="ice" title={tx('السيارات المتوفرة', 'Voitures disponibles')} car={{ src: '/models-cut/kia-sportage.webp', width: 1280, height: 675 }}>
                <p>{tx('سيارات حقيقية صورناها بأنفسنا. اضغط على السيارة لمشاهدة كل الصور والفيديو. الأسعار تشمل الشحن ولا تشمل الجمارك.', 'De vraies voitures, photographiées par nos soins. Ouvrez une voiture pour voir toutes les photos et la vidéo. Prix avec transport, hors douane.')}</p>
            </PageHead>
            <div className="container section-end">
                <div className="filters" role="search">
                    <label className="filter-search">
                        <Search size={18} aria-hidden="true" />
                        <input type="search" value={filter.query} onChange={event => setFilter('q', event.target.value)} placeholder={tx('Seltos، Tucson، 2025...', 'Seltos, Tucson, 2025...')} aria-label={tx('ابحث عن سيارة', 'Rechercher une voiture')} />
                    </label>
                    <select className="form-select" value={filter.budget} onChange={event => setFilter('budget', event.target.value)} aria-label={tx('الميزانية', 'Budget')}>
                        <option value="">{tx('كل الأسعار', 'Tous les prix')}</option>
                        {BUDGET_BANDS.map(band => <option key={band.id} value={band.id}>{tx(band.ar, band.fr)}</option>)}
                    </select>
                    <select className="form-select" value={filter.brand} onChange={event => setFilter('brand', event.target.value)} aria-label={tx('العلامة', 'Marque')}>
                        <option value="">{tx('كل العلامات', 'Toutes les marques')}</option>
                        {brands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                    </select>
                    <select className="form-select" value={filter.sort} onChange={event => setFilter('sort', event.target.value)} aria-label={tx('الترتيب', 'Trier')}>
                        <option value="">{tx('الأحدث أولاً', 'Dernières arrivées')}</option>
                        <option value="price">{tx('الأقل سعراً', 'Les moins chères')}</option>
                        <option value="mileage">{tx('الأقل مسافة', 'Le moins de kilomètres')}</option>
                        <option value="year">{tx('الأحدث صنعاً', 'Année la plus récente')}</option>
                    </select>
                </div>
                <div className="segments" role="group" aria-label={tx('الحالة', 'Statut')}>
                    <button type="button" aria-pressed={!filter.sold} onClick={() => setFilter('sold', '')}>{tx('للبيع', 'À vendre')}</button>
                    <button type="button" aria-pressed={filter.sold} onClick={() => setFilter('sold', '1')}>{tx('بيعت', 'Vendues')}</button>
                </div>
                <LoadState resource={stock}>
                    {cars => {
                        const results = visible(cars)
                        if (results.length > 0) {
                            return <><h2 className="visually-hidden">{tx('النتائج', 'Résultats')}</h2><div className="card-grid">{results.map((car, index) => <StockCard key={car.id} car={car} eager={index < 4} />)}</div></>
                        }
                        return (
                            <div className="notice">
                                <h3>{tx('لا توجد سيارة بهذه المواصفات الآن', 'Aucune voiture ne correspond pour le moment')}</h3>
                                <p>{tx('أخبرنا بما تريد ونبحث عنها لك في كوريا.', 'Dites-nous ce que vous cherchez, nous la trouvons en Corée.')}</p>
                                <div className="actions">
                                    <Link to="/order" className="btn btn-primary">{tx('اطلب هذه السيارة', 'Commander cette voiture')}</Link>
                                    {isFiltered && <button type="button" className="btn btn-outline" onClick={() => setParams({}, { replace: true })}>{tx('إظهار كل السيارات', 'Afficher toutes les voitures')}</button>}
                                </div>
                            </div>
                        )
                    }}
                </LoadState>
            </div>
        </>
    )
}
